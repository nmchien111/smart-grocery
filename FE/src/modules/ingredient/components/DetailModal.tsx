import { Descriptions, Modal, Tag } from "antd";
import { Ingredient } from "../ingredient.model";
import { formatNumber } from "@/shared/utils/number.util";

interface IngredientDetailModalProps {
  data?: Ingredient;
  open: boolean;
  onClose: () => void;
}

export const IngredientDetailModal: React.FC<IngredientDetailModalProps> = ({
  data,
  open,
  onClose,
}) => {
  if (!data) return null;

  return (
    <Modal
      title="Chi tiết nguyên liệu"
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={640}
      destroyOnClose
    >
      <Descriptions bordered column={1}>
        <Descriptions.Item label="Tên nguyên liệu">{data.name}</Descriptions.Item>
        <Descriptions.Item label="Đơn vị cơ sở">{data.baseUnit?.name || "--"}</Descriptions.Item>
        <Descriptions.Item label="Danh mục">{data.category?.name || "--"}</Descriptions.Item>
        <Descriptions.Item label="Hạn dùng tham khảo">
          {data.defaultShelfLifeDays != null ? `${data.defaultShelfLifeDays} ngày` : "--"}
        </Descriptions.Item>
        <Descriptions.Item label="Trạng thái xác minh">
          {data.isVerified ? <Tag color="green">Đã xác minh</Tag> : <Tag>Chưa xác minh</Tag>}
        </Descriptions.Item>
        <Descriptions.Item label="Hướng dẫn bảo quản">{data.storageTip || "--"}</Descriptions.Item>
        <Descriptions.Item label="Quy đổi đơn vị">
          {data.units?.length ? (
            <ul className="m-0 list-none space-y-1 p-0">
              {data.units.map((unit) => (
                <li key={unit.id || unit.unitId}>
                  1 {unit.unit?.name || "--"} = {formatNumber(unit.conversionRate, 6, ".", ",")}{" "}
                  {data.baseUnit?.name || "--"}
                </li>
              ))}
            </ul>
          ) : (
            "--"
          )}
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  );
};
