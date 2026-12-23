import ActionButtons from "@/shared/components/button/ActionButtons";
import { ShoppingList } from "../shoppingList.model";
import { getMainImage } from "@/shared/utils/file.util";
import { getFullAddress } from "@/shared/utils/common.util";
import { Card } from "antd";
import DropdownAction from "@/shared/components/dropdown/ActionMenu";
import { EnvelopeIcon, PhoneIcon, UserIcon } from "@heroicons/react/24/outline";
import { Icon } from "@iconify/react";

interface ShoppingListCardProps {
  item: ShoppingList;
  className?: string;
  style?: React.CSSProperties;

  selected?: boolean;

  onClick?: (item: ShoppingList, event?: React.MouseEvent) => void;

  onEdit?: (item: ShoppingList) => void;
  onDelete?: (item: ShoppingList) => void;
}

export const ShoppingListCardBase: React.FC<ShoppingListCardProps> = ({
  item,
  className = "",
  style,
  selected,
  onClick,
  onEdit,
  onDelete,
}) => {
  return (
    <Card
      onClick={() => onClick?.(item)}
      className={`
        rounded-xl border-b-primary/70 border-b-4 cursor-pointer
        shadow-md hover:shadow-lg transition-all ease-in-out
        bg-white dark:bg-gray-900
        ${className}
      `}
      style={style}
      cover={
        <div className="flex flex-col relative items-center pt-4 w-full">
          {/* STATUS */}
          <div className="absolute top-4 left-3">
            <div
              className={`
                flex items-center gap-2 px-2 py-1 rounded-xl
                ${
                  item.isActive
                    ? "bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary"
                    : "bg-red-100 text-red-500 dark:bg-red-900/40 dark:text-red-400"
                }
              `}
            >
              <div
                className={`
                  h-2 w-2 rounded-full
                  ${item.isActive ? "bg-primary" : "bg-red-500"}
                `}
              />
              {item.isActive ? "Active" : "Inactive"}
            </div>
          </div>

          {/* ACTION */}
          <div className="absolute top-2 right-2">
            <DropdownAction
              layout="horizontal"
              onEdit={onEdit ? () => onEdit(item) : undefined}
              onDelete={onDelete ? () => onDelete(item) : undefined}
            />
          </div>

          {/* NAME */}
          <h3 className="mt-3 font-semibold text-center line-clamp-1 text-gray-900 dark:text-gray-100">
            {item.name}
          </h3>
        </div>
      }
    >
      {/* BODY */}
      <div
        className="
          space-y-3 text-sm px-3 py-2 rounded-md
          bg-slate-50 border border-slate-200
          dark:bg-gray-800 dark:border-gray-700
        "
      >
        {/* CODE */}
        <div className="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200">
          <span className="font-mono">{item.code}</span>
          <span className="font-light pl-2 border-l border-slate-400 dark:border-gray-600">
            Nguyên liệu
          </span>
        </div>
      </div>
    </Card>
  );
};

interface ShoppingListCardProps {
  item: ShoppingList;
  className?: string;
  style?: React.CSSProperties;

  selected?: boolean;

  onClick?: (item: ShoppingList, event?: React.MouseEvent) => void;

  onEdit?: (item: ShoppingList) => void;
  onDelete?: (item: ShoppingList) => void;
}

export const ShoppingListCardLite: React.FC<ShoppingListCardProps> = ({
  item,
  className = "",
  style,
  selected,
  onClick,
  onEdit,
  onDelete,
}) => {
  return (
    <div
      onClick={() => onClick?.(item)}
      className={`
        flex justify-between gap-2 w-full px-3 py-2 rounded-lg border cursor-pointer text-sm min-h-16
        transition-all duration-300 hover:shadow-md group relative
        ${className}
        ${
          selected ? "bg-blue-50 border-blue-200" : "bg-white border-gray-200 hover:border-blue-200"
        }
      `}
      style={style}
    >
      {/* LEFT */}
      <div className="flex items-center gap-4">
        <div className="flex flex-col">
          <span className="bg-primary/20 w-fit px-2 py-px text-primary rounded-md">
            {item.code}
          </span>

          <span
            className="font-medium text-gray-900 group-hover:text-blue-600 line-clamp-1"
            title={item.name}
          >
            {item.name}
          </span>
        </div>
      </div>

      {/* RIGHT */}
      <div className="flex flex-col items-end justify-between">
        <div className={`text-xs font-medium ${item.isActive ? "text-green-600" : "text-red-500"}`}>
          {item.isActive ? "Đang hoạt động" : "Ngừng hoạt động"}
        </div>
      </div>

      <ActionButtons
        onEdit={onEdit ? () => onEdit(item) : undefined}
        onDelete={onDelete ? () => onDelete(item) : undefined}
      />
    </div>
  );
};
