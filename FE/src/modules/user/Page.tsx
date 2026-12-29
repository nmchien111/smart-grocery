import FloatingAddButton from "@/shared/components/button/FloatingAddButton";
import { Panel } from "@/shared/components/display/Panel";
import { SearchInput } from "@/shared/components/input";
import { checkSelection } from "@/shared/utils/common.util";
import { useUserStore } from "./user.store";
import { App } from "antd";
import { usePageState } from "@/shared/hooks/usePageState";
import { User } from "./user.model";
import { AddUpdateUserModal, UserTable } from "./components";

export const UserPage: React.FC = () => {
  const { modal } = App.useApp();
  const {
    keyword,
    page,
    size,
    filter,
    reload,
    setPage,
    setSize,

    open,
    setOpen,
    rowData,
    setRowData,

    pageAction,
  } = usePageState<User>();

  const { data, errors, loading, creating, updating, pagination, create, update, remove } =
    useUserStore(
      {
        keyword,
        page,
        size,
        reload,
        ...filter,
      },
      () => {
        pageAction.handleClose();
      },
    );

  const handleOpenDetailModal = (record: User) => {};

  const handleOpenAddModal = create
    ? () => {
        setOpen(true);
        setRowData(undefined);
      }
    : undefined;

  const handleOpenUpdate = update
    ? (record: User) => {
        setOpen(true);
        setRowData(record);
      }
    : undefined;

  const handleDelete = remove
    ? (record: User) => {
        modal.confirm({
          title: "Xóa nhân sự",
          content: `Bạn có chắc chắn muốn xóa nhân sự "${record.name}"?`,
          okText: "Xóa",
          cancelText: "Hủy",
          onOk: () => {
            remove(record.id);
          },
        });
      }
    : undefined;

  return (
    <div className={`flex flex-col h-full w-full gap-3 p-3 ${handleOpenAddModal ? "table-under-fab" : ""}`}>
      <div className="flex items-center justify-between gap-3 flex-shrink-0">
        <SearchInput value={keyword} onSearch={pageAction.handleSearch} />
      </div>
      <Panel className="flex-1 min-h-0">
        <UserTable
          dataSource={data}
          loading={loading}
          pagination={pagination}
          setPage={setPage}
          setSize={setSize}
          onEdit={handleOpenUpdate}
          onDelete={handleDelete}
          onRow={(record: any) => {
            return {
              onClick: () => {
                if (record.isSummary || checkSelection()) return;
                handleOpenDetailModal(record);
              },
            };
          }}
        />
      </Panel>
      <FloatingAddButton overTable onOpenAdd={handleOpenAddModal} />

      <AddUpdateUserModal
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
