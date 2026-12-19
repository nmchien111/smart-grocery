import React, { useEffect, useState } from "react";
import { Button, Checkbox } from "antd";
import { ReactSortable } from "react-sortablejs";
import type { ColumnsType } from "antd/es/table";

export interface ColumnConfigItem {
  key: string; // Bắt buộc phải có key
  is_hide?: boolean; // Trường ẩn/hiện (tùy chọn)
  can_hide?: boolean;
  title: string;
}

export type ColumnsConfigType<T = any> = (ColumnConfigItem & ColumnsType<T>[number])[];

interface ColumnSelectorProps {
  columns: ColumnsConfigType;
  onConfigColumns: (sortedColumns: any) => void;
  onResetColumns: () => void;
}

export const getTextFromReactNode = (node: React.ReactNode): string => {
  if (!node) return "";

  if (typeof node === "string" || typeof node === "number") {
    return node.toString();
  }

  if (Array.isArray(node)) {
    return node.map(getTextFromReactNode).join("");
  }

  if (React.isValidElement(node)) {
    // ✅ Bắt case component có props.title
    if (node.props?.title) {
      return String(node.props.title);
    }

    // fallback: đọc children
    if (node.props?.children) {
      return getTextFromReactNode(node.props.children);
    }
  }

  return "";
};

const HandleColumnSelector: React.FC<ColumnSelectorProps> = ({
  columns,
  onConfigColumns,
  onResetColumns,
}) => {
  const [isChanged, setIsChanged] = useState<boolean>(false);
  const [sortedColumns, setSortedColumns] = useState<ColumnsConfigType>(columns);

  // Handle changes in the column selection
  const handleCheckboxChange = (checked: boolean, value: string) => {
    setSortedColumns((prev) =>
      prev.map((col) => (col.key === value ? { ...col, is_hide: !checked } : col)),
    );
  };

  const handleSelectAllChange = (checked: boolean) => {
    setSortedColumns(
      sortedColumns.map((col) => ({
        ...col,
        is_hide: col.can_hide !== false && !checked,
      })),
    );
  };

  // Lưu danh sách cột đã kéo thả nhưng chưa cập nhật ngay
  const handleColumnSort = (newList: any) => {
    setSortedColumns(newList.map(({ id, ...rest }: any) => rest));
  };

  const hasChanged = (columns: ColumnsConfigType, sortedColumns: ColumnsConfigType) => {
    for (let i = 0; i < columns.length; i++) {
      if (
        columns[i].key !== sortedColumns[i].key ||
        columns[i].is_hide !== sortedColumns[i].is_hide
      ) {
        return true;
      }
    }
    return false;
  };

  useEffect(() => {
    setIsChanged(hasChanged(columns, sortedColumns));
  }, [sortedColumns, columns]);

  useEffect(() => {
    if (!hasChanged(columns, sortedColumns)) return;

    setSortedColumns(columns);
  }, [columns]);

  const handleResetColumns = () => {
    onResetColumns();
  };

  // Khi nhấn nút Lưu, cập nhật danh sách cột chính thức
  const handleSaveColumns = () => {
    if (!isChanged) return;

    onConfigColumns(sortedColumns);
  };

  return (
    <div className="flex flex-col w-full pb-12" style={{ maxHeight: "100%" }}>
      {/* <Divider className="my-2" /> */}
      <div
        className="flex grow w-full items-center justify-between mb-2"
        style={{ padding: "4px 6px" }}
      >
        <Checkbox
          onChange={(e) => handleSelectAllChange(e.target.checked)}
          checked={!sortedColumns.some((col) => col.is_hide)}
          className="font-semibold"
        >
          Tất cả
        </Checkbox>
        <div className="flex gap-2">
          <Button onClick={handleResetColumns} className="p-1" title="Đặt lại về mặc định">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
            >
              <path
                d="M20.0092 2V5.13219C20.0092 5.42605 19.6418 5.55908 19.4537 5.33333C17.6226 3.2875 14.9617 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Button>
          <Button onClick={handleSaveColumns} type={isChanged ? "primary" : "default"} title="Lưu">
            Lưu
          </Button>
        </div>
      </div>
      <div
        style={{
          height: "calc(100% - 40px)",
          overflowY: "auto",
        }}
      >
        <ReactSortable
          list={sortedColumns.map((col) => ({ ...col, id: col.key }))}
          setList={handleColumnSort}
          animation={200}
          ghostClass="gu-transit"
          group="icon"
        >
          {sortedColumns.map((item) => (
            <div
              className="
              flex grow w-96 items-center bg-[#f5f5f5] dark:bg-[#333333]
              cursor-grab p-1.5 my-1.5 rounded
              "
              key={item.key}
            >
              <Checkbox
                onChange={(e) => handleCheckboxChange(e.target.checked, item.key)}
                checked={!item.is_hide}
                disabled={item.can_hide === false}
              />
              <span className="font-medium grow pl-2 truncate">
                {getTextFromReactNode(item.title)}
              </span>
              <svg
                width="22"
                height="16"
                viewBox="0 0 22 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M7.99992 4.66667C7.26354 4.66667 6.66658 4.06971 6.66658 3.33333C6.66658 2.59695 7.26354 2 7.99992 2C8.7363 2 9.33325 2.59695 9.33325 3.33333C9.33325 4.06971 8.7363 4.66667 7.99992 4.66667Z"
                  fill={"#555555"}
                />
                <path
                  d="M7.99992 9.33333C7.26354 9.33333 6.66658 8.73638 6.66658 8C6.66658 7.26362 7.26354 6.66667 7.99992 6.66667C8.7363 6.66667 9.33325 7.26362 9.33325 8C9.33325 8.73638 8.7363 9.33333 7.99992 9.33333Z"
                  fill={"#555555"}
                />
                <path
                  d="M7.99992 14C7.26354 14 6.66658 13.403 6.66658 12.6667C6.66658 11.9303 7.26354 11.3333 7.99992 11.3333C8.7363 11.3333 9.33325 11.9303 9.33325 12.6667C9.33325 13.403 8.7363 14 7.99992 14Z"
                  fill={"#555555"}
                />
                <path
                  d="M13.9999 4.66667C13.2635 4.66667 12.6666 4.06971 12.6666 3.33333C12.6666 2.59695 13.2635 2 13.9999 2C14.7363 2 15.3333 2.59695 15.3333 3.33333C15.3333 4.06971 14.7363 4.66667 13.9999 4.66667Z"
                  fill={"#555555"}
                />
                <path
                  d="M13.9999 9.33333C13.2635 9.33333 12.6666 8.73638 12.6666 8C12.6666 7.26362 13.2635 6.66667 13.9999 6.66667C14.7363 6.66667 15.3333 7.26362 15.3333 8C15.3333 8.73638 14.7363 9.33333 13.9999 9.33333Z"
                  fill={"#555555"}
                />
                <path
                  d="M13.9999 14C13.2635 14 12.6666 13.403 12.6666 12.6667C12.6666 11.9303 13.2635 11.3333 13.9999 11.3333C14.7363 11.3333 15.3333 11.9303 15.3333 12.6667C15.3333 13.403 14.7363 14 13.9999 14Z"
                  fill={"#555555"}
                />
              </svg>
            </div>
          ))}
        </ReactSortable>
      </div>
    </div>
  );
};

export default HandleColumnSelector;
