import AddButton from "@/shared/components/button/AddButton";
import { useAreaStore } from "./area.store";
import { App } from "antd";
import { usePageState } from "@/shared/hooks/usePageState";
import { Area } from "./area.model";
import { AreaList } from "./components";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useNavigate } from "react-router-dom";
import { privateRoutesName } from "@/shared/constants/routerName";
import { buildUrlWithId } from "@/shared/utils/url.util";
import { Icon } from "@iconify/react";

export const AreaPage: React.FC = () => {
  const { modal } = App.useApp();
  const navigate = useNavigate();
  const {
    filter,
    reload,

    pageAction,
  } = usePageState<Area>();
  const { currentStore } = useGlobalData();
  const isSingleStore = !!currentStore;

  const { data, loading, pagination, create, update, remove } = useAreaStore(
    {
      page: 1,
      size: 999,
      reload,
      ...filter,
    },
    () => {
      pageAction.handleClose();
    },
  );

  const handleOpenAdd = create
    ? () => {
        navigate(privateRoutesName.categories.area.add);
      }
    : undefined;

  const handleOpenUpdate = update
    ? (record: Area) => {
        const url = buildUrlWithId(privateRoutesName.categories.area.update, record.id);
        navigate(url);
      }
    : undefined;

  const handleDelete = remove
    ? (record: Area) => {
        modal.confirm({
          title: "Xóa khu vực",
          content: `Bạn có chắc chắn muốn xóa khu vực "${record.name}"?`,
          okText: "Xóa",
          cancelText: "Hủy",
          onOk: () => {
            remove(record.id);
          },
        });
      }
    : undefined;

  const handleSort = update
    ? (sortedItem: { id: string; sortOrder: number }) => {
        const existingItem = data.find((item) => item.id === sortedItem.id);
        if (!existingItem) return;

        update({
          id: sortedItem.id,
          sortOrder: sortedItem.sortOrder,
          storeId: existingItem.store?.id,
        });
      }
    : undefined;

  return (
    <div className="flex flex-col h-full w-full gap-6 px-6 py-3">
      <div className="flex justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#0D2E6E] dark:text-blue-300 mb-2 flex items-center gap-2">
            <Icon icon="material-symbols:grid-view-outline" width="24" height="24" />
            Danh sách khu vực
          </h2>
          <p className="text-sm text-[#64748B] dark:text-gray-400">
            {isSingleStore
              ? "Quản lý khu vực của cửa hàng bạn quản lý. Khu vực là nơi bạn phân chia không gian trong cửa hàng, giúp quản lý bàn và đơn hàng hiệu quả hơn."
              : "Quản lý khu vực cho tất cả cửa hàng. Bạn có thể xem và quản lý khu vực theo từng cửa hàng hoặc xem tổng hợp tất cả khu vực ở cuối trang."}
          </p>
        </div>

        {/* ✅ Nút thêm tổng */}
        <AddButton title="Thêm khu vực" onOpenAdd={handleOpenAdd} />
      </div>

      <AreaList
        dataSource={data}
        loading={loading}
        pagination={pagination}
        onEdit={handleOpenUpdate}
        onDelete={handleDelete}
        onClick={handleOpenUpdate}
        onSortItem={handleSort}
      />
    </div>
  );
};
