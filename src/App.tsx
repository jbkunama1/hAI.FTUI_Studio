import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Image as ImageIcon, Moon, Plus, RefreshCw, RotateCcw, Sun, X } from 'lucide-react';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { BackgroundPicker } from './components/BackgroundPicker';
import { CodeExportView } from './components/CodeExportView';
import { DevicesView } from './components/DevicesView';
import { GridCanvas } from './components/GridCanvas';
import { LeftSidebar } from './components/LeftSidebar';
import { RightInspector } from './components/RightInspector';
import { DEFAULT_PAGES } from './data/defaultDashboard';
import {
  DEFAULT_FHEM_DEVICES,
  createWidgetForDevice,
  createWidgetFromTemplate,
} from './data/defaultFhemDevices';
import {
  ActiveWorkspaceTab,
  DashboardPage,
  DashboardWidget,
  FhemConnectionConfig,
  FhemDevice,
  FhemSyncStatus,
  FtuiProject,
  WidgetType,
} from './types/ftui';
import {
  AiProviderMode,
  CustomAiProviderConfig,
  GeneratedPageResult,
} from './utils/aiPageBuilder';
import { fetchFhemDevicesLive, sendFhemLiveCommand } from './utils/fhemClient';

const STORAGE_KEY = 'ftui_studio_project_v1';
const AI_PREFS_KEY = 'ftui_studio_ai_prefs_v1';
const FHEM_CONN_KEY = 'ftui_studio_fhem_conn_v1';

function loadFhemConnectionPrefs(): Omit<FhemConnectionConfig, 'password' | 'liveSyncEnabled'> {
  try {
    const raw = localStorage.getItem(FHEM_CONN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        serverUrl: typeof parsed.serverUrl === 'string' ? parsed.serverUrl : '',
        username: typeof parsed.username === 'string' ? parsed.username : '',
        useServerProxy: Boolean(parsed.useServerProxy),
        syncMode: parsed.syncMode === 'replace' ? 'replace' : 'merge',
        pollIntervalSec:
          typeof parsed.pollIntervalSec === 'number' ? parsed.pollIntervalSec : 10,
        liveCommandsEnabled: Boolean(parsed.liveCommandsEnabled),
        filterSpec: typeof parsed.filterSpec === 'string' ? parsed.filterSpec : '',
      };
    }
  } catch {
    // Ignore
  }
  return {
    serverUrl: '',
    username: '',
    useServerProxy: false,
    syncMode: 'merge',
    pollIntervalSec: 10,
    liveCommandsEnabled: false,
    filterSpec: '',
  };
}

function loadAiPrefs(): {
  mode: AiProviderMode;
  presetId: string;
  baseUrl: string;
  model: string;
  useServerProxy: boolean;
} {
  try {
    const raw = localStorage.getItem(AI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        mode: parsed.mode === 'custom' ? 'custom' : 'builtin',
        presetId: typeof parsed.presetId === 'string' ? parsed.presetId : 'openai',
        baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : 'https://api.openai.com/v1',
        model: typeof parsed.model === 'string' ? parsed.model : 'gpt-4o-mini',
        useServerProxy: Boolean(parsed.useServerProxy),
      };
    }
  } catch {
    // Ignore
  }
  return {
    mode: 'builtin',
    presetId: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    useServerProxy: false,
  };
}

function loadInitialProject(): FtuiProject {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FtuiProject;
      if (Array.isArray(parsed.pages) && parsed.pages.length > 0 && Array.isArray(parsed.devices)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to defaults
  }
  return {
    version: 1,
    name: 'Mein FHEM Smart Home',
    theme: 'dark',
    pages: DEFAULT_PAGES,
    devices: DEFAULT_FHEM_DEVICES,
  };
}

function findNextFreeSlot(
  widgets: DashboardWidget[],
  columns: number,
  colSpan: number,
  rowSpan: number
): { col: number; row: number } {
  const occupied = new Set<string>();
  for (const w of widgets) {
    for (let r = w.row; r < w.row + w.rowSpan; r++) {
      for (let c = w.col; c < w.col + w.colSpan; c++) {
        occupied.add(`${c}:${r}`);
      }
    }
  }

  const effectiveSpan = Math.min(colSpan, columns);
  for (let row = 1; row <= 40; row++) {
    for (let col = 1; col <= columns - effectiveSpan + 1; col++) {
      let fits = true;
      for (let r = row; r < row + rowSpan && fits; r++) {
        for (let c = col; c < col + effectiveSpan; c++) {
          if (occupied.has(`${c}:${r}`)) {
            fits = false;
            break;
          }
        }
      }
      if (fits) return { col, row };
    }
  }
  return { col: 1, row: 1 };
}

export default function App() {
  const [project, setProject] = useState<FtuiProject>(loadInitialProject);
  const [activeTab, setActiveTab] = useState<ActiveWorkspaceTab>('editor');
  const [activePageId, setActivePageId] = useState<string>(() => project.pages[0]?.id || 'page_overview');
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [backgroundModalOpen, setBackgroundModalOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [initialAiPrefs] = useState(loadAiPrefs);
  const [aiProviderMode, setAiProviderMode] = useState<AiProviderMode>(initialAiPrefs.mode);
  // API key is held strictly in React session memory and never persisted to localStorage
  const [customAiConfig, setCustomAiConfig] = useState<CustomAiProviderConfig>({
    presetId: initialAiPrefs.presetId,
    baseUrl: initialAiPrefs.baseUrl,
    model: initialAiPrefs.model,
    apiKey: '',
    useServerProxy: initialAiPrefs.useServerProxy,
  });
  const [initialFhemPrefs] = useState(loadFhemConnectionPrefs);
  // FHEM password stays strictly in React session memory and is never persisted
  const [fhemConfig, setFhemConfig] = useState<FhemConnectionConfig>({
    ...initialFhemPrefs,
    password: '',
    liveSyncEnabled: false,
  });
  const [fhemSyncStatus, setFhemSyncStatus] = useState<FhemSyncStatus>({
    state: 'idle',
    lastSyncAt: null,
    syncedDeviceCount: 0,
    csrfToken: null,
    errorMessage: null,
  });
  const fhemConfigRef = useRef(fhemConfig);
  fhemConfigRef.current = fhemConfig;
  const fhemCsrfRef = useRef<string | null>(null);
  fhemCsrfRef.current = fhemSyncStatus.csrfToken;

  const [toast, setToast] = useState<string | null>(null);

  // Persist non-secret FHEM server connection settings (never the password)
  useEffect(() => {
    try {
      localStorage.setItem(
        FHEM_CONN_KEY,
        JSON.stringify({
          serverUrl: fhemConfig.serverUrl,
          username: fhemConfig.username,
          useServerProxy: fhemConfig.useServerProxy,
          syncMode: fhemConfig.syncMode,
          pollIntervalSec: fhemConfig.pollIntervalSec,
          liveCommandsEnabled: fhemConfig.liveCommandsEnabled,
          filterSpec: fhemConfig.filterSpec,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    fhemConfig.serverUrl,
    fhemConfig.username,
    fhemConfig.useServerProxy,
    fhemConfig.syncMode,
    fhemConfig.pollIntervalSec,
    fhemConfig.liveCommandsEnabled,
    fhemConfig.filterSpec,
  ]);

  // Persist non-secret AI provider preferences (never the API key)
  useEffect(() => {
    try {
      localStorage.setItem(
        AI_PREFS_KEY,
        JSON.stringify({
          mode: aiProviderMode,
          presetId: customAiConfig.presetId,
          baseUrl: customAiConfig.baseUrl,
          model: customAiConfig.model,
          useServerProxy: customAiConfig.useServerProxy,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    aiProviderMode,
    customAiConfig.presetId,
    customAiConfig.baseUrl,
    customAiConfig.model,
    customAiConfig.useServerProxy,
  ]);

  // Sync theme with <html class="dark">
  useEffect(() => {
    const root = document.documentElement;
    if (project.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [project.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // Ignore quota errors
    }
  }, [project]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  }, []);

  const activePage = useMemo(() => {
    return project.pages.find((p) => p.id === activePageId) || project.pages[0];
  }, [project.pages, activePageId]);

  const selectedWidget = useMemo(() => {
    if (!selectedWidgetId || !activePage) return null;
    return activePage.widgets.find((w) => w.id === selectedWidgetId) || null;
  }, [activePage, selectedWidgetId]);

  const updateActivePage = useCallback(
    (updater: (page: DashboardPage) => DashboardPage) => {
      setProject((prev) => ({
        ...prev,
        pages: prev.pages.map((p) => (p.id === activePage.id ? updater(p) : p)),
      }));
    },
    [activePage.id]
  );

  /* -------------------------- FHEM LIVE SYNC & CMD ------------------------- */
  const handleSyncFhemNow = useCallback(
    async (silent = false) => {
      const cfg = fhemConfigRef.current;
      setFhemSyncStatus((prev) => ({
        ...prev,
        state: 'syncing',
        errorMessage: null,
      }));

      try {
        const result = await fetchFhemDevicesLive(cfg);
        setProject((prev) => {
          if (cfg.syncMode === 'replace') {
            return { ...prev, devices: result.devices };
          }
          const map = new Map(prev.devices.map((d) => [d.name, d]));
          for (const incoming of result.devices) {
            const existing = map.get(incoming.name);
            map.set(incoming.name, {
              ...incoming,
              history: existing?.history,
            });
          }
          return { ...prev, devices: Array.from(map.values()) };
        });

        const nowLabel = new Date().toLocaleTimeString('de-DE', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        setFhemSyncStatus({
          state: 'connected',
          lastSyncAt: nowLabel,
          syncedDeviceCount: result.devices.length,
          csrfToken: result.csrfToken,
          errorMessage: null,
        });

        if (!silent) {
          showToast(`${result.devices.length} FHEM-Geräte live synchronisiert`);
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Verbindung zu FHEM fehlgeschlagen.';
        setFhemSyncStatus((prev) => ({
          ...prev,
          state: 'error',
          errorMessage: msg,
        }));
        if (!silent) {
          showToast(msg);
        }
      }
    },
    [showToast]
  );

  // Automatic polling interval while Live-Sync is enabled
  useEffect(() => {
    if (!fhemConfig.liveSyncEnabled || !fhemConfig.serverUrl.trim()) return;
    const intervalSec = Math.max(5, fhemConfig.pollIntervalSec || 10);
    handleSyncFhemNow(true);
    const id = window.setInterval(() => {
      handleSyncFhemNow(true);
    }, intervalSec * 1000);
    return () => window.clearInterval(id);
  }, [
    fhemConfig.liveSyncEnabled,
    fhemConfig.pollIntervalSec,
    fhemConfig.serverUrl,
    handleSyncFhemNow,
  ]);

  const handleDeviceCommand = useCallback(
    (deviceName: string, reading: string, value: string | number) => {
      setProject((prev) => ({
        ...prev,
        devices: prev.devices.map((d) =>
          d.name === deviceName
            ? {
                ...d,
                readings: {
                  ...d.readings,
                  [reading]: value,
                },
              }
            : d
        ),
      }));

      const cfg = fhemConfigRef.current;
      if (cfg.liveCommandsEnabled && cfg.serverUrl.trim()) {
        sendFhemLiveCommand({
          config: cfg,
          csrfToken: fhemCsrfRef.current,
          deviceName,
          reading,
          value,
        }).catch((err) => {
          const msg = err instanceof Error ? err.message : 'FHEM-Befehl fehlgeschlagen.';
          showToast(msg);
        });
      }
    },
    [showToast]
  );

  const handleSceneTrigger = useCallback(
    (widget: DashboardWidget) => {
      if (widget.deviceName === 'Szene_AlleLichterAus') {
        setProject((prev) => ({
          ...prev,
          devices: prev.devices.map((d) =>
            d.category === 'light'
              ? { ...d, readings: { ...d.readings, state: 'off', pct: 0 } }
              : d
          ),
        }));
        showToast('FHEM-Befehl gesendet: Alle Lichter ausgeschaltet');
        return;
      }

      if (widget.deviceName === 'Szene_Abendmodus') {
        setProject((prev) => ({
          ...prev,
          devices: prev.devices.map((d) => {
            if (d.name === 'WZ_Stehlampe') {
              return { ...d, readings: { ...d.readings, state: 'on', pct: 35 } };
            }
            if (d.name === 'WZ_Deckenlicht') {
              return { ...d, readings: { ...d.readings, state: 'off', pct: 0 } };
            }
            if (d.name === 'WZ_Rollladen_Terrasse') {
              return { ...d, readings: { ...d.readings, pct: 15, state: '15' } };
            }
            return d;
          }),
        }));
        showToast('Szene „Abendmodus“ ausgeführt');
        return;
      }

      showToast(`set ${widget.deviceName || widget.title} ${widget.sceneCommand || 'on'}`);
    },
    [showToast]
  );

  /* ------------------------- WIDGET GRID OPERATIONS ------------------------ */
  const handleDropNewDevice = useCallback(
    (deviceName: string, col: number, row: number) => {
      const device = project.devices.find((d) => d.name === deviceName);
      if (!device) return;
      const widget = createWidgetForDevice(device, col, row);
      const clampedCol = Math.min(col, Math.max(1, activePage.columns - widget.colSpan + 1));
      widget.col = clampedCol;

      updateActivePage((page) => ({
        ...page,
        widgets: [...page.widgets, widget],
      }));
      setSelectedWidgetId(widget.id);
      showToast(`„${device.alias}“ eingefügt`);
    },
    [project.devices, activePage.columns, updateActivePage, showToast]
  );

  const handleQuickAddDevice = useCallback(
    (device: FhemDevice) => {
      const temp = createWidgetForDevice(device, 1, 1);
      const slot = findNextFreeSlot(activePage.widgets, activePage.columns, temp.colSpan, temp.rowSpan);
      temp.col = slot.col;
      temp.row = slot.row;

      updateActivePage((page) => ({
        ...page,
        widgets: [...page.widgets, temp],
      }));
      setSelectedWidgetId(temp.id);
      setActiveTab('editor');
      showToast(`„${device.alias}“ auf „${activePage.name}“ platziert`);
    },
    [activePage, updateActivePage, showToast]
  );

  const handleDropNewTemplate = useCallback(
    (widgetType: WidgetType, col: number, row: number) => {
      const widget = createWidgetFromTemplate(widgetType, project.devices, col, row);
      widget.col = Math.min(col, Math.max(1, activePage.columns - widget.colSpan + 1));
      updateActivePage((page) => ({
        ...page,
        widgets: [...page.widgets, widget],
      }));
      setSelectedWidgetId(widget.id);
    },
    [project.devices, activePage.columns, updateActivePage]
  );

  const handleQuickAddWidget = useCallback(
    (widgetType: WidgetType) => {
      const temp = createWidgetFromTemplate(widgetType, project.devices, 1, 1);
      const slot = findNextFreeSlot(activePage.widgets, activePage.columns, temp.colSpan, temp.rowSpan);
      temp.col = slot.col;
      temp.row = slot.row;
      updateActivePage((page) => ({
        ...page,
        widgets: [...page.widgets, temp],
      }));
      setSelectedWidgetId(temp.id);
    },
    [project.devices, activePage, updateActivePage]
  );

  const handleMoveWidget = useCallback(
    (widgetId: string, col: number, row: number) => {
      updateActivePage((page) => ({
        ...page,
        widgets: page.widgets.map((w) =>
          w.id === widgetId
            ? {
                ...w,
                col: Math.min(Math.max(1, col), Math.max(1, page.columns - w.colSpan + 1)),
                row: Math.max(1, row),
              }
            : w
        ),
      }));
    },
    [updateActivePage]
  );

  const handleResizeWidget = useCallback(
    (widgetId: string, colSpan: number, rowSpan: number) => {
      updateActivePage((page) => ({
        ...page,
        widgets: page.widgets.map((w) =>
          w.id === widgetId ? { ...w, colSpan, rowSpan } : w
        ),
      }));
    },
    [updateActivePage]
  );

  const handleUpdateWidget = useCallback(
    (widgetId: string, patch: Partial<DashboardWidget>) => {
      updateActivePage((page) => ({
        ...page,
        widgets: page.widgets.map((w) => (w.id === widgetId ? { ...w, ...patch } : w)),
      }));
    },
    [updateActivePage]
  );

  const handleDuplicateWidget = useCallback(
    (widgetId: string) => {
      const source = activePage.widgets.find((w) => w.id === widgetId);
      if (!source) return;
      const slot = findNextFreeSlot(
        activePage.widgets,
        activePage.columns,
        source.colSpan,
        source.rowSpan
      );
      const copy: DashboardWidget = {
        ...source,
        id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        col: slot.col,
        row: slot.row,
      };
      updateActivePage((page) => ({
        ...page,
        widgets: [...page.widgets, copy],
      }));
      setSelectedWidgetId(copy.id);
    },
    [activePage, updateActivePage]
  );

  const handleDeleteWidget = useCallback(
    (widgetId: string) => {
      updateActivePage((page) => ({
        ...page,
        widgets: page.widgets.filter((w) => w.id !== widgetId),
      }));
      setSelectedWidgetId((prev) => (prev === widgetId ? null : prev));
    },
    [updateActivePage]
  );

  /* ---------------------------- PAGE OPERATIONS ---------------------------- */
  const handleAddPage = () => {
    const newId = `page_${Date.now()}`;
    const nextNum = project.pages.length + 1;
    const newPage: DashboardPage = {
      id: newId,
      name: `Raum ${nextNum}`,
      icon: 'home',
      columns: 6,
      rowHeight: 132,
      widgets: [],
    };
    setProject((prev) => ({ ...prev, pages: [...prev.pages, newPage] }));
    setActivePageId(newId);
    setSelectedWidgetId(null);
  };

  const handleDeletePage = (pageId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (project.pages.length <= 1) return;
    const remaining = project.pages.filter((p) => p.id !== pageId);
    setProject((prev) => ({ ...prev, pages: remaining }));
    if (activePageId === pageId) {
      setActivePageId(remaining[0].id);
      setSelectedWidgetId(null);
    }
  };

  /* --------------------------- DEVICE OPERATIONS --------------------------- */
  const handleAddDevice = (device: FhemDevice) => {
    setProject((prev) => ({ ...prev, devices: [device, ...prev.devices] }));
    showToast(`FHEM-Gerät „${device.name}“ hinzugefügt`);
  };

  const handleImportDevices = (imported: FhemDevice[], mode: 'merge' | 'replace') => {
    setProject((prev) => {
      if (mode === 'replace') {
        return { ...prev, devices: imported };
      }
      const map = new Map(prev.devices.map((d) => [d.name, d]));
      for (const dev of imported) {
        map.set(dev.name, dev);
      }
      return { ...prev, devices: Array.from(map.values()) };
    });
    showToast(`${imported.length} FHEM-Geräte importiert`);
  };

  const handleDeleteDevice = (deviceName: string) => {
    setProject((prev) => ({
      ...prev,
      devices: prev.devices.filter((d) => d.name !== deviceName),
    }));
  };

  const handleApplyGeneratedPage = useCallback(
    (result: GeneratedPageResult, target: 'new-page' | 'replace-current') => {
      if (target === 'new-page') {
        const newId = `page_ai_${Date.now()}`;
        const newPage: DashboardPage = {
          id: newId,
          name: result.pageName,
          icon: 'home',
          columns: result.columns,
          rowHeight: 132,
          background: result.background ?? { type: 'pattern', patternId: 'dots' },
          widgets: result.widgets,
        };
        setProject((prev) => ({
          ...prev,
          pages: [...prev.pages, newPage],
        }));
        setActivePageId(newId);
        setSelectedWidgetId(null);
        setActiveTab('editor');
        showToast(`KI-Seite „${result.pageName}“ mit ${result.widgets.length} Kacheln erstellt`);
      } else {
        updateActivePage((page) => ({
          ...page,
          name: result.pageName || page.name,
          columns: result.columns,
          background: result.background ?? page.background,
          widgets: result.widgets,
        }));
        setSelectedWidgetId(null);
        showToast(`Seite „${result.pageName}“ aktualisiert (${result.widgets.length} Kacheln)`);
      }
    },
    [updateActivePage, showToast]
  );

  const handleResetDemo = () => {
    const fresh: FtuiProject = {
      version: 1,
      name: 'Mein FHEM Smart Home',
      theme: project.theme,
      pages: DEFAULT_PAGES,
      devices: DEFAULT_FHEM_DEVICES,
    };
    setProject(fresh);
    setActivePageId(DEFAULT_PAGES[0].id);
    setSelectedWidgetId(null);
    showToast('Standard-Dashboard wiederhergestellt');
  };

  const navItems: { id: ActiveWorkspaceTab; label: string }[] = [
    { id: 'editor', label: 'Editor' },
    { id: 'preview', label: 'Vorschau' },
    { id: 'devices', label: 'Geräte' },
    { id: 'code', label: 'FTUI3 Code' },
  ];

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F4F6F9] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="h-14 shrink-0 px-6 border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111621] flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('editor')}
          className="text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          FTUI Studio
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="flex items-center gap-7 h-full">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative h-full inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-sky-500 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className="h-9 px-4 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Exportieren
          </button>
        </div>
      </header>

      {/* Secondary Workspace Sub-Toolbar (Page Switcher & Theme — for Editor & Preview) */}
      {(activeTab === 'editor' || activeTab === 'preview') && (
        <div className="h-11 shrink-0 px-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/90 dark:bg-[#0E131D] flex items-center justify-between gap-4">
          {/* Page Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto">
            {project.pages.map((p) => {
              const isCurrent = p.id === activePage.id;
              return (
                <div
                  key={p.id}
                  onClick={() => {
                    setActivePageId(p.id);
                    setSelectedWidgetId(null);
                  }}
                  className={`group h-8 px-3 rounded-lg inline-flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-white dark:bg-[#192131] text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700/80'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span>{p.name}</span>
                  {activeTab === 'editor' && project.pages.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => handleDeletePage(p.id, e)}
                      aria-label={`Seite ${p.name} entfernen`}
                      className="opacity-0 group-hover:opacity-100 hover:text-rose-500 transition-opacity cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}

            {activeTab === 'editor' && (
              <button
                type="button"
                onClick={handleAddPage}
                className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Seite
              </button>
            )}
          </div>

          {/* Right Workspace Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            {fhemConfig.liveSyncEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab('devices')}
                title="FHEM Live-Sync Einstellungen öffnen"
                className={`h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  fhemSyncStatus.state === 'error'
                    ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                    : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    fhemSyncStatus.state === 'syncing' ? 'animate-spin' : ''
                  }`}
                />
                {fhemSyncStatus.state === 'error'
                  ? 'FHEM Fehler'
                  : fhemSyncStatus.lastSyncAt
                  ? `FHEM Live · ${fhemSyncStatus.lastSyncAt}`
                  : 'FHEM Sync...'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setAiDrawerOpen(true)}
              title="Seite per KI-Assistent erstellen"
              className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold bg-sky-500/12 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5" />
              KI-Assistent
            </button>

            <button
              type="button"
              onClick={() => setBackgroundModalOpen(true)}
              title="Seitenhintergrund festlegen"
              className={`h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activePage.background && activePage.background.type !== 'none'
                  ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Hintergrund
            </button>

            <button
              type="button"
              onClick={() =>
                setProject((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              title={project.theme === 'dark' ? 'Helles Design aktivieren' : 'Dunkles Design aktivieren'}
              className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              {project.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  Hell
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  Dunkel
                </>
              )}
            </button>

            {activeTab === 'editor' && (
              <button
                type="button"
                onClick={handleResetDemo}
                title="Standard-Dashboard wiederherstellen"
                className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Zurücksetzen
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex min-h-0 overflow-hidden">
        {activeTab === 'editor' && (
          <>
            <LeftSidebar
              devices={project.devices}
              onQuickAddDevice={handleQuickAddDevice}
              onQuickAddWidget={handleQuickAddWidget}
              onOpenImportDevices={() => setActiveTab('devices')}
            />
            <GridCanvas
              page={activePage}
              devices={project.devices}
              theme={project.theme}
              selectedWidgetId={selectedWidgetId}
              isEditorMode={true}
              onSelectWidget={setSelectedWidgetId}
              onDropNewDevice={handleDropNewDevice}
              onDropNewTemplate={handleDropNewTemplate}
              onMoveWidget={handleMoveWidget}
              onResizeWidget={handleResizeWidget}
              onDuplicateWidget={handleDuplicateWidget}
              onDeleteWidget={handleDeleteWidget}
              onCommand={handleDeviceCommand}
              onSceneTrigger={handleSceneTrigger}
            />
            <RightInspector
              page={activePage}
              theme={project.theme}
              selectedWidget={selectedWidget}
              devices={project.devices}
              onUpdateWidget={handleUpdateWidget}
              onDeleteWidget={handleDeleteWidget}
              onUpdatePage={(patch) => updateActivePage((p) => ({ ...p, ...patch }))}
            />
          </>
        )}

        {activeTab === 'preview' && (
          <GridCanvas
            page={activePage}
            devices={project.devices}
            theme={project.theme}
            selectedWidgetId={null}
            isEditorMode={false}
            onSelectWidget={() => {}}
            onDropNewDevice={() => {}}
            onDropNewTemplate={() => {}}
            onMoveWidget={() => {}}
            onResizeWidget={() => {}}
            onDuplicateWidget={() => {}}
            onDeleteWidget={() => {}}
            onCommand={handleDeviceCommand}
            onSceneTrigger={handleSceneTrigger}
          />
        )}

        {activeTab === 'devices' && (
          <DevicesView
            devices={project.devices}
            fhemConfig={fhemConfig}
            fhemSyncStatus={fhemSyncStatus}
            onUpdateFhemConfig={(patch) =>
              setFhemConfig((prev) => ({ ...prev, ...patch }))
            }
            onSyncFhemNow={() => handleSyncFhemNow(false)}
            onAddDevice={handleAddDevice}
            onImportDevices={handleImportDevices}
            onUpdateReading={handleDeviceCommand}
            onDeleteDevice={handleDeleteDevice}
            onResetDevices={() => {
              setProject((prev) => ({ ...prev, devices: DEFAULT_FHEM_DEVICES }));
              showToast('Beispielgeräte wiederhergestellt');
            }}
            onAddToDashboard={handleQuickAddDevice}
          />
        )}

        {activeTab === 'code' && (
          <CodeExportView
            project={project}
            activePage={activePage}
            onImportProjectJson={(loaded) => {
              setProject(loaded);
              setActivePageId(loaded.pages[0]?.id || 'page_overview');
              setSelectedWidgetId(null);
              setActiveTab('editor');
              showToast('Projekt erfolgreich geladen');
            }}
          />
        )}
      </main>

      {/* Page Background Picker Modal */}
      {backgroundModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBackgroundModalOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#151B28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Hintergrund für „{activePage.name}“
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Wird pro Seite gespeichert und direkt im FTUI3-HTML-Export übernommen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBackgroundModalOpen(false)}
                aria-label="Schließen"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5">
              <BackgroundPicker
                background={activePage.background}
                theme={project.theme}
                onChange={(nextBg) => updateActivePage((p) => ({ ...p, background: nextBg }))}
              />
            </div>

            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111621] flex justify-end">
              <button
                type="button"
                onClick={() => setBackgroundModalOpen(false)}
                className="h-9 px-4 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors cursor-pointer"
              >
                Fertig
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Page Builder Assistant Drawer */}
      <AiAssistantDrawer
        open={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        devices={project.devices}
        activePage={activePage}
        providerMode={aiProviderMode}
        onProviderModeChange={setAiProviderMode}
        customConfig={customAiConfig}
        onCustomConfigChange={(patch) =>
          setCustomAiConfig((prev) => ({ ...prev, ...patch }))
        }
        onApplyGeneratedPage={handleApplyGeneratedPage}
      />

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg border border-slate-800 dark:border-slate-200">
          {toast}
        </div>
      )}
    </div>
  );
}
