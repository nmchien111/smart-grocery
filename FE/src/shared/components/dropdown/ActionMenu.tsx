import React from "react";
import { Dropdown, Button } from "antd";
import {
  CheckIcon,
  DocumentDuplicateIcon,
  EllipsisHorizontalIcon,
  EllipsisVerticalIcon,
  PencilSquareIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Icon } from "@iconify/react";

interface DropdownActionProps {
  onCopy?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onSetDefault?: () => void;
  onViewDetails?: () => void;
  onCancel?: () => void;
  onRestore?: () => void;
  onExportFile?: () => void;
  layout?: "vertical" | "horizontal";
  isSelected?: boolean;
}

const DropdownAction: React.FC<DropdownActionProps> = ({
  onCopy,
  onEdit,
  onDelete,
  onSetDefault,
  onViewDetails,
  onCancel,
  onRestore,
  onExportFile,
  layout = "vertical",
  isSelected = false,
}) => {
  const items = [
    onCopy && {
      label: "Sao chép",
      key: "0",
      icon: <DocumentDuplicateIcon className="w-7 h-7 text-white bg-yellow-500 rounded-md p-1" />,
      onClick: onCopy, // Assign the onCopy function
    },
    onEdit && {
      label: "Chỉnh sửa",
      key: "1",
      icon: <PencilSquareIcon className="w-7 h-7 text-white bg-blue-500 rounded-md p-1" />,
      onClick: onEdit, // Assign the onEdit function
    },
    onCancel && {
      label: "Hủy",
      key: "5",
      icon: <XMarkIcon className="w-7 h-7 text-white bg-red-500 rounded-md p-1" />,
      onClick: onCancel, // Assign the onCancel function
    },
    onRestore && {
      label: "Khôi phục",
      key: "6",
      icon: <CheckIcon className="w-7 h-7 text-white bg-green-500 rounded-md p-1" />,
      onClick: onRestore, // Assign the onRestore function
    },
    onDelete && {
      label: "Xóa",
      key: "2",
      icon: <TrashIcon className="w-7 h-7 text-white bg-red-500 rounded-md p-1" />,
      onClick: onDelete, // Assign the onDelete function
    },
    onSetDefault && {
      label: "Đặt làm mặc định",
      key: "3",
      icon: <CheckIcon className="w-7 h-7 text-white bg-yellow-500 rounded-md p-1" />,
      onClick: onSetDefault, // Assign the onSetDefault function
    },
    onViewDetails && {
      label: "Xem chi tiết",
      key: "4",
      icon: <DocumentDuplicateIcon className="w-7 h-7 text-white bg-green-500 rounded-md p-1" />,
      onClick: onViewDetails, // Assign the onViewDetails function
    },
    onExportFile && {
      label: "Xuất file",
      key: "7",
      icon: <Icon icon="uiw:file-pdf" className="w-7 h-7 text-white bg-green-500 rounded-md p-1" />,
      onClick: onExportFile, // Assign the onExportFile function
    },
  ].filter((item) => item !== undefined);

  if (items.length === 0) return null;

  return (
    <Dropdown
      menu={{
        items: items.map((item) => ({
          ...item,
          onClick: item.onClick, // Ensure the onClick is assigned
        })),
      }}
      placement="bottomRight"
      arrow
      trigger={["hover"]}
    >
      <Button className="border-0 bg-transparent shadow-none">
        {layout === "vertical" ? (
          <EllipsisVerticalIcon className={isSelected ? "w-5 h-5 text-white" : "w-5 h-5"} />
        ) : (
          <EllipsisHorizontalIcon className={isSelected ? "w-5 h-5 text-white" : "w-5 h-5"} />
        )}
      </Button>
    </Dropdown>
  );
};

export default DropdownAction;
