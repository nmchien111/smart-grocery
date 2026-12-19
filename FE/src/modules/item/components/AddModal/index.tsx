import React, { useEffect, useState } from "react";
import { Input, Modal, Form, Button, Checkbox, Tabs, FormInstance } from "antd";
import { FormProps } from "antd/lib";
import SubmitButton from "@/shared/components/button/SubmitButton";
import { AddUpdateModalProps } from "@/shared/interfaces/common";
import { Item } from "../../item.model";
import { randomId } from "@/shared/utils/common.util";
import { setFormCode, setFormErrors } from "@/shared/utils/form.util";
import useAppMessage from "@/shared/hooks/useAppMessage";
import { SegmentedToggle } from "@/shared/components/display/SegmentedToggle";
import { RecipeItemFormList } from "@/modules/recipeItem";
import { Info } from "./Info";
import { VariantInfo } from "./VariantInfo";
import { ModifierGroupInfo } from "./ModifierGroupInfo";

type ActiveTab = "info" | "modifier-group" | "recipe-item";

export interface PartialProps {
  form: FormInstance<Item>;
  id: string;
}

export const AddItemModal: React.FC<AddUpdateModalProps<Item>> = ({
  open,
  loading,
  errors,
  onAdd,
  onClose,
}) => {
  const { message } = useAppMessage();
  const [activeTab, setActiveTab] = useState<ActiveTab>("info");
  const [form] = Form.useForm<Item>();
  const id = randomId();
  const variants = Form.useWatch("variants", form);

  // nhiều variant
  const isMultipleVariant = variants && variants.length > 1;

  useEffect(() => {
    if (!errors) return;
    setFormErrors(form, errors);
  }, [errors, form]);

  const validateRecipe = (values: Item) => {
    const variants = values.variants || [];

    for (let i = 0; i < variants.length; i++) {
      const opt = variants[i];

      if (opt.useRecipe && (!opt.recipeItems || opt.recipeItems.length === 0)) {
        return {
          index: i,
          message: "Có lựa chọn đang bật liên kết kho nhưng chưa có dữ liệu",
        };
      }
    }

    return null;
  };

  const onFinish: FormProps<Item>["onFinish"] = async (values: Item) => {
    const error = validateRecipe(values);

    if (error) {
      setActiveTab("recipe-item");

      form.scrollToField(["options", error.index, "recipeItems"]);

      message.error(error.message);
      return;
    }

    const formattedData = {
      ...values,
      id,
      tempId: id,
    };

    onAdd?.(formattedData);
  };

  const handleCancel = () => {
    onClose?.();
    form.resetFields();
  };

  return (
    <Modal
      title="Thêm mặt hàng mới"
      open={open}
      onCancel={handleCancel}
      footer={null}
      maskClosable={false}
      centered
      width={isMultipleVariant ? "fit-content" : ""}
      afterOpenChange={(open) => {
        if (!open) {
          form.resetFields();
          setActiveTab("info");
          return;
        }
        setFormCode({ form, type: "item", field: "code" });
      }}
      className="full-screen-modal"
      destroyOnClose
    >
      <Form
        layout="vertical"
        autoComplete="off"
        className="flex flex-col h-full"
        form={form}
        onFinish={onFinish}
        onFinishFailed={({ errorFields }) => {
          if (!errorFields.length) return;

          const firstError = errorFields[0];
          const namePath = firstError.name;
          const pathStr = namePath.join(".");

          if (pathStr.includes("recipeItems")) {
            setActiveTab("recipe-item");
          } else {
            setActiveTab("info");
          }

          // scroll tới field
          form.scrollToField(namePath);

          message.error("Vui lòng kiểm tra lại thông tin");
        }}
        initialValues={{
          variants: [{}],
        }}
      >
        <div
          className={`
            flex flex-col gap-4 h-[calc(100%-52px)]
            ${isMultipleVariant ? "w-[calc(100vw-88px)]" : "w-[684px]"}
          `}
        >
          <SegmentedToggle<ActiveTab>
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { label: "Thông tin mặt hàng", value: "info" },
              {
                label: "Nhóm lựa chọn",
                value: "modifier-group",
              },
              { label: "Liên kết kho", value: "recipe-item" },
            ]}
          />
          <div className="flex flex-col h-[calc(100%-68px)] w-full overflow-y-auto scrollbar-hide">
            <div className={`flex h-full gap-4 ${activeTab === "info" ? "" : "hidden"}`}>
              <div
                className={`
                  ${isMultipleVariant ? "w-[544px]" : "w-[684px]"} h-full bg-panel border rounded-lg px-6
                  overflow-y-auto scrollbar-hide pb-6 pt-3 transition-all ease-in-out
                `}
              >
                <Info form={form} id={id} />
              </div>

              {isMultipleVariant && (
                <div className="flex-1 h-full bg-panel border rounded-lg px-6 overflow-y-auto scrollbar-hide pb-6 pt-3">
                  <VariantInfo form={form} id={id} />
                </div>
              )}
            </div>

            <div className={`flex h-full gap-4 ${activeTab === "modifier-group" ? "" : "hidden"}`}>
              <ModifierGroupInfo form={form} id={id} />
            </div>

            {/* <RecipeItemFormList
              listKey="options"
              hidden={activeTab === "info"}
              form={form}
              listValue={options || []}
            /> */}
          </div>
        </div>

        <div className="flex w-full justify-center mt-4">
          <SubmitButton loading={loading} onCancel={handleCancel} />
        </div>
      </Form>
    </Modal>
  );
};
