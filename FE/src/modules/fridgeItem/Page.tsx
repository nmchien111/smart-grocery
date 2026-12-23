import AddButton from "@/shared/components/button/AddButton";
import { useFridgeItemStore } from "./fridgeItem.store";
import { App } from "antd";
import { usePageState } from "@/shared/hooks/usePageState";
import { FridgeItem } from "./fridgeItem.model";
import { AddUpdateFridgeItemModal, FridgeItemTable } from "./components";
import { SearchInput } from "@/shared/components/input";

export const FridgeItemPage: React.FC = () => {
  const { modal } = App.useApp();
  const {
    keyword,
    page,
    size,

    filter,
    reload,

    open,
    setOpen,
    rowData,
    setRowData,

    pageAction,
  } = usePageState<FridgeItem>();

  const { data, errors, loading, creating, updating, pagination, create, update, remove } =
    useFridgeItemStore(
      {
        keyword,
        page,
        size,
        reload,
        ...filter,
      },
      () => pageAction.handleClose(),
    );

  const handleOpenAddModal = create
    ? () => {
        setOpen(true);
        setRowData(undefined);
      }
    : undefined;

  const handleOpenUpdate = update
    ? (record: FridgeItem) => {
        setOpen(true);
        setRowData(record);
      }
    : undefined;

  const handleDelete = remove
    ? (record: FridgeItem) => {
        modal.confirm({
          title: "Xóa nguyên liệu",
          content: `Bạn có chắc chắn muốn xóa nguyên liệu "${record.name}"?`,
          okText: "Xóa",
          cancelText: "Hủy",
          onOk: () => {
            remove(record.id);
          },
        });
      }
    : undefined;

  return (
    <div className="flex flex-col h-full w-full gap-3 p-3">
      <div className="flex items-center justify-between gap-3 flex-shrink-0">
        <SearchInput value={keyword} onSearch={pageAction.handleSearch} />

        <AddButton onOpenAdd={handleOpenAddModal} />
      </div>

      <div className="bg-panel flex flex-col h-[calc(100%-48px)] rounded-xl border shadow-sm overflow-hidden">
        <FridgeItemTable
          dataSource={data}
          loading={loading}
          pagination={pagination}
          onEdit={handleOpenUpdate}
          onDelete={handleDelete}
        />
      </div>
      <AddUpdateFridgeItemModal
        open={open}
        errors={errors}
        loading={creating || updating}
        editData={rowData}
        onAdd={create}
        onEdit={update}
        onClose={pageAction.handleClose}
      />
    </div>
  );
};
