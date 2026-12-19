import { useRef, useEffect } from "react";
import { Group, Rect, Text, Circle, Transformer } from "react-konva";
import { TableShapeEnum, TableTypeEnum } from "@/shared/constants/enum";
import { Table } from "../table.model";
import { generateChairLayout, getTableLayout } from "./tableLayout";
import { COLORS } from "@/shared/constants/ui";
import { useGlobalData } from "@/shared/hooks/useGlobalData";

export type CanvasTable = Table & { width?: number; height?: number };

type Props = {
  table: CanvasTable;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<CanvasTable>) => void;
  gridSize?: number;
  canPlaceAt?: (input: {
    tempId: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }) => boolean;
};

export const TableNode: React.FC<Props> = ({
  table,
  isSelected,
  onSelect,
  onChange,
  gridSize = 40,
  canPlaceAt,
}) => {
  const { themeMode } = useGlobalData();
  const chairColor = themeMode === "dark" ? "#2563eb" : "#93c5fd";
  const tableColor = themeMode === "dark" ? "#374151" : "#e5e7eb";
  const shapeRef = useRef<any>(null);
  const trRef = useRef<any>(null);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: table.x, y: table.y });

  const resolvedType = table.type || TableTypeEnum.SMALL;
  const resolvedShape = table.shape || TableShapeEnum.SQUARE;
  const { tableWidth, tableHeight, chairSize } = getTableLayout({
    type: resolvedType,
    shape: resolvedShape,
    width: table.width,
    height: table.height,
  });
  const chairs = generateChairLayout({
    type: resolvedType,
    shape: resolvedShape,
    width: tableWidth,
    height: tableHeight,
  });

  const textY = tableHeight / 2 - 10;
  const isRound = resolvedShape === TableShapeEnum.ROUND;
  const roundRadius = Math.min(tableWidth, tableHeight) / 2;
  const centerX = tableWidth / 2;
  const centerY = tableHeight / 2;

  // attach transformer
  useEffect(() => {
    if (isSelected && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  const setCursor = (cursor: string, evtTarget?: { getStage?: () => any }) => {
    const stage = evtTarget?.getStage?.();
    if (!stage) return;
    stage.container().style.cursor = cursor;
  };

  // Rotate only and keep top-left coordinates in state.
  const handleTransformEnd = () => {
    const node = shapeRef.current;
    node.scaleX(1);
    node.scaleY(1);

    onChange({
      id: table.id,
      tempId: table.tempId,
      x: node.x() - centerX,
      y: node.y() - centerY,
      rotation: node.rotation(),
    });
  };

  return (
    <>
      <Group
        ref={shapeRef}
        x={table.x + centerX}
        y={table.y + centerY}
        offsetX={centerX}
        offsetY={centerY}
        rotation={table.rotation || 0}
        draggable
        onClick={onSelect}
        onTap={onSelect}
        onMouseEnter={(e) => setCursor("grab", e.target)}
        onMouseLeave={(e) => setCursor("default", e.target)}
        onDragStart={(e) => {
          setCursor("grabbing", e.target);
          dragStartRef.current = { x: e.target.x() - centerX, y: e.target.y() - centerY };
        }}
        onDragMove={(e) => {
          if (!e.evt.shiftKey) return;
          const node = e.target;
          const snappedX = Math.round((node.x() - centerX) / gridSize) * gridSize + centerX;
          const snappedY = Math.round((node.y() - centerY) / gridSize) * gridSize + centerY;
          node.position({ x: snappedX, y: snappedY });
        }}
        onDragEnd={(e) => {
          const node = e.target;
          const nextX = node.x() - centerX;
          const nextY = node.y() - centerY;

          if (
            canPlaceAt &&
            !canPlaceAt({
              tempId: table.tempId,
              x: nextX,
              y: nextY,
              width: tableWidth,
              height: tableHeight,
            })
          ) {
            node.position({
              x: dragStartRef.current.x + centerX,
              y: dragStartRef.current.y + centerY,
            });
            onChange({
              id: table.id,
              tempId: table.tempId,
              x: dragStartRef.current.x,
              y: dragStartRef.current.y,
            });
            return;
          }

          setCursor("grab", e.target);
          onChange({ id: table.id, tempId: table.tempId, x: nextX, y: nextY });
        }}
        onTransformEnd={handleTransformEnd}
      >
        {chairs.map((chair, index) => (
          <Rect
            key={`${table.tempId}-chair-${index}`}
            x={chair.x}
            y={chair.y}
            width={chairSize}
            height={chairSize / 2}
            fill={chairColor}
            cornerRadius={chairSize}
            offsetX={chairSize / 2}
            offsetY={chairSize / 4}
            rotation={chair.rotate}
          />
        ))}

        {isRound ? (
          <Circle x={tableWidth / 2} y={tableHeight / 2} radius={roundRadius} fill={tableColor} />
        ) : (
          <Rect
            width={tableWidth}
            height={tableHeight}
            fill={tableColor}
            cornerRadius={resolvedShape === TableShapeEnum.SQUARE ? 12 : 10}
          />
        )}

        <Text
          text={table.name || "Bàn"}
          fontSize={16}
          fill={isSelected ? COLORS.PRIMARY : "#111"}
          width={tableWidth}
          align="center"
          y={textY}
        />
      </Group>

      {isSelected && (
        <Transformer
          ref={trRef}
          rotateEnabled
          enabledAnchors={[]}
          rotationSnaps={[0, 90, 180, 270]}
          rotationSnapTolerance={10}
        />
      )}
    </>
  );
};
