import AddButton from "@/shared/components/button/AddButton";
import { Panel } from "@/shared/components/display/Panel";
import { SearchInput } from "@/shared/components/input";
import { checkSelection } from "@/shared/utils/common.util";
import { useModifierGroupStore } from "./modifierGroup.store";
import { App } from "antd";
import { usePageState } from "@/shared/hooks/usePageState";
import { ModifierGroup } from "./modifierGroup.model";
import { AddModifierGroupModal, DetailModifierGroupModal, ModifierGroupTable } from "./components";
import { useEffect } from "react";

export const ModifierGroupPage: React.FC = () => {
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
    openDetail,
    setOpenDetail,
    rowData,
    setRowData,

    pageAction,
  } = usePageState<ModifierGroup>();

  const { data, errors, loading, creating, updating, pagination, create, update, remove } =
    useModifierGroupStore(
      {
        keyword,
        page,
        size,
        reload,
        ...filter,
      },
      () => {
        pageAction.handleClose(false);
      },
    );

  useEffect(() => {
    if (!rowData) return;

    const newRowData = data.find((item) => item.id === rowData?.id);

    setRowData(newRowData);
  }, [data, rowData]);

  const handleOpenDetailModal = (record: ModifierGroup) => {
    setRowData(record);
    setOpenDetail(true);
  };

  const handleOpenAddModal = create
    ? () => {
        setOpen(true);
        setRowData(undefined);
      }
    : undefined;

  const handleOpenUpdate = update
    ? (record: ModifierGroup) => {
        setOpenDetail(true);
        setRowData(record);
      }
    : undefined;

  const handleDelete = remove
    ? (record: ModifierGroup) => {
        modal.confirm({
          title: "Xóa nhóm lựa chọn",
          content: `Bạn có chắc chắn muốn xóa nhóm lựa chọn "${record.name}"?`,
          okText: "Xóa",
          cancelText: "Hủy",
          onOk: () => {
            remove(record.id);
          },
        });
      }
    : undefined;

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto gap-3 p-3">
      <div className="flex items-center justify-between gap-3 flex-shrink-0">
        <SearchInput value={keyword} onSearch={pageAction.handleSearch} />
        <AddButton onOpenAdd={handleOpenAddModal} />
      </div>
      <Panel>
        <ModifierGroupTable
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

      <AddModifierGroupModal
        open={open}
        errors={errors}
        loading={creating}
        onAdd={create}
        onClose={pageAction.handleClose}
      />

      <DetailModifierGroupModal
        loading={updating}
        data={rowData}
        open={openDetail}
        onReload={pageAction.handleReload}
        onClose={pageAction.handleClose}
        onUpdate={update}
      />
    </div>
  );
};
