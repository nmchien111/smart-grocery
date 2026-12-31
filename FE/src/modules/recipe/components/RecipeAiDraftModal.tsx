import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Alert, App, Button, Checkbox, Collapse, Form, Input, InputNumber, Modal, Select, Space, Tag } from "antd";
import type { FormInstance } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useIngredientStore } from "@/modules/ingredient/ingredient.store";
import type { Ingredient, IngredientQuery } from "@/modules/ingredient/ingredient.model";
import { useRemoteSelect } from "@/shared/hooks/useRemoteSelect";
import { randomId } from "@/shared/utils/common.util";
import { RecipeIngredientRow, type RecipeForm } from "./AddUpdateModal";
import { useRecipeAiDrafts, type GeneratedRecipeDraft } from "../recipe.store";
import { getSteps } from "../recipe.model";
import { RecipeStepsInput } from "./RecipeStepsInput";

type DraftStatus = "pending" | "invalid" | "failed" | "saved" | "unknown";
type Draft = {
  id: string;
  name: string;
  initial: RecipeForm;
  selected: boolean;
  status: DraftStatus;
  message?: string;
};

type PickedIngredient = { value: string; label: React.ReactNode };

function makeDraft(recipe: GeneratedRecipeDraft): Draft {
  return {
    id: randomId(),
    name: recipe.name,
    selected: true,
    status: "pending",
    initial: {
      code: `AI-${randomId()}`,
      name: recipe.name,
      description: recipe.description,
      instructions: getSteps(recipe.instructions).join("\n"),
      prepTimeMinutes: recipe.prepTimeMinutes,
      cookTimeMinutes: recipe.cookTimeMinutes,
      servings: recipe.servings,
      imageUrl: null,
      isPopular: false,
      ingredients: recipe.ingredients.map((item) => ({
        ingredientId: item.ingredientMatch?.id ?? "",
        unitId: item.unitMatch?.id ?? null,
        quantity: item.quantity,
        note: item.note || null,
        aiName: item.name,
        aiUnit: item.unit,
      })),
    },
  };
}

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (typeof data === "object" && data !== null && "message" in data && typeof data.message === "string") {
      return data.message;
    }
  }
  return error instanceof Error ? error.message : "Không thể hoàn tất yêu cầu";
}

function DraftFields({
  draft, disabled, register, onEdit,
}: {
  draft: Draft;
  disabled: boolean;
  register: (id: string, form: FormInstance<RecipeForm> | null) => void;
  onEdit: (id: string, name?: string) => void;
}) {
  const [form] = Form.useForm<RecipeForm>();
  useEffect(() => {
    register(draft.id, form);
    return () => register(draft.id, null);
  }, [draft.id, form, register]);

  return (
    <Form form={form} layout="vertical" initialValues={draft.initial} disabled={disabled}
      onValuesChange={(changed: Partial<RecipeForm>) => onEdit(draft.id, changed.name)}>
      <Form.Item name="code" label="Mã công thức" rules={[{ required: true, whitespace: true }, { max: 200 }]}>
        <Input maxLength={200} />
      </Form.Item>
      <Form.Item name="name" label="Tên công thức" rules={[{ required: true, whitespace: true }, { max: 200 }]}>
        <Input maxLength={200} />
      </Form.Item>
      <Form.Item name="description" label="Mô tả"><Input.TextArea rows={2} /></Form.Item>
      <Form.Item name="instructions" label="Hướng dẫn chế biến" rules={[{ required: true, whitespace: true }]}>
        <RecipeStepsInput />
      </Form.Item>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Form.Item name="prepTimeMinutes" label="Sơ chế (phút)" rules={[{ type: "number", min: 0 }]}>
          <InputNumber min={0} precision={0} className="!w-full" />
        </Form.Item>
        <Form.Item name="cookTimeMinutes" label="Nấu (phút)" rules={[{ type: "number", min: 0 }]}>
          <InputNumber min={0} precision={0} className="!w-full" />
        </Form.Item>
        <Form.Item name="servings" label="Khẩu phần" rules={[{ required: true, type: "number", min: 1 }]}>
          <InputNumber min={1} precision={0} className="!w-full" />
        </Form.Item>
      </div>
      <Form.List name="ingredients" rules={[{
        validator: async (_, ingredients: RecipeForm["ingredients"] | undefined) => {
          if (!ingredients?.length) throw new Error("Công thức phải có ít nhất một nguyên liệu");
        },
      }]}>
        {(fields, { add, remove }, { errors }) => (
          <div className="space-y-3">
            {fields.map(({ key, name, ...field }) => {
              const aiName: string | undefined = form.getFieldValue(["ingredients", name, "aiName"]);
              const aiUnit: string | undefined = form.getFieldValue(["ingredients", name, "aiUnit"]);
              return (
                <div key={key}>
                  {aiName && <div className="mb-1 text-sm text-slate-500">Gemini gợi ý: {aiName} ({aiUnit})</div>}
                  <RecipeIngredientRow index={name} field={field} form={form} disabled={disabled} onRemove={() => remove(name)} />
                </div>
              );
            })}
            <Form.ErrorList errors={errors} />
            <Button icon={<PlusOutlined />} onClick={() => add()} block>Thêm nguyên liệu</Button>
          </div>
        )}
      </Form.List>
    </Form>
  );
}

function IngredientPicker({ value, disabled, onChange }: {
  value: PickedIngredient[];
  disabled: boolean;
  onChange: (value: PickedIngredient[]) => void;
}) {
  const { list, loading, setKeywordTemp, unlock, handlePopupScroll } = useRemoteSelect<Ingredient, IngredientQuery>({
    queryHook: useIngredientStore,
    buildParams: ({ keyword, page, isLocked }) => ({ keyword, page, size: 20, isLocked }),
  });

  return (
    <Select mode="multiple" labelInValue showSearch allowClear filterOption={false} className="w-full"
      aria-label="Nguyên liệu muốn dùng" placeholder="Chọn nguyên liệu muốn dùng (không bắt buộc)"
      maxCount={30} value={value} disabled={disabled} loading={loading}
      options={list.map((item) => ({ value: item.id, label: item.name }))}
      onChange={onChange} onSearch={setKeywordTemp} onFocus={() => unlock()} onPopupScroll={handlePopupScroll} />
  );
}

export function RecipeAiDraftModal({ onClose }: { onClose: () => void }) {
  const { message, modal } = App.useApp();
  const { generateDraftsAsync, generatingDrafts, saveDraftAsync, refreshRecipes } = useRecipeAiDrafts();
  const [count, setCount] = useState(3);
  const [request, setRequest] = useState("");
  const [picked, setPicked] = useState<PickedIngredient[]>([]);
  const [consent, setConsent] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const forms = useRef(new Map<string, FormInstance<RecipeForm>>());
  const register = useRef((id: string, form: FormInstance<RecipeForm> | null) => {
    if (form) forms.current.set(id, form);
    else forms.current.delete(id);
  }).current;
  const busy = generatingDrafts || saving;

  const changeDraft = (id: string, update: Partial<Draft>) => {
    setDrafts((current) => current.map((draft) => draft.id === id ? { ...draft, ...update } : draft));
  };

  const close = () => {
    if (busy) return;
    if (drafts.some((draft) => draft.status !== "saved")) {
      modal.confirm({
        title: "Đóng bản nháp?",
        content: "Bản nháp chưa lưu và trạng thái đối chiếu sẽ mất khi đóng.",
        okText: "Đóng", cancelText: "Tiếp tục duyệt",
        onOk: onClose,
      });
    } else onClose();
  };

  const generate = async () => {
    if (!consent || !Number.isInteger(count) || count < 1 || count > 10) {
      message.error("Chọn từ 1 đến 10 món và xác nhận gửi yêu cầu tới Gemini.");
      return;
    }
    try {
      const generated = await generateDraftsAsync({
        count, request: request.trim(), ingredientIds: picked.map((item) => item.value), geminiConsent: true,
      });
      const next = generated.map(makeDraft);
      setDrafts(next);
      setExpanded(next[0] ? [next[0].id] : []);
    } catch (error) {
      message.error(errorMessage(error));
    }
  };

  const saveSelected = async () => {
    const selected = drafts.filter((draft) => draft.selected && draft.status !== "saved" && draft.status !== "unknown");
    if (!selected.length) {
      message.warning("Chọn ít nhất một bản nháp để lưu.");
      return;
    }
    setSaving(true);
    try {
      for (const draft of selected) {
        const form = forms.current.get(draft.id);
        if (!form) {
          changeDraft(draft.id, { status: "invalid", message: "Không thể đọc biểu mẫu; vui lòng mở lại bản nháp." });
          continue;
        }
        let values: RecipeForm;
        try {
          values = await form.validateFields();
        } catch {
          changeDraft(draft.id, { status: "invalid", message: "Hãy kiểm tra các trường và đối chiếu nguyên liệu, đơn vị." });
          setExpanded((current) => [...new Set([...current, draft.id])]);
          continue;
        }
        const payload: RecipeForm = {
          ...values,
          code: values.code.trim(),
          name: values.name.trim(),
          description: values.description?.trim() || null,
          instructions: getSteps(values.instructions).join("\n"),
          imageUrl: null,
          isPopular: false,
          ingredients: values.ingredients.map(({ ingredientId, unitId, quantity, note, isOptional }) => ({
            ingredientId, unitId, quantity: Number(quantity), note: note?.trim() || null,
            isOptional: Boolean(isOptional),
          })),
        };
        try {
          await saveDraftAsync(payload);
          changeDraft(draft.id, { status: "saved", selected: false, message: "Đã lưu." });
        } catch (error) {
          const status = axios.isAxiosError(error) ? error.response?.status : undefined;
          if (status === 400 || status === 409 || status === 422) {
            changeDraft(draft.id, { status: "failed", message: errorMessage(error) });
            setExpanded((current) => [...new Set([...current, draft.id])]);
            continue;
          }
          changeDraft(draft.id, {
            status: "unknown", selected: false,
            message: "Không xác định được kết quả lưu. Kiểm tra danh sách công thức theo mã trước khi thử lại; ứng dụng sẽ không tự lưu lại món này.",
          });
          message.error("Đã dừng lưu vì kết quả một món chưa xác định.");
          break;
        }
      }
    } finally {
      void refreshRecipes();
      setSaving(false);
    }
  };

  return (
    <Modal open title="Tạo bản nháp công thức với Gemini" width={880} footer={null}
      onCancel={close} closable={!busy} maskClosable={false} keyboard={!busy}
      styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}>
      {!drafts.length ? (
        <Space direction="vertical" size="middle" className="!flex">
          <Alert type="info" showIcon message="Bản nháp chỉ lưu tạm trên màn hình."
            description="Google nhận số lượng, yêu cầu bạn nhập, cùng tên và đơn vị của nguyên liệu trong danh mục. Không gửi hồ sơ ăn uống hay dữ liệu tủ lạnh. Không nhập dữ liệu cá nhân hoặc thông tin nhạy cảm vào yêu cầu." />
          <div>Số công thức: <InputNumber min={1} max={10} precision={0} value={count} disabled={busy} onChange={(value) => setCount(value ?? 0)} /></div>
          <IngredientPicker value={picked} disabled={busy} onChange={setPicked} />
          <Input.TextArea value={request} maxLength={300} showCount disabled={busy}
            placeholder="Ví dụ: món gia đình dễ nấu" onChange={(event) => setRequest(event.target.value)} />
          <Checkbox checked={consent} disabled={busy} onChange={(event) => setConsent(event.target.checked)}>
            Tôi đồng ý gửi số lượng, yêu cầu và danh mục nguyên liệu này tới Gemini.
          </Checkbox>
          <Button type="primary" loading={generatingDrafts} disabled={!consent} onClick={() => void generate()}>Tạo bản nháp</Button>
        </Space>
      ) : (
        <Space direction="vertical" size="middle" className="!flex">
          <Alert type="warning" showIcon message="Hãy tự kiểm tra công thức, dị ứng và an toàn thực phẩm trước khi lưu."
            description="Nguyên liệu hoặc đơn vị chưa khớp cần chọn lại. Công thức được lưu riêng; món lỗi không chặn món khác. Các công thức đã lưu được chia sẻ trong danh mục chung." />
          <Collapse activeKey={expanded} onChange={(keys) => setExpanded(Array.isArray(keys) ? keys : [keys])}
            items={drafts.map((draft) => ({
              key: draft.id,
              forceRender: true,
              label: (
                <Space wrap>
                  <Checkbox checked={draft.selected} disabled={busy || draft.status === "saved" || draft.status === "unknown"}
                    onClick={(event) => event.stopPropagation()} onChange={(event) => changeDraft(draft.id, { selected: event.target.checked })} />
                  <span>{draft.name}</span>
                  {draft.status === "saved" && <Tag color="green">Đã lưu</Tag>}
                  {draft.status === "unknown" && <Tag color="red">Chưa xác định</Tag>}
                  {(draft.status === "invalid" || draft.status === "failed") && <Tag color="orange">Cần xử lý</Tag>}
                </Space>
              ),
              children: (
                <div className="space-y-3">
                  {draft.message && <Alert showIcon type={draft.status === "saved" ? "success" : "warning"} message={draft.message} />}
                  <DraftFields draft={draft} disabled={busy || draft.status === "saved" || draft.status === "unknown"}
                    register={register} onEdit={(id, name) => {
                      changeDraft(id, {
                        ...(name !== undefined ? { name } : {}),
                        ...(draft.status === "invalid" || draft.status === "failed"
                          ? { status: "pending", message: undefined } : {}),
                      });
                    }} />
                </div>
              ),
            }))} />
          <Button type="primary" loading={saving}
            disabled={!drafts.some((draft) => draft.selected && draft.status !== "saved" && draft.status !== "unknown")}
            onClick={() => void saveSelected()}>Lưu các công thức đã chọn</Button>
        </Space>
      )}
    </Modal>
  );
}
