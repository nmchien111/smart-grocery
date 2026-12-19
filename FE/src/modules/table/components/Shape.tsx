import { TableShapeEnum, TableTypeEnum } from "@/shared/constants/enum";
import React from "react";
import { generateChairLayout, getTableLayout } from "./tableLayout";

/* ===================== SHAPE ICON ===================== */
export const TableShape: React.FC<{
  shape: TableShapeEnum;
}> = ({ shape }) => {
  return (
    <div className="h-12 flex items-center justify-center">
      <div
        className={`bg-gray-200 border border-gray-300 dark:bg-slate-700 dark:border-slate-600 ${
          shape === TableShapeEnum.ROUND
            ? "rounded-full"
            : shape === TableShapeEnum.SQUARE
              ? "rounded-md"
              : "rounded-sm"
        }`}
        style={{
          width: 24,
          height: 24,
        }}
      />
    </div>
  );
};

/* ===================== CHAIR ===================== */
const Chair: React.FC<{
  x: number;
  y: number;
  rotate: number;
  size: number;
}> = ({ x, y, rotate, size }) => {
  return (
    <div
      className="absolute"
      style={{
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
      }}
    >
      <div
        className="bg-blue-300 dark:bg-blue-600"
        style={{
          width: size,
          height: size / 2,
          borderTopLeftRadius: size,
          borderTopRightRadius: size,
        }}
      />
    </div>
  );
};

/* ===================== PREVIEW ===================== */
type Props = {
  type?: TableTypeEnum;
  shape?: TableShapeEnum;
  name?: string;
  preview?: boolean;
};

export const TablePreview: React.FC<Props> = ({ type, shape, name, preview = false }) => {
  const resolvedType = type || TableTypeEnum.SMALL;
  const resolvedShape = shape || TableShapeEnum.SQUARE;

  const { tableWidth, tableHeight, chairSize } = getTableLayout({
    type: resolvedType,
    shape: resolvedShape,
    preview,
  });

  const chairLayout = generateChairLayout({
    type: resolvedType,
    shape: resolvedShape,
    preview,
  });

  return (
    <div className="flex items-center justify-center h-full">
      <div className="relative flex items-center justify-center">
        {/* TABLE */}
        <div
          className={`flex items-center justify-center text-sm font-medium
            ${resolvedShape === TableShapeEnum.ROUND ? "rounded-full" : "rounded-xl"}
            bg-gray-200 dark:bg-slate-800`}
          style={{
            width: tableWidth,
            height: tableHeight,
          }}
        >
          {name || "Bàn"}
        </div>

        {/* CHAIRS */}
        {chairLayout.map((chair, index) => (
          <Chair key={index} size={chairSize} x={chair.x} y={chair.y} rotate={chair.rotate} />
        ))}
      </div>
    </div>
  );
};
