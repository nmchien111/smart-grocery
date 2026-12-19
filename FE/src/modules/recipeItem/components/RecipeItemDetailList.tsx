import Title from "@/shared/components/display/Title";
import { App, Empty, Form, FormInstance, FormProps, Select, Tabs } from "antd";
import { useEffect, useState } from "react";
import { CLASSNAME } from "@/shared/constants/ui";
import { collectIngredientUnit } from "@/modules/ingredient/ingredient.util";
import {
  CheckIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { InputQuantity } from "@/shared/components/input";
import { collectIngredient, collectUseRecipeOptions } from "../recipeItem.util";
import { IngredientMultipleSelect } from "@/modules/ingredient/components/IngredientMultipleSelect";
import { useAutoResetItem } from "@/shared/hooks/useAutoResetItem";
import { Ingredient } from "@/modules/ingredient";
import { RecipeItem } from "../recipeItem.model";
import { Entity } from "@/shared/base/entity";
import { usePageState } from "@/shared/hooks/usePageState";
import { sortData } from "@/shared/utils/common.util";
import { useRecipeItemStore } from "../recipeItem.store";
import EditableInfoCol from "@/shared/components/display/EditableInfoCol";
import { formatQuantity } from "@/shared/utils/number.util";
import DropdownAction from "@/shared/components/dropdown/ActionMenu";
import SubmitButton from "@/shared/components/button/SubmitButton";

type DataType = Entity & {
  name: string;
  useRecipe: boolean;
  recipeItems: RecipeItem[];
  [key: string]: any;
};

interface RecipeItemDetailListProps {
  editable?: boolean;
  hidden?: boolean;
  data?: DataType[];
  listKey: "options";
  onReload?: () => void;
}

export const RecipeItemDetailList: React.FC<RecipeItemDetailListProps> = ({
  editable = false,
  hidden,
  data,
  listKey,
  onReload,
}) => {
  const [activeTab, setActiveTab] = useState<string>("");
  const [defaultIngredient, setDefaultIngredient] = useAutoResetItem<Ingredient>();

  const [form] = Form.useForm<RecipeItem>();
  const ingredient = Form.useWatch("ingredient", form);
  const unit = Form.useWatch("unit", form);
  const recipeItem = Form.useWatch([], form);

  const { modal, message } = App.useApp();
  const {
    open,
    setOpen,
    rowData,
    setRowData,

    pageAction,
  } = usePageState<RecipeItem>();

  const isAdding = !rowData && open;
  const isUpdating = !!rowData && open;

  const { creating, updating, create, update, remove } = useRecipeItemStore(
    { isLocked: true },
    () => {
      pageAction.handleClose(false);
      onReload?.();
    },
  );

  const useRecipeItems = collectUseRecipeOptions(data);

  const items = useRecipeItems.map((opt) => ({
    idx: opt.idx,
    name: opt.name,
    tempId: opt.tempId,
  }));

  useEffect(() => {
    if (hidden) return;

    if (items.length) setActiveTab(`item-${items[0].idx}`);
  }, [hidden]);

  const sourceData = data?.[Number(activeTab.replace("item-", ""))];
  const listRecipeItems = sourceData?.recipeItems || [];
  const sortedOptions = sortData(listRecipeItems);

  const isMissingRecipe = (idx: number) => {
    const option = data?.[idx];
    if (!option?.useRecipe) return false;

    return !option.recipeItems || option.recipeItems.length === 0;
  };

  const handleOpenAdd = editable
    ? (defaultData: Partial<RecipeItem>) => {
        form.setFieldsValue(defaultData);
        setRowData(undefined);
        setOpen(true);
      }
    : undefined;

  const handleOpenUpdate = editable
    ? (item: RecipeItem) => {
        form.setFieldsValue(item);
        setRowData(item);
        setOpen(true);
      }
    : undefined;

  const handleDelete = editable
    ? (item: RecipeItem) => {
        modal.confirm({
          title: "Xác nhận xóa",
          content: `Bạn có chắc chắn muốn xóa nguyên liệu "${item.ingredient.name}" khỏi danh sách?`,
          okText: "Xóa",
          okType: "danger",
          cancelText: "Hủy",
          onOk: async () => {
            remove?.(item.id);
          },
        });
      }
    : undefined;

  const onFinish: FormProps<RecipeItem>["onFinish"] = async (values) => {
    try {
      if (isAdding) {
        data?.[Number(activeTab.replace("item-", ""))];
        create?.({
          ...values,
          variantId: listKey === "options" ? undefined : sourceData?.id,
          modifierOptionId: listKey === "options" ? sourceData?.id : undefined,
        });
      } else {
        update?.({
          ...values,
          id: rowData?.id,
        });
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      message.error("Đã xảy ra lỗi. Vui lòng thử lại.");
    }
  };

  return (
    <div className={`flex flex-col gap-4 ${hidden ? "hidden" : ""}`}>
      <Tabs
        size="small"
        type="card"
        activeKey={activeTab}
        onChange={(key) => {
          setActiveTab(key);
          pageAction.handleClose();
          form.resetFields();
        }}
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
      />
      {items.length > 0 ? (
        <Form
          layout="vertical"
          form={form}
          onFinish={onFinish}
          className="flex flex-col w-full gap-4"
        >
          <Form.Item name="ingredient" hidden />
          <Form.Item name="ingredientId" hidden />
          <Form.Item name="unit" hidden />
          <div className="flex items-center justify-between">
            <Title content="Danh sách nguyên liệu" />
            {handleOpenAdd && (
              <div className="w-96">
                <IngredientMultipleSelect
                  defaultData={defaultIngredient ? [defaultIngredient] : undefined}
                  value={defaultIngredient ? [defaultIngredient.id] : undefined}
                  onChangeData={(values) => {
                    const data = values && values.length > 0 ? values[0] : undefined;
                    setDefaultIngredient(data);
                    if (!data) return;
                    handleOpenAdd?.({
                      ingredientId: data.id,
                      ingredient: data,
                      unitId: data.baseUnitId,
                      unit: data.baseUnit,
                    });
                  }}
                  disabled={isAdding || isUpdating}
                  hideOptions={collectIngredient(listRecipeItems)}
                  prefix={<MagnifyingGlassIcon className="w-6 h-6 text-secondary" />}
                  suffixIcon={false}
                  placeholder="Tìm kiếm và chọn nguyên liệu để thêm"
                />
              </div>
            )}
          </div>
          <table>
            <colgroup>
              <col className="w-[calc(66.67%-92px)]" />
              <col className="w-1/3" />
              <col className="w-20" />
              {editable && <col style={{ width: 72 }} />}
            </colgroup>
            <tbody>
              {sortedOptions.map((item) => {
                const isUpdatingRow = isUpdating && rowData?.id === item.id;
                const rowIngredient = item.ingredient;
                const rowUnit = isUpdatingRow ? unit : item.unit;
                const ingreDientUnits = collectIngredientUnit(rowIngredient);
                if (rowUnit && !ingreDientUnits.find((u) => u.id === rowUnit.id)) {
                  ingreDientUnits.push(rowUnit);
                }
                return (
                  <tr key={item.id}>
                    <td>{item.ingredient?.name || ""}</td>
                    <td>
                      {isUpdatingRow ? (
                        <Form.Item
                          name="quantity"
                          noStyle
                          rules={[
                            {
                              required: true,
                              message: "Vui lòng nhập số lượng",
                            },
                            {
                              type: "number",
                              min: 0.0000001,
                            },
                          ]}
                        >
                          <InputQuantity placeholder="Nhập số lượng" />
                        </Form.Item>
                      ) : (
                        <EditableInfoCol<RecipeItem>
                          className="justify-end"
                          value={formatQuantity(item.quantity)}
                        />
                      )}
                    </td>
                    <td>
                      {isUpdatingRow ? (
                        <Form.Item
                          name="unitId"
                          noStyle
                          rules={[
                            {
                              required: true,
                              message: "Vui lòng chọn đơn vị tính",
                            },
                          ]}
                        >
                          <Select
                            className={`${CLASSNAME.inputHeight} w-full`}
                            options={ingreDientUnits.map((u) => ({
                              value: u.id,
                              label: u.name,
                            }))}
                            suffixIcon={<ChevronDownIcon className="h-3.5" />}
                          />
                        </Form.Item>
                      ) : (
                        <EditableInfoCol<RecipeItem> value={item.unit?.name} />
                      )}
                    </td>
                    {editable && (
                      <td className="text-end">
                        {isUpdatingRow ? (
                          <SubmitButton
                            type="default"
                            loading={updating}
                            onCancel={() => {
                              pageAction.handleClose();
                              form.resetFields();
                            }}
                          />
                        ) : (
                          <DropdownAction
                            onEdit={() => handleOpenUpdate?.(item)}
                            onDelete={() => handleDelete?.(item)}
                          />
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}

              {isAdding && (
                <tr key={"adding-row"}>
                  <td>{ingredient?.name || ""}</td>
                  <td>
                    <Form.Item
                      name="quantity"
                      noStyle
                      rules={[
                        {
                          required: true,
                          message: "Vui lòng nhập số lượng",
                        },
                        {
                          type: "number",
                          min: 0.0000001,
                        },
                      ]}
                    >
                      <InputQuantity placeholder="Nhập số lượng" />
                    </Form.Item>
                  </td>
                  <td>
                    <Form.Item
                      name="unitId"
                      noStyle
                      rules={[
                        {
                          required: true,
                          message: "Vui lòng chọn đơn vị tính",
                        },
                      ]}
                    >
                      <Select
                        className={`${CLASSNAME.inputHeight} w-full`}
                        options={collectIngredientUnit(ingredient)?.map((u) => ({
                          value: u.id,
                          label: u.name,
                        }))}
                        suffixIcon={<ChevronDownIcon className="h-3.5" />}
                      />
                    </Form.Item>
                  </td>
                  <td>
                    <SubmitButton
                      type="default"
                      loading={creating}
                      onCancel={() => {
                        pageAction.handleClose();
                        form.resetFields();
                      }}
                    />
                  </td>
                </tr>
              )}

              {listRecipeItems.length === 0 && !isAdding && (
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
        </Form>
      ) : (
        <div className="w-full h-36 flex items-center justify-center">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Chưa có lựa chọn nào được kiên kết kho"
          />
        </div>
      )}
    </div>
  );
};
