import { chairCountMap, TableShapeEnum, TableTypeEnum } from "@/shared/constants/enum";

export type ChairLayout = {
  x: number;
  y: number;
  rotate: number;
};

type LayoutOptions = {
  type?: TableTypeEnum;
  shape?: TableShapeEnum;
  preview?: boolean;
  width?: number;
  height?: number;
};

export const getTableLayout = ({
  type = TableTypeEnum.SMALL,
  shape = TableShapeEnum.SQUARE,
  preview = false,
  width,
  height,
}: LayoutOptions) => {
  const sizeMap = preview
    ? {
        [TableTypeEnum.SMALL]: 120,
        [TableTypeEnum.MEDIUM]: 140,
        [TableTypeEnum.LARGE]: 160,
      }
    : {
        [TableTypeEnum.SMALL]: 80,
        [TableTypeEnum.MEDIUM]: 100,
        [TableTypeEnum.LARGE]: 120,
      };

  const baseSize = sizeMap[type] || sizeMap[TableTypeEnum.SMALL];
  const defaultHeight = baseSize;
  const defaultWidth = shape === TableShapeEnum.RECTANGLE ? baseSize * 1.4 : baseSize;

  const tableWidth = width ?? defaultWidth;
  const tableHeight = height ?? defaultHeight;
  const chairSize = preview ? 24 : 16;
  const offset = preview ? 12 : 8;
  const chairCount = chairCountMap[type] || chairCountMap[TableTypeEnum.SMALL];

  return {
    tableWidth,
    tableHeight,
    chairSize,
    offset,
    chairCount,
    shape,
  };
};

export const generateChairLayout = ({
  type = TableTypeEnum.SMALL,
  shape = TableShapeEnum.SQUARE,
  preview = false,
  width,
  height,
}: LayoutOptions): ChairLayout[] => {
  const { tableWidth, tableHeight, offset, chairCount } = getTableLayout({
    type,
    shape,
    preview,
    width,
    height,
  });

  if (chairCount === 2) {
    return [
      { x: tableWidth / 2, y: -offset, rotate: 0 },
      { x: tableWidth / 2, y: tableHeight + offset, rotate: 180 },
    ];
  }

  if (chairCount === 4) {
    if (shape === TableShapeEnum.RECTANGLE) {
      return [
        { x: tableWidth * 0.3, y: -offset, rotate: 0 },
        { x: tableWidth * 0.7, y: -offset, rotate: 0 },
        { x: tableWidth * 0.3, y: tableHeight + offset, rotate: 180 },
        { x: tableWidth * 0.7, y: tableHeight + offset, rotate: 180 },
      ];
    }

    return [
      { x: tableWidth / 2, y: -offset, rotate: 0 },
      { x: tableWidth / 2, y: tableHeight + offset, rotate: 180 },
      { x: -offset, y: tableHeight / 2, rotate: -90 },
      { x: tableWidth + offset, y: tableHeight / 2, rotate: 90 },
    ];
  }

  if (chairCount === 8) {
    if (shape === TableShapeEnum.ROUND) {
      const radius = Math.min(tableWidth, tableHeight) / 2 + offset;
      return Array.from({ length: 8 }).map((_, i) => {
        const angle = (2 * Math.PI * i) / 8;
        const deg = (angle * 180) / Math.PI;

        return {
          x: tableWidth / 2 + radius * Math.cos(angle),
          y: tableHeight / 2 + radius * Math.sin(angle),
          rotate: deg + 90,
        };
      });
    }

    if (shape === TableShapeEnum.RECTANGLE) {
      const positions = [0.2, 0.5, 0.8];
      return [
        ...positions.map((p) => ({ x: tableWidth * p, y: -offset, rotate: 0 })),
        ...positions.map((p) => ({ x: tableWidth * p, y: tableHeight + offset, rotate: 180 })),
        { x: -offset, y: tableHeight / 2, rotate: -90 },
        { x: tableWidth + offset, y: tableHeight / 2, rotate: 90 },
      ];
    }

    return [
      { x: tableWidth * 0.3, y: -offset, rotate: 0 },
      { x: tableWidth * 0.7, y: -offset, rotate: 0 },
      { x: tableWidth * 0.3, y: tableHeight + offset, rotate: 180 },
      { x: tableWidth * 0.7, y: tableHeight + offset, rotate: 180 },
      { x: -offset, y: tableHeight * 0.3, rotate: -90 },
      { x: -offset, y: tableHeight * 0.7, rotate: -90 },
      { x: tableWidth + offset, y: tableHeight * 0.3, rotate: 90 },
      { x: tableWidth + offset, y: tableHeight * 0.7, rotate: 90 },
    ];
  }

  return [];
};
