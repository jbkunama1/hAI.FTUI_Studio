import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  CloudSun,
  Droplets,
  Flame,
  Minus,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Square,
  Sun,
  Volume2,
  Wind,
} from 'lucide-react';
import { DashboardWidget, FhemDevice, WidgetAccent } from '../../types/ftui';
import { WidgetIcon } from '../WidgetIcons';

interface WidgetRendererProps {
  widget: DashboardWidget;
  device?: FhemDevice;
  onCommand: (deviceName: string, reading: string, value: string | number) => void;
  onSceneTrigger: (widget: DashboardWidget) => void;
  isEditorMode: boolean;
}

const ACCENT_MAP: Record<
  WidgetAccent,
  {
    activeIconBg: string;
    activeIconText: string;
    accentText: string;
    barBg: string;
    sliderColor: string;
    glowBg: string;
    strokeHex: string;
  }
> = {
  amber: {
    activeIconBg: 'bg-amber-500/18 dark:bg-amber-400/18',
    activeIconText: 'text-amber-600 dark:text-amber-400',
    accentText: 'text-amber-600 dark:text-amber-400',
    barBg: 'bg-amber-500',
    sliderColor: 'text-amber-500',
    glowBg: 'bg-gradient-to-br from-amber-500/12 via-transparent to-transparent',
    strokeHex: '#f59e0b',
  },
  sky: {
    activeIconBg: 'bg-sky-500/18 dark:bg-sky-400/18',
    activeIconText: 'text-sky-600 dark:text-sky-400',
    accentText: 'text-sky-600 dark:text-sky-400',
    barBg: 'bg-sky-500',
    sliderColor: 'text-sky-500',
    glowBg: 'bg-gradient-to-br from-sky-500/12 via-transparent to-transparent',
    strokeHex: '#0ea5e9',
  },
  emerald: {
    activeIconBg: 'bg-emerald-500/18 dark:bg-emerald-400/18',
    activeIconText: 'text-emerald-600 dark:text-emerald-400',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    barBg: 'bg-emerald-500',
    sliderColor: 'text-emerald-500',
    glowBg: 'bg-gradient-to-br from-emerald-500/12 via-transparent to-transparent',
    strokeHex: '#10b981',
  },
  rose: {
    activeIconBg: 'bg-rose-500/18 dark:bg-rose-400/18',
    activeIconText: 'text-rose-600 dark:text-rose-400',
    accentText: 'text-rose-600 dark:text-rose-400',
    barBg: 'bg-rose-500',
    sliderColor: 'text-rose-500',
    glowBg: 'bg-gradient-to-br from-rose-500/12 via-transparent to-transparent',
    strokeHex: '#f43f5e',
  },
  indigo: {
    activeIconBg: 'bg-indigo-500/18 dark:bg-indigo-400/18',
    activeIconText: 'text-indigo-600 dark:text-indigo-400',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    barBg: 'bg-indigo-500',
    sliderColor: 'text-indigo-500',
    glowBg: 'bg-gradient-to-br from-indigo-500/12 via-transparent to-transparent',
    strokeHex: '#6366f1',
  },
  slate: {
    activeIconBg: 'bg-slate-500/15 dark:bg-slate-400/15',
    activeIconText: 'text-slate-700 dark:text-slate-300',
    accentText: 'text-slate-700 dark:text-slate-300',
    barBg: 'bg-slate-500',
    sliderColor: 'text-slate-500',
    glowBg: 'bg-gradient-to-br from-slate-500/8 via-transparent to-transparent',
    strokeHex: '#64748b',
  },
};

function stopProp(e: React.SyntheticEvent) {
  e.stopPropagation();
}

export const WidgetRenderer: React.FC<WidgetRendererProps> = ({
  widget,
  device,
  onCommand,
  onSceneTrigger,
}) => {
  const accent = ACCENT_MAP[widget.accent] || ACCENT_MAP.sky;
  const readings = device?.readings || {};

  switch (widget.type) {
    case 'light':
      return <LightWidget widget={widget} device={device} accent={accent} onCommand={onCommand} />;
    case 'switch':
      return <SwitchWidget widget={widget} device={device} accent={accent} onCommand={onCommand} />;
    case 'thermostat':
      return <ThermostatWidget widget={widget} device={device} accent={accent} onCommand={onCommand} />;
    case 'shutter':
      return <ShutterWidget widget={widget} device={device} accent={accent} onCommand={onCommand} />;
    case 'energy':
      return <EnergyWidget widget={widget} device={device} accent={accent} onCommand={onCommand} />;
    case 'contact':
      return <ContactWidget widget={widget} device={device} onCommand={onCommand} />;
    case 'weather':
      return <WeatherWidget widget={widget} device={device} />;
    case 'clock':
      return <ClockWidget widget={widget} />;
    case 'media':
      return <MediaWidget widget={widget} device={device} accent={accent} onCommand={onCommand} />;
    case 'chart':
      return <ChartWidget widget={widget} device={device} accent={accent} />;
    case 'scene':
      return <SceneWidget widget={widget} accent={accent} onSceneTrigger={onSceneTrigger} />;
    case 'sensor':
    default: {
      const val = readings[widget.reading] ?? '–';
      const secVal = widget.secondaryReading ? readings[widget.secondaryReading] : undefined;
      return (
        <SensorWidget
          widget={widget}
          device={device}
          accent={accent}
          primaryValue={val}
          secondaryValue={secVal}
        />
      );
    }
  }
};

/* -------------------------------------------------------------------------- */
/* 1. LIGHT & DIMMER (Home Assistant Tile / Mushroom Style)                   */
/* -------------------------------------------------------------------------- */
function LightWidget({
  widget,
  device,
  accent,
  onCommand,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
  onCommand: (d: string, r: string, v: string | number) => void;
}) {
  const stateVal = String(device?.readings[widget.reading] ?? 'off').toLowerCase();
  const isOn = stateVal === 'on' || stateVal === '1' || stateVal === 'true';
  const pctKey = widget.secondaryReading || 'pct';
  const hasDimmer = device ? pctKey in device.readings : Boolean(widget.secondaryReading);
  const pct = Number(device?.readings[pctKey] ?? (isOn ? 100 : 0));

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!device) return;
    const next = isOn ? 'off' : 'on';
    onCommand(device.name, widget.reading, next);
    if (hasDimmer && next === 'on' && pct === 0) {
      onCommand(device.name, pctKey, 70);
    }
  };

  const handleSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (!device) return;
    const nextVal = Number(e.target.value);
    onCommand(device.name, pctKey, nextVal);
    onCommand(device.name, widget.reading, nextVal > 0 ? 'on' : 'off');
  };

  return (
    <div className={`relative h-full w-full p-4 flex flex-col justify-between overflow-hidden rounded-[inherit] transition-colors duration-200 ${isOn ? accent.glowBg : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={handleToggle}
          onMouseDown={stopProp}
          aria-label={`${widget.title} umschalten`}
          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            isOn
              ? `${accent.activeIconBg} ${accent.activeIconText}`
              : 'bg-slate-100 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <WidgetIcon name={widget.icon} className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate leading-snug">
            {widget.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
            <span className={isOn ? `${accent.accentText} font-medium` : ''}>
              {isOn ? (hasDimmer ? `An · ${pct}%` : 'An') : 'Aus'}
            </span>
            {widget.subtitle && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{widget.subtitle}</span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          onMouseDown={stopProp}
          aria-label={`${widget.title} Ein/Aus`}
          className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            isOn ? accent.barBg : 'bg-slate-200 dark:bg-slate-700'
          }`}
        >
          <span
            className={`block w-4.5 h-4.5 rounded-full bg-white shadow-sm transform transition-transform duration-150 ${
              isOn ? 'translate-x-5.5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {hasDimmer && widget.colSpan >= 2 && (
        <div
          className="mt-3 flex items-center gap-3"
          onMouseDown={stopProp}
          onClick={stopProp}
        >
          <div className="relative flex-1 flex items-center">
            <input
              type="range"
              min={widget.min ?? 0}
              max={widget.max ?? 100}
              step={widget.step ?? 5}
              value={isOn ? pct : 0}
              onChange={handleSlider}
              aria-label={`Helligkeit ${widget.title}`}
              className={`ha-slider w-full ${accent.sliderColor}`}
              style={{
                background: `linear-gradient(to right, ${accent.strokeHex} 0%, ${accent.strokeHex} ${isOn ? pct : 0}%, rgba(148,163,184,0.25) ${isOn ? pct : 0}%, rgba(148,163,184,0.25) 100%)`,
                height: '8px',
                borderRadius: '9999px',
              }}
            />
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 w-9 text-right">
            {isOn ? pct : 0}%
          </span>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. COMPACT SWITCH                                                          */
/* -------------------------------------------------------------------------- */
function SwitchWidget({
  widget,
  device,
  accent,
  onCommand,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
  onCommand: (d: string, r: string, v: string | number) => void;
}) {
  const stateVal = String(device?.readings[widget.reading] ?? 'off').toLowerCase();
  const isOn = stateVal === 'on' || stateVal === '1' || stateVal === 'true';

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!device) return;
    onCommand(device.name, widget.reading, isOn ? 'off' : 'on');
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      onMouseDown={stopProp}
      className={`h-full w-full p-4 flex flex-col justify-between text-left rounded-[inherit] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        isOn ? accent.glowBg : ''
      }`}
    >
      <div className="flex items-center justify-between w-full">
        <span
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
            isOn
              ? `${accent.activeIconBg} ${accent.activeIconText}`
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          <WidgetIcon name={widget.icon} className="w-5 h-5" />
        </span>
        <span className={`text-xs font-medium ${isOn ? accent.accentText : 'text-slate-400'}`}>
          {isOn ? 'An' : 'Aus'}
        </span>
      </div>
      <div className="min-w-0 w-full mt-2">
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
          {widget.title}
        </div>
        {widget.subtitle && (
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {widget.subtitle}
          </div>
        )}
      </div>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. THERMOSTAT (HA Circular Arc Dial)                                       */
/* -------------------------------------------------------------------------- */
function ThermostatWidget({
  widget,
  device,
  accent,
  onCommand,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
  onCommand: (d: string, r: string, v: string | number) => void;
}) {
  const min = widget.min ?? 14;
  const max = widget.max ?? 28;
  const step = widget.step ?? 0.5;
  const measured = Number(device?.readings[widget.reading] ?? 21.0);
  const desiredKey = widget.secondaryReading || 'desired-temp';
  const desired = Number(device?.readings[desiredKey] ?? 21.5);
  const humidity = device?.readings.humidity;
  const valve = Number(device?.readings.ValvePosition ?? (desired > measured ? 35 : 0));
  const isHeating = desired > measured;

  const progress = Math.max(0, Math.min(1, (desired - min) / (max - min)));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const arcSpan = circumference * 0.72; // 260 degrees arc
  const dashOffset = arcSpan * (1 - progress);

  const adjustTemp = (delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!device) return;
    const next = Math.max(min, Math.min(max, Math.round((desired + delta) * 2) / 2));
    onCommand(device.name, desiredKey, next);
    const nextValve = next > measured ? Math.min(100, Math.round((next - measured) * 35)) : 0;
    if ('ValvePosition' in device.readings) {
      onCommand(device.name, 'ValvePosition', nextValve);
    }
  };

  const isCompact = widget.rowSpan < 2;

  if (isCompact) {
    return (
      <div className="h-full w-full p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {widget.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Ist {measured.toFixed(1)}°C · {isHeating ? 'Heizt' : 'Standby'}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0" onMouseDown={stopProp}>
          <button
            type="button"
            onClick={(e) => adjustTemp(-step, e)}
            aria-label="Temperatur senken"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white w-14 text-center">
            {desired.toFixed(1)}°
          </span>
          <button
            type="button"
            onClick={(e) => adjustTemp(step, e)}
            aria-label="Temperatur erhöhen"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {widget.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
            <span className={isHeating ? 'text-amber-500 font-medium inline-flex items-center gap-1' : ''}>
              {isHeating && <Flame className="w-3.5 h-3.5" />}
              {isHeating ? `Heizt (${valve}%)` : 'Ziel erreicht'}
            </span>
            {humidity !== undefined && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{humidity}% rF</span>
              </>
            )}
          </div>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
          Ist {measured.toFixed(1)}°C
        </span>
      </div>

      {/* HA-style radial arc dial */}
      <div className="relative flex-1 flex items-center justify-center my-1">
        <svg viewBox="0 0 144 144" className="w-36 h-36 overflow-visible">
          <g transform="rotate(140 72 72)">
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${arcSpan} ${circumference}`}
            />
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke={isHeating ? '#f59e0b' : accent.strokeHex}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${arcSpan} ${circumference}`}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 200ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          </g>
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Sollwert</span>
          <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white tracking-tight">
            {desired.toFixed(1)}°C
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2" onMouseDown={stopProp}>
        <button
          type="button"
          onClick={(e) => adjustTemp(-step, e)}
          aria-label="Solltemperatur verringern"
          className="flex-1 h-10 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700/90 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
        >
          <Minus className="w-4 h-4" />
          <span>-0,5°</span>
        </button>
        <button
          type="button"
          onClick={(e) => adjustTemp(step, e)}
          aria-label="Solltemperatur erhöhen"
          className="flex-1 h-10 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700/90 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+0,5°</span>
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. SHUTTER / ROLLLADEN                                                     */
/* -------------------------------------------------------------------------- */
function ShutterWidget({
  widget,
  device,
  accent,
  onCommand,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
  onCommand: (d: string, r: string, v: string | number) => void;
}) {
  const pct = Number(device?.readings[widget.reading] ?? 100);
  const closedRatio = 100 - pct; // 100% open = 0% closed slats

  const setPos = (next: number, e?: React.SyntheticEvent) => {
    e?.stopPropagation();
    if (!device) return;
    onCommand(device.name, widget.reading, next);
  };

  return (
    <div className="h-full w-full p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        {/* Visual mini blind indicator */}
        <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden relative shrink-0 flex flex-col">
          <div
            className="w-full bg-sky-500/35 dark:bg-sky-400/30 border-b-2 border-sky-500 transition-all duration-200"
            style={{ height: `${Math.max(12, closedRatio)}%` }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {widget.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {pct === 100 ? 'Offen (100%)' : pct === 0 ? 'Geschlossen (0%)' : `Geöffnet · ${pct}%`}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0" onMouseDown={stopProp}>
          <button
            type="button"
            onClick={(e) => setPos(100, e)}
            title="Hochfahren"
            aria-label="Rollladen hochfahren"
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => setPos(50, e)}
            title="Halb / Stopp"
            aria-label="Rollladen halb öffnen"
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => setPos(0, e)}
            title="Herunterfahren"
            aria-label="Rollladen herunterfahren"
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3" onMouseDown={stopProp} onClick={stopProp}>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={pct}
          onChange={(e) => setPos(Number(e.target.value), e)}
          aria-label={`Position ${widget.title}`}
          className={`ha-slider w-full ${accent.sliderColor}`}
          style={{
            background: `linear-gradient(to right, ${accent.strokeHex} 0%, ${accent.strokeHex} ${pct}%, rgba(148,163,184,0.25) ${pct}%, rgba(148,163,184,0.25) 100%)`,
            height: '8px',
            borderRadius: '9999px',
          }}
        />
        <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 w-9 text-right">
          {pct}%
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. ENERGY & SMART PLUG                                                     */
/* -------------------------------------------------------------------------- */
function EnergyWidget({
  widget,
  device,
  accent,
  onCommand,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
  onCommand: (d: string, r: string, v: string | number) => void;
}) {
  const power = Number(device?.readings[widget.reading] ?? 0);
  const kwh = widget.secondaryReading ? device?.readings[widget.secondaryReading] : undefined;
  const canToggle = Boolean(device?.setList.includes('toggle') || widget.setCommand === 'toggle');
  const isOn = String(device?.readings.state ?? 'on').toLowerCase() !== 'off';
  const gaugePct = Math.min(100, Math.round((power / 2500) * 100));

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!device || !canToggle) return;
    const next = isOn ? 'off' : 'on';
    onCommand(device.name, 'state', next);
    onCommand(device.name, widget.reading, next === 'off' ? 0 : 120);
  };

  return (
    <div className="h-full w-full p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isOn ? `${accent.activeIconBg} ${accent.activeIconText}` : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
            <WidgetIcon name={widget.icon} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {widget.title}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {kwh !== undefined ? `Heute ${kwh} kWh` : widget.subtitle || 'Leistung'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-right">
            <span className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {power}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
              {widget.unit || 'W'}
            </span>
          </div>
          {canToggle && (
            <button
              type="button"
              onClick={handleToggle}
              onMouseDown={stopProp}
              aria-label={`${widget.title} schalten`}
              className={`relative w-10 h-5.5 rounded-full transition-colors cursor-pointer ${
                isOn ? accent.barBg : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${
                  isOn ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          )}
        </div>
      </div>

      <div className="mt-3">
        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${accent.barBg}`}
            style={{ width: `${Math.max(power > 0 ? 6 : 0, gaugePct)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. SENSOR WITH SPARKLINE                                                   */
/* -------------------------------------------------------------------------- */
function SensorWidget({
  widget,
  device,
  accent,
  primaryValue,
  secondaryValue,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
  primaryValue: string | number;
  secondaryValue?: string | number;
}) {
  const history = device?.history || [
    { time: '1', value: 18 },
    { time: '2', value: 21 },
    { time: '3', value: 20 },
    { time: '4', value: 24 },
    { time: '5', value: 23 },
    { time: '6', value: 25 },
  ];

  const vals = history.map((h) => h.value);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = maxV - minV || 1;
  const points = history
    .map((h, i) => {
      const x = (i / Math.max(1, history.length - 1)) * 120;
      const y = 30 - ((h.value - minV) / span) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="h-full w-full p-4 flex flex-col justify-between overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {widget.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {secondaryValue !== undefined
              ? `${widget.secondaryReading === 'energy_today' ? `${secondaryValue} kWh` : secondaryValue}`
              : widget.subtitle || widget.reading}
          </div>
        </div>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accent.activeIconBg} ${accent.activeIconText}`}>
          <WidgetIcon name={widget.icon} className="w-4 h-4" />
        </div>
      </div>

      <div className="flex items-end justify-between gap-3 mt-2">
        <div className="flex items-baseline gap-1">
          <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white leading-none">
            {primaryValue}
          </span>
          {widget.unit && (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {widget.unit}
            </span>
          )}
        </div>

        {widget.colSpan >= 2 && (
          <svg viewBox="0 0 120 34" className="w-24 h-8 shrink-0 overflow-visible">
            <polyline
              fill="none"
              stroke={accent.strokeHex}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
          </svg>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. CONTACT (WINDOW / DOOR SECURITY)                                        */
/* -------------------------------------------------------------------------- */
function ContactWidget({
  widget,
  device,
  onCommand,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  onCommand: (d: string, r: string, v: string | number) => void;
}) {
  const raw = String(device?.readings[widget.reading] ?? 'closed').toLowerCase();
  const isOpen = raw === 'open';
  const isTilted = raw === 'tilted';

  const label = isOpen ? 'Offen' : isTilted ? 'Gekippt' : 'Geschlossen';
  const tone = isOpen
    ? {
        bg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
        text: 'text-rose-600 dark:text-rose-400',
        surface: 'bg-gradient-to-br from-rose-500/10 via-transparent to-transparent',
      }
    : isTilted
    ? {
        bg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        text: 'text-amber-600 dark:text-amber-400',
        surface: 'bg-gradient-to-br from-amber-500/10 via-transparent to-transparent',
      }
    : {
        bg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        text: 'text-emerald-600 dark:text-emerald-400',
        surface: '',
      };

  const cycleState = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!device) return;
    const next = raw === 'closed' ? 'tilted' : raw === 'tilted' ? 'open' : 'closed';
    onCommand(device.name, widget.reading, next);
  };

  return (
    <button
      type="button"
      onClick={cycleState}
      onMouseDown={stopProp}
      title="Klicken um Kontaktzustand zu testen"
      className={`h-full w-full p-4 flex flex-col justify-between text-left rounded-[inherit] cursor-pointer transition-colors ${tone.surface}`}
    >
      <div className="flex items-center justify-between w-full">
        <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${tone.bg}`}>
          <WidgetIcon name={widget.icon} className="w-5 h-5" />
        </span>
      </div>
      <div className="min-w-0 w-full mt-2">
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
          {widget.title}
        </div>
        <div className={`text-xs font-medium mt-0.5 ${tone.text}`}>{label}</div>
      </div>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. WEATHER CARD                                                            */
/* -------------------------------------------------------------------------- */
function WeatherWidget({ widget, device }: { widget: DashboardWidget; device?: FhemDevice }) {
  const temp = device?.readings[widget.reading] ?? 16.5;
  const conditionText = String(device?.readings.state ?? 'heiter');
  const humidity = device?.readings.humidity ?? 58;
  const wind = device?.readings.wind ?? 14;

  const forecast = [
    {
      day: 'Heute',
      max: device?.readings.fc0_tempMax ?? 18,
      min: device?.readings.fc0_tempMin ?? 9,
      Icon: CloudSun,
    },
    {
      day: 'Morgen',
      max: device?.readings.fc1_tempMax ?? 15,
      min: device?.readings.fc1_tempMin ?? 8,
      Icon: CloudRain,
    },
    {
      day: 'Überm.',
      max: device?.readings.fc2_tempMax ?? 19,
      min: device?.readings.fc2_tempMin ?? 10,
      Icon: Sun,
    },
  ];

  return (
    <div className="h-full w-full p-4 flex flex-col justify-between bg-gradient-to-br from-sky-500/10 via-transparent to-transparent rounded-[inherit]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {widget.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 capitalize mt-0.5">
            {conditionText}
          </div>
        </div>
        <CloudSun className="w-8 h-8 text-sky-500 dark:text-sky-400 shrink-0" />
      </div>

      <div className="flex items-baseline justify-between my-2">
        <div className="font-mono text-4xl font-semibold tabular-nums text-slate-900 dark:text-white tracking-tight">
          {temp}°
        </div>
        <div className="flex flex-col items-end gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Droplets className="w-3.5 h-3.5 text-sky-500" />
            {humidity}%
          </span>
          <span className="inline-flex items-center gap-1">
            <Wind className="w-3.5 h-3.5 text-slate-400" />
            {wind} km/h
          </span>
        </div>
      </div>

      {widget.rowSpan >= 2 && (
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-800/80">
          {forecast.map((f) => (
            <div key={f.day} className="flex flex-col items-center text-center">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{f.day}</span>
              <f.Icon className="w-4 h-4 text-sky-500 dark:text-sky-400 my-1" />
              <span className="font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                {f.max}° <span className="text-slate-400">{f.min}°</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. CLOCK & DATE                                                            */
/* -------------------------------------------------------------------------- */
function ClockWidget({ widget }: { widget: DashboardWidget }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const secStr = now.toLocaleTimeString('de-DE', { second: '2-digit' });
  const dateStr = now.toLocaleDateString('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="h-full w-full p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium truncate">{widget.subtitle || widget.title}</span>
        <span className="font-mono tabular-nums">KW {getIsoWeek(now)}</span>
      </div>
      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-3xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-white leading-none">
            {timeStr}
          </span>
          <span className="font-mono text-sm tabular-nums text-slate-400">{secStr}</span>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">{dateStr}</div>
      </div>
    </div>
  );
}

function getIsoWeek(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/* -------------------------------------------------------------------------- */
/* 10. MEDIA PLAYER (SONOS)                                                   */
/* -------------------------------------------------------------------------- */
function MediaWidget({
  widget,
  device,
  accent,
  onCommand,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
  onCommand: (d: string, r: string, v: string | number) => void;
}) {
  const isPlaying = String(device?.readings.state ?? '').toUpperCase() === 'PLAYING';
  const title = String(device?.readings.currentTitle ?? 'Bereit');
  const artist = String(device?.readings.currentArtist ?? widget.title);
  const volume = Number(device?.readings.Volume ?? 30);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!device) return;
    onCommand(device.name, 'state', isPlaying ? 'PAUSED' : 'PLAYING');
  };

  const skipTrack = (dir: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!device) return;
    const playlist = [
      { title: 'Midnight City', artist: 'M83' },
      { title: 'Teardrop', artist: 'Massive Attack' },
      { title: 'Intro', artist: 'The xx' },
      { title: 'Sunset Lover', artist: 'Petit Biscuit' },
    ];
    const idx = playlist.findIndex((p) => p.title === title);
    const next = playlist[(idx + dir + playlist.length) % playlist.length];
    onCommand(device.name, 'currentTitle', next.title);
    onCommand(device.name, 'currentArtist', next.artist);
    onCommand(device.name, 'state', 'PLAYING');
  };

  return (
    <div className="h-full w-full p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accent.activeIconBg} ${accent.activeIconText}`}>
            <WidgetIcon name={widget.icon} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {artist} · {widget.title}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0" onMouseDown={stopProp}>
          <button
            type="button"
            onClick={(e) => skipTrack(-1, e)}
            aria-label="Vorheriger Titel"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Wiedergabe'}
            className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${accent.activeIconBg} ${accent.activeIconText}`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={(e) => skipTrack(1, e)}
            aria-label="Nächster Titel"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2.5 mt-3" onMouseDown={stopProp} onClick={stopProp}>
        <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="range"
          min={0}
          max={100}
          step={2}
          value={volume}
          onChange={(e) => device && onCommand(device.name, 'Volume', Number(e.target.value))}
          aria-label="Lautstärke"
          className={`ha-slider w-full ${accent.sliderColor}`}
          style={{
            background: `linear-gradient(to right, ${accent.strokeHex} 0%, ${accent.strokeHex} ${volume}%, rgba(148,163,184,0.25) ${volume}%, rgba(148,163,184,0.25) 100%)`,
            height: '6px',
            borderRadius: '9999px',
          }}
        />
        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 w-8 text-right">
          {volume}%
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. INTERACTIVE 24H HISTORY CHART                                          */
/* -------------------------------------------------------------------------- */
function ChartWidget({
  widget,
  device,
  accent,
}: {
  widget: DashboardWidget;
  device?: FhemDevice;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const series = device?.history?.length
    ? device.history
    : [
        { time: '06:00', value: 19.2 },
        { time: '09:00', value: 20.5 },
        { time: '12:00', value: 21.8 },
        { time: '15:00', value: 22.1 },
        { time: '18:00', value: 21.4 },
        { time: '21:00', value: 20.9 },
      ];

  const vals = series.map((s) => s.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;

  const width = 320;
  const height = 110;
  const padY = 12;

  const coords = series.map((pt, i) => {
    const x = (i / Math.max(1, series.length - 1)) * width;
    const y = height - padY - ((pt.value - min) / range) * (height - padY * 2);
    return { ...pt, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const activePt = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];
  const gradId = `chart_grad_${widget.id}`;

  return (
    <div className="h-full w-full p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {widget.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {activePt.time} Uhr · {widget.deviceName || 'Sensor'}
          </div>
        </div>
        <div className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white shrink-0">
          {activePt.value}
          <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">
            {widget.unit || ''}
          </span>
        </div>
      </div>

      <div className="relative flex-1 mt-3 min-h-[84px]" onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent.strokeHex} stopOpacity="0.28" />
              <stop offset="100%" stopColor={accent.strokeHex} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <path d={areaPath} fill={`url(#${gradId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={accent.strokeHex}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />

          {coords.map((c, idx) => (
            <g key={c.time}>
              <rect
                x={c.x - width / (coords.length * 2)}
                y={0}
                width={width / coords.length}
                height={height}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
              />
              {hoverIdx === idx && (
                <circle cx={c.x} cy={c.y} r="4.5" fill={accent.strokeHex} stroke="#ffffff" strokeWidth="2" />
              )}
            </g>
          ))}
        </svg>

        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 mt-1">
          <span>{series[0]?.time}</span>
          <span>{series[Math.floor(series.length / 2)]?.time}</span>
          <span>{series[series.length - 1]?.time}</span>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. SCENE / ACTION BUTTON                                                  */
/* -------------------------------------------------------------------------- */
function SceneWidget({
  widget,
  accent,
  onSceneTrigger,
}: {
  widget: DashboardWidget;
  accent: (typeof ACCENT_MAP)[WidgetAccent];
  onSceneTrigger: (w: DashboardWidget) => void;
}) {
  const [triggered, setTriggered] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSceneTrigger(widget);
    setTriggered(true);
    window.setTimeout(() => setTriggered(false), 900);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseDown={stopProp}
      className={`h-full w-full p-4 flex flex-col justify-between text-left rounded-[inherit] cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
        triggered ? accent.glowBg : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
      }`}
    >
      <div className="flex items-center justify-between w-full">
        <span className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-150 ${triggered ? 'scale-95' : ''} ${accent.activeIconBg} ${accent.activeIconText}`}>
          <WidgetIcon name={widget.icon} className="w-5 h-5" />
        </span>
      </div>
      <div className="min-w-0 w-full mt-2">
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
          {widget.title}
        </div>
        <div className={`text-xs mt-0.5 truncate ${triggered ? `${accent.accentText} font-medium` : 'text-slate-500 dark:text-slate-400'}`}>
          {triggered ? 'Ausgeführt' : widget.subtitle || 'Aktion'}
        </div>
      </div>
    </button>
  );
}
