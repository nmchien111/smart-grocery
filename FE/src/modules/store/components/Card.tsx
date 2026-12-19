import ActionButtons from "@/shared/components/button/ActionButtons";
import { Store } from "../store.model";
import StoreImage from "@/shared/components/image/StoreImage";
import { getMainImage } from "@/shared/utils/file.util";
import { getFullAddress } from "@/shared/utils/common.util";
import { Card } from "antd";
import DropdownAction from "@/shared/components/dropdown/ActionMenu";
import { EnvelopeIcon, PhoneIcon, UserIcon } from "@heroicons/react/24/outline";
import { Icon } from "@iconify/react";

interface StoreCardProps {
  item: Store;
  className?: string;
  style?: React.CSSProperties;

  selected?: boolean;

  onClick?: (item: Store, event?: React.MouseEvent) => void;

  onEdit?: (item: Store) => void;
  onDelete?: (item: Store) => void;
}

export const StoreCardBase: React.FC<StoreCardProps> = ({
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

          {/* IMAGE */}
          <div className="flex items-center justify-center w-full">
            <StoreImage shape="circle" image={getMainImage(item.image)} size={96} />
          </div>

          {/* NAME */}
          <h3 className="mt-3 font-semibold text-center line-clamp-1 text-gray-900 dark:text-gray-100">
            {item.name}
          </h3>

          {/* ADDRESS */}
          <p className="text-sm text-center line-clamp-2 px-6 text-gray-500 dark:text-gray-400">
            {getFullAddress(item.address)}
          </p>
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
            Cửa hàng
          </span>
        </div>

        <div className="flex items-center gap-2">
          <PhoneIcon className="h-4 w-4" />
          <button
            className="
            truncate border-slate-200 border bg-panel
            px-3 rounded-lg text-blue-500"
            onClick={item.phone ? () => (window.location.href = `tel:${item.phone}`) : undefined}
          >
            {item.phone}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <EnvelopeIcon className="h-4 w-4" />
          <button
            className="
            truncate border-slate-200 border bg-panel
            px-3 pb-[2px] rounded-lg text-blue-500"
            onClick={item.email ? () => (window.location.href = `mailto:${item.email}`) : undefined}
          >
            {item.email || "--"}
          </button>
        </div>
        <div className="flex items-center gap-3 font-light">
          <div className="flex items-center gap-2" title="Nhân viên">
            <UserIcon className="h-4 w-4" />
            <span className="truncate pb-px">{item.employeeCount}</span>
          </div>
          <div className="flex items-center gap-2 border-l pl-2" title="Khu vực">
            <Icon icon="material-symbols:grid-view-outline" width="16" height="16" />
            <span className="truncate pb-px">{item.areaCount}</span>
          </div>
          <div className="flex items-center gap-2 border-l pl-2" title="Bàn">
            <Icon icon="material-symbols:table-bar-outline" width="16" height="16" />
            <span className="truncate pb-px">{item.tableCount}</span>
          </div>
        </div>
      </div>
    </Card>
  );
};

interface StoreCardProps {
  item: Store;
  className?: string;
  style?: React.CSSProperties;

  selected?: boolean;

  onClick?: (item: Store, event?: React.MouseEvent) => void;

  onEdit?: (item: Store) => void;
  onDelete?: (item: Store) => void;
}

export const StoreCardLite: React.FC<StoreCardProps> = ({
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
        <StoreImage shape="circle" image={getMainImage(item.image)} size={32} />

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

          <span className="text-xs text-gray-500 line-clamp-1">{getFullAddress(item.address)}</span>
        </div>
      </div>

      {/* RIGHT */}
      <div className="flex flex-col items-end justify-between">
        <div className={`text-xs font-medium ${item.isActive ? "text-green-600" : "text-red-500"}`}>
          {item.isActive ? "Đang hoạt động" : "Ngừng hoạt động"}
        </div>

        <div className="text-xs text-gray-500 text-right">
          {item.employeeCount} NV
          <br />
          {item.areaCount} KV • {item.tableCount} bàn
        </div>
      </div>

      <ActionButtons
        onEdit={onEdit ? () => onEdit(item) : undefined}
        onDelete={onDelete ? () => onDelete(item) : undefined}
      />
    </div>
  );
};
