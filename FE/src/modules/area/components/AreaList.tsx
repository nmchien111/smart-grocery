import { ObjectTableProps } from "@/shared/components/table/TableColumnConfig";
import { AreaCard } from "./Card";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useEffect, useMemo, useState } from "react";
import { Area } from "../area.model";
import { ReactSortable } from "react-sortablejs";

const ListPartial: React.FC<
  ObjectTableProps & {
    onClick?: (item: Area, event?: React.MouseEvent) => void;
    onSortItem?: (sortedItem: { id: string; sortOrder: number }) => void;
  }
> = ({ dataSource, onEdit, onDelete, onClick, onSortItem }) => {
  const [sortedData, setSortedData] = useState<any[]>([]);
  useEffect(() => {
    // sort bằng trường sortOrder của dữ liệu
    const sorted = [...dataSource].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    setSortedData(sorted);
  }, [dataSource]);

  const handleSort = onSortItem
    ? (newData: any[]) => {
        if (!newData.length) return;

        // 👉 tìm item bị thay đổi vị trí
        const movedItem = newData.find((item, index) => item.id !== sortedData[index]?.id);

        if (!movedItem) return;

        const index = newData.findIndex((i) => i.id === movedItem.id);

        const prev = newData[index - 1];
        const next = newData[index + 1];

        let newSortOrder = 0;

        // 👉 đầu
        if (!prev && next) {
          newSortOrder = (next.sortOrder || 0) / 2;
        }
        // 👉 cuối
        else if (prev && !next) {
          newSortOrder = (prev.sortOrder || 0) + 10;
        }
        // 👉 giữa
        else if (prev && next) {
          newSortOrder = ((prev.sortOrder || 0) + (next.sortOrder || 0)) / 2;
        }
        // 👉 only one
        else {
          newSortOrder = 10;
        }

        // 👉 update UI trước (optimistic)
        setSortedData(
          newData.map((item) =>
            item.id === movedItem.id ? { ...item, sortOrder: newSortOrder } : item,
          ),
        );

        // 👉 call API
        onSortItem({
          id: movedItem.id,
          sortOrder: newSortOrder,
        });
      }
    : undefined;

  return handleSort ? (
    <ReactSortable
      list={sortedData}
      setList={handleSort}
      animation={200}
      handle=".drag-handle"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
    >
      {sortedData.map((item) => (
        <AreaCard key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} onClick={onClick} />
      ))}
    </ReactSortable>
  ) : (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {sortedData.map((item) => (
        <AreaCard key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} onClick={onClick} />
      ))}
    </div>
  );
};

export const AreaList: React.FC<
  ObjectTableProps & {
    onClick?: (item: Area, event?: React.MouseEvent) => void;
    onSortItem?: (sortedItem: { id: string; sortOrder: number }) => void;
  }
> = ({ dataSource, onEdit, onDelete, onClick, onSortItem }) => {
  const { currentStore } = useGlobalData();
  const isSingleStore = !!currentStore;

  const areasByStore: Record<string, { store: any; items: Area[] }> = useMemo(() => {
    return dataSource.reduce(
      (acc, area) => {
        const storeId = area.store?.id || "unknown";

        if (!acc[storeId]) {
          acc[storeId] = {
            store: area.store,
            items: [],
          };
        }

        acc[storeId].items.push(area);

        return acc;
      },
      {} as Record<string, { store: any; items: Area[] }>,
    );
  }, [dataSource]);

  return (
    <div className="max-w-6xl mx-auto w-full">
      {/* ================== CASE 1: 1 CHI NHÁNH ================== */}
      {isSingleStore ? (
        <ListPartial
          dataSource={dataSource}
          onEdit={onEdit}
          onDelete={onDelete}
          onClick={onClick}
          onSortItem={onSortItem}
        />
      ) : (
        /* ================== CASE 2: ADMIN ================== */
        <>
          {/* Group theo store */}
          {Object.values(areasByStore).map((group) => (
            <div key={group.store?.id || "unknown"}>
              <div className="mb-2 text-sm font-semibold text-gray-800 dark:text-slate-200">
                {"Cửa hàng " + group.store?.name || "Không xác định"} ({group.items.length})
              </div>

              <ListPartial
                dataSource={group.items}
                onEdit={onEdit}
                onDelete={onDelete}
                onClick={onClick}
                onSortItem={onSortItem}
              />
            </div>
          ))}
        </>
      )}
    </div>
  );
};
