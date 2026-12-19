import { Checkbox, Form, Input } from "antd";
import React from "react";
import { PartialProps } from ".";
import Label from "@/shared/components/display/Label";
import { CLASSNAME } from "@/shared/constants/ui";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { InputMoney } from "@/shared/components/input";
import Title from "@/shared/components/display/Title";
import { generateVariantCode } from "../../item.util";
import { ReactSortable } from "react-sortablejs";

export const VariantInfo: React.FC<PartialProps> = ({ form, id }) => {
  const name = Form.useWatch("name", form);
  const variants = Form.useWatch("variants", form) || [];

  return (
    <div className="w-full flex flex-col gap-2">
      <Title content="Thông tin giá" />

      <Form.List name="variants">
        {(fields, { add, remove }) => (
          <div className="w-full overflow-x-auto">
            <ReactSortable
              list={variants.map((v, i) => ({
                ...v,
                id: v.id || i,
              }))}
              setList={(newState) => {
                form.setFieldsValue({
                  variants: newState.map((item) => {
                    const { id, ...rest } = item;
                    return rest;
                  }),
                });
              }}
              animation={200}
              handle=".drag-handle"
            >
              {fields.map((field, index) => {
                const variant = variants[index];

                return (
                  <table className="w-full border-separate border-spacing-0">
                    <colgroup>
                      <col className="w-6" />
                      <col className="w-20" />
                      <col />
                      <col className="w-60" />
                      <col className="w-60" />
                      <col className="w-6" />
                    </colgroup>

                    <tbody key={field.key}>
                      <tr>
                        {/* DRAG HANDLE */}
                        <td className="cursor-move drag-handle text-center">☰</td>

                        {/* CODE */}
                        <td>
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
                            <Input
                              className={CLASSNAME.inputHeight}
                              placeholder="Nhập mã mặt hàng"
                            />
                          </Form.Item>
                        </td>

                        {/* NAME */}
                        <td>
                          <Form.Item
                            name={[field.name, "name"]}
                            label={<Label title="Tên giá" required />}
                          >
                            <Input className={CLASSNAME.inputHeight} />
                          </Form.Item>
                        </td>

                        {/* PRICE */}
                        <td>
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

                            <Form.Item
                              name={[field.name, "price"]}
                              label={<Label title="Giá bán" />}
                            >
                              <InputMoney notRightAlign />
                            </Form.Item>
                          </div>
                        </td>

                        {/* COST */}
                        <td>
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

                            <Form.Item
                              name={[field.name, "cost"]}
                              label={<Label title="Giá vốn" />}
                            >
                              <InputMoney notRightAlign disabled={variant?.useRecipe} />
                            </Form.Item>
                          </div>
                        </td>

                        {/* REMOVE */}
                        <td className="text-center">
                          <button
                            type="button"
                            className="text-red-500"
                            onClick={() => remove(field.name)}
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                );
              })}
            </ReactSortable>
            <button
              type="button"
              className="flex gap-2 pl-2 items-center text-blue-400 hover:text-blue-600"
              onClick={() =>
                add({
                  id: crypto.randomUUID(),
                  name: `Giá ${fields.length + 1}`,
                  code: generateVariantCode(name, `Giá ${fields.length + 1}`),
                })
              }
            >
              <PlusIcon className="h-4" />
              <span>Thêm giá</span>
            </button>
          </div>
        )}
      </Form.List>
    </div>
  );
};
