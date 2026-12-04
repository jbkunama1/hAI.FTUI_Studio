import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileCode2,
  FileUp,
  Layers,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  Wand2,
  X,
} from 'lucide-react';
import {
  AutomationRule,
  DashboardPage,
  FhemDevice,
  WidgetType,
} from '../types/ftui';
import {
  AutoLayoutStrategy,
  ConfigAnalysisResult,
  SAMPLE_FHEM_CFG,
  WIDGET_TYPE_LABELS,
  analyzeExistingDevices,
  analyzeFhemConfigText,
  buildDashboardsFromAnalysis,
} from '../utils/fhemConfigAnalyzer';
import { WidgetIcon } from './WidgetIcons';

export interface ConfigAutoBuildPayload {
  pages: DashboardPage[];
  devices: FhemDevice[];
  automations: AutomationRule[];
  applyMode: 'replace' | 'merge';
  importAutomations: boolean;
}

interface ConfigAnalyzerModalProps {
  open: boolean;
  initialMode?: 'paste' | 'existing';
  existingDevices: FhemDevice[];
  onClose: () => void;
  onApplyAutoBuild: (payload: ConfigAutoBuildPayload) => void;
}

const OVERRIDABLE_WIDGET_TYPES: WidgetType[] = [
  'weather-display',
  'weather',
  'thermostat',
  'light',
  'switch',
  'shutter',
  'energy',
  'sensor',
  'contact',
  'media',
  'scene',
];

const STRATEGY_OPTIONS: {
  id: AutoLayoutStrategy;
  label: string;
  hint: string;
}[] = [
  {
    id: 'overview-and-rooms',
    label: 'Übersicht + Raum-Seiten',
    hint: 'Startseite mit Wetter, Energie & Highlights plus je eine Seite pro FHEM-Raum',
  },
  {
    id: 'rooms-only',
    label: 'Nur Raum-Seiten',
    hint: 'Je eine eigene Dashboard-Seite für jeden ausgewählten FHEM-Raum',
  },
  {
    id: 'by-category',
    label: 'Nach Gewerken',
    hint: 'Wetter & Klima, Licht & Rollladen, Energie & Leistung, Sicherheit & Medien',
  },
  {
    id: 'single-overview',
    label: 'Kompakte Einzel-Übersicht',
    hint: 'Alle ausgewählten Geräte strukturiert auf einer einzigen Wandtablet-Seite',
  },
];

export const ConfigAnalyzerModal: React.FC<ConfigAnalyzerModalProps> = ({
  open,
  initialMode = 'paste',
  existingDevices,
  onClose,
  onApplyAutoBuild,
}) => {
  const [step, setStep] = useState<'input' | 'review'>('input');
  const [rawText, setRawText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [analysis, setAnalysis] = useState<ConfigAnalysisResult | null>(null);
  const [inputError, setInputError] = useState('');

  // Build configuration options
  const [strategy, setStrategy] = useState<AutoLayoutStrategy>('overview-and-rooms');
  const [columns, setColumns] = useState<number>(6);
  const [includeClock, setIncludeClock] = useState(true);
  const [includeCharts, setIncludeCharts] = useState(true);
  const [importAutomations, setImportAutomations] = useState(true);
  const [applyMode, setApplyMode] = useState<'replace' | 'merge'>('replace');
  const [selectedRooms, setSelectedRooms] = useState<string[]>([]);
  const [widgetOverrides, setWidgetOverrides] = useState<Record<string, WidgetType>>({});
  const [deviceSearch, setDeviceSearch] = useState('');
  const [roomFilter, setRoomFilter] = useState('Alle');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // When opened with initialMode === 'existing', jump right into analyzing current devices
  useEffect(() => {
    if (!open) return;
    setInputError('');
    if (initialMode === 'existing' && existingDevices.length > 0) {
      const result = analyzeExistingDevices(existingDevices, 'existing-devices');
      if (!result.error) {
        setAnalysis(result);
        setSelectedRooms(result.rooms);
        setWidgetOverrides({});
        setRoomFilter('Alle');
        setDeviceSearch('');
        setStep('review');
        return;
      }
    }
    setStep('input');
  }, [open, initialMode, existingDevices]);

  const plannedPages = useMemo(() => {
    if (!analysis) return [];
    return buildDashboardsFromAnalysis(analysis, {
      strategy,
      columns,
      includeClock,
      includeCharts,
      selectedRooms,
      widgetOverrides,
    });
  }, [analysis, strategy, columns, includeClock, includeCharts, selectedRooms, widgetOverrides]);

  const totalPlannedWidgets = useMemo(
    () => plannedPages.reduce((sum, p) => sum + p.widgets.length, 0),
    [plannedPages]
  );

  const filteredPlans = useMemo(() => {
    if (!analysis) return [];
    const q = deviceSearch.trim().toLowerCase();
    return analysis.plans.filter((p) => {
      if (roomFilter !== 'Alle' && p.device.room !== roomFilter) return false;
      if (!q) return true;
      return (
        p.device.name.toLowerCase().includes(q) ||
        p.device.alias.toLowerCase().includes(q) ||
        p.device.fhemType.toLowerCase().includes(q) ||
        p.device.room.toLowerCase().includes(q) ||
        p.adaptationReason.toLowerCase().includes(q)
      );
    });
  }, [analysis, deviceSearch, roomFilter]);

  if (!open) return null;

  const runAnalysisOnText = (content: string) => {
    setInputError('');
    const result = analyzeFhemConfigText(content);
    if (result.error) {
      setInputError(result.error);
      return;
    }
    setAnalysis(result);
    setSelectedRooms(result.rooms);
    setWidgetOverrides({});
    setRoomFilter('Alle');
    setDeviceSearch('');
    setStep('review');
  };

  const runAnalysisOnExisting = () => {
    setInputError('');
    const result = analyzeExistingDevices(existingDevices, 'existing-devices');
    if (result.error) {
      setInputError(result.error);
      return;
    }
    setAnalysis(result);
    setSelectedRooms(result.rooms);
    setWidgetOverrides({});
    setRoomFilter('Alle');
    setDeviceSearch('');
    setStep('review');
  };

  const handleReadFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawText(content);
      setUploadedFileName(file.name);
      setInputError('');
    };
    reader.onerror = () => {
      setInputError('Die ausgewählte Datei konnte nicht gelesen werden.');
    };
    reader.readAsText(file);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleReadFile(file);
    }
  };

  const toggleRoom = (room: string) => {
    setSelectedRooms((prev) =>
      prev.includes(room) ? prev.filter((r) => r !== room) : [...prev, room]
    );
  };

  const handleApplyBuild = () => {
    if (!analysis || plannedPages.length === 0) return;
    const activeDevices = analysis.devices.filter((d) => selectedRooms.includes(d.room));
    onApplyAutoBuild({
      pages: plannedPages,
      devices: activeDevices.length > 0 ? activeDevices : analysis.devices,
      automations: analysis.automations,
      applyMode,
      importAutomations: importAutomations && analysis.automations.length > 0,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[86vh] max-h-[840px] rounded-2xl bg-white dark:bg-[#111621] border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight truncate">
              FHEM Config-Analyzer & Auto-Dashboard-Builder
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span className={step === 'input' ? 'text-sky-600 dark:text-sky-400 font-medium' : ''}>
                1. Konfiguration einlesen
              </span>
              <span aria-hidden="true">·</span>
              <span className={step === 'review' ? 'text-sky-600 dark:text-sky-400 font-medium' : ''}>
                2. Module & Widget-Anpassungen prüfen
              </span>
              <span aria-hidden="true">·</span>
              <span>3. Dashboards automatisch aufbauen</span>
            </div>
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

        {/* STEP 1: INPUT */}
        {step === 'input' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Quick Action Strip: File Upload & Existing Devices */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Drag & Drop File Upload */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-xl border border-dashed p-5 flex items-center gap-4 transition-colors cursor-pointer ${
                  isDraggingFile
                    ? 'border-sky-500 bg-sky-500/8'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#151B28] hover:border-sky-500/70'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".cfg,.txt,.json,.save"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleReadFile(file);
                    e.target.value = '';
                  }}
                />
                <div className="w-10 h-10 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <FileUp className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {uploadedFileName ? uploadedFileName : 'fhem.cfg oder jsonlist2.json laden'}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Datei hier ablegen oder klicken (.cfg, .save, .json) — alles bleibt lokal im Browser.
                  </p>
                </div>
              </div>

              {/* Analyze Already Loaded / Live-Synced Devices */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151B28] p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                      Aktuelle Geräteliste ({existingDevices.length})
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Direkt aus deinen bereits geladenen oder per Live-Sync abgerufenen FHEM-Geräten bauen.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={runAnalysisOnExisting}
                  disabled={existingDevices.length === 0}
                  className="h-9 px-3.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-sky-500 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Analysieren
                </button>
              </div>
            </div>

            {/* Direct Paste Area */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-900 dark:text-white">
                    Konfiguration direkt einfügen (fhem.cfg oder jsonlist2)
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Erkennt automatisch Räume, Aliase, Wettermodule (Weather, OpenWeatherMap, PROPLANTA), Dimmer vs. Schalter, Thermostate (Homematic/MAX!), Rollläden, Energie sowie DOIF-, at- &amp; notify-Regeln.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRawText(SAMPLE_FHEM_CFG);
                    setUploadedFileName('beispiel-fhem.cfg');
                    setInputError('');
                  }}
                  className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Beispiel-fhem.cfg laden
                </button>
              </div>

              <textarea
                rows={13}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setInputError('');
                }}
                placeholder={`# fhem.cfg Ausschnitt oder komplette jsonlist2-Ausgabe hier einfügen...\ndefine OWM_Zuhause Weather API=OpenWeatherMapAPI,apikey=... location=52.52,13.40\nattr OWM_Zuhause alias Wetter Berlin\nattr OWM_Zuhause room Außen\n\ndefine WZ_Licht HUEDevice 1\nattr WZ_Licht alias Deckenleuchte\nattr WZ_Licht room Wohnzimmer\nattr WZ_Licht subType dimmer`}
                className="w-full p-3.5 rounded-xl font-mono text-xs leading-relaxed bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-sky-500 resize-none"
              />

              {inputError && (
                <div className="flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400 pt-1">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{inputError}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: ANALYSIS REVIEW & BUILD OPTIONS */}
        {step === 'review' && analysis && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Compact Analysis Summary Strip (Zero-Pill Clean Typography) */}
            <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0E131D] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
              <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-300 tabular-nums">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-semibold text-slate-900 dark:text-white">
                  {analysis.devices.length} Geräte analysiert
                </span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>{analysis.rooms.length} Räume</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-medium text-sky-600 dark:text-sky-400">
                  {plannedPages.length} {plannedPages.length === 1 ? 'Dashboard' : 'Dashboards'} ({totalPlannedWidgets} Kacheln)
                </span>
                {analysis.automations.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span>{analysis.automations.length} Automationen (DOIF/at) erkannt</span>
                  </>
                )}
                {analysis.skippedInfraCount > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {analysis.skippedInfraCount} System-Module übersprungen
                    </span>
                  </>
                )}
              </div>

              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Quelle:{' '}
                {analysis.sourceFormat === 'fhem-cfg'
                  ? uploadedFileName || 'fhem.cfg'
                  : analysis.sourceFormat === 'jsonlist2'
                  ? 'jsonlist2 JSON'
                  : 'Aktuelle Geräte'}
              </span>
            </div>

            {analysis.warnings.length > 0 && (
              <div className="px-6 py-2.5 border-b border-amber-500/25 bg-amber-500/8 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2 shrink-0">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{analysis.warnings[0]}</span>
              </div>
            )}

            {/* 2-Column Review Workspace */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
              {/* Left Column: Layout Strategy, Rooms & Planned Pages */}
              <div className="lg:col-span-5 overflow-y-auto p-5 space-y-5 bg-slate-50/40 dark:bg-[#0E131D]/60">
                {/* Layout Strategy */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                    <LayoutGrid className="w-3.5 h-3.5 text-sky-500" />
                    Dashboard-Struktur
                  </div>
                  <div className="space-y-1.5">
                    {STRATEGY_OPTIONS.map((opt) => {
                      const active = strategy === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStrategy(opt.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-500 bg-sky-500/10'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {opt.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Grid & Enrichment Options */}
                <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-sky-500" />
                      Raster & Ergänzungen
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-900 text-[11px]">
                      {[4, 6, 8].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColumns(c)}
                          className={`px-2 py-0.5 rounded-md font-medium tabular-nums cursor-pointer transition-colors ${
                            columns === c
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {c} Spalten
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeClock}
                        onChange={(e) => setIncludeClock(e.target.checked)}
                        className="accent-sky-500"
                      />
                      <span>Uhrzeit- & Datums-Kachel auf Startseite ergänzen</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeCharts}
                        onChange={(e) => setIncludeCharts(e.target.checked)}
                        className="accent-sky-500"
                      />
                      <span>24h-Verlaufsdiagramme für Energie & Klima anlegen</span>
                    </label>
                    {analysis.automations.length > 0 && (
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={importAutomations}
                          onChange={(e) => setImportAutomations(e.target.checked)}
                          className="accent-sky-500"
                        />
                        <span className="tabular-nums">
                          {analysis.automations.length} erkannte <span className="font-mono">DOIF / at</span>-Regeln in Automationen übernehmen
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Room Selection */}
                <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Einzubeziehende Räume
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRooms(
                          selectedRooms.length === analysis.rooms.length ? [] : analysis.rooms
                        )
                      }
                      className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      {selectedRooms.length === analysis.rooms.length ? 'Keine' : 'Alle wählen'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.rooms.map((room) => {
                      const active = selectedRooms.includes(room);
                      const count = analysis.devices.filter((d) => d.room === room).length;
                      return (
                        <button
                          key={room}
                          type="button"
                          onClick={() => toggleRoom(room)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                            active
                              ? 'border-sky-500/60 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {room} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Planned Pages Preview List */}
                <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                    Geplante Dashboard-Seiten ({plannedPages.length})
                  </div>
                  {plannedPages.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Wähle mindestens einen Raum aus, um Dashboards zu erzeugen.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200/70 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] overflow-hidden">
                      {plannedPages.map((pg) => (
                        <div
                          key={pg.id}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <WidgetIcon
                              name={pg.icon}
                              className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0"
                            />
                            <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                              {pg.name}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {pg.widgets.length} {pg.widgets.length === 1 ? 'Kachel' : 'Kacheln'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Apply Mode */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                  <div className="font-semibold text-slate-900 dark:text-white">Übernahme-Modus</div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="autoBuildApplyMode"
                      checked={applyMode === 'replace'}
                      onChange={() => setApplyMode('replace')}
                      className="accent-sky-500"
                    />
                    <span>Dashboards &amp; Geräteliste neu aufbauen (Undo möglich)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="autoBuildApplyMode"
                      checked={applyMode === 'merge'}
                      onChange={() => setApplyMode('merge')}
                      className="accent-sky-500"
                    />
                    <span>Neue Seiten &amp; Geräte zum bestehenden Projekt hinzufügen</span>
                  </label>
                </div>
              </div>

              {/* Right Column: Detected Devices & Automatic Widget Adaptations */}
              <div className="lg:col-span-7 flex flex-col min-h-0 overflow-hidden bg-white dark:bg-[#111621]">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    Automatische Widget-Anpassungen pro Gerät
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={roomFilter}
                      onChange={(e) => setRoomFilter(e.target.value)}
                      className="h-8 px-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                    >
                      <option value="Alle">Alle Räume</option>
                      {analysis.rooms.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>

                    <div className="relative w-44">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={deviceSearch}
                        onChange={(e) => setDeviceSearch(e.target.value)}
                        placeholder="Gerät suchen..."
                        className="w-full h-8 pl-8 pr-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredPlans.map((plan) => {
                    const activeWidgetType =
                      widgetOverrides[plan.device.name] || plan.widgetType;
                    const isExcluded = !selectedRooms.includes(plan.device.room);

                    return (
                      <div
                        key={plan.device.name}
                        className={`px-4 py-3 flex flex-col gap-1.5 transition-opacity ${
                          isExcluded ? 'opacity-45' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                              <WidgetIcon name={plan.icon} className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {plan.device.alias}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                <span className="font-mono text-slate-700 dark:text-slate-300">
                                  {plan.device.name}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{plan.detectedModuleHint}</span>
                                <span aria-hidden="true">·</span>
                                <span>{plan.device.room}</span>
                              </div>
                            </div>
                          </div>

                          <select
                            value={activeWidgetType}
                            aria-label={`Widget-Typ für ${plan.device.alias}`}
                            onChange={(e) =>
                              setWidgetOverrides((prev) => ({
                                ...prev,
                                [plan.device.name]: e.target.value as WidgetType,
                              }))
                            }
                            className="h-8 px-2.5 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500 shrink-0 cursor-pointer"
                          >
                            {OVERRIDABLE_WIDGET_TYPES.map((wt) => (
                              <option key={wt} value={wt}>
                                {WIDGET_TYPE_LABELS[wt]}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Adaptation explanation & bound readings */}
                        <div className="pl-10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-600 dark:text-slate-400">
                            {plan.adaptationReason}
                          </span>
                          <span className="font-mono text-slate-500 dark:text-slate-500 tabular-nums shrink-0">
                            {plan.reading}
                            {plan.secondaryReading ? ` / ${plan.secondaryReading}` : ''}
                            {plan.weatherConfig?.modulePreset
                              ? ` · ${plan.weatherConfig.modulePreset}`
                              : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {filteredPlans.length === 0 && (
                    <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                      Keine Geräte für diesen Suchfilter gefunden.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E131D] flex items-center justify-between gap-3 shrink-0">
          {step === 'input' ? (
            <>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Unterstützt <span className="font-mono">fhem.cfg</span>, <span className="font-mono">fhem.save</span> und <span className="font-mono">jsonlist2</span>.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-3.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={() => runAnalysisOnText(rawText)}
                  disabled={!rawText.trim()}
                  className="h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  Konfiguration analysieren
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep('input')}
                className="h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Andere Quelle wählen
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-3.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleApplyBuild}
                  disabled={plannedPages.length === 0}
                  className="h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white transition-colors cursor-pointer whitespace-nowrap tabular-nums"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  {plannedPages.length}{' '}
                  {plannedPages.length === 1 ? 'Dashboard' : 'Dashboards'} automatisch aufbauen
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
