import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import multer from "multer";
import sharp from "sharp";
import { Request, RequestHandler, Response } from "express";
import { BadRequestError } from "@/shared/types/errors";
import { asyncHandler, sendResponse } from "@/shared/utils/controller.utils";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_FORMATS = ["jpeg", "png", "webp"];
// Same folder that index.ts serves at /uploads, both from src and from dist
const UPLOAD_ROOT = path.join(__dirname, "../../../uploads");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
}).single("image");

export const receiveRecipeImage: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
    if (!error) return next();
    const tooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
    next(new BadRequestError(tooLarge ? "Ảnh không được vượt quá 5MB" : "Tệp tải lên không hợp lệ"));
  });
};

/** Re-encodes to WebP so that only real image data is ever stored and served. */
export async function saveRecipeImage(input: Buffer, root: string = UPLOAD_ROOT): Promise<string> {
  let output: Buffer;
  try {
    const image = sharp(input);
    const { format } = await image.metadata();
    if (!format || !ALLOWED_FORMATS.includes(format)) throw new Error("format");
    output = await image
      .rotate()
      .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new BadRequestError("Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP hợp lệ");
  }

  const fileName = `${crypto.randomBytes(16).toString("hex")}.webp`;
  await fs.mkdir(path.join(root, "recipes"), { recursive: true });
  await fs.writeFile(path.join(root, "recipes", fileName), output);
  return `/uploads/recipes/${fileName}`;
}

export const uploadRecipeImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw new BadRequestError("Vui lòng chọn ảnh");
  const imageUrl = await saveRecipeImage(req.file.buffer);
  sendResponse({ res, data: { imageUrl }, statusCode: 201 });
});
