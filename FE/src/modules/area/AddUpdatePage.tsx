import { usePageState } from "@/shared/hooks/usePageState";
import { Area } from "./area.model";
import { useAreaStore } from "./area.store";
import { useNotFoundGuard } from "@/shared/hooks/useNotFoundGuard";
import NotFoundData from "@/shared/components/display/NotFoundData";
import { useEffect, useMemo, useRef, useState } from "react";
import { AddUpdateTableModal, Table, TableNode } from "../table";
import { Button, Form, Input } from "antd";
import { Group, Layer, Line, Stage } from "react-konva";
import { TableShapeEnum, TableTypeEnum, tableTypeMap } from "@/shared/constants/enum";
import { getTableLayout } from "../table/components/tableLayout";
import { randomId } from "@/shared/utils/common.util";
import { ArrowUturnLeftIcon, PencilIcon, TrashIcon } from "@heroicons/react/24/outline";
import { Icon } from "@iconify/react";
import useAppMessage from "@/shared/hooks/useAppMessage";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import StoreSelect from "../store/components/StoreSelect";
import { CLASSNAME } from "@/shared/constants/ui";
import { setFormErrors } from "@/shared/utils/form.util";
import SubmitButton from "@/shared/components/button/SubmitButton";
import { useNavigate } from "react-router-dom";

type CanvasTable = Table & { width?: number; height?: number };

const DEFAULT_STAGE_WIDTH = 1000;
const DEFAULT_STAGE_HEIGHT = 600;
const GRID_SIZE = 40;
const TABLE_PADDING = 12;
const MIN_SCALE = 0.5;
const MAX_SCALE = 2;
const MAX_SEARCH_RADIUS = 40;
const MINIMAP_WIDTH = 220;
const MINIMAP_HEIGHT = 150;

type QuickTemplate = {
  type: TableTypeEnum;
  shape: TableShapeEnum;
};

const toBounds = (table: CanvasTable) => {
  const { tableWidth, tableHeight } = getTableLayout({
    type: table.type || TableTypeEnum.SMALL,
    shape: table.shape || TableShapeEnum.SQUARE,
    width: table.width,
    height: table.height,
  });

  return {
    x: table.x,
    y: table.y,
    width: tableWidth,
    height: tableHeight,
  };
};

const intersects = (
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) => {
  return !(
    a.x + a.width + TABLE_PADDING <= b.x ||
    a.x >= b.x + b.width + TABLE_PADDING ||
    a.y + a.height + TABLE_PADDING <= b.y ||
    a.y >= b.y + b.height + TABLE_PADDING
  );
};

export const AddUpdateAreaPage: React.FC = () => {
  const { id, rowData, setRowData, reload, pageAction, open, setOpen } = usePageState<Area>();
  const [form] = Form.useForm<Area>();
  const store = Form.useWatch("store", form);
  const navigate = useNavigate();
  const [tables, setTables] = useState<CanvasTable[]>([]);
  const [selectedTable, setSelectedTable] = useState<CanvasTable | undefined>(undefined);
  const [scale, setScale] = useState(1);
  const [viewport, setViewport] = useState({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({
    width: DEFAULT_STAGE_WIDTH,
    height: DEFAULT_STAGE_HEIGHT,
  });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; viewportX: number; viewportY: number } | null>(
    null,
  );
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLDivElement | null>(null);
  const minimapDragRef = useRef<{ offsetX: number; offsetY: number } | null>(null);
  const { showFormErrorMessages } = useAppMessage();
  const { currentStore, themeMode } = useGlobalData();
  const { dataById, errors, fetching, getById, creating, create, updating, update } = useAreaStore(
    {
      isLocked: true,
    },
    () => navigate(-1),
  );

  useEffect(() => {
    if (errors?.length) {
      setFormErrors(form, errors);
    }
  }, [errors]);

  useEffect(() => {
    if (!stageWrapRef.current) return;

    const updateCanvasSize = () => {
      if (!stageWrapRef.current) return;
      const rect = stageWrapRef.current.getBoundingClientRect();
      setCanvasSize({
        width: Math.max(1, Math.floor(rect.width)),
        height: Math.max(1, Math.floor(rect.height)),
      });
    };

    updateCanvasSize();
    const observer = new ResizeObserver(updateCanvasSize);
    observer.observe(stageWrapRef.current);

    return () => {
      observer.disconnect();
    };
  }, []);

  const showNotFound = useNotFoundGuard({
    id,
    loading: fetching,
    data: rowData,
  });

  useEffect(() => {
    if (!dataById) return;
    setRowData(dataById);
    setTables(dataById.tables || []);
  }, [dataById]);

  useEffect(() => {
    if (!rowData) return;
    form.setFieldsValue(rowData as any);
  }, [rowData]);

  useEffect(() => {
    if (!id) return;
    getById?.(id);
  }, [id, reload]);

  // ===== handlers =====?
  const handleOpenAdd = () => {
    setSelectedTable(undefined);
    setOpen(true);
  };

  const handleSaveArea = async (values: Area) => {
    if (rowData?.id) {
      update?.({
        ...values,
        tables,
        id: rowData.id,
      });
    } else {
      create?.({
        ...values,
        tables,
      });
    }
  };

  const snapToGrid = (value: number) => Math.round(value / GRID_SIZE) * GRID_SIZE;

  const getViewportCenterInWorld = () => {
    return {
      x: (canvasSize.width / 2 - viewport.x) / scale,
      y: (canvasSize.height / 2 - viewport.y) / scale,
    };
  };

  const canPlaceAt = ({
    tempId,
    x,
    y,
    width,
    height,
  }: {
    tempId: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }) => {
    return !tables.some((table) => {
      if (table.tempId === tempId) return false;
      return intersects({ x, y, width, height }, toBounds(table));
    });
  };

  const findAvailablePosition = (newTable: CanvasTable) => {
    const { tableWidth, tableHeight } = getTableLayout({
      type: newTable.type || TableTypeEnum.SMALL,
      shape: newTable.shape || TableShapeEnum.SQUARE,
      width: newTable.width,
      height: newTable.height,
    });

    const center = getViewportCenterInWorld();
    const originX = snapToGrid(center.x - tableWidth / 2);
    const originY = snapToGrid(center.y - tableHeight / 2);

    for (let radius = 0; radius <= MAX_SEARCH_RADIUS; radius += 1) {
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          if (radius > 0 && Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;

          const x = originX + dx * GRID_SIZE;
          const y = originY + dy * GRID_SIZE;

          if (
            canPlaceAt({ tempId: newTable.tempId, x, y, width: tableWidth, height: tableHeight })
          ) {
            return { x, y };
          }
        }
      }
    }

    return {
      x: originX,
      y: originY,
    };
  };

  const findAvailablePositionAround = (
    newTable: CanvasTable,
    preferredX: number,
    preferredY: number,
  ) => {
    const { tableWidth, tableHeight } = getTableLayout({
      type: newTable.type || TableTypeEnum.SMALL,
      shape: newTable.shape || TableShapeEnum.SQUARE,
      width: newTable.width,
      height: newTable.height,
    });

    const originX = snapToGrid(preferredX - tableWidth / 2);
    const originY = snapToGrid(preferredY - tableHeight / 2);

    for (let radius = 0; radius <= MAX_SEARCH_RADIUS; radius += 1) {
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          if (radius > 0 && Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;

          const x = originX + dx * GRID_SIZE;
          const y = originY + dy * GRID_SIZE;

          if (
            canPlaceAt({ tempId: newTable.tempId, x, y, width: tableWidth, height: tableHeight })
          ) {
            return { x, y };
          }
        }
      }
    }

    return {
      x: originX,
      y: originY,
    };
  };

  const getNextTableName = () => {
    const used = new Set(
      tables.map((table) => Number(table.name)).filter((num) => Number.isInteger(num) && num > 0),
    );

    let next = 1;
    while (used.has(next)) {
      next += 1;
    }

    return String(next);
  };

  const createTableFromTemplate = (template: QuickTemplate): CanvasTable => {
    return {
      tempId: randomId(),
      name: getNextTableName(),
      type: template.type,
      shape: template.shape,
      areaId: rowData?.id,
      storeId: rowData?.storeId || currentStore?.id,
      x: 0,
      y: 0,
      rotation: 0,
    } as CanvasTable;
  };

  const addQuickTableAt = (template: QuickTemplate, worldX: number, worldY: number) => {
    const seededTable = createTableFromTemplate(template);
    const position = findAvailablePositionAround(seededTable, worldX, worldY);
    setTables((prev) => [...prev, { ...seededTable, ...position }]);
  };

  const addTable = (newTable: Table) => {
    const seededTable: CanvasTable = {
      ...newTable,
      x: 0,
      y: 0,
      rotation: 0,
    };

    const position = findAvailablePosition(seededTable);
    setTables((prev) => [...prev, { ...seededTable, ...position }]);
    setOpen(false);
  };

  const updateTable = (patch: Partial<CanvasTable>) => {
    if (patch.tempId === undefined) return;
    const tempId = patch.tempId;
    setTables((prev) =>
      prev.map((table) => (table.tempId === tempId ? { ...table, ...patch } : table)),
    );
  };

  useEffect(() => {
    console.log({ tables });
    if (!selectedTable?.tempId) return;
    const nextSelected = tables.find((table) => table.tempId === selectedTable.tempId);
    setSelectedTable(nextSelected);
  }, [tables, selectedTable?.tempId]);

  const handleZoom = (nextScaleInput: number, pivot?: { x: number; y: number }) => {
    const nextScale = Number(Math.min(MAX_SCALE, Math.max(MIN_SCALE, nextScaleInput)).toFixed(2));
    const anchor = pivot || { x: canvasSize.width / 2, y: canvasSize.height / 2 };

    setViewport((prev) => {
      const worldX = (anchor.x - prev.x) / scale;
      const worldY = (anchor.y - prev.y) / scale;

      return {
        x: anchor.x - worldX * nextScale,
        y: anchor.y - worldY * nextScale,
      };
    });
    setScale(nextScale);
  };

  const gridLines = useMemo(() => {
    const left = -viewport.x / scale;
    const right = (canvasSize.width - viewport.x) / scale;
    const top = -viewport.y / scale;
    const bottom = (canvasSize.height - viewport.y) / scale;

    const fromX = Math.floor(left / GRID_SIZE) * GRID_SIZE - GRID_SIZE * 2;
    const toX = Math.ceil(right / GRID_SIZE) * GRID_SIZE + GRID_SIZE * 2;
    const fromY = Math.floor(top / GRID_SIZE) * GRID_SIZE - GRID_SIZE * 2;
    const toY = Math.ceil(bottom / GRID_SIZE) * GRID_SIZE + GRID_SIZE * 2;

    const lines: React.ReactNode[] = [];
    const lineColor = themeMode === "dark" ? "#444444" : "#d8dee6";

    for (let x = fromX; x <= toX; x += GRID_SIZE) {
      lines.push(
        <Line key={`v-${x}`} points={[x, fromY, x, toY]} stroke={lineColor} strokeWidth={1} />,
      );
    }

    for (let y = fromY; y <= toY; y += GRID_SIZE) {
      lines.push(
        <Line key={`h-${y}`} points={[fromX, y, toX, y]} stroke={lineColor} strokeWidth={1} />,
      );
    }

    return lines;
  }, [viewport.x, viewport.y, scale, canvasSize.width, canvasSize.height, themeMode]);

  const updateStageCursor = (cursor: string) => {
    const container = document.querySelector(".area-stage-container canvas")?.parentElement as
      | HTMLDivElement
      | undefined;
    if (!container) return;
    container.style.cursor = cursor;
  };

  const worldViewport = useMemo(() => {
    return {
      x: -viewport.x / scale,
      y: -viewport.y / scale,
      width: canvasSize.width / scale,
      height: canvasSize.height / scale,
    };
  }, [viewport.x, viewport.y, scale, canvasSize.width, canvasSize.height]);

  const minimapMeta = useMemo(() => {
    const tableBounds = tables.map(toBounds);

    const minX = Math.min(worldViewport.x, ...tableBounds.map((b) => b.x));
    const minY = Math.min(worldViewport.y, ...tableBounds.map((b) => b.y));
    const maxX = Math.max(
      worldViewport.x + worldViewport.width,
      ...tableBounds.map((b) => b.x + b.width),
    );
    const maxY = Math.max(
      worldViewport.y + worldViewport.height,
      ...tableBounds.map((b) => b.y + b.height),
    );

    const padding = 80;
    const worldMinX = minX - padding;
    const worldMinY = minY - padding;
    const worldMaxX = maxX + padding;
    const worldMaxY = maxY + padding;
    const worldWidth = Math.max(1, worldMaxX - worldMinX);
    const worldHeight = Math.max(1, worldMaxY - worldMinY);

    const scaleToMini = Math.min(MINIMAP_WIDTH / worldWidth, MINIMAP_HEIGHT / worldHeight);
    const contentWidth = worldWidth * scaleToMini;
    const contentHeight = worldHeight * scaleToMini;
    const offsetX = (MINIMAP_WIDTH - contentWidth) / 2;
    const offsetY = (MINIMAP_HEIGHT - contentHeight) / 2;

    const worldToMini = (x: number, y: number) => {
      return {
        x: offsetX + (x - worldMinX) * scaleToMini,
        y: offsetY + (y - worldMinY) * scaleToMini,
      };
    };

    const viewTopLeft = worldToMini(worldViewport.x, worldViewport.y);

    return {
      worldMinX,
      worldMinY,
      worldWidth,
      worldHeight,
      scaleToMini,
      offsetX,
      offsetY,
      viewportRect: {
        x: viewTopLeft.x,
        y: viewTopLeft.y,
        width: worldViewport.width * scaleToMini,
        height: worldViewport.height * scaleToMini,
      },
      worldToMini,
    };
  }, [tables, worldViewport]);

  const tableWorldCenter = useMemo(() => {
    if (!tables.length) {
      return { x: 0, y: 0 };
    }

    const bounds = tables.map(toBounds);
    const minX = Math.min(...bounds.map((b) => b.x));
    const minY = Math.min(...bounds.map((b) => b.y));
    const maxX = Math.max(...bounds.map((b) => b.x + b.width));
    const maxY = Math.max(...bounds.map((b) => b.y + b.height));

    return {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
    };
  }, [tables]);

  useEffect(() => {
    const onMouseMove = (event: MouseEvent) => {
      if (!minimapDragRef.current || !minimapRef.current) return;

      const rect = minimapRef.current.getBoundingClientRect();
      const nextLeftRaw = event.clientX - rect.left - minimapDragRef.current.offsetX;
      const nextTopRaw = event.clientY - rect.top - minimapDragRef.current.offsetY;

      const maxLeft = MINIMAP_WIDTH - minimapMeta.viewportRect.width;
      const maxTop = MINIMAP_HEIGHT - minimapMeta.viewportRect.height;

      const nextLeft = Math.max(0, Math.min(nextLeftRaw, maxLeft));
      const nextTop = Math.max(0, Math.min(nextTopRaw, maxTop));

      const viewWorldX =
        minimapMeta.worldMinX + (nextLeft - minimapMeta.offsetX) / minimapMeta.scaleToMini;
      const viewWorldY =
        minimapMeta.worldMinY + (nextTop - minimapMeta.offsetY) / minimapMeta.scaleToMini;

      setViewport({
        x: -viewWorldX * scale,
        y: -viewWorldY * scale,
      });
    };

    const onMouseUp = () => {
      minimapDragRef.current = null;
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [minimapMeta, scale]);

  const handleDropQuickTable: React.DragEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault();
    const raw = event.dataTransfer.getData("application/x-table-template");
    if (!raw || !stageWrapRef.current) return;

    const template = JSON.parse(raw) as QuickTemplate;
    const rect = stageWrapRef.current.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;

    const worldX = (localX - viewport.x) / scale;
    const worldY = (localY - viewport.y) / scale;
    addQuickTableAt(template, worldX, worldY);
  };

  if (showNotFound) return <NotFoundData />;

  return (
    <div className="flex h-full w-full bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* ===== LEFT SIDEBAR ===== */}
      <div className="w-64 border-r border-slate-200 p-4 flex flex-col gap-4 bg-panel dark:bg-slate-900 dark:border-slate-700">
        <Button type="primary" className={CLASSNAME.inputHeight} onClick={handleOpenAdd}>
          + Thêm bàn mới
        </Button>

        <div className="border border-slate-200 rounded-xl p-3 bg-white dark:bg-slate-900 dark:border-slate-700">
          <div className="text-sm text-gray-500 dark:text-slate-400">Capacity</div>
          <div className="text-xl font-bold">{tables.length} bàn</div>
        </div>

        {/* QUICK ADD */}
        <div className="flex flex-col">
          <div className="text-sm font-semibold mb-2">Thêm nhanh</div>
          <div className="flex flex-col gap-2">
            {Object.entries(TableTypeEnum).map(([typeKey, typeValue]) => (
              <div key={`quick-group-${typeKey}`} className="flex flex-col gap-1">
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 pl-1">
                  {tableTypeMap[typeValue]}
                </span>
                <div className="grid grid-cols-3 gap-3">
                  {Object.entries(TableShapeEnum).map(([shapeKey, shapeValue]) => {
                    const template = { type: typeValue, shape: shapeValue } as QuickTemplate;
                    const { tableWidth, tableHeight } = getTableLayout({
                      type: template.type,
                      shape: template.shape,
                      preview: true,
                    });

                    return (
                      <div
                        key={`quick-${typeKey}-${shapeKey}`}
                        draggable
                        onDragStart={(event) => {
                          event.dataTransfer.effectAllowed = "copy";
                          event.dataTransfer.setData(
                            "application/x-table-template",
                            JSON.stringify(template),
                          );
                        }}
                        className="border border-slate-200 rounded-md p-2 cursor-grab active:cursor-grabbing hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/70"
                        title="Kéo thả vào canvas để thêm bàn"
                      >
                        <div className="h-12 flex items-center justify-center">
                          <div
                            className={`bg-gray-200 border border-gray-300 dark:bg-slate-700 dark:border-slate-600 ${
                              template.shape === TableShapeEnum.ROUND
                                ? "rounded-full"
                                : template.shape === TableShapeEnum.SQUARE
                                  ? "rounded-md"
                                  : "rounded-sm"
                            }`}
                            style={{
                              width: Math.max(18, Math.round(tableWidth / 6)),
                              height: Math.max(18, Math.round(tableHeight / 6)),
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* MAP */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="font-semibold mb-2">Mini map</div>
            <button
              className="text-xs text-blue-500 dark:text-blue-400 hover:underline"
              onClick={() => {
                setViewport({
                  x: -tableWorldCenter.x * scale + canvasSize.width / 2,
                  y: -tableWorldCenter.y * scale + canvasSize.height / 2,
                });
              }}
            >
              Về giữa
            </button>
          </div>
          <div
            ref={minimapRef}
            className="relative rounded border border-slate-200 bg-panel dark:bg-slate-800 dark:border-slate-700 overflow-hidden"
            style={{ width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }}
          >
            {tables.map((table) => {
              const bounds = toBounds(table);
              const point = minimapMeta.worldToMini(
                bounds.x + bounds.width / 2,
                bounds.y + bounds.height / 2,
              );

              return (
                <div
                  key={`mini-dot-${table.id}`}
                  className="absolute rounded-full bg-blue-500"
                  style={{
                    width: 6,
                    height: 6,
                    left: point.x - 3,
                    top: point.y - 3,
                  }}
                />
              );
            })}

            <div
              className="absolute border-2 border-blue-500/90 bg-blue-200/20 cursor-move"
              style={{
                left: minimapMeta.viewportRect.x,
                top: minimapMeta.viewportRect.y,
                width: minimapMeta.viewportRect.width,
                height: minimapMeta.viewportRect.height,
              }}
              onMouseDown={(event) => {
                const rectEl = event.currentTarget.getBoundingClientRect();
                minimapDragRef.current = {
                  offsetX: event.clientX - rectEl.left,
                  offsetY: event.clientY - rectEl.top,
                };
              }}
            />
          </div>
        </div>
      </div>

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* HEADER */}
        <Form
          form={form}
          onFinish={handleSaveArea}
          onFinishFailed={showFormErrorMessages}
          className="flex items-center justify-between gap-4 p-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          {!currentStore && (
            <>
              <Form.Item
                name="storeId"
                noStyle
                rules={[{ required: true, message: "Vui lòng chọn cửa hàng" }]}
              >
                <StoreSelect
                  className="!w-64"
                  defaultData={store}
                  onChangeData={(value) => form.setFieldValue("store", value)}
                />
              </Form.Item>
              <Form.Item name="store" hidden />
            </>
          )}
          <Form.Item
            name="name"
            noStyle
            rules={[{ required: true, message: "Vui lòng nhập tên khu vực" }]}
          >
            <Input className={`w-64 ${CLASSNAME.inputHeight}`} placeholder="Tên khu vực" />
          </Form.Item>

          <div className="flex items-center gap-4 ml-auto mx-0">
            <Button
              htmlType="button"
              className={CLASSNAME.inputHeight}
              onClick={() => handleZoom(scale - 0.1)}
            >
              -
            </Button>
            <div className="w-16 text-center text-sm text-slate-600 dark:text-slate-300">
              {Math.round(scale * 100)}%
            </div>
            <Button
              htmlType="button"
              className={CLASSNAME.inputHeight}
              onClick={() => handleZoom(scale + 0.1)}
            >
              +
            </Button>
            <Button
              htmlType="button"
              className={CLASSNAME.inputHeight}
              onClick={() => {
                setViewport({ x: 0, y: 0 });
                setScale(1);
              }}
            >
              Reset
            </Button>

            <SubmitButton
              loading={creating || updating}
              cancelText="Quay lại"
              cancelIcon={<ArrowUturnLeftIcon className="h-4" />}
              onCancel={() => navigate(-1)}
            />
          </div>
        </Form>

        {/* CANVAS */}
        <div className="flex-1 min-h-0 bg-slate-50 dark:bg-slate-950">
          <div
            ref={stageWrapRef}
            className="w-full h-full"
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDropQuickTable}
          >
            <Stage
              className="area-stage-container"
              width={canvasSize.width}
              height={canvasSize.height}
              onMouseDown={(e) => {
                if (e.target === e.target.getStage()) {
                  setSelectedTable(undefined);

                  const point = e.target.getStage()?.getPointerPosition();
                  if (!point) return;
                  panStartRef.current = {
                    x: point.x,
                    y: point.y,
                    viewportX: viewport.x,
                    viewportY: viewport.y,
                  };
                  setIsPanning(true);
                  updateStageCursor("grabbing");
                }
              }}
              onMouseMove={(e) => {
                if (!isPanning || !panStartRef.current) return;
                const point = e.target.getStage()?.getPointerPosition();
                if (!point) return;

                const deltaX = point.x - panStartRef.current.x;
                const deltaY = point.y - panStartRef.current.y;

                setViewport({
                  x: panStartRef.current.viewportX + deltaX,
                  y: panStartRef.current.viewportY + deltaY,
                });
              }}
              onMouseUp={() => {
                setIsPanning(false);
                panStartRef.current = null;
                updateStageCursor("default");
              }}
              onMouseLeave={() => {
                setIsPanning(false);
                panStartRef.current = null;
                updateStageCursor("default");
              }}
              onWheel={(e) => {
                e.evt.preventDefault();
                const direction = e.evt.deltaY > 0 ? -1 : 1;
                const pointer = e.target.getStage()?.getPointerPosition();
                handleZoom(scale + direction * 0.05, pointer || undefined);
              }}
            >
              <Layer listening={false}>
                <Group x={viewport.x} y={viewport.y} scaleX={scale} scaleY={scale}>
                  {gridLines}
                </Group>
              </Layer>
              <Layer>
                <Group x={viewport.x} y={viewport.y} scaleX={scale} scaleY={scale}>
                  {tables.map((table) => (
                    <TableNode
                      key={table.tempId}
                      table={table}
                      isSelected={table.tempId === selectedTable?.tempId}
                      onSelect={() => setSelectedTable(table)}
                      onChange={updateTable}
                      gridSize={GRID_SIZE}
                      canPlaceAt={canPlaceAt}
                    />
                  ))}
                </Group>
              </Layer>
            </Stage>
          </div>
        </div>
      </div>

      {/* ===== FLOATING TOOLBAR ===== */}
      {selectedTable && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-panel dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg rounded-xl px-4 py-2 flex gap-4">
          <Button
            onClick={() =>
              updateTable({
                tempId: selectedTable.tempId,
                rotation:
                  (tables.find((t) => t.tempId === selectedTable.tempId)?.rotation || 0) + 45,
              })
            }
          >
            <Icon
              icon="material-symbols-light:rotate-90-degrees-cw-outline"
              width="16"
              height="16"
            />
            Xoay
          </Button>

          <Button
            onClick={() => {
              setOpen(true);
            }}
          >
            <PencilIcon className="h-4" />
            Chỉnh sửa
          </Button>

          <Button
            danger
            onClick={() => {
              setTables((prev) => prev.filter((t) => t.tempId !== selectedTable.tempId));
              setSelectedTable(undefined);
            }}
          >
            <TrashIcon className="h-4" />
            Xóa
          </Button>
        </div>
      )}

      <AddUpdateTableModal
        open={open}
        editData={selectedTable}
        onAdd={addTable}
        onEdit={updateTable}
        onClose={pageAction.handleClose}
      />
    </div>
  );
};
