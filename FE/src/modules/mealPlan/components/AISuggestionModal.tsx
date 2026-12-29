import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Checkbox, InputNumber, Modal, Select, Space, Spin, Tag, Typography } from "antd";
import { z } from "zod";
import { getData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import type { ApiResponse } from "@/shared/interfaces/api";
import { getWeekDays } from "../mealPlan.util";
import { MEAL_SLOT_OPTIONS, type AiMealSuggestionRequest, type AiMealSuggestionResponse, type MealPlan, type MealSlotKey } from "../mealPlan.model";
import type { ConfirmAiMealPlanPayload } from "../mealPlan.store";

type Props = {
  weekStart: string;
  householdId: string;
  canReadFridge: boolean;
  canCreate: boolean;
  suggest: (payload: AiMealSuggestionRequest) => Promise<ApiResponse<AiMealSuggestionResponse>>;
  suggesting: boolean;
  confirm: (payload: ConfirmAiMealPlanPayload) => Promise<ApiResponse<MealPlan>>;
  confirming: boolean;
  onClose: () => void;
};

const membersSchema = z.array(z.object({ id: z.string().uuid(), name: z.string() }));

function errorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response;
    if (typeof response === "object" && response !== null && "data" in response) {
      const data = response.data;
      if (typeof data === "object" && data !== null && "message" in data && typeof data.message === "string") return data.message;
    }
  }
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") return error.message;
  return "Không thể hoàn tất yêu cầu. Vui lòng thử lại.";
}

export function AISuggestionModal({ weekStart, householdId, canReadFridge, canCreate, suggest, suggesting, confirm, confirming, onClose }: Props) {
  const { message } = App.useApp();
  const { info } = useGlobalData();
  const days = getWeekDays(weekStart);
  const [dates, setDates] = useState<string[]>([weekStart]);
  const [meals, setMeals] = useState<MealSlotKey[]>(["lunch"]);
  const [servings, setServings] = useState(1);
  const [includeOwn, setIncludeOwn] = useState(false);
  const [members, setMembers] = useState<string[]>([]);
  const [includeFridge, setIncludeFridge] = useState(false);
  const [cloudConsent, setCloudConsent] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [result, setResult] = useState<AiMealSuggestionResponse | null>(null);
  const memberQuery = useQuery({
    queryKey: ["dietary-profile", "gemini-members", info?.id, householdId],
    enabled: Boolean(info?.id),
    gcTime: 0,
    queryFn: async () => membersSchema.parse((await getData(apiEndpoint.dietaryProfile.geminiConsentedMembers)).data),
  });
  const busy = suggesting || confirming;
  const locked = busy || Boolean(result);

  const generate = async () => {
    if (!cloudConsent || !dates.length || !meals.length || !Number.isInteger(servings) || servings < 1 || servings > 100) {
      message.error("Chọn ngày, bữa, số khẩu phần hợp lệ và xác nhận gửi Gemini.");
      return;
    }
    try {
      const response = await suggest({
        weekStart,
        geminiConsent: true,
        slots: dates.flatMap((date) => meals.map((mealType) => ({ date, mealType, servings }))),
        includeOwnDietaryProfile: includeOwn,
        consentedMemberIds: members,
        includeFridgeContext: includeFridge,
      });
      if (!response.data || !Array.isArray(response.data.suggestions) || !response.data.suggestions.length) {
        throw new Error("Phản hồi gợi ý không hợp lệ");
      }
      setResult(response.data);
    } catch (error) {
      message.error(errorMessage(error));
    }
  };

  const save = async () => {
    if (!result || !acknowledged) return;
    try {
      await confirm({
        weekStart,
        includeOwnDietaryProfile: includeOwn,
        consentedMemberIds: members,
        items: result.suggestions.map((item) => ({
          date: item.date, mealType: item.mealType, recipeId: item.recipeId,
          servings: item.servings, note: item.note, allergyAcknowledged: true,
        })),
      });
      message.success("Đã thêm các món vào thực đơn.");
      onClose();
    } catch (error) {
      message.error(errorMessage(error));
    }
  };

  return (
    <Modal open title="Gợi ý thực đơn với Gemini" width={760} footer={null} onCancel={onClose}
      closable={!busy} maskClosable={!busy} keyboard={!busy} destroyOnClose>
      <Space direction="vertical" size="middle" className="!flex">
        <Alert type="info" showIcon message="Gemini chỉ chọn công thức có sẵn; chưa tự lưu thực đơn."
          description="Google nhận ngày, bữa, khẩu phần, tên và ID công thức, món đã lên lịch và chỉ số khớp kho nếu bạn chọn. Không gửi hồ sơ ăn uống thô, nhưng danh sách và chỉ số có thể tiết lộ thông tin suy ra từ hồ sơ hoặc kho. Tên công thức do người dùng đặt có thể chứa thông tin riêng tư." />
        <div>
          <Typography.Text>Ngày</Typography.Text>
          <Select mode="multiple" className="!w-full" disabled={locked} value={dates} onChange={setDates}
            options={days.map((day) => ({ value: day.date, label: `${day.label} ${day.displayShort}` }))} />
        </div>
        <div>
          <Typography.Text>Bữa</Typography.Text>
          <Select mode="multiple" className="!w-full" disabled={locked} value={meals} onChange={setMeals} options={MEAL_SLOT_OPTIONS} />
        </div>
        <div>
          <Typography.Text>Khẩu phần mỗi bữa: </Typography.Text>
          <InputNumber min={1} max={100} precision={0} value={servings} disabled={locked} onChange={(value) => setServings(value ?? 0)} />
        </div>
        <Checkbox checked={includeOwn} disabled={locked} onChange={(event) => setIncludeOwn(event.target.checked)}>Dùng hồ sơ ăn uống của tôi để lọc</Checkbox>
        <div>
          <Typography.Text>Hồ sơ thành viên đã đồng ý dùng với Gemini</Typography.Text>
          {memberQuery.isPending ? <Spin size="small" /> : memberQuery.isError ? (
            <Alert type="error" showIcon message="Không tải được danh sách đồng ý." action={<Button onClick={() => void memberQuery.refetch()}>Thử lại</Button>} />
          ) : (
            <Select mode="multiple" className="!w-full" disabled={locked} value={members} onChange={setMembers}
              options={memberQuery.data.map((member) => ({ value: member.id, label: member.name }))} />
          )}
        </div>
        <Checkbox checked={includeFridge} disabled={locked || !canReadFridge}
          onChange={(event) => setIncludeFridge(event.target.checked)}>Đối chiếu tồn kho{!canReadFridge ? " (cần quyền xem kho)" : ""}</Checkbox>
        <Checkbox checked={cloudConsent} disabled={locked} onChange={(event) => setCloudConsent(event.target.checked)}>
          Tôi đồng ý gửi dữ liệu được mô tả ở trên tới Gemini cho lần gợi ý này.
        </Checkbox>
        {!result ? (
          <Button type="primary" loading={suggesting} disabled={!cloudConsent || memberQuery.isError || memberQuery.isPending}
            onClick={() => void generate()}>Tạo gợi ý</Button>
        ) : (
          <>
            <Alert type="warning" showIcon message="Cần tự kiểm tra dị ứng, chế độ ăn và dinh dưỡng."
              description={<ul>{result.globalWarnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>} />
            {result.suggestions.map((item) => (
              <div key={item.tempId} className="rounded-xl border p-3">
                <Typography.Text strong>{item.date} · {MEAL_SLOT_OPTIONS.find((slot) => slot.value === item.mealType)?.label} · {item.recipeName}</Typography.Text>
                <div>{item.servings} khẩu phần</div>
                {item.inventory && (item.inventory.length ? item.inventory.map((entry, index) => (
                  <div key={`${entry.ingredientName}-${index}`} className="mt-1 break-words text-sm">
                    <Tag color={entry.status === "enough" ? "green" : entry.status === "missing" ? "orange" : "default"}>
                      {entry.status === "enough" ? "Đủ" : entry.status === "missing" ? "Thiếu" : "Chưa xác định"}
                    </Tag>
                    {entry.ingredientName}: cần {entry.required ?? "?"} {entry.unitName ?? ""}; dùng từ kho {entry.available ?? "?"}; thiếu {entry.missing ?? "?"}
                    {entry.usedWithoutExpiry && " (có lô chưa rõ hạn)"}
                  </div>
                )) : <div>Chưa có dữ liệu nguyên liệu để đối chiếu.</div>)}
              </div>
            ))}
            <Checkbox checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} disabled={busy}>
              Tôi đã hiểu các cảnh báo và sẽ tự kiểm tra trước khi sử dụng.
            </Checkbox>
            <Space wrap>
              <Button onClick={() => { setResult(null); setCloudConsent(false); setAcknowledged(false); }} disabled={busy}>Tạo lại</Button>
              {canCreate && <Button type="primary" disabled={!acknowledged} loading={confirming} onClick={() => void save()}>Xác nhận lưu tất cả</Button>}
            </Space>
          </>
        )}
      </Space>
    </Modal>
  );
}