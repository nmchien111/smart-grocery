import { z } from "zod";
import { AppError, ServiceUnavailableError } from "@/shared/types/errors";
import logger from "@/shared/utils/logger";

const MAX_RESPONSE_BYTES = 128 * 1024;
const MAX_TEXT_PART_CHARS = 65536;
const RETRYABLE_STATUS = new Set([429, 503]);

async function readLimited(
  response: Response,
  maxBytes = MAX_RESPONSE_BYTES,
): Promise<string> {
  if (!response.body) throw new ServiceUnavailableError("Phản hồi AI trống");
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new ServiceUnavailableError("Phản hồi AI vượt giới hạn");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks).toString("utf8");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function requestGeminiJson(options: {
  model: string | undefined;
  systemInstruction: string;
  input: unknown;
  responseSchema: Record<string, unknown>;
  timeoutMs: number;
  maxRetries?: number;
}): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const rawModel = options.model?.trim();
  if (!apiKey || !rawModel)
    throw new ServiceUnavailableError("Chưa cấu hình Gemini");

  const model = rawModel.startsWith("models/")
    ? rawModel.slice("models/".length)
    : rawModel;
  if (!/^gemini-[a-zA-Z0-9._-]+$/.test(model)) {
    throw new ServiceUnavailableError("Tên model Gemini không hợp lệ");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const maxRetries = options.maxRetries ?? 1;

  const envelopeSchema = z.object({
    candidates: z
      .array(
        z.object({
          content: z.object({
            parts: z
              .array(
                z.object({
                  text: z.string().max(MAX_TEXT_PART_CHARS).optional(),
                  thought: z.boolean().optional(),
                }),
              )
              .min(1),
          }),
        }),
      )
      .min(1),
  });

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: options.systemInstruction }] },
          contents: [
            { role: "user", parts: [{ text: JSON.stringify(options.input) }] },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
            responseSchema: options.responseSchema,
          },
        }),
        signal: controller.signal,
        redirect: "error",
      });

      if (!response.ok) {
        const rawErr = await readLimited(response, 2048).catch(() => "");
        logger.warn("[Gemini] Upstream non-OK", {
          model,
          attempt,
          status: response.status,
          detail: rawErr.slice(0, 300),
        });

        if (RETRYABLE_STATUS.has(response.status) && attempt < maxRetries) {
          const backoff = 500 * 2 ** attempt + Math.floor(Math.random() * 250);
          await sleep(backoff);
          continue;
        }

        if (response.status === 429) {
          throw new ServiceUnavailableError(
            "Gemini giới hạn yêu cầu (HTTP 429); vui lòng thử lại sau",
          );
        }
        if (response.status === 401 || response.status === 403) {
          throw new ServiceUnavailableError(
            `Gemini từ chối yêu cầu (HTTP ${response.status}); kiểm tra API key và quyền sử dụng model`,
          );
        }
        if (response.status === 400) {
          throw new ServiceUnavailableError(
            "Gemini từ chối yêu cầu (HTTP 400); kiểm tra model và định dạng yêu cầu",
          );
        }
        if (response.status === 404) {
          throw new ServiceUnavailableError(
            `Gemini không tìm thấy model ${model} hoặc API (HTTP 404); kiểm tra cấu hình model`,
          );
        }
        throw new ServiceUnavailableError(
          `Gemini không đáp ứng yêu cầu (HTTP ${response.status})`,
        );
      }

      const rawBody = await readLimited(response);
      const parsedEnvelope = envelopeSchema.safeParse(JSON.parse(rawBody));
      if (!parsedEnvelope.success) {
        logger.warn("[Gemini] Invalid envelope", {
          model,
          issues: parsedEnvelope.error.issues,
        });
        throw new ServiceUnavailableError("Phản hồi AI không đúng cấu trúc");
      }

      const parts = parsedEnvelope.data.candidates[0].content.parts;
      const jsonPart = parts.find(
        (p) => !p.thought && typeof p.text === "string",
      );
      if (!jsonPart?.text) {
        throw new ServiceUnavailableError("Phản hồi AI thiếu nội dung JSON");
      }

      return JSON.parse(jsonPart.text);
    } catch (error) {
      if (error instanceof AppError) {
        const isRetryableAppErr =
          error instanceof ServiceUnavailableError &&
          attempt < maxRetries &&
          (error.message.includes("HTTP 503") ||
            error.message.includes("HTTP 429"));
        if (isRetryableAppErr) continue;
        throw error;
      }

      const isAborted = controller.signal.aborted;
      logger.warn("[Gemini] Request failed", {
        model,
        attempt,
        isAborted,
        errorName: error instanceof Error ? error.name : "unknown",
        errorMessage: error instanceof Error ? error.message : String(error),
      });

      if (isAborted && attempt < maxRetries) {
        await sleep(500 * 2 ** attempt);
        continue;
      }
      if (isAborted) {
        throw new ServiceUnavailableError("Gemini phản hồi quá thời gian chờ");
      }
      if (error instanceof SyntaxError) {
        throw new ServiceUnavailableError(
          "Phản hồi Gemini không phải JSON hợp lệ",
        );
      }
      throw new ServiceUnavailableError("Không thể kết nối tới Gemini");
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new ServiceUnavailableError("Gemini không đáp ứng yêu cầu");
}
