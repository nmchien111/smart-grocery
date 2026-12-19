import DropdownAction from "@/shared/components/dropdown/ActionMenu";
import { Area } from "../area.model";
import { Icon } from "@iconify/react";
import { Stage, Layer, Rect } from "react-konva";
import { useEffect, useRef, useState, useMemo } from "react";

interface AreaCardProps {
  item: Area;
  className?: string;
  style?: React.CSSProperties;

  onClick?: (item: Area, event?: React.MouseEvent) => void;

  onEdit?: (item: Area) => void;
  onDelete?: (item: Area) => void;
}

/** ================== UTIL: tính bounding box ================== */
const getTablesBounds = (tables: any[]) => {
  if (!tables?.length) {
    return { minX: 0, minY: 0, width: 1, height: 1 };
  }

  const minX = Math.min(...tables.map((t) => t.x));
  const minY = Math.min(...tables.map((t) => t.y));
  const maxX = Math.max(...tables.map((t) => t.x + 24));
  const maxY = Math.max(...tables.map((t) => t.y + 24));

  return {
    minX,
    minY,
    width: maxX - minX,
    height: maxY - minY,
  };
};

export const AreaCard: React.FC<AreaCardProps> = ({ item, onClick, onEdit, onDelete }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 80 });

  /** ================== Resize observer ================== */
  useEffect(() => {
    if (!containerRef.current) return;

    const resize = () => {
      setSize({
        width: containerRef.current!.offsetWidth,
        height: containerRef.current!.offsetHeight,
      });
    };

    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, []);

  const tables = item.tables || [];

  /** ================== tính scale + offset ================== */
  const { scale, offsetX, offsetY, posX, posY } = useMemo(() => {
    const bounds = getTablesBounds(tables);

    const scale = Math.min(size.width / bounds.width, size.height / bounds.height) * 0.9;

    const offsetX = -bounds.minX;
    const offsetY = -bounds.minY;

    const posX = (size.width - bounds.width * scale) / 2;
    const posY = (size.height - bounds.height * scale) / 2;

    return { scale, offsetX, offsetY, posX, posY };
  }, [tables, size]);

  return (
    <div
      onClick={() => onClick?.(item)}
      className={`
        relative p-4 rounded-xl border cursor-pointer
        transition-all ease-in-out duration-300 group hover:shadow-md
        border-gray-200 hover:border-blue-300 dark:border-gray-700 dark:hover:border-blue-400
        bg-white dark:bg-slate-800 dark:hover:bg-slate-700
      `}
    >
      {/* HEADER */}
      <div className="flex items-center gap-2 relative">
        <div className="flex items-center gap-2">
          <div
            className="
              p-2 rounded-lg
              bg-blue-100 text-blue-600
              dark:bg-blue-900/40 dark:text-blue-400
            "
          >
            <Icon icon="material-symbols:grid-view-outline" width={18} />
          </div>

          <span
            className="
              font-semibold
              text-gray-800 group-hover:text-blue-600
              dark:text-gray-100 dark:group-hover:text-blue-400
            "
          >
            {item.name}
          </span>
        </div>

        <div className="flex gap-3 text-xs text-gray-500 dark:text-gray-400 items-center">
          <span className="pl-2 border-l">{item.tableCount || 0} bàn</span>
          <span className="pl-2 border-l">{item.occupiedTableCount || 0} đang dùng</span>
        </div>

        {(onEdit || onDelete) && (
          <div className="absolute -right-2 -top-2">
            <DropdownAction
              layout="horizontal"
              onEdit={onEdit ? () => onEdit(item) : undefined}
              onDelete={onDelete ? () => onDelete(item) : undefined}
            />
          </div>
        )}
      </div>

      {/* MINI PREVIEW */}
      <div className="mt-3">
        <span className="w-full text-xs text-gray-500">Mini Preview</span>

        <div
          ref={containerRef}
          className="
            h-20 w-full rounded-md overflow-hidden
            bg-gray-100 text-gray-400
            dark:bg-gray-900 dark:text-gray-500
          "
        >
          {size.width > 0 && (
            <Stage width={size.width} height={size.height}>
              <Layer scaleX={scale} scaleY={scale} x={posX} y={posY}>
                {tables.map((t) => (
                  <Rect
                    key={t.id || t.tempId}
                    x={t.x + offsetX}
                    y={t.y + offsetY}
                    width={24}
                    height={24}
                    // fill={t.isOccupied ? "#f87171" : "#60a5fa"}
                    fill={"#60a5fa"}
                    opacity={0.9}
                    cornerRadius={12}
                  />
                ))}
              </Layer>
            </Stage>
          )}
        </div>
      </div>
    </div>
  );
};
