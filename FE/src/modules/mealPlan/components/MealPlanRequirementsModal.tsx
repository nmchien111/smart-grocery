import { useState } from "react";
import { Alert, App, Button, Checkbox, DatePicker, Input, InputNumber, Modal, Space, Tag, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { randomId } from "@/shared/utils/common.util";
import {
  MEAL_SLOT_OPTIONS,
  type MealPlanItem,
  type MealPlanRequirements,
  type MealPlanRequirementsRequest,
  type MealPlanShoppingRequest,
} from "../mealPlan.model";

type Props = {
  weekStart: string;
  selectedDate: string;
  initiallyWeek: boolean;
  items: MealPlanItem[];
  canCreateShopping: boolean;
  checking: boolean;
  creating: boolean;
  check: (input: MealPlanRequirementsRequest) => Promise<MealPlanRequirements>;
  create: (input: MealPlanShoppingRequest) => Promise<{ id: string }>;
  onClose: () => void;
};

function errorMessage(error: unknown): string {
  return typeof error === "object" && error !== null && "message" in error && typeof error.message === "string"
    ? error.message
    : "Không thể thực hiện. Vui lòng thử lại.";
}

export function MealPlanRequirementsModal({
  weekStart, selectedDate, initiallyWeek, items, canCreateShopping, checking, creating, check, create, onClose,
}: Props) {
  const { message } = App.useApp();
  const [selectedIds, setSelectedIds] = useState(() =>
    items.filter((item) => initiallyWeek || item.date === selectedDate).map((item) => item.id));
  const [optionalIds, setOptionalIds] = useState<string[]>([]);
  const [optional, setOptional] = useState<MealPlanRequirements["optional"]>([]);
  const [preview, setPreview] = useState<MealPlanRequirements | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number | null>>({});
  const [name, setName] = useState(`Mua cho thực đơn ${dayjs(weekStart).format("DD/MM/YYYY")}`);
  const [shoppingDate, setShoppingDate] = useState<Dayjs | null>(() => dayjs());
  const [requestId, setRequestId] = useState(randomId);
  const [error, setError] = useState<string | null>(null);
  const busy = checking || creating;

  const changeItems = (ids: string[]) => {
    setSelectedIds(ids);
    setOptionalIds([]);
    setOptional([]);
    setPreview(null);
    setError(null);
  };

  const loadPreview = async () => {
    setError(null);
    setPreview(null);
    try {
      const result = await check({ weekStart, itemIds: selectedIds, optionalIngredientIds: optionalIds });
      setOptional(result.optional);
      setPreview(result);
      setRequestId(randomId());
      setQuantities(Object.fromEntries(result.lines
        .filter((line) => line.status === "missing")
        .map((line) => [line.ingredientId, Number(line.suggestedQuantity)])));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const save = async () => {
    if (!preview) return;
    const selected = preview.lines
      .filter((line) => line.status === "missing")
      .map((line) => ({ ingredientId: line.ingredientId, quantity: quantities[line.ingredientId] ?? 0 }))
      .filter((line) => line.quantity > 0);
    if (!name.trim() || name.trim().length > 255 || !shoppingDate?.isValid()) {
      setError("Vui lòng nhập tên danh sách và ngày mua hợp lệ.");
      return;
    }
    if (!selected.length || selected.some((line) => line.quantity > 99999999.99 ||
      Math.abs(line.quantity * 100 - Math.round(line.quantity * 100)) > 1e-7)) {
      setError("Chọn ít nhất một lượng mua hợp lệ, tối đa 2 chữ số thập phân.");
      return;
    }
    setError(null);
    try {
      await create({
        weekStart, itemIds: selectedIds, optionalIngredientIds: optionalIds, requestId,
        revision: preview.revision, name: name.trim(), shoppingDate: shoppingDate.format("YYYY-MM-DD"),
        items: selected,
      });
      message.success("Đã tạo danh sách mua sắm. Giá các món chưa được nhập.");
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Modal open centered title="Kiểm tra nguyên liệu thực đơn" footer={null} onCancel={onClose}
      closable={!busy} maskClosable={!busy} keyboard={!busy} width={760}
      style={{ maxWidth: "calc(100vw - 24px)" }}
      styles={{ body: { maxHeight: "75vh", overflowY: "auto" } }}>
      <div className="space-y-4">
        <Alert type="info" showIcon message="Tồn kho là ước tính tại thời điểm kiểm tra; không được đặt trước hoặc trừ kho."
          description="Các món không được chọn không được tính. Lô không có hạn được cảnh báo; hạn dùng so theo ngày UTC." />
        <div>
          <Typography.Text strong>Chọn món cần nấu</Typography.Text>
          <div className="my-2 flex flex-wrap gap-2">
            <Button size="small" disabled={busy} onClick={() => changeItems(items.filter((item) => item.date === selectedDate).map((item) => item.id))}>Ngày đang xem</Button>
            <Button size="small" disabled={busy} onClick={() => changeItems(items.map((item) => item.id))}>Cả tuần</Button>
            <Button size="small" disabled={busy} onClick={() => changeItems([])}>Bỏ chọn</Button>
          </div>
          <Checkbox.Group value={selectedIds} disabled={busy}
            onChange={(values) => changeItems(values.map(String))} className="!flex !flex-col gap-2">
            {items.map((item) => (
              <Checkbox key={item.id} value={item.id}>
                {dayjs(item.date).format("DD/MM")} · {MEAL_SLOT_OPTIONS.find((slot) => slot.value === item.mealType)?.label ?? item.mealType}
                {" · "}{item.recipe?.name ?? "Công thức không còn khả dụng"} ({item.servings} phần)
              </Checkbox>
            ))}
          </Checkbox.Group>
          {selectedIds.length > 100 && <Alert type="warning" message="Chọn tối đa 100 món mỗi lần." />}
        </div>
        {optional.length > 0 && (
          <div>
            <Typography.Text strong>Nguyên liệu tùy chọn</Typography.Text>
            <div className="text-sm text-slate-500">Mặc định không tính; chọn thêm rồi kiểm tra lại. Áp dụng cho mọi món dùng công thức đó.</div>
            <Checkbox.Group value={optionalIds} disabled={busy}
              onChange={(values) => { setOptionalIds(values.map(String)); setPreview(null); setError(null); }}
              className="mt-2 !flex !flex-col gap-2">
              {optional.map((entry) => (
                <Checkbox key={entry.id} value={entry.id}>{entry.ingredientName} · {entry.recipeName}</Checkbox>
              ))}
            </Checkbox.Group>
          </div>
        )}
        <Button onClick={() => void loadPreview()} loading={checking} disabled={creating || !selectedIds.length || selectedIds.length > 100}>
          {preview ? "Kiểm tra lại" : "Kiểm tra nguyên liệu"}
        </Button>
        {error && <Alert type="error" showIcon message={error} />}
        {preview && (
          <>
            {preview.warnings.map((warning) => <Alert key={warning} type="warning" showIcon message={warning} />)}
            {preview.lines.length === 0 && <Alert type="info" message="Không có nguyên liệu được tính cho các món đã chọn." />}
            {preview.lines.map((line) => (
              <div key={line.ingredientId} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Typography.Text strong>{line.name}</Typography.Text>
                  <Tag color={line.status === "unknown" ? "default" : line.status === "missing" ? "orange" : "green"}>
                    {line.status === "unknown" ? "Chưa xác định" : line.status === "missing" ? "Còn thiếu" : "Đủ"}
                  </Tag>
                </div>
                <div className="mt-1 text-sm">
                  Cần: {line.required ?? "?"} · Dùng từ kho: {line.available ?? "?"} · Thiếu: {line.missing ?? "?"} {line.unitName}
                </div>
                {line.usedWithoutExpiry && <div className="text-sm text-amber-700">Có dùng lô chưa có hạn sử dụng.</div>}
                {line.status === "unknown" && <div className="text-sm">Thiếu dữ liệu hoặc quy đổi; không tự đề xuất mua.</div>}
                {line.existing.map((entry) => (
                  <div key={entry.id} className="mt-1 text-sm">
                    Đã ghi trong “{entry.listName}”: {entry.quantity} {entry.unitName} ({entry.isPurchased ? "đã đánh dấu mua" : "chưa mua"}).
                  </div>
                ))}
                {line.status === "missing" && canCreateShopping && (
                  <label className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    Lượng mua ({line.unitName}):
                    <InputNumber min={0} max={99999999.99} precision={2} disabled={busy}
                      value={quantities[line.ingredientId]}
                      onChange={(value) => setQuantities((prev) => ({ ...prev, [line.ingredientId]: value }))} />
                  </label>
                )}
              </div>
            ))}
            <div className="text-sm text-slate-500">
              Danh sách chưa hoàn tất chỉ được hiển thị, không tự trừ. Lượng mua mặc định được làm tròn lên 2 chữ số thập phân; nhập 0 để bỏ món.
            </div>
            {canCreateShopping && preview.lines.some((line) => line.status === "missing") && (
              <div className="space-y-2">
                <label className="block">Tên danh sách
                  <Input value={name} maxLength={255} disabled={busy} onChange={(event) => setName(event.target.value)} />
                </label>
                <label className="block">Ngày mua
                  <DatePicker className="!block" value={shoppingDate} disabled={busy} format="DD/MM/YYYY" onChange={setShoppingDate} />
                </label>
              </div>
            )}
          </>
        )}
        <Space wrap>
          <Button onClick={onClose} disabled={busy}>Đóng</Button>
          {preview && canCreateShopping && preview.lines.some((line) => line.status === "missing") && (
            <Button type="primary" loading={creating} disabled={checking || preview.incomplete} onClick={() => void save()}>
              Xác nhận tạo danh sách mua sắm
            </Button>
          )}
        </Space>
      </div>
    </Modal>
  );
}
