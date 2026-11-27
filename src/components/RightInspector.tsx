import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, Trash2 } from 'lucide-react';
import { WIDGET_TEMPLATES } from '../data/defaultFhemDevices';
import {
  DashboardPage,
  DashboardWidget,
  FhemDevice,
  WeatherDisplayConfig,
  WeatherModulePreset,
  WidgetAccent,
  WidgetIconName,
  WidgetType,
} from '../types/ftui';
import { generateWidgetFtuiSnippet } from '../utils/ftuiExport';
import { BackgroundPicker } from './BackgroundPicker';
import { WIDGET_ICON_OPTIONS, WidgetIcon } from './WidgetIcons';

interface RightInspectorProps {
  page: DashboardPage;
  theme: 'dark' | 'light';
  selectedWidget: DashboardWidget | null;
  devices: FhemDevice[];
  onUpdateWidget: (widgetId: string, patch: Partial<DashboardWidget>) => void;
  onDeleteWidget: (widgetId: string) => void;
  onUpdatePage: (patch: Partial<DashboardPage>) => void;
}

const ACCENTS: { id: WidgetAccent; label: string; dot: string }[] = [
  { id: 'amber', label: 'Bernstein', dot: 'bg-amber-500' },
  { id: 'sky', label: 'Himmelblau', dot: 'bg-sky-500' },
  { id: 'emerald', label: 'Smaragd', dot: 'bg-emerald-500' },
  { id: 'indigo', label: 'Indigo', dot: 'bg-indigo-500' },
  { id: 'rose', label: 'Koralle', dot: 'bg-rose-500' },
  { id: 'slate', label: 'Schiefer', dot: 'bg-slate-500' },
];

export const RightInspector: React.FC<RightInspectorProps> = ({
  page,
  theme,
  selectedWidget,
  devices,
  onUpdateWidget,
  onDeleteWidget,
  onUpdatePage,
}) => {
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.name === selectedWidget?.deviceName),
    [devices, selectedWidget?.deviceName]
  );

  const readingKeys = useMemo(() => {
    if (!selectedDevice) return ['state'];
    const keys = Object.keys(selectedDevice.readings);
    return keys.length > 0 ? keys : ['state'];
  }, [selectedDevice]);

  const snippet = useMemo(() => {
    if (!selectedWidget) return '';
    return generateWidgetFtuiSnippet(selectedWidget, '');
  }, [selectedWidget]);

  const handleCopySnippet = () => {
    if (!snippet) return;
    navigator.clipboard.writeText(snippet).catch(() => {});
    setCopiedSnippet(true);
    window.setTimeout(() => setCopiedSnippet(false), 1500);
  };

  if (!selectedWidget) {
    return (
      <aside className="w-[296px] shrink-0 border-l border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111621] p-4 overflow-y-auto h-full">
        <div className="pb-3 border-b border-slate-200 dark:border-slate-800/80">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Seiteneinstellungen
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Wähle eine Kachel im Raster aus, um FHEM-Gerät, Readings und FTUI3-Optionen anzupassen.
          </p>
        </div>

        <div className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Seitenname
            </label>
            <input
              type="text"
              value={page.name}
              onChange={(e) => onUpdatePage({ name: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Spalten im Raster (<span className="font-mono">ftui-grid</span>)
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[4, 6, 8].map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => onUpdatePage({ columns: cols })}
                  className={`h-9 rounded-lg text-xs font-mono font-medium border transition-colors cursor-pointer ${
                    page.columns === cols
                      ? 'border-sky-500 bg-sky-500/12 text-sky-600 dark:text-sky-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  {cols} Spalten
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Zeilenhöhe
              </label>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {page.rowHeight} px
              </span>
            </div>
            <input
              type="range"
              min={104}
              max={172}
              step={4}
              value={page.rowHeight}
              onChange={(e) => onUpdatePage({ rowHeight: Number(e.target.value) })}
              className="w-full accent-sky-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80">
            <BackgroundPicker
              background={page.background}
              theme={theme}
              compact
              onChange={(nextBg) => onUpdatePage({ background: nextBg })}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Kacheln auf dieser Seite</span>
              <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {page.widgets.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Verknüpfte FHEM-Geräte</span>
              <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {new Set(page.widgets.map((w) => w.deviceName).filter(Boolean)).size}
              </span>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-[296px] shrink-0 border-l border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111621] flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800/90 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
            Kachel bearbeiten
          </h2>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
            {selectedWidget.deviceName || 'Kein Gerät gebunden'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDeleteWidget(selectedWidget.id)}
          title="Kachel löschen"
          aria-label="Kachel löschen"
          className="w-8 h-8 rounded-lg hover:bg-rose-500/12 text-slate-400 hover:text-rose-500 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Title & Subtitle */}
        <div className="space-y-2.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Titel
            </label>
            <input
              type="text"
              value={selectedWidget.title}
              onChange={(e) => onUpdateWidget(selectedWidget.id, { title: e.target.value })}
              className="w-full h-9 px-3 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Untertitel / Raum
            </label>
            <input
              type="text"
              value={selectedWidget.subtitle || ''}
              onChange={(e) => onUpdateWidget(selectedWidget.id, { subtitle: e.target.value })}
              placeholder="z.B. Wohnzimmer"
              className="w-full h-9 px-3 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Widget Type */}
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Widget-Typ
          </label>
          <select
            value={selectedWidget.type}
            onChange={(e) => {
              const nextType = e.target.value as WidgetType;
              if (nextType === 'weather-display' && !selectedWidget.weatherConfig) {
                onUpdateWidget(selectedWidget.id, {
                  type: nextType,
                  unit: selectedWidget.unit || '°C',
                  weatherConfig: {
                    modulePreset: 'auto',
                    showForecast: true,
                    showMetrics: true,
                    forecastDays: 4,
                    iconSet: 'kleinklima',
                  },
                });
                return;
              }
              onUpdateWidget(selectedWidget.id, { type: nextType });
            }}
            className="w-full h-9 px-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
          >
            {WIDGET_TEMPLATES.map((tpl) => (
              <option key={tpl.type} value={tpl.type}>
                {tpl.label}
              </option>
            ))}
          </select>
        </div>

        {/* FHEM Binding Section */}
        {selectedWidget.type !== 'clock' && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              FHEM-Verknüpfung
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                FHEM-Gerät
              </label>
              <select
                value={selectedWidget.deviceName}
                onChange={(e) => {
                  const dev = devices.find((d) => d.name === e.target.value);
                  const preferredWeatherReading =
                    selectedWidget.type === 'weather-display' && dev
                      ? 'temp_c' in dev.readings
                        ? 'temp_c'
                        : 'temperature' in dev.readings
                        ? 'temperature'
                        : undefined
                      : undefined;
                  const firstReading = dev ? Object.keys(dev.readings)[0] || 'state' : 'state';
                  onUpdateWidget(selectedWidget.id, {
                    deviceName: e.target.value,
                    reading:
                      preferredWeatherReading ||
                      (dev && selectedWidget.reading in dev.readings
                        ? selectedWidget.reading
                        : firstReading),
                  });
                }}
                className="w-full h-9 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              >
                <option value="">– Gerät wählen –</option>
                {devices.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} ({d.alias})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Primär-Reading
                </label>
                <select
                  value={selectedWidget.reading}
                  onChange={(e) => onUpdateWidget(selectedWidget.id, { reading: e.target.value })}
                  className="w-full h-9 px-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                >
                  {readingKeys.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Einheit
                </label>
                <input
                  type="text"
                  value={selectedWidget.unit || ''}
                  onChange={(e) => onUpdateWidget(selectedWidget.id, { unit: e.target.value })}
                  placeholder="°C, %, W"
                  className="w-full h-9 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sekundär-Reading (z.B. Dimmer / Sollwert)
              </label>
              <select
                value={selectedWidget.secondaryReading || ''}
                onChange={(e) =>
                  onUpdateWidget(selectedWidget.id, {
                    secondaryReading: e.target.value || undefined,
                  })
                }
                className="w-full h-9 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              >
                <option value="">Keines</option>
                {readingKeys.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Weather-Display Specific Module Options */}
        {selectedWidget.type === 'weather-display' && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Wetter-Anzeige Optionen
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  FHEM-Modul
                </label>
                <select
                  value={selectedWidget.weatherConfig?.modulePreset || 'auto'}
                  onChange={(e) =>
                    onUpdateWidget(selectedWidget.id, {
                      weatherConfig: {
                        ...selectedWidget.weatherConfig,
                        modulePreset: e.target.value as WeatherModulePreset,
                      },
                    })
                  }
                  className="w-full h-8 px-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                >
                  <option value="auto">Automatisch</option>
                  <option value="weather">FHEM Weather</option>
                  <option value="openweathermap">OpenWeatherMap</option>
                  <option value="proplanta">PROPLANTA</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  FTUI3 Icon-Set
                </label>
                <select
                  value={selectedWidget.weatherConfig?.iconSet || 'kleinklima'}
                  onChange={(e) =>
                    onUpdateWidget(selectedWidget.id, {
                      weatherConfig: {
                        ...selectedWidget.weatherConfig,
                        iconSet: e.target.value as WeatherDisplayConfig['iconSet'],
                      },
                    })
                  }
                  className="w-full h-8 px-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                >
                  <option value="kleinklima">kleinklima</option>
                  <option value="owm">owm</option>
                  <option value="basmilius">basmilius</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Vorhersage-Zeitraum
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {([3, 4] as const).map((days) => {
                  const activeDays = selectedWidget.weatherConfig?.forecastDays === 3 ? 3 : 4;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() =>
                        onUpdateWidget(selectedWidget.id, {
                          weatherConfig: {
                            ...selectedWidget.weatherConfig,
                            forecastDays: days,
                          },
                        })
                      }
                      className={`h-8 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        activeDays === days
                          ? 'border-sky-500 bg-sky-500/12 text-sky-600 dark:text-sky-400'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                      }`}
                    >
                      {days} Tage
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-0.5 text-xs text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedWidget.weatherConfig?.showMetrics !== false}
                  onChange={(e) =>
                    onUpdateWidget(selectedWidget.id, {
                      weatherConfig: {
                        ...selectedWidget.weatherConfig,
                        showMetrics: e.target.checked,
                      },
                    })
                  }
                  className="accent-sky-500"
                />
                <span>Detailwerte (Feuchte, Wind, Druck)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedWidget.weatherConfig?.showForecast !== false}
                  onChange={(e) =>
                    onUpdateWidget(selectedWidget.id, {
                      weatherConfig: {
                        ...selectedWidget.weatherConfig,
                        showForecast: e.target.checked,
                      },
                    })
                  }
                  className="accent-sky-500"
                />
                <span>Mehr-Tage-Vorhersage anzeigen</span>
              </label>
            </div>
          </div>
        )}

        {/* Grid Geometry */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Raster & Größe
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Breite (Spalten)
              </label>
              <input
                type="number"
                min={1}
                max={page.columns}
                value={selectedWidget.colSpan}
                onChange={(e) =>
                  onUpdateWidget(selectedWidget.id, {
                    colSpan: Math.max(1, Math.min(page.columns, Number(e.target.value) || 1)),
                  })
                }
                className="w-full h-8 px-2.5 text-xs font-mono tabular-nums rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Höhe (Zeilen)
              </label>
              <input
                type="number"
                min={1}
                max={4}
                value={selectedWidget.rowSpan}
                onChange={(e) =>
                  onUpdateWidget(selectedWidget.id, {
                    rowSpan: Math.max(1, Math.min(4, Number(e.target.value) || 1)),
                  })
                }
                className="w-full h-8 px-2.5 text-xs font-mono tabular-nums rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Accent & Icon */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Akzentfarbe
            </label>
            <div className="flex items-center gap-2">
              {ACCENTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  title={acc.label}
                  aria-label={`Akzentfarbe ${acc.label}`}
                  onClick={() => onUpdateWidget(selectedWidget.id, { accent: acc.id })}
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${acc.dot} ${
                    selectedWidget.accent === acc.id
                      ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#111621] scale-105'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {selectedWidget.accent === acc.id && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Symbol
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {WIDGET_ICON_OPTIONS.map((ico) => (
                <button
                  key={ico.name}
                  type="button"
                  title={ico.label}
                  aria-label={ico.label}
                  onClick={() =>
                    onUpdateWidget(selectedWidget.id, { icon: ico.name as WidgetIconName })
                  }
                  className={`h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                    selectedWidget.icon === ico.name
                      ? 'border-sky-500 bg-sky-500/12 text-sky-600 dark:text-sky-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <WidgetIcon name={ico.name} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live FTUI3 Tile Code Snippet */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-sky-500" />
              FTUI3 Kachel-Code
            </span>
            <button
              type="button"
              onClick={handleCopySnippet}
              className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedSnippet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedSnippet ? 'Kopiert' : 'Kopieren'}
            </button>
          </div>
          <pre className="p-2.5 rounded-lg bg-slate-950 text-slate-200 font-mono text-[10px] leading-relaxed overflow-x-auto border border-slate-800">
            <code>{snippet}</code>
          </pre>
        </div>
      </div>
    </aside>
  );
};
