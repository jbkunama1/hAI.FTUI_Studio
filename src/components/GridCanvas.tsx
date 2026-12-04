import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, GripHorizontal, Trash2 } from 'lucide-react';
import { getDashboardStyleConfig } from '../data/dashboardTemplates';
import { getPatternCssStyle, isValidBackgroundUrl } from '../data/pageBackgrounds';
import {
  DashboardPage,
  DashboardStyleId,
  DashboardWidget,
  DragPayload,
  FhemDevice,
  WidgetType,
} from '../types/ftui';
import { WidgetRenderer } from './widgets/WidgetRenderer';

interface GridCanvasProps {
  page: DashboardPage;
  pages?: DashboardPage[];
  devices: FhemDevice[];
  theme: 'dark' | 'light';
  dashboardStyle?: DashboardStyleId;
  selectedWidgetId: string | null;
  isEditorMode: boolean;
  onSelectWidget: (id: string | null) => void;
  onSelectPage?: (pageId: string) => void;
  onDropNewDevice: (deviceName: string, col: number, row: number) => void;
  onDropNewTemplate: (widgetType: WidgetType, col: number, row: number) => void;
  onMoveWidget: (widgetId: string, col: number, row: number) => void;
  onResizeWidget: (widgetId: string, colSpan: number, rowSpan: number) => void;
  onDuplicateWidget: (widgetId: string) => void;
  onDeleteWidget: (widgetId: string) => void;
  onCommand: (deviceName: string, reading: string, value: string | number) => void;
  onSceneTrigger: (widget: DashboardWidget) => void;
}

export const GridCanvas: React.FC<GridCanvasProps> = ({
  page,
  pages,
  devices,
  theme,
  dashboardStyle = 'lovelace',
  selectedWidgetId,
  isEditorMode,
  onSelectWidget,
  onSelectPage,
  onDropNewDevice,
  onDropNewTemplate,
  onMoveWidget,
  onResizeWidget,
  onDuplicateWidget,
  onDeleteWidget,
  onCommand,
  onSceneTrigger,
}) => {
  const styleCfg = getDashboardStyleConfig(dashboardStyle);
  const gapPx = styleCfg.gapPx;
  const gridRef = useRef<HTMLDivElement>(null);
  const [bgImageError, setBgImageError] = useState(false);
  const [dropPreview, setDropPreview] = useState<{
    col: number;
    row: number;
    colSpan: number;
    rowSpan: number;
  } | null>(null);
  const [draggingWidgetId, setDraggingWidgetId] = useState<string | null>(null);

  const bg = page.background;
  const hasImageBg =
    bg?.type === 'image' && Boolean(bg.imageUrl && isValidBackgroundUrl(bg.imageUrl));
  const hasPatternBg = bg?.type === 'pattern' && Boolean(bg.patternId);

  useEffect(() => {
    setBgImageError(false);
  }, [bg?.imageUrl, page.id]);

  const deviceMap = useMemo(() => {
    const map = new Map<string, FhemDevice>();
    for (const d of devices) map.set(d.name, d);
    return map;
  }, [devices]);

  const maxUsedRow = useMemo(() => {
    return page.widgets.reduce((acc, w) => Math.max(acc, w.row + w.rowSpan - 1), 0);
  }, [page.widgets]);

  const visibleRows = isEditorMode ? Math.max(5, maxUsedRow + 2) : Math.max(1, maxUsedRow);

  const calcCellFromClientPoint = (clientX: number, clientY: number) => {
    const el = gridRef.current;
    if (!el) return { col: 1, row: 1 };
    const rect = el.getBoundingClientRect();
    const relX = Math.max(0, clientX - rect.left);
    const relY = Math.max(0, clientY - rect.top);
    const colWidth = (rect.width - gapPx * (page.columns - 1)) / page.columns;
    const col = Math.min(page.columns, Math.max(1, Math.floor(relX / (colWidth + gapPx)) + 1));
    const row = Math.max(1, Math.floor(relY / (page.rowHeight + gapPx)) + 1);
    return { col, row };
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!isEditorMode) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = draggingWidgetId ? 'move' : 'copy';

    const { col, row } = calcCellFromClientPoint(e.clientX, e.clientY);

    let colSpan = 2;
    let rowSpan = 1;
    if (draggingWidgetId) {
      const existing = page.widgets.find((w) => w.id === draggingWidgetId);
      if (existing) {
        colSpan = existing.colSpan;
        rowSpan = existing.rowSpan;
      }
    }

    const clampedCol = Math.min(Math.max(1, col), Math.max(1, page.columns - colSpan + 1));
    setDropPreview({ col: clampedCol, row, colSpan, rowSpan });
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!gridRef.current?.contains(e.relatedTarget as Node)) {
      setDropPreview(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!isEditorMode) return;
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/x-ftui-drag');
    const target = dropPreview || { ...calcCellFromClientPoint(e.clientX, e.clientY), colSpan: 2, rowSpan: 1 };
    setDropPreview(null);
    setDraggingWidgetId(null);

    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as DragPayload;
      if (payload.source === 'device' && payload.deviceName) {
        onDropNewDevice(payload.deviceName, target.col, target.row);
      } else if (payload.source === 'widget-template' && payload.widgetType) {
        onDropNewTemplate(payload.widgetType, target.col, target.row);
      } else if (payload.source === 'canvas-widget' && payload.widgetId) {
        onMoveWidget(payload.widgetId, target.col, target.row);
      }
    } catch {
      // Ignore malformed drag data
    }
  };

  const handleWidgetDragStart = (e: React.DragEvent, widget: DashboardWidget) => {
    if (!isEditorMode) return;
    const payload: DragPayload = { source: 'canvas-widget', widgetId: widget.id };
    e.dataTransfer.setData('application/x-ftui-drag', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';
    setDraggingWidgetId(widget.id);
    onSelectWidget(widget.id);
  };

  const handleResizeStart = (e: React.MouseEvent, widget: DashboardWidget) => {
    e.stopPropagation();
    e.preventDefault();
    const el = gridRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const colUnit = (rect.width + gapPx) / page.columns;
    const rowUnit = page.rowHeight + gapPx;
    const startX = e.clientX;
    const startY = e.clientY;
    const startColSpan = widget.colSpan;
    const startRowSpan = widget.rowSpan;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const nextColSpan = Math.max(
        1,
        Math.min(page.columns - widget.col + 1, startColSpan + Math.round(dx / colUnit))
      );
      const nextRowSpan = Math.max(1, Math.min(4, startRowSpan + Math.round(dy / rowUnit)));
      if (nextColSpan !== widget.colSpan || nextRowSpan !== widget.rowSpan) {
        onResizeWidget(widget.id, nextColSpan, nextRowSpan);
      }
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const backgroundSlots = useMemo(() => {
    if (!isEditorMode) return [];
    const cells: { col: number; row: number }[] = [];
    for (let r = 1; r <= visibleRows; r++) {
      for (let c = 1; c <= page.columns; c++) {
        cells.push({ col: c, row: r });
      }
    }
    return cells;
  }, [isEditorMode, visibleRows, page.columns]);

  const patternStyle =
    hasPatternBg && bg?.patternId ? getPatternCssStyle(bg.patternId, theme) : undefined;
  const overlayAlpha = Math.max(0, Math.min(85, bg?.overlayOpacity ?? 45)) / 100;
  const blurPx = Math.max(0, Math.min(16, bg?.blur ?? 0));

  return (
    <div
      className={`relative flex-1 overflow-hidden flex flex-col transition-colors duration-200 ${styleCfg.canvasBgClass}`}
      onClick={() => isEditorMode && onSelectWidget(null)}
    >
      {/* Background Layer (Pattern or Wallpaper Image) */}
      {hasPatternBg && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={patternStyle}
        />
      )}

      {hasImageBg && bg?.imageUrl && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          {!bgImageError ? (
            <img
              src={bg.imageUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBgImageError(true)}
              className="w-full h-full object-cover transition-all duration-300"
              style={{
                filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
                transform: blurPx > 0 ? 'scale(1.06)' : undefined,
              }}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-slate-900 dark:via-[#0E1525] dark:to-slate-950" />
          )}
          <div
            className="absolute inset-0 transition-opacity duration-200"
            style={{
              backgroundColor:
                theme === 'dark'
                  ? `rgba(11, 15, 23, ${overlayAlpha})`
                  : `rgba(244, 246, 249, ${overlayAlpha})`,
            }}
          />
        </div>
      )}

      <div className="relative z-10 flex-1 overflow-auto p-6">
        <div className="max-w-[1280px] mx-auto">
          {page.widgets.length === 0 && !isEditorMode ? (
            <div className="py-24 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/75 dark:bg-slate-900/60 backdrop-blur-md">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Diese Seite enthält noch keine Kacheln.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Wechsle in den Editor und ziehe deine FHEM-Geräte per Drag & Drop ins Raster.
              </p>
            </div>
          ) : (
            <div
              ref={gridRef}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className="relative grid"
              style={{
                gridTemplateColumns: `repeat(${page.columns}, minmax(0, 1fr))`,
                gridAutoRows: `${page.rowHeight}px`,
                gap: `${gapPx}px`,
              }}
            >
              {/* Editor guide grid cells */}
              {isEditorMode &&
                backgroundSlots.map((slot) => (
                  <div
                    key={`slot-${slot.row}-${slot.col}`}
                    style={{ gridColumn: slot.col, gridRow: slot.row }}
                    className={`pointer-events-none ${
                      hasImageBg
                        ? `${styleCfg.tileRadiusClass} border border-dashed border-white/25 dark:border-white/15 bg-white/10 dark:bg-black/15`
                        : styleCfg.slotClass
                    }`}
                  />
                ))}

              {/* Drop target preview ghost */}
              {isEditorMode && dropPreview && (
                <div
                  style={{
                    gridColumn: `${dropPreview.col} / span ${Math.min(
                      dropPreview.colSpan,
                      page.columns - dropPreview.col + 1
                    )}`,
                    gridRow: `${dropPreview.row} / span ${dropPreview.rowSpan}`,
                  }}
                  className={`z-20 ${styleCfg.tileRadiusClass} border-2 border-sky-500 bg-sky-500/18 backdrop-blur-xs pointer-events-none flex items-center justify-center transition-all duration-100`}
                >
                  <span className="font-mono text-xs font-medium text-sky-700 dark:text-sky-200 tabular-nums">
                    Spalte {dropPreview.col} · Zeile {dropPreview.row}
                  </span>
                </div>
              )}

              {/* Dashboard Tiles */}
              {page.widgets.map((widget) => {
                const isSelected = isEditorMode && selectedWidgetId === widget.id;
                const isDragging = draggingWidgetId === widget.id;
                const clampedCol = Math.min(widget.col, page.columns);
                const clampedSpan = Math.min(widget.colSpan, page.columns - clampedCol + 1);

                return (
                  <div
                    key={widget.id}
                    draggable={isEditorMode}
                    onDragStart={(e) => handleWidgetDragStart(e, widget)}
                    onDragEnd={() => {
                      setDraggingWidgetId(null);
                      setDropPreview(null);
                    }}
                    onClick={(e) => {
                      if (!isEditorMode) return;
                      e.stopPropagation();
                      onSelectWidget(widget.id);
                    }}
                    style={{
                      gridColumn: `${clampedCol} / span ${clampedSpan}`,
                      gridRow: `${widget.row} / span ${widget.rowSpan}`,
                    }}
                    className={`group relative z-10 ${styleCfg.tileRadiusClass} border transition-all duration-150 ${
                      hasImageBg ? styleCfg.tileSurfaceWithImageClass : styleCfg.tileSurfaceClass
                    } ${
                      isSelected
                        ? 'border-sky-500 ring-2 ring-sky-500/25 shadow-md'
                        : hasImageBg
                        ? styleCfg.tileBorderWithImageClass
                        : styleCfg.tileBorderClass
                    } ${isDragging ? 'opacity-45 scale-[0.98]' : 'opacity-100'} ${
                      isEditorMode ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                  >
                  <WidgetRenderer
                    widget={widget}
                    device={deviceMap.get(widget.deviceName)}
                    dashboardStyle={dashboardStyle}
                    pages={pages}
                    activePageId={page.id}
                    onSelectPage={onSelectPage}
                    onCommand={onCommand}
                    onSceneTrigger={onSceneTrigger}
                    isEditorMode={isEditorMode}
                  />

                  {/* Editor Overlay Controls (Hover / Selected) */}
                  {isEditorMode && (
                    <>
                      <div
                        className={`absolute -top-3 right-2.5 flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white shadow-md border border-slate-700/80 transition-opacity duration-150 ${
                          isSelected
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-100'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        <span
                          className="px-1 text-slate-400 flex items-center"
                          title="Kachel verschieben"
                        >
                          <GripHorizontal className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-mono text-[10px] text-slate-300 tabular-nums pr-1">
                          {clampedSpan}×{widget.rowSpan}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDuplicateWidget(widget.id)}
                          title="Duplizieren"
                          aria-label="Kachel duplizieren"
                          className="p-1 rounded hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteWidget(widget.id)}
                          title="Entfernen"
                          aria-label="Kachel entfernen"
                          className="p-1 rounded hover:bg-rose-500/30 text-slate-300 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Bottom-right resize handle */}
                      <div
                        onMouseDown={(e) => handleResizeStart(e, widget)}
                        onClick={(e) => e.stopPropagation()}
                        title="Größe ändern (ziehen)"
                        className={`absolute bottom-1 right-1 w-5 h-5 cursor-nwse-resize flex items-end justify-end p-1 transition-opacity ${
                          isSelected
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-80'
                        }`}
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10" className="text-slate-400 dark:text-slate-500">
                          <path
                            d="M9 1L1 9M9 5L5 9"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                    </>
                  )}
                </div>
              );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
