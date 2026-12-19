import { Checkbox, Modal, Button } from "antd";
import { useState } from "react";
import Title from "@/shared/components/display/Title";

interface OptionItem {
  tempId?: string;
  name: string;
  useRecipe?: boolean;
}

interface EditModalProps {
  open: boolean;
  onClose: () => void;
  options?: OptionItem[];

  /** 🔥 thêm cái này */
  onSubmit?: (value: OptionItem[]) => void;
}

export const EditModal: React.FC<EditModalProps> = ({ open, onClose, options, onSubmit }) => {
  const [settingValue, setSettingValue] = useState<OptionItem[]>([]);

  const handleCheckboxChange = (checked: boolean, tempId?: string) => {
    if (!tempId) return;

    setSettingValue((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, useRecipe: checked } : { ...item })),
    );
  };

  const handleSubmit = () => {
    onSubmit?.([...settingValue]);
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="Cấu hình liên kết kho"
      maskClosable={false}
      centered
      width={"420px"}
      destroyOnClose
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Hủy</Button>
          <Button type="primary" onClick={handleSubmit}>
            Lưu
          </Button>
        </div>
      }
      afterOpenChange={(open) => {
        if (!open) {
          setSettingValue([]);
          return;
        }

        setSettingValue((options || []).map((item) => ({ ...item })));
      }}
    >
      <div className="flex flex-col">
        <Title content="Danh sách lựa chọn" />

        <div className="flex flex-col">
          {settingValue.map((item) => {
            const name = item.name || "";
            const tempId = item.tempId;
            return (
              <div
                key={tempId || name}
                className="
                  flex grow w-96 items-center bg-[#f5f5f5] dark:bg-[#333333]
                  p-1.5 my-1.5 rounded
                "
              >
                <span className="font-medium grow pl-2 truncate">{name}</span>

                <Checkbox
                  checked={!!item.useRecipe}
                  onChange={(e) => handleCheckboxChange(e.target.checked, tempId)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};
