import { Descriptions, Image, Modal, Tag } from "antd";
import { buildFileUrl } from "@/shared/utils/url.util";
import { getSteps, type Recipe } from "../recipe.model";

interface RecipeDetailModalProps {
  data?: Recipe;
  open: boolean;
  onClose: () => void;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({ data, open, onClose }) => {
  if (!data) return null;

  return (
    <Modal
      title="Chi tiết công thức"
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      width={640}
      style={{ maxWidth: "calc(100vw - 32px)" }}
      styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      destroyOnClose
    >
      <Descriptions bordered column={1} size="small" className="break-words">
        <Descriptions.Item label="Mã công thức">{data.code}</Descriptions.Item>
        <Descriptions.Item label="Tên công thức">{data.name}</Descriptions.Item>
        <Descriptions.Item label="Mô tả">{data.description || "--"}</Descriptions.Item>
        <Descriptions.Item label="Hướng dẫn chế biến">
          {data.instructions ? (
            <ol className="m-0 space-y-1 pl-4">
              {getSteps(data.instructions).map((step, index) => <li key={index}>{step}</li>)}
            </ol>
          ) : "--"}
        </Descriptions.Item>
        <Descriptions.Item label="Thời gian sơ chế">{data.prepTimeMinutes == null ? "--" : `${data.prepTimeMinutes} phút`}</Descriptions.Item>
        <Descriptions.Item label="Thời gian nấu">{data.cookTimeMinutes == null ? "--" : `${data.cookTimeMinutes} phút`}</Descriptions.Item>
        <Descriptions.Item label="Số khẩu phần">{data.servings}</Descriptions.Item>
        <Descriptions.Item label="Ảnh món ăn">
          {data.imageUrl
            ? <Image src={buildFileUrl(data.imageUrl)} alt={data.name} className="max-h-64 rounded-lg object-contain" />
            : "--"}
        </Descriptions.Item>
        <Descriptions.Item label="Phổ biến">{data.isPopular ? <Tag color="green">Có</Tag> : <Tag>Không</Tag>}</Descriptions.Item>
        <Descriptions.Item label="Nguyên liệu">
          {data.ingredients === undefined ? "Chưa có dữ liệu" : data.ingredients.length === 0 ? "--" : (
            <ul className="m-0 list-none space-y-1 p-0">
              {data.ingredients.map((item, index) => (
                <li key={item.id ?? index}>
                  {item.ingredient?.name || item.ingredientId}: {item.quantity}{" "}
                  {item.unit?.name || "Chưa xác định đơn vị"}
                  {item.isOptional && <Tag className="ml-2">Tùy chọn</Tag>}
                </li>
              ))}
            </ul>
          )}
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  );
};
