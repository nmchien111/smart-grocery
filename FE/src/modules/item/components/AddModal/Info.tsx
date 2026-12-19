import { Checkbox, Col, Form, Input, Row } from "antd";
import { PartialProps } from ".";
import Title from "@/shared/components/display/Title";
import Label from "@/shared/components/display/Label";
import { AttributeManagerSelect } from "@/modules/attribute";
import { AttributeTypeEnum, FileCategoryEnum, FileEntityEnum } from "@/shared/constants/enum";
import ImageUploadBox from "@/shared/components/upload/ImageUploadBox";
import { CLASSNAME } from "@/shared/constants/ui";
import { InputMoney } from "@/shared/components/input";
import { PlusIcon } from "@heroicons/react/24/outline";
import { generateCodeByName, generateVariantCode } from "../../item.util";

export const Info: React.FC<PartialProps> = ({ form, id }) => {
  const name = Form.useWatch("name", form);
  const variants = Form.useWatch("variants", form) || [];
  const isMultipleVariant = variants.length > 1;

  const handleAfterAddVariant = () => {
    // Nếu variant 0 chưa có mã thì tự động generate code dựa trên tên
    const firstVariant = variants[0];
    if (firstVariant) {
      form.setFieldValue(["variants", 0, "name"], "Giá thường");

      if (!firstVariant.code) {
        form.setFieldValue(["variants", 0, "code"], generateCodeByName(name));
      }
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Title content="Thông tin mặt hàng" />

      <Row gutter={[48, 0]}>
        {/* NAME */}
        <Col span={24}>
          <Form.Item
            name="name"
            label={<Label title="Tên mặt hàng" required />}
            rules={[{ required: true, message: "Vui lòng nhập tên mặt hàng" }]}
          >
            <Input className={CLASSNAME.inputHeight} placeholder="Nhập tên mặt hàng" />
          </Form.Item>
        </Col>

        {/* CATEGORY */}
        <Col span={12}>
          <Form.Item
            name="categoryId"
            label={<Label title="Danh mục" required />}
            rules={[{ required: true, message: "Vui lòng chọn danh mục" }]}
          >
            <AttributeManagerSelect type={AttributeTypeEnum.PRODUCT_CATEGORY} />
          </Form.Item>
        </Col>

        {/* UNIT */}
        <Col span={12}>
          <Form.Item
            name="unitId"
            label={<Label title="Đơn vị tính" required />}
            rules={[{ required: true, message: "Vui lòng chọn đơn vị tính" }]}
          >
            <AttributeManagerSelect type={AttributeTypeEnum.UNIT} />
          </Form.Item>
        </Col>

        {/* VARIANTS */}
        {!isMultipleVariant && (
          <Form.List name="variants">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field, index) => (
                  <>
                    <Col span={12}>
                      <Form.Item
                        {...field}
                        name={[field.name, "code"]}
                        label={<Label title="Mã mặt hàng" required />}
                        rules={[
                          {
                            required: true,
                            message: "Vui lòng nhập mã mặt hàng",
                          },
                        ]}
                      >
                        <Input className={CLASSNAME.inputHeight} placeholder="Nhập mã mặt hàng" />
                      </Form.Item>
                    </Col>

                    {/* BARCODE */}
                    <Col span={12}>
                      <Form.Item name={[field.name, "barcode"]} label={<Label title="Mã vạch" />}>
                        <Input className={CLASSNAME.inputHeight} />
                      </Form.Item>
                    </Col>

                    {/* PRICE */}
                    <Col span={12}>
                      <div className="flex flex-col relative">
                        <div className="absolute right-0">
                          <Form.Item
                            name={[field.name, "defaultSelected"]}
                            valuePropName="checked"
                            noStyle
                          >
                            <Checkbox>Nhập giá khi bán</Checkbox>
                          </Form.Item>
                        </div>

                        <Form.Item name={[field.name, "price"]} label={<Label title="Giá bán" />}>
                          <InputMoney notRightAlign />
                        </Form.Item>

                        <div className="absolute bottom-0 right-0">
                          <button
                            type="button"
                            className="flex gap-2 items-center text-blue-400 hover:text-blue-600"
                            onClick={() => {
                              add({
                                name: `Giá ${fields.length + 1}`,
                                code: generateVariantCode(name, `Giá ${fields.length + 1}`),
                              });
                              handleAfterAddVariant();
                            }}
                          >
                            <PlusIcon className="h-4" />
                            <span>Thêm giá</span>
                          </button>
                        </div>
                      </div>
                    </Col>

                    {/* COST */}
                    <Col span={12}>
                      <div className="flex flex-col relative">
                        <div className="absolute right-0">
                          <Form.Item
                            name={[field.name, "useRecipe"]}
                            valuePropName="checked"
                            noStyle
                          >
                            <Checkbox>Liên kết kho</Checkbox>
                          </Form.Item>
                        </div>

                        <Form.Item name={[field.name, "cost"]} label={<Label title="Giá vốn" />}>
                          <InputMoney notRightAlign disabled={variants?.[0]?.useRecipe} />
                        </Form.Item>
                      </div>
                    </Col>
                  </>
                ))}
              </>
            )}
          </Form.List>
        )}

        {/* NOTE */}
        <Col span={24}>
          <Form.Item name="note" label={<Label title="Mô tả mặt hàng" />}>
            <Input.TextArea
              autoSize={{ minRows: 2, maxRows: 6 }}
              count={{ max: 500, show: true }}
            />
          </Form.Item>
        </Col>

        {/* IMAGE */}
        <Col span={24}>
          <div className="flex flex-col">
            <Label title="Hình ảnh" width={100} />
            <ImageUploadBox
              entity={FileEntityEnum.ITEM}
              oId={id}
              maxCount={12}
              category={FileCategoryEnum.IMAGE}
              hasSetMain
            />
          </div>
        </Col>
      </Row>
    </div>
  );
};
