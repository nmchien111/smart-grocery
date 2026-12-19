import Title from "@/shared/components/display/Title";
import { Empty, Form, FormInstance, Select, Tabs } from "antd";
import { useEffect, useState } from "react";
import { CLASSNAME } from "@/shared/constants/ui";
import { collectIngredientUnit } from "@/modules/ingredient/ingredient.util";
import { ChevronDownIcon, MagnifyingGlassIcon, TrashIcon } from "@heroicons/react/24/outline";
import { InputQuantity } from "@/shared/components/input";
import { collectIngredient, collectUseRecipeOptions } from "../recipeItem.util";
import { EditModal } from "./EditModal";
import { IngredientMultipleSelect } from "@/modules/ingredient/components/IngredientMultipleSelect";
import { useAutoResetItem } from "@/shared/hooks/useAutoResetItem";
import { Ingredient } from "@/modules/ingredient";

/* ================== BASE TYPE ================== */
type RecipeBase = {
  tempId: string;
  name: string;
  useRecipe?: boolean;
  recipeItems?: any[];
};

/* ================== GENERIC ================== */
type TType = { options?: RecipeBase[] } | { variants?: RecipeBase[] };

type RecipeListKey<T> = T extends { options: any[] }
  ? "options"
  : T extends { variants: any[] }
    ? "variants"
    : never;

type ListValue<T> = T extends { options: infer U }
  ? U
  : T extends { variants: infer U }
    ? U
    : never;

interface RecipeItemFormListProps<T extends TType> {
  hidden?: boolean;
  listKey: RecipeListKey<T>;
  form: FormInstance<T>;
  listValue?: ListValue<T>;
}

/* ================== COMPONENT ================== */
export function RecipeItemFormList<T extends TType>({
  hidden,
  listKey,
  form,
  listValue,
}: RecipeItemFormListProps<T>) {
  const [activeTab, setActiveTab] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [defaultIngredient, setDefaultIngredient] = useAutoResetItem<Ingredient>();

  const safeList = (listValue || []) as RecipeBase[];

  const useRecipeItems = collectUseRecipeOptions(safeList);

  const items = useRecipeItems.map((opt) => ({
    idx: opt.idx,
    name: opt.name,
    tempId: opt.tempId,
  }));

  useEffect(() => {
    if (hidden) return;
    if (items.length) setActiveTab(`item-${items[0].idx}`);
  }, [hidden, items]);

  /* ================== HANDLE ================== */
  const handleSubmit = (options: { tempId?: string; useRecipe?: boolean }[]) => {
    const updatedList = safeList.map((item) => {
      const matchedOpt = options.find((opt) => opt.tempId === item.tempId);

      if (matchedOpt) {
        return {
          ...item,
          useRecipe: matchedOpt.useRecipe,
          recipeItems: matchedOpt.useRecipe ? item.recipeItems || [] : [],
        };
      }

      return item;
    });

    form.setFieldsValue({ [listKey]: updatedList } as any);
  };

  /* ================== ACTIVE ================== */
  const activeIdx = Number(activeTab.replace("item-", ""));
  const currentItem = safeList[activeIdx];
  const recipeItems = currentItem?.recipeItems || [];

  const isMissingRecipe = (idx: number) => {
    const item = safeList[idx];
    if (!item?.useRecipe) return false;
    return !item.recipeItems || item.recipeItems.length === 0;
  };

  const handleEdit = (e: any) => {
    setOpen(true);
  };

  /* ================== RENDER ================== */
  return (
    <div className={`flex flex-col gap-4 ${hidden ? "hidden" : ""}`}>
      <Tabs
        size="small"
        type="editable-card"
        activeKey={activeTab}
        onChange={(key) => setActiveTab(key)}
        items={items.map((item) => {
          const missing = isMissingRecipe(item.idx);

          return {
            key: `item-${item.idx}`,
            label: (
              <span className="flex items-center gap-1 relative">
                {item.name}
                {missing && (
                  <span className="absolute -top-1 -right-2 text-red-500 font-bold">!</span>
                )}
              </span>
            ),
            closable: false,
          };
        })}
        onEdit={handleEdit}
      />

      {items.length > 0 ? (
        <Form.List name={[listKey, activeIdx, "recipeItems"]}>
          {(fields, { add, remove }) => (
            <div className="flex flex-col w-full gap-4">
              <div className="flex items-center justify-between">
                <Title content="Danh sách nguyên liệu" />

                <div className="w-96">
                  <IngredientMultipleSelect
                    defaultData={defaultIngredient ? [defaultIngredient] : undefined}
                    value={defaultIngredient ? [defaultIngredient.id] : undefined}
                    onChangeData={(values) => {
                      const data = values?.[0];
                      setDefaultIngredient(data);
                      if (!data) return;

                      add({
                        ingredientId: data.id,
                        ingredient: data,
                        unitId: data.baseUnitId,
                        unit: data.baseUnit,
                      });
                    }}
                    hideOptions={collectIngredient(recipeItems)}
                    prefix={<MagnifyingGlassIcon className="w-6 h-6 text-secondary" />}
                    suffixIcon={false}
                    placeholder="Tìm kiếm và chọn nguyên liệu để thêm"
                  />
                </div>
              </div>

              <table>
                <colgroup>
                  <col className="w-[calc(66.67%-128px)]" />
                  <col className="w-1/3" />
                  <col className="w-20" />
                  <col className="w-12" />
                </colgroup>

                <tbody>
                  {fields.map(({ key, name, ...restField }) => {
                    const ingredient = recipeItems?.[name]?.ingredient;
                    const unit = recipeItems?.[name]?.unit;

                    const units = collectIngredientUnit(ingredient);

                    if (unit && !units.find((u) => u.id === unit.id)) {
                      units.push(unit);
                    }

                    return (
                      <tr key={key}>
                        <td>{ingredient?.name || ""}</td>

                        <td>
                          <Form.Item
                            {...restField}
                            name={[name, "quantity"]}
                            noStyle
                            rules={[
                              { required: true, message: "Vui lòng nhập số lượng" },
                              { type: "number", min: 0.0000001 },
                            ]}
                          >
                            <InputQuantity placeholder="Nhập số lượng" />
                          </Form.Item>
                        </td>

                        <td>
                          <Form.Item
                            {...restField}
                            name={[name, "unitId"]}
                            noStyle
                            rules={[{ required: true, message: "Vui lòng chọn đơn vị tính" }]}
                          >
                            <Select
                              className={`${CLASSNAME.inputHeight} w-full`}
                              options={units.map((u) => ({
                                value: u.id,
                                label: u.name,
                              }))}
                              suffixIcon={<ChevronDownIcon className="h-3.5" />}
                            />
                          </Form.Item>
                        </td>

                        <td>
                          <button
                            type="button"
                            onClick={() => remove(name)}
                            className="text-red-400 hover:text-red-500 w-full flex justify-center"
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {fields.length === 0 && (
                    <tr>
                      <td colSpan={4}>
                        <div className="w-full h-36 flex items-center justify-center">
                          <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Chưa có dữ liệu liên kết kho"
                          />
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Form.List>
      ) : (
        <div className="w-full h-36 flex items-center justify-center">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Chưa có lựa chọn nào được kiên kết kho"
          />
        </div>
      )}

      <EditModal
        open={open}
        onClose={() => setOpen(false)}
        options={safeList
          .filter((opt) => !!opt?.name)
          .map((opt) => ({
            tempId: opt.tempId,
            name: opt.name,
            useRecipe: opt.useRecipe,
          }))}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
