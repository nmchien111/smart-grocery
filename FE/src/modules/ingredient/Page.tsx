import FloatingAddButton from "@/shared/components/button/FloatingAddButton";
import { useIngredientStore } from "./ingredient.store";
import { App, Empty, Pagination, Spin } from "antd";
import { usePageState } from "@/shared/hooks/usePageState";
import { Ingredient } from "./ingredient.model";
import {
  AddUpdateIngredientModal,
  IngredientCard,
  IngredientDetailModal,
  IngredientTable,
} from "./components";
import { SearchInput } from "@/shared/components/input";
import { checkSelection } from "@/shared/utils/common.util";

const isIngredientRecord = (record: unknown): record is Ingredient =>
  typeof record === "object" &&
  record !== null &&
  "id" in record &&
  typeof record.id === "string" &&
  "name" in record &&
  typeof record.name === "string";

export const IngredientPage: React.FC = () => {
  const { modal } = App.useApp();
  const {
    keyword,
    page,
    setPage,
    size,
    setSize,

    filter,
    reload,

    open,
    setOpen,
    openDetail,
    setOpenDetail,
    rowData,
    setRowData,

    pageAction,
  } = usePageState<Ingredient>();

  const { data, errors, loading, creating, updating, pagination, create, update, remove } =
    useIngredientStore(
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
    ? (record: Ingredient) => {
        setOpen(true);
        setRowData(record);
      }
    : undefined;

  const handleOpenDetail = (record: Ingredient) => {
    setRowData(record);
    setOpenDetail(true);
  };

  const handleDelete = remove
    ? (record: Ingredient) => {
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
    <div className={`flex flex-col h-full w-full gap-3 p-3 ${handleOpenAddModal ? "table-under-fab" : ""}`}>
      <div className="flex items-center justify-between gap-3 flex-shrink-0">
        <SearchInput value={keyword} onSearch={pageAction.handleSearch} />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pb-32 md:hidden">
        <Spin spinning={loading}>
          {data.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {data.map((item) => (
                <IngredientCard
                  key={item.id}
                  item={item}
                  onClick={handleOpenDetail}
                  onEdit={handleOpenUpdate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
          {pagination && pagination.totalRecords > size && (
            <Pagination
              className="mt-3 justify-center"
              current={page}
              pageSize={size}
              total={pagination.totalRecords}
              showSizeChanger={false}
              onChange={setPage}
            />
          )}
        </Spin>
      </div>

      <div className="bg-panel hidden md:flex flex-col flex-1 min-h-0 rounded-xl border shadow-sm overflow-hidden">
        <IngredientTable
          dataSource={data}
          loading={loading}
          pagination={pagination}
          setPage={setPage}
          setSize={setSize}
          onEdit={handleOpenUpdate}
          onDelete={handleDelete}
          onRow={(record) => ({
            onClick: () => {
              if (!isIngredientRecord(record) || checkSelection()) return;
              handleOpenDetail(record);
            },
          })}
        />
      </div>
      <FloatingAddButton overTable onOpenAdd={handleOpenAddModal} />
      <AddUpdateIngredientModal
        open={open}
        errors={errors}
        loading={creating || updating}
        editData={rowData}
        onAdd={create}
        onEdit={update}
        onClose={pageAction.handleClose}
      />
      <IngredientDetailModal
        data={rowData}
        open={openDetail}
        onClose={pageAction.handleClose}
      />
    </div>
  );
};
