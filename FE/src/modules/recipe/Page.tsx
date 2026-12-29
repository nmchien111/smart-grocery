import FloatingAddButton from "@/shared/components/button/FloatingAddButton";
import { useRecipeDetail, useRecipeStore } from "./recipe.store";
import { Alert, App, Button, Modal, Skeleton } from "antd";
import { usePageState } from "@/shared/hooks/usePageState";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { RoleTypeEnum } from "@/shared/constants/enum";
import { checkSelection } from "@/shared/utils/common.util";
import type { Recipe } from "./recipe.model";
import { AddUpdateRecipeModal } from "./components/AddUpdateModal";
import { RecipeDetailModal } from "./components/DetailModal";
import { RecipeTable } from "./components/RecipeTable";
import { SearchInput } from "@/shared/components/input";
import { checkPermission } from "@/shared/utils/permission.util";
import { useState } from "react";
import { RecipeAiDraftModal } from "./components/RecipeAiDraftModal";
import { RecipeGrid } from "./components/RecipeGrid";
import { RecipeMobileDetail } from "./components/RecipeMobileDetail";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router-dom";
import { privateRoutesName } from "@/shared/constants/routerName";

const isRecipeRecord = (record: unknown): record is Recipe =>
  typeof record === "object" &&
  record !== null &&
  "id" in record &&
  typeof record.id === "string" &&
  "name" in record &&
  typeof record.name === "string";

export const RecipePage: React.FC = () => {
  const { modal } = App.useApp();
  const { info, permissions } = useGlobalData();
  const navigate = useNavigate();
  const isAdmin = info?.username === "admin" || info?.role?.type === RoleTypeEnum.SYSTEM;
  const [aiOpen, setAiOpen] = useState(false);
  const {
    keyword,
    page,
    size,
    setPage,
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
  } = usePageState<Recipe>();

  const { query, data, errors, loading, creating, updating, pagination, create, update, remove } =
    useRecipeStore(
      {
        keyword,
        page,
        size,
        reload,
        ...filter,
      },
      () => pageAction.handleClose(),
    );
  const detail = useRecipeDetail(rowData?.id, !!rowData && (open || openDetail));
  const waitingForDetail = !!rowData && (open || openDetail) &&
    (detail.isPending || detail.isFetching || detail.isError);

  const handleOpenAddModal = isAdmin && create
    ? () => {
        setOpen(true);
        setRowData(undefined);
      }
    : undefined;

  const handleOpenUpdate = isAdmin && update
    ? (record: Recipe) => {
        setOpen(true);
        setRowData(record);
      }
    : undefined;

  const handleDelete = isAdmin && remove
    ? (record: Recipe) => {
        modal.confirm({
          title: "Xóa công thức",
          content: `Bạn có chắc chắn muốn xóa công thức "${record.name}"?`,
          okText: "Xóa",
          cancelText: "Hủy",
          onOk: () => {
            remove(record.id);
          },
        });
      }
    : undefined;

  const isUnavailable = !!query.error && typeof query.error === "object" &&
    "statusCode" in query.error && query.error.statusCode === 503;
  const isMobile = window.innerWidth < 768;
  const canUseAi = isAdmin && create && checkPermission(permissions, "ai", "read") &&
    checkPermission(permissions, "ingredient", "read");

  const openRecipe = (record: Recipe) => {
    setRowData(record);
    setOpenDetail(true);
  };

  return (
    <div className={`flex flex-col w-full gap-3 p-3 ${isMobile ? "min-h-full pb-24" : "h-full"} ${!isMobile && handleOpenAddModal ? "table-under-fab" : ""}`}>
      {isUnavailable && <Alert type="info" showIcon message="API công thức đang được hoàn thiện." />}
      {isMobile ? (
        <>
          {(canUseAi || checkPermission(permissions, "mealPlan", "read")) && (
            <button
              type="button"
              onClick={() => canUseAi ? setAiOpen(true) : navigate(privateRoutesName.inventories.mealPlan)}
              className="flex w-full items-center gap-3 rounded-2xl border-0 bg-emerald-50 p-3.5 text-left text-emerald-800 cursor-pointer dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              <Icon icon={canUseAi ? "solar:magic-stick-3-linear" : "solar:calendar-linear"} width={24} />
              <span className="flex-1 text-sm font-semibold">
                {canUseAi ? "Tạo bản nháp với Gemini" : "Lên thực đơn từ công thức"}
              </span>
              <Icon icon="solar:alt-arrow-right-linear" width={18} />
            </button>
          )}
          <SearchInput value={keyword} onSearch={pageAction.handleSearch} />
          <RecipeGrid
            data={data}
            loading={loading}
            error={query.isError && !isUnavailable}
            onRetry={() => void query.refetch()}
            page={page}
            pageSize={size}
            total={pagination?.totalRecords ?? 0}
            onPageChange={setPage}
            onOpen={openRecipe}
          />
          <RecipeMobileDetail
            data={detail.data}
            open={openDetail && !waitingForDetail}
            onClose={pageAction.handleClose}
            onEdit={handleOpenUpdate && ((record) => {
              setOpenDetail(false);
              handleOpenUpdate(record);
            })}
            onDelete={handleDelete}
          />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
            <SearchInput value={keyword} onSearch={pageAction.handleSearch} />

            <div className="flex flex-wrap gap-2">
              {canUseAi && (
                <Button onClick={() => setAiOpen(true)}>Tạo bản nháp với Gemini</Button>
              )}
            </div>
          </div>

          <div className="bg-panel flex flex-col flex-1 min-h-0 rounded-xl border shadow-sm overflow-hidden">
            <RecipeTable
              dataSource={data}
              loading={loading}
              pagination={pagination}
              setPage={setPage}
              setSize={setSize}
              onEdit={handleOpenUpdate}
              onDelete={handleDelete}
              onRow={(record) => ({
                onClick: () => {
                  if (!isRecipeRecord(record) || checkSelection()) return;
                  openRecipe(record);
                },
              })}
            />
            <RecipeDetailModal data={detail.data} open={openDetail && !waitingForDetail} onClose={pageAction.handleClose} />
          </div>
        </>
      )}
      <Modal
        title="Chi tiết công thức"
        open={waitingForDetail}
        footer={null}
        onCancel={() => pageAction.handleClose()}
      >
        {detail.isError ? (
          <Alert type="error" showIcon message="Không thể tải công thức"
            action={<Button onClick={() => void detail.refetch()}>Thử lại</Button>} />
        ) : <Skeleton active />}
      </Modal>
      <AddUpdateRecipeModal
        open={open && !waitingForDetail}
        errors={errors}
        loading={creating || updating}
        editData={rowData ? detail.data : undefined}
        onAdd={create}
        onEdit={update}
        onClose={pageAction.handleClose}
      />
      <FloatingAddButton overTable={!isMobile} onOpenAdd={handleOpenAddModal} />
      {aiOpen && <RecipeAiDraftModal onClose={() => setAiOpen(false)} />}
    </div>
  );
};
