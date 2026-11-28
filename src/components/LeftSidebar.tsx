import React, { useMemo, useState } from 'react';
import { GripVertical, Plus, Search } from 'lucide-react';
import { WIDGET_TEMPLATES } from '../data/defaultFhemDevices';
import { DragPayload, FhemDevice, WidgetType } from '../types/ftui';
import { WidgetIcon } from './WidgetIcons';

interface LeftSidebarProps {
  devices: FhemDevice[];
  onQuickAddDevice: (device: FhemDevice) => void;
  onQuickAddWidget: (type: WidgetType) => void;
  onOpenImportDevices: () => void;
  onOpenConfigAnalyzer: () => void;
}

function getDeviceSummary(device: FhemDevice): string {
  const r = device.readings;
  if ('measured-temp' in r) return `${r['measured-temp']}°C · Soll ${r['desired-temp'] ?? '–'}°C`;
  if ('temp_c' in r) return `${r.temp_c}°C${r.condition ? ` · ${r.condition}` : ''}`;
  if ('power' in r) return `${r.power} W`;
  if ('pct' in r && device.category === 'shutter') return `${r.pct}% geöffnet`;
  if ('pct' in r && device.category === 'light') return r.state === 'on' ? `An · ${r.pct}%` : 'Aus';
  if ('temperature' in r) return `${r.temperature}°C`;
  if (r.state === 'open') return 'Offen';
  if (r.state === 'closed') return 'Geschlossen';
  if (r.state === 'tilted') return 'Gekippt';
  if (r.state === 'on') return 'An';
  if (r.state === 'off') return 'Aus';
  return String(r.state ?? '–');
}

function getDeviceIcon(category: FhemDevice['category']) {
  switch (category) {
    case 'light':
      return 'lightbulb' as const;
    case 'climate':
      return 'thermometer' as const;
    case 'shutter':
      return 'blinds' as const;
    case 'energy':
      return 'zap' as const;
    case 'contact':
      return 'door' as const;
    case 'media':
      return 'music' as const;
    case 'weather':
      return 'cloud' as const;
    case 'scene':
      return 'play' as const;
    default:
      return 'activity' as const;
  }
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  devices,
  onQuickAddDevice,
  onQuickAddWidget,
  onOpenImportDevices,
  onOpenConfigAnalyzer,
}) => {
  const [tab, setTab] = useState<'devices' | 'widgets'>('devices');
  const [search, setSearch] = useState('');
  const [selectedRoom, setSelectedRoom] = useState<string>('Alle');

  const rooms = useMemo(() => {
    const unique = Array.from(new Set(devices.map((d) => d.room))).sort();
    return ['Alle', ...unique];
  }, [devices]);

  const filteredDevices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      if (selectedRoom !== 'Alle' && d.room !== selectedRoom) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.alias.toLowerCase().includes(q) ||
        d.fhemType.toLowerCase().includes(q) ||
        d.room.toLowerCase().includes(q)
      );
    });
  }, [devices, search, selectedRoom]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return WIDGET_TEMPLATES;
    return WIDGET_TEMPLATES.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.ftuiTag.toLowerCase().includes(q)
    );
  }, [search]);

  const handleDragStart = (e: React.DragEvent, payload: DragPayload) => {
    e.dataTransfer.setData('application/x-ftui-drag', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside className="w-[272px] shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111621] flex flex-col h-full overflow-hidden">
      {/* Segmented Tabs */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800/90 space-y-2.5">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab('devices')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'devices'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            FHEM Geräte ({devices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('widgets')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'widgets'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Widgets ({WIDGET_TEMPLATES.length})
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'devices' ? 'Gerät, Raum oder Typ suchen...' : 'Widget suchen...'}
            className="w-full h-9 pl-9 pr-3 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
          />
        </div>

        {/* Room filter for devices */}
        {tab === 'devices' && (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {rooms.map((room) => (
              <button
                key={room}
                type="button"
                onClick={() => setSelectedRoom(room)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedRoom === room
                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                {room}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Hint bar */}
      <div className="px-3.5 py-2 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800/60 flex items-center justify-between">
        <span>Per Drag & Drop ins Raster ziehen</span>
        {tab === 'devices' && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenConfigAnalyzer}
              className="text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer whitespace-nowrap"
            >
              fhem.cfg
            </button>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <button
              type="button"
              onClick={onOpenImportDevices}
              className="text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer whitespace-nowrap"
            >
              jsonlist2
            </button>
          </div>
        )}
      </div>

      {/* Draggable List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {tab === 'devices' ? (
          filteredDevices.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Keine passenden FHEM-Geräte gefunden.
              </p>
            </div>
          ) : (
            filteredDevices.map((device) => (
              <div
                key={device.name}
                draggable
                onDragStart={(e) =>
                  handleDragStart(e, { source: 'device', deviceName: device.name })
                }
                className="group flex items-center gap-2.5 p-2.5 rounded-xl border border-transparent hover:border-slate-200 dark:hover:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/70 transition-all cursor-grab active:cursor-grabbing select-none"
              >
                <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-700 group-hover:text-slate-400 shrink-0" />
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <WidgetIcon name={getDeviceIcon(device.category)} className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {device.alias}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1 mt-0.5">
                    <span className="font-mono truncate">{device.name}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5 tabular-nums">
                    {device.room} · {getDeviceSummary(device)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onQuickAddDevice(device)}
                  title="Auf Dashboard einfügen"
                  aria-label={`${device.alias} hinzufügen`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-7 h-7 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 hover:bg-sky-500 hover:text-white flex items-center justify-center transition-all shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )
        ) : (
          filteredTemplates.map((tpl) => (
            <div
              key={tpl.type}
              draggable
              onDragStart={(e) =>
                handleDragStart(e, { source: 'widget-template', widgetType: tpl.type })
              }
              className="group flex items-center gap-2.5 p-2.5 rounded-xl border border-transparent hover:border-slate-200 dark:hover:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/70 transition-all cursor-grab active:cursor-grabbing select-none"
            >
              <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-700 group-hover:text-slate-400 shrink-0" />
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <WidgetIcon name={tpl.defaultIcon} className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {tpl.label}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {tpl.description}
                </div>
                <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500 truncate mt-0.5">
                  &lt;{tpl.ftuiTag}&gt; · {tpl.defaultSize.colSpan}×{tpl.defaultSize.rowSpan}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onQuickAddWidget(tpl.type)}
                title="Widget auf Dashboard einfügen"
                aria-label={`${tpl.label} hinzufügen`}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-7 h-7 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 hover:bg-sky-500 hover:text-white flex items-center justify-center transition-all shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
