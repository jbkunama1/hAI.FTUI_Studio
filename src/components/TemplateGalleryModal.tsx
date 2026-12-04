import React, { useState } from 'react';
import { Check, Cloud, Layers, Paintbrush, X } from 'lucide-react';
import {
  DASHBOARD_TEMPLATES,
  DashboardTemplateDefinition,
} from '../data/dashboardTemplates';
import { BACKGROUND_GALLERY_IMAGES } from '../data/pageBackgrounds';
import { DashboardStyleId } from '../types/ftui';

export type TemplateApplyMode = 'layout-and-style' | 'style-only';

interface TemplateGalleryModalProps {
  open: boolean;
  currentStyle: DashboardStyleId;
  deviceCount: number;
  onClose: () => void;
  onApplyTemplate: (templateId: DashboardStyleId, mode: TemplateApplyMode) => void;
}

const ALPINE_BG_URL =
  BACKGROUND_GALLERY_IMAGES.find((img) => img.id === 'alpine-twilight')?.url || '';

function TemplateMiniPreview({ id }: { id: DashboardStyleId }) {
  switch (id) {
    case 'ftui-classic-wallboard':
      return (
        <div className="h-36 w-full bg-black p-2 grid grid-cols-8 grid-rows-3 gap-1 select-none overflow-hidden font-sans">
          {/* Left Weather + Thermometer Bar */}
          <div className="col-span-2 row-span-3 bg-[#212121] rounded-[2px] p-1.5 flex flex-col items-center justify-between">
            <div className="flex flex-col items-center">
              <Cloud className="w-5 h-5 text-neutral-200" />
              <span className="text-[7px] text-yellow-400 font-medium mt-0.5">Bedeckt</span>
            </div>
            <div className="flex items-end gap-1 h-16">
              <div className="flex flex-col justify-between h-full text-[6px] text-neutral-500 font-mono leading-none">
                <span>20-</span>
                <span>10-</span>
                <span>5-</span>
              </div>
              <div className="w-2 h-full rounded-full bg-[#3a3a3a] relative overflow-hidden">
                <div className="absolute bottom-0 inset-x-0 h-[38%] bg-sky-500 rounded-full" />
              </div>
            </div>
          </div>

          {/* Top Center Date/Clock + START / LICHT / HEIZUNG */}
          <div className="col-span-4 row-span-1 bg-[#212121] rounded-[2px] px-1.5 py-1 flex flex-col justify-between">
            <div className="text-[8px] font-medium text-neutral-100 text-center font-mono tabular-nums tracking-tight truncate">
              29. Nov · 16:57:09
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="h-3 rounded-[1px] bg-[#50D882] text-[6px] font-bold text-white flex items-center justify-center">
                START
              </span>
              <span className="h-3 rounded-[1px] bg-[#2980B9] text-[6px] font-bold text-white flex items-center justify-center">
                LICHT
              </span>
              <span className="h-3 rounded-[1px] bg-[#A93226] text-[6px] font-bold text-white flex items-center justify-center">
                HEIZUNG
              </span>
            </div>
          </div>

          {/* Top Right FühlTemp + Termin */}
          <div className="col-span-1 row-span-1 bg-[#212121] rounded-[2px] p-1 flex flex-col items-center justify-between">
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5 truncate">
              FühlT
            </span>
            <span className="text-[10px] font-mono font-semibold text-yellow-400 leading-none">
              2°
            </span>
          </div>
          <div className="col-span-1 row-span-1 bg-[#212121] rounded-[2px] p-1 flex flex-col items-center justify-center">
            <span className="text-[6px] text-amber-400 italic leading-tight text-center">
              30.11
            </span>
            <span className="text-[6px] text-emerald-400 font-medium mt-0.5">Zu</span>
          </div>

          {/* Bottom Telemetry Columns */}
          <div className="col-span-1 row-span-2 bg-[#212121] rounded-[2px] p-1 flex flex-col items-center justify-between">
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5">
              Temp
            </span>
            <span className="text-[9px] font-mono font-semibold text-orange-400 tabular-nums">
              4.9°
            </span>
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5">
              Feucht
            </span>
            <span className="text-[8.5px] font-mono font-semibold text-blue-400 tabular-nums">
              61%
            </span>
          </div>

          <div className="col-span-1 row-span-2 bg-[#212121] rounded-[2px] p-1 flex flex-col items-center justify-between">
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5">
              Druck
            </span>
            <span className="text-[8.5px] font-mono font-semibold text-emerald-400 tabular-nums">
              1026
            </span>
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5">
              Wind
            </span>
            <span className="text-[8.5px] font-mono font-semibold text-lime-400 tabular-nums">
              3 km
            </span>
          </div>

          <div className="col-span-1 row-span-2 bg-[#212121] rounded-[2px] p-1 flex flex-col items-center justify-between">
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5">
              Strom
            </span>
            <span className="text-[8.5px] font-mono font-semibold text-rose-500 tabular-nums">
              15.6
            </span>
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5">
              Licht
            </span>
            <span className="text-[7px] font-medium text-amber-400">Dunkel</span>
          </div>

          <div className="col-span-1 row-span-2 bg-[#212121] rounded-[2px] p-1 flex flex-col items-center justify-between">
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5">
              Innen
            </span>
            <span className="text-[9px] font-mono font-semibold text-orange-400 tabular-nums">
              23.3°
            </span>
            <span className="w-full rounded-md bg-[#333333] text-[5.5px] text-neutral-200 text-center py-0.5">
              rF
            </span>
            <span className="text-[8.5px] font-mono font-semibold text-blue-400 tabular-nums">
              46%
            </span>
          </div>

          <div className="col-span-2 row-span-2 bg-[#212121] rounded-[2px] p-1.5 flex flex-col items-center justify-between">
            <span className="text-[7px] text-neutral-300">Keller</span>
            <span className="text-xl font-mono font-light text-yellow-400 tabular-nums leading-none">
              19.1
            </span>
            <span className="text-[6px] text-neutral-500">°C</span>
          </div>
        </div>
      );

    case 'glass-architect':
      return (
        <div
          className="h-36 w-full relative p-2.5 grid grid-cols-4 grid-rows-3 gap-2 select-none overflow-hidden"
          style={{
            backgroundImage: ALPINE_BG_URL
              ? `linear-gradient(rgba(15, 23, 42, 0.34), rgba(15, 23, 42, 0.52)), url("${ALPINE_BG_URL}")`
              : 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 55%, #0b1120 100%)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="col-span-2 row-span-1 rounded-xl bg-slate-900/45 backdrop-blur-md border border-white/20 px-2 py-1.5 flex items-center justify-between">
            <div>
              <div className="text-[7px] text-white/65">Wohnwand</div>
              <div className="text-xs font-mono font-semibold text-white tabular-nums">16:57</div>
            </div>
            <div className="w-4 h-4 rounded-full bg-sky-400/25 border border-sky-300/40" />
          </div>
          <div className="col-span-2 row-span-2 rounded-xl bg-slate-900/45 backdrop-blur-md border border-white/20 p-2 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[7px] text-white/75">Wetter</span>
              <span className="text-sm font-mono font-semibold text-white tabular-nums">17°</span>
            </div>
            <div className="grid grid-cols-3 gap-1 pt-1 border-t border-white/15">
              <div className="h-2.5 rounded bg-white/15" />
              <div className="h-2.5 rounded bg-white/15" />
              <div className="h-2.5 rounded bg-white/15" />
            </div>
          </div>
          <div className="col-span-2 row-span-1 rounded-xl bg-amber-400/15 backdrop-blur-md border border-amber-300/25 px-2 py-1.5 flex items-center justify-between">
            <span className="text-[7.5px] text-white font-medium">Deckenlicht</span>
            <div className="w-12 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div className="w-3/4 h-full bg-amber-400 rounded-full" />
            </div>
          </div>
          <div className="col-span-2 row-span-1 rounded-xl bg-slate-900/45 backdrop-blur-md border border-white/20 px-2 py-1 flex items-center justify-between">
            <span className="text-[7px] text-white/80">Heizung</span>
            <span className="text-[9px] font-mono text-rose-300 tabular-nums">21.5°C</span>
          </div>
          <div className="col-span-2 row-span-1 rounded-xl bg-slate-900/45 backdrop-blur-md border border-white/20 px-2 py-1 flex items-center justify-between">
            <span className="text-[7px] text-white/80">Sonos</span>
            <div className="flex gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400/40" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
            </div>
          </div>
        </div>
      );

    case 'industrial-cockpit':
      return (
        <div
          className="h-36 w-full bg-[#080C12] p-2 grid grid-cols-8 grid-rows-3 gap-1 select-none overflow-hidden font-mono"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56,189,248,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.08) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          <div className="col-span-2 row-span-1 rounded-[3px] bg-[#0E1520] border border-cyan-500/30 p-1.5 flex flex-col justify-between">
            <span className="text-[6px] text-cyan-400 tracking-wider">SYS · TIME</span>
            <span className="text-[10px] text-slate-100 font-semibold tabular-nums">16:57:09</span>
          </div>
          <div className="col-span-2 row-span-1 rounded-[3px] bg-[#0E1520] border border-emerald-500/30 p-1.5 flex flex-col justify-between">
            <span className="text-[6px] text-emerald-400">PV LEISTUNG</span>
            <span className="text-[10px] text-white font-semibold tabular-nums">2 480 W</span>
          </div>
          <div className="col-span-2 row-span-1 rounded-[3px] bg-[#0E1520] border border-amber-500/30 p-1.5 flex flex-col justify-between">
            <span className="text-[6px] text-amber-400">NETZBEZUG</span>
            <span className="text-[10px] text-white font-semibold tabular-nums">412 W</span>
          </div>
          <div className="col-span-2 row-span-1 rounded-[3px] bg-[#0E1520] border border-cyan-500/25 p-1.5 flex items-center justify-between">
            <span className="text-[6px] text-slate-400">KONTAKTE</span>
            <span className="text-[7px] text-emerald-400">OK</span>
          </div>

          {/* Charts & Telemetry */}
          <div className="col-span-4 row-span-2 rounded-[3px] bg-[#0E1520] border border-cyan-500/25 p-1.5 flex flex-col justify-between">
            <div className="flex justify-between text-[6px]">
              <span className="text-slate-400">LASTGANG 24H</span>
              <span className="text-emerald-400">12.4 kWh</span>
            </div>
            <svg viewBox="0 0 100 32" className="w-full h-10">
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="1.8"
                points="0,28 16,24 30,18 46,8 62,11 78,16 100,22"
              />
            </svg>
          </div>
          <div className="col-span-4 row-span-2 rounded-[3px] bg-[#0E1520] border border-cyan-500/25 p-1.5 flex flex-col justify-between">
            <div className="flex justify-between text-[6px]">
              <span className="text-slate-400">KLIMA · AUSSEN</span>
              <span className="text-cyan-300">17.2 °C</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <div className="rounded-[2px] bg-slate-900/90 border border-slate-800 p-1">
                <div className="text-[5.5px] text-slate-500">RH</div>
                <div className="text-[8px] text-sky-400">54%</div>
              </div>
              <div className="rounded-[2px] bg-slate-900/90 border border-slate-800 p-1">
                <div className="text-[5.5px] text-slate-500">HPA</div>
                <div className="text-[8px] text-emerald-400">1018</div>
              </div>
              <div className="rounded-[2px] bg-slate-900/90 border border-slate-800 p-1">
                <div className="text-[5.5px] text-slate-500">WIND</div>
                <div className="text-[8px] text-amber-400">16</div>
              </div>
            </div>
          </div>
        </div>
      );

    case 'nordic-minimal':
      return (
        <div className="h-36 w-full bg-[#F3F2EE] p-2.5 grid grid-cols-4 grid-rows-3 gap-2 select-none overflow-hidden">
          <div className="col-span-1 row-span-1 rounded-xl bg-white border border-stone-200 p-1.5 flex flex-col justify-between">
            <span className="text-[6.5px] text-stone-400">Zuhause</span>
            <span className="text-[11px] font-mono font-semibold text-stone-800 tabular-nums">
              16:57
            </span>
          </div>
          <div className="col-span-3 row-span-2 rounded-xl bg-white border border-stone-200 p-2 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[7.5px] font-semibold text-stone-800">Wetter</div>
                <div className="text-[6.5px] text-stone-400">Leicht bewölkt</div>
              </div>
              <span className="text-base font-mono font-semibold text-stone-900 tabular-nums">
                17.2°
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 pt-1.5 border-t border-stone-100">
              {['Heute', 'Morgen', 'So', 'Mo'].map((d) => (
                <div key={d} className="text-center">
                  <div className="text-[5.5px] text-stone-400">{d}</div>
                  <div className="h-1 mt-1 rounded-full bg-sky-200" />
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-1 row-span-1 rounded-xl bg-white border border-stone-200 p-1.5 flex flex-col justify-between">
            <span className="w-3.5 h-3.5 rounded-md bg-indigo-50 border border-indigo-100" />
            <span className="text-[6.5px] font-medium text-stone-700 truncate">Abend</span>
          </div>
          <div className="col-span-2 row-span-1 rounded-xl bg-white border border-stone-200 px-2 py-1 flex items-center justify-between">
            <span className="text-[7px] font-medium text-stone-700">Deckenlicht</span>
            <div className="w-6 h-3 rounded-full bg-amber-400 p-0.5 flex justify-end">
              <span className="w-2 h-2 rounded-full bg-white" />
            </div>
          </div>
          <div className="col-span-2 row-span-1 rounded-xl bg-white border border-stone-200 px-2 py-1 flex items-center justify-between">
            <span className="text-[7px] font-medium text-stone-700">Heizung</span>
            <span className="text-[8.5px] font-mono font-semibold text-emerald-700 tabular-nums">
              21.5°C
            </span>
          </div>
        </div>
      );

    case 'lovelace':
    default:
      return (
        <div
          className="h-36 w-full bg-[#0B0F17] p-2.5 grid grid-cols-6 grid-rows-3 gap-1.5 select-none overflow-hidden"
          style={{
            backgroundImage: 'radial-gradient(rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }}
        >
          <div className="col-span-2 row-span-1 rounded-lg bg-[#151B28] border border-slate-800 px-2 py-1.5 flex items-center justify-between">
            <div>
              <div className="text-[6.5px] text-slate-400">Deckenlicht</div>
              <div className="text-[7.5px] font-medium text-amber-400">An · 75%</div>
            </div>
            <div className="w-5 h-2.5 rounded-full bg-amber-500/80" />
          </div>
          <div className="col-span-2 row-span-2 rounded-lg bg-[#151B28] border border-slate-800 p-2 flex flex-col items-center justify-between">
            <span className="text-[6.5px] text-slate-400 self-start">Thermostat</span>
            <div className="w-11 h-11 rounded-full border-2 border-sky-500/70 flex items-center justify-center">
              <span className="text-[9px] font-mono font-semibold text-white tabular-nums">
                21.5°
              </span>
            </div>
          </div>
          <div className="col-span-2 row-span-2 rounded-lg bg-[#151B28] border border-slate-800 p-2 flex flex-col justify-between">
            <div className="flex justify-between">
              <span className="text-[6.5px] text-slate-400">Wetter</span>
              <span className="text-[10px] font-mono font-semibold text-sky-300 tabular-nums">
                17°
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="w-2/3 h-full bg-gradient-to-r from-sky-400 to-amber-400" />
            </div>
          </div>
          <div className="col-span-2 row-span-1 rounded-lg bg-[#151B28] border border-slate-800 px-2 py-1.5 flex items-center justify-between">
            <span className="text-[7px] text-slate-300">Rollladen</span>
            <span className="text-[7.5px] font-mono text-sky-400 tabular-nums">75%</span>
          </div>
          <div className="col-span-3 row-span-1 rounded-lg bg-[#151B28] border border-slate-800 px-2 py-1 flex items-center justify-between">
            <span className="text-[7px] text-slate-300">Strom Gesamt</span>
            <span className="text-[8px] font-mono text-emerald-400 tabular-nums">840 W</span>
          </div>
          <div className="col-span-3 row-span-1 rounded-lg bg-[#151B28] border border-slate-800 px-2 py-1 flex items-center justify-between">
            <span className="text-[7px] text-slate-300">Sonos</span>
            <span className="text-[7px] text-indigo-400">Wiedergabe</span>
          </div>
        </div>
      );
  }
}

export const TemplateGalleryModal: React.FC<TemplateGalleryModalProps> = ({
  open,
  currentStyle,
  deviceCount,
  onClose,
  onApplyTemplate,
}) => {
  const [selectedId, setSelectedId] = useState<DashboardStyleId>(currentStyle);
  const [applyMode, setApplyMode] = useState<TemplateApplyMode>('layout-and-style');

  React.useEffect(() => {
    if (open) {
      setSelectedId(currentStyle);
    }
  }, [open, currentStyle]);

  if (!open) return null;

  const selectedTemplate: DashboardTemplateDefinition =
    DASHBOARD_TEMPLATES.find((t) => t.id === selectedId) || DASHBOARD_TEMPLATES[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
              Dashboard-Vorlagen & Design-Stile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              5 eigenständige FTUI3-Designs — inkl. klassischem schwarzem FTUI3-Wallboard.
              Änderungen lassen sich jederzeit mit Strg+Z rückgängig machen.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Template Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {DASHBOARD_TEMPLATES.map((tpl) => {
              const isSelected = tpl.id === selectedId;
              const isActiveInProject = tpl.id === currentStyle;

              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedId(tpl.id)}
                  className={`group text-left rounded-xl border overflow-hidden transition-all flex flex-col cursor-pointer bg-white dark:bg-[#161D2C] ${
                    isSelected
                      ? 'border-sky-500 ring-2 ring-sky-500/25'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {/* Visual Live Mini Preview */}
                  <div className="relative border-b border-slate-200/80 dark:border-slate-800">
                    <TemplateMiniPreview id={tpl.id} />
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-md">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {tpl.name}
                        </h3>
                        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {isActiveInProject
                            ? 'Aktiv'
                            : tpl.isDefault
                            ? 'Standard'
                            : tpl.isScreenshotInspired
                            ? 'Dein Stil'
                            : tpl.recommendedTheme === 'light'
                            ? 'Hell'
                            : 'Dunkel'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">{tpl.gridSummary}</span>
                      <span className="truncate max-w-[58%] text-right">
                        {tpl.highlights[0]}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer: Apply Mode Switch & Action */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F1420] flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setApplyMode('layout-and-style')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                applyMode === 'layout-and-style'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Design + Vorlagen-Layout ({deviceCount} Geräte zuordnen)
            </button>
            <button
              type="button"
              onClick={() => setApplyMode('style-only')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                applyMode === 'style-only'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              Nur Design-Stil auf meine Seiten anwenden
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyTemplate(selectedTemplate.id, applyMode);
                onClose();
              }}
              className="h-9 px-4 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              „{selectedTemplate.shortLabel}“ anwenden
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
