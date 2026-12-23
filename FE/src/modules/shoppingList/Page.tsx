import AddButton from "@/shared/components/button/AddButton";
import { useShoppingListStore } from "./shoppingList.store";
import { App } from "antd";
import { usePageState } from "@/shared/hooks/usePageState";
import { ShoppingList } from "./shoppingList.model";
import { AddUpdateShoppingListModal, ShoppingListTable } from "./components";
import { SearchInput } from "@/shared/components/input";

export const ShoppingListPage: React.FC = () => {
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
  } = usePageState<ShoppingList>();

  const { data, errors, loading, creating, updating, pagination, create, update, remove } =
    useShoppingListStore(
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
    ? (record: ShoppingList) => {
        setOpen(true);
        setRowData(record);
      }
    : undefined;

  const handleDelete = remove
    ? (record: ShoppingList) => {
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
        <ShoppingListTable
          dataSource={data}
          loading={loading}
          pagination={pagination}
          onEdit={handleOpenUpdate}
          onDelete={handleDelete}
        />
      </div>
      <AddUpdateShoppingListModal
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
