import AddButton from "@/shared/components/button/AddButton";
import { useMealPlanStore } from "./mealPlan.store";
import { App } from "antd";
import { usePageState } from "@/shared/hooks/usePageState";
import { MealPlan } from "./mealPlan.model";
import { AddUpdateMealPlanModal, MealPlanTable } from "./components";
import { SearchInput } from "@/shared/components/input";

export const MealPlanPage: React.FC = () => {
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
  } = usePageState<MealPlan>();

  const { data, errors, loading, creating, updating, pagination, create, update, remove } =
    useMealPlanStore(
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
    ? (record: MealPlan) => {
        setOpen(true);
        setRowData(record);
      }
    : undefined;

  const handleDelete = remove
    ? (record: MealPlan) => {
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
        <MealPlanTable
          dataSource={data}
          loading={loading}
          pagination={pagination}
          onEdit={handleOpenUpdate}
          onDelete={handleDelete}
        />
      </div>
      <AddUpdateMealPlanModal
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
