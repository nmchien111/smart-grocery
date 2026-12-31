import { useState } from "react";
import { Alert, App, Button, Form, Input, InputNumber, Modal, Select, Space, Typography } from "antd";
import dayjs from "dayjs";
import { z } from "zod";
import { useRecipeStore } from "@/modules/recipe/recipe.store";
import useDebounce from "@/shared/hooks/useDebounce";
import type { ApiResponse } from "@/shared/interfaces/api";
import { MEAL_SLOT_OPTIONS, type MealPlanItem, type MealPlanItemInput, type MealSlotKey, type RecipeSnapshot } from "../mealPlan.model";

type FormValues = {
  recipeId: string;
  servings: number;
  note?: string;
};

type Props = {
  weekStart: string;
  date: string;
  slot: MealSlotKey;
  item: MealPlanItem | null;
  canReadRecipes: boolean;
  saving: boolean;
  add: (payload: MealPlanItemInput & { weekStart: string }) => Promise<ApiResponse<MealPlanItem>>;
  update: (payload: Partial<MealPlanItemInput> & { id: string }) => Promise<ApiResponse<MealPlanItem>>;
  onClose: () => void;
};

const recipeListSchema = z.object({
  success: z.literal(true),
  data: z.array(z.object({ id: z.string().min(1), name: z.string().min(1) })),
  pagination: z.object({ totalPages: z.number().int().nonnegative() }),
});

export function MealPlanItemModal({ weekStart, date, slot, item, canReadRecipes, saving, add, update, onClose }: Props) {
  const [form] = Form.useForm<FormValues>();
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const keyword = useDebounce(search, 300);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeSnapshot | null>(item?.recipe ?? null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const recipes = useRecipeStore({ page, size: 15, keyword, isLocked: !canReadRecipes });
  const parsedRecipes = recipeListSchema.safeParse(recipes.query.data);
  const loadError = recipes.query.isError || (recipes.query.isSuccess && !parsedRecipes.success);
  const recipeList = parsedRecipes.success ? parsedRecipes.data.data : [];
  const options = recipeList.map((recipe) => ({ value: recipe.id, label: recipe.name }));
  if (selectedRecipe && !options.some((option) => option.value === selectedRecipe.id)) {
    options.unshift({ value: selectedRecipe.id, label: selectedRecipe.name });
  }
  const totalPages = parsedRecipes.success ? parsedRecipes.data.pagination.totalPages : 0;
  const slotLabel = MEAL_SLOT_OPTIONS.find((option) => option.value === slot)?.label ?? slot;

  const submit = async (values: FormValues) => {
    setSaveError(null);
    try {
      const payload = {
        recipeId: values.recipeId,
        servings: values.servings,
        note: values.note?.trim() || null,
      };
      if (item) await update({ id: item.id, ...payload });
      else await add({ ...payload, weekStart, date, mealType: slot });
      message.success(item ? "Đã cập nhật món trong thực đơn" : "Đã thêm món vào thực đơn");
      onClose();
    } catch (error) {
      setSaveError(
        typeof error === "object" && error !== null && "message" in error && typeof error.message === "string"
          ? error.message
          : "Không thể lưu món. Vui lòng thử lại.",
      );
    }
  };

  return (
    <Modal
      open
      centered
      title={item ? "Sửa món trong thực đơn" : "Thêm món vào thực đơn"}
      footer={null}
      onCancel={onClose}
      closable={!saving}
      maskClosable={!saving}
      keyboard={!saving}
    >
      <Typography.Paragraph>
        {dayjs(date).format("DD/MM/YYYY")} · Bữa {slotLabel.toLowerCase()}
      </Typography.Paragraph>
      <Form<FormValues>
        form={form}
        layout="vertical"
        initialValues={{ recipeId: item?.recipeId, servings: item?.servings ?? 1, note: item?.note ?? "" }}
        onFinish={(values) => void submit(values)}
      >
        {!canReadRecipes && (
          <Alert type="warning" showIcon message="Bạn cần quyền xem công thức để chọn món." className="mb-4" />
        )}
        {loadError && (
          <Alert
            type="error"
            showIcon
            message="Không thể tải danh sách công thức"
            action={<Button size="small" onClick={() => void recipes.query.refetch()}>Thử lại</Button>}
            className="mb-4"
          />
        )}
        <Form.Item name="recipeId" label="Công thức" rules={[{ required: true, message: "Vui lòng chọn công thức" }]}>
          <Select
            showSearch
            filterOption={false}
            placeholder="Tìm và chọn công thức"
            options={options}
            loading={recipes.query.isFetching}
            disabled={!canReadRecipes || loadError || saving}
            onSearch={(value) => { setSearch(value); setPage(1); }}
            onChange={(value: string) => {
              const recipe = recipeList.find((entry) => entry.id === value);
              if (recipe) setSelectedRecipe({ id: recipe.id, name: recipe.name });
            }}
            notFoundContent={recipes.query.isFetching ? "Đang tải công thức..." : "Không tìm thấy công thức"}
          />
        </Form.Item>
        {canReadRecipes && !loadError && totalPages > 1 && (
          <Space className="mb-4">
            <Button size="small" disabled={page <= 1 || recipes.query.isFetching || saving} onClick={() => setPage(page - 1)}>Trước</Button>
            <Typography.Text>Trang {page}/{totalPages}</Typography.Text>
            <Button size="small" disabled={page >= totalPages || recipes.query.isFetching || saving} onClick={() => setPage(page + 1)}>Sau</Button>
          </Space>
        )}
        <Form.Item
          name="servings"
          label="Số khẩu phần"
          rules={[{ required: true, type: "integer", min: 1, max: 100, message: "Nhập số nguyên từ 1 đến 100" }]}
        >
          <InputNumber min={1} max={100} precision={0} className="!w-full" disabled={saving} />
        </Form.Item>
        <Form.Item name="note" label="Ghi chú" rules={[{ max: 2000, message: "Ghi chú tối đa 2.000 ký tự" }]}>
          <Input.TextArea maxLength={2000} rows={3} disabled={saving} />
        </Form.Item>
        {saveError && <Alert type="error" showIcon message={saveError} className="mb-4" />}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} disabled={saving}>Hủy</Button>
          <Button type="primary" htmlType="submit" loading={saving} disabled={loadError || (!canReadRecipes && !item)}>
            {item ? "Lưu thay đổi" : "Thêm món"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
