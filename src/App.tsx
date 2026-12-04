import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  FileCode2,
  Image as ImageIcon,
  LayoutTemplate,
  Moon,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { AutomationBuilderView } from './components/AutomationBuilderView';
import { BackgroundPicker } from './components/BackgroundPicker';
import { CodeExportFormat, CodeExportView } from './components/CodeExportView';
import {
  ConfigAnalyzerModal,
  ConfigAutoBuildPayload,
} from './components/ConfigAnalyzerModal';
import { DevicesView } from './components/DevicesView';
import { GridCanvas } from './components/GridCanvas';
import { LeftSidebar } from './components/LeftSidebar';
import { RightInspector } from './components/RightInspector';
import {
  TemplateApplyMode,
  TemplateGalleryModal,
} from './components/TemplateGalleryModal';
import {
  buildTemplatePages,
  getTemplateDefinition,
} from './data/dashboardTemplates';
import { DEFAULT_AUTOMATIONS, createNewAutomationRule } from './data/defaultAutomations';
import { DEFAULT_PAGES } from './data/defaultDashboard';
import {
  DEFAULT_FHEM_DEVICES,
  createWidgetForDevice,
  createWidgetFromTemplate,
} from './data/defaultFhemDevices';
import {
  ActiveWorkspaceTab,
  AutomationFhemModule,
  AutomationRule,
  DashboardPage,
  DashboardStyleId,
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
import {
  evaluateAutomationComparison,
  getModulePrefix,
  resolveAutomationModule,
  sanitizeFhemIdentifier,
} from './utils/automationExport';
import { fetchFhemDevicesLive, sendFhemLiveCommand } from './utils/fhemClient';

const STORAGE_KEY = 'ftui_studio_project_v1';
const AI_PREFS_KEY = 'ftui_studio_ai_prefs_v1';
const FHEM_CONN_KEY = 'ftui_studio_fhem_conn_v1';
const MAX_HISTORY_STEPS = 40;

interface HistorySnapshot {
  pages: DashboardPage[];
  activePageId: string;
  label: string;
}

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
  hasSavedPrefs: boolean;
  mode: AiProviderMode;
  presetId: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  useServerProxy: boolean;
  rememberApiKey: boolean;
} {
  try {
    const raw = localStorage.getItem(AI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const rememberApiKey =
        typeof parsed.rememberApiKey === 'boolean' ? parsed.rememberApiKey : true;
      return {
        hasSavedPrefs: true,
        mode: parsed.mode === 'custom' ? 'custom' : 'builtin',
        presetId: typeof parsed.presetId === 'string' ? parsed.presetId : 'openai',
        baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : 'https://api.openai.com/v1',
        model: typeof parsed.model === 'string' ? parsed.model : 'gpt-4o-mini',
        apiKey: rememberApiKey && typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
        useServerProxy:
          typeof parsed.useServerProxy === 'boolean' ? parsed.useServerProxy : true,
        rememberApiKey,
      };
    }
  } catch {
    // Ignore
  }
  return {
    hasSavedPrefs: false,
    mode: 'custom',
    presetId: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    apiKey: '',
    useServerProxy: true,
    rememberApiKey: true,
  };
}

function loadInitialProject(): FtuiProject {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FtuiProject;
      if (Array.isArray(parsed.pages) && parsed.pages.length > 0 && Array.isArray(parsed.devices)) {
        return {
          ...parsed,
          dashboardStyle: parsed.dashboardStyle || 'lovelace',
          automations: Array.isArray(parsed.automations)
            ? parsed.automations
            : DEFAULT_AUTOMATIONS,
        };
      }
    }
  } catch {
    // Fallback to defaults
  }
  return {
    version: 1,
    name: 'Mein FHEM Smart Home',
    theme: 'dark',
    dashboardStyle: 'lovelace',
    pages: DEFAULT_PAGES,
    devices: DEFAULT_FHEM_DEVICES,
    automations: DEFAULT_AUTOMATIONS,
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
  const projectRef = useRef(project);
  projectRef.current = project;
  const [activeTab, setActiveTab] = useState<ActiveWorkspaceTab>('editor');
  const [codeExportFormat, setCodeExportFormat] = useState<CodeExportFormat>('full-html');
  const [activePageId, setActivePageId] = useState<string>(() => project.pages[0]?.id || 'page_overview');
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [backgroundModalOpen, setBackgroundModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [configModalInitialMode, setConfigModalInitialMode] = useState<'paste' | 'existing'>('paste');
  const [initialAiPrefs] = useState(loadAiPrefs);
  const [aiProviderMode, setAiProviderMode] = useState<AiProviderMode>(initialAiPrefs.mode);
  const [builtinAiAvailable, setBuiltinAiAvailable] = useState<boolean | null>(null);
  const [serverCustomLlmConfigured, setServerCustomLlmConfigured] = useState(false);
  const [customAiConfig, setCustomAiConfig] = useState<CustomAiProviderConfig>({
    presetId: initialAiPrefs.presetId,
    baseUrl: initialAiPrefs.baseUrl,
    model: initialAiPrefs.model,
    apiKey: initialAiPrefs.apiKey,
    useServerProxy: initialAiPrefs.useServerProxy,
    rememberApiKey: initialAiPrefs.rememberApiKey,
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

  const [history, setHistory] = useState<{
    past: HistorySnapshot[];
    future: HistorySnapshot[];
  }>({ past: [], future: [] });
  const historyRef = useRef(history);
  historyRef.current = history;
  const pagesRef = useRef<DashboardPage[]>(project.pages);
  pagesRef.current = project.pages;
  const activePageIdRef = useRef<string>(activePageId);
  activePageIdRef.current = activePageId;
  const lastCoalesceRef = useRef<{ key: string | null; time: number }>({ key: null, time: 0 });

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

  // Check server AI status once on mount (detects optional GEMINI_API_KEY or CUSTOM_LLM_* env vars)
  useEffect(() => {
    let active = true;
    fetch('/api/ai/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((status) => {
        if (!active || !status) return;
        const hasBuiltin = Boolean(status.builtinAvailable);
        const hasServerCustom = Boolean(status.serverCustomLlmConfigured);
        setBuiltinAiAvailable(hasBuiltin);
        setServerCustomLlmConfigured(hasServerCustom);

        if (!initialAiPrefs.hasSavedPrefs) {
          if (hasServerCustom && status.serverCustomLlmBaseUrl) {
            setAiProviderMode('custom');
            setCustomAiConfig((prev) => ({
              ...prev,
              presetId: 'custom',
              baseUrl: status.serverCustomLlmBaseUrl || prev.baseUrl,
              model: status.serverCustomLlmModel || prev.model,
              useServerProxy: true,
            }));
          } else if (hasBuiltin) {
            setAiProviderMode('builtin');
          } else {
            setAiProviderMode('custom');
          }
        }
      })
      .catch(() => {
        if (active) setBuiltinAiAvailable(false);
      });
    return () => {
      active = false;
    };
  }, [initialAiPrefs.hasSavedPrefs]);

  // Persist user AI provider settings (including API key locally in browser when rememberApiKey is enabled)
  const persistAiConfigToStorage = useCallback(
    (mode: AiProviderMode, cfg: CustomAiProviderConfig) => {
      try {
        localStorage.setItem(
          AI_PREFS_KEY,
          JSON.stringify({
            mode,
            presetId: cfg.presetId,
            baseUrl: cfg.baseUrl,
            model: cfg.model,
            apiKey: cfg.rememberApiKey ? cfg.apiKey : '',
            useServerProxy: cfg.useServerProxy,
            rememberApiKey: cfg.rememberApiKey,
          })
        );
      } catch {
        // Ignore quota errors
      }
    },
    []
  );

  useEffect(() => {
    persistAiConfigToStorage(aiProviderMode, customAiConfig);
  }, [aiProviderMode, customAiConfig, persistAiConfigToStorage]);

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

  activePageIdRef.current = activePage.id;

  const selectedWidget = useMemo(() => {
    if (!selectedWidgetId || !activePage) return null;
    return activePage.widgets.find((w) => w.id === selectedWidgetId) || null;
  }, [activePage, selectedWidgetId]);

  const commitPagesChange = useCallback(
    (
      updater: (pages: DashboardPage[]) => DashboardPage[],
      options: { label: string; nextActivePageId?: string; coalesceKey?: string }
    ) => {
      const currentPages = pagesRef.current;
      const currentActiveId = activePageIdRef.current;
      const nextPages = updater(currentPages);
      if (nextPages === currentPages) return;

      const now = Date.now();
      const shouldCoalesce =
        Boolean(options.coalesceKey) &&
        lastCoalesceRef.current.key === options.coalesceKey &&
        now - lastCoalesceRef.current.time < 750;

      if (options.coalesceKey) {
        lastCoalesceRef.current = { key: options.coalesceKey, time: now };
      } else {
        lastCoalesceRef.current = { key: null, time: 0 };
      }

      if (!shouldCoalesce) {
        const snapshot: HistorySnapshot = {
          pages: currentPages,
          activePageId: currentActiveId,
          label: options.label,
        };
        setHistory((prev) => ({
          past: [...prev.past.slice(-(MAX_HISTORY_STEPS - 1)), snapshot],
          future: [],
        }));
      }

      setProject((prev) => ({ ...prev, pages: nextPages }));
      if (options.nextActivePageId) {
        setActivePageId(options.nextActivePageId);
      }
    },
    []
  );

  const updateActivePage = useCallback(
    (
      updater: (page: DashboardPage) => DashboardPage,
      options: { label: string; coalesceKey?: string } = { label: 'Seite geändert' }
    ) => {
      commitPagesChange(
        (pages) => {
          let changed = false;
          const next = pages.map((p) => {
            if (p.id !== activePageIdRef.current) return p;
            const updated = updater(p);
            if (updated !== p) changed = true;
            return updated;
          });
          return changed ? next : pages;
        },
        options
      );
    },
    [commitPagesChange]
  );

  const handleUndo = useCallback(() => {
    const prev = historyRef.current;
    if (prev.past.length === 0) return;

    const previous = prev.past[prev.past.length - 1];
    const currentSnapshot: HistorySnapshot = {
      pages: pagesRef.current,
      activePageId: activePageIdRef.current,
      label: previous.label,
    };

    lastCoalesceRef.current = { key: null, time: 0 };
    setHistory({
      past: prev.past.slice(0, -1),
      future: [currentSnapshot, ...prev.future.slice(0, MAX_HISTORY_STEPS - 1)],
    });
    setProject((p) => ({ ...p, pages: previous.pages }));

    const restoredPage =
      previous.pages.find((pg) => pg.id === previous.activePageId) || previous.pages[0];
    if (restoredPage) {
      setActivePageId(restoredPage.id);
      setSelectedWidgetId((sel) =>
        sel && restoredPage.widgets.some((w) => w.id === sel) ? sel : null
      );
    }
    showToast(`Rückgängig: ${previous.label}`);
  }, [showToast]);

  const handleRedo = useCallback(() => {
    const prev = historyRef.current;
    if (prev.future.length === 0) return;

    const next = prev.future[0];
    const currentSnapshot: HistorySnapshot = {
      pages: pagesRef.current,
      activePageId: activePageIdRef.current,
      label: next.label,
    };

    lastCoalesceRef.current = { key: null, time: 0 };
    setHistory({
      past: [...prev.past.slice(-(MAX_HISTORY_STEPS - 1)), currentSnapshot],
      future: prev.future.slice(1),
    });
    setProject((p) => ({ ...p, pages: next.pages }));

    const restoredPage =
      next.pages.find((pg) => pg.id === next.activePageId) || next.pages[0];
    if (restoredPage) {
      setActivePageId(restoredPage.id);
      setSelectedWidgetId((sel) =>
        sel && restoredPage.widgets.some((w) => w.id === sel) ? sel : null
      );
    }
    showToast(`Wiederholt: ${next.label}`);
  }, [showToast]);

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

  const applySingleReadingUpdate = useCallback(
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

  const executeAutomationRule = useCallback(
    (rule: AutomationRule, manualTest = false, useElseBranch = false) => {
      const actionsToRun = useElseBranch ? rule.elseActions || [] : rule.actions;
      if (actionsToRun.length === 0) return;

      const runAction = (action: AutomationRule['actions'][number]) => {
        if (!action.deviceName) return;
        const cmd = action.command.trim();
        const rawVal = action.value?.trim() ?? '';
        const numVal = Number(rawVal.replace(',', '.'));
        const parsedVal: string | number =
          rawVal !== '' && !Number.isNaN(numVal) ? numVal : rawVal;

        if (cmd === 'on' || cmd === 'off') {
          applySingleReadingUpdate(action.deviceName, 'state', cmd);
          const targetDev = projectRef.current.devices.find((d) => d.name === action.deviceName);
          if (targetDev && 'pct' in targetDev.readings) {
            applySingleReadingUpdate(action.deviceName, 'pct', cmd === 'on' ? 80 : 0);
          }
          return;
        }
        if (cmd === 'toggle') {
          const targetDev = projectRef.current.devices.find((d) => d.name === action.deviceName);
          const isOn = String(targetDev?.readings.state ?? 'off').toLowerCase() === 'on';
          applySingleReadingUpdate(action.deviceName, 'state', isOn ? 'off' : 'on');
          return;
        }
        if (rawVal !== '') {
          applySingleReadingUpdate(action.deviceName, cmd, parsedVal);
          if (cmd === 'pct' && typeof parsedVal === 'number') {
            applySingleReadingUpdate(action.deviceName, 'state', parsedVal > 0 ? 'on' : 'off');
          }
        } else {
          applySingleReadingUpdate(action.deviceName, 'state', cmd);
        }
      };

      for (const action of actionsToRun) {
        const delayMs = Math.min(10000, Math.max(0, (action.delaySec || 0) * 1000));
        if (delayMs > 0) {
          window.setTimeout(() => runAction(action), delayMs);
        } else {
          runAction(action);
        }
      }

      const branchHint = useElseBranch ? ' (DOELSE)' : '';
      showToast(
        manualTest
          ? `Regel getestet: „${rule.name}“${branchHint} (${actionsToRun.length} ${
              actionsToRun.length === 1 ? 'Aktion' : 'Aktionen'
            })`
          : `Automation ausgelöst: „${rule.name}“${branchHint}`
      );
    },
    [applySingleReadingUpdate, showToast]
  );

  const handleDeviceCommand = useCallback(
    (deviceName: string, reading: string, value: string | number) => {
      const prevDevices = projectRef.current.devices;
      const prevDevice = prevDevices.find((d) => d.name === deviceName);
      const prevValue = prevDevice?.readings[reading];

      applySingleReadingUpdate(deviceName, reading, value);

      // Single-pass live evaluation of enabled DOIF / notify automations for this trigger
      const rules = projectRef.current.automations || [];
      if (rules.length === 0 || prevValue === value) return;

      const updatedDevices = prevDevices.map((d) =>
        d.name === deviceName ? { ...d, readings: { ...d.readings, [reading]: value } } : d
      );
      const devMap = new Map(updatedDevices.map((d) => [d.name, d]));

      for (const rule of rules) {
        if (!rule.enabled) continue;
        const mod = resolveAutomationModule(rule);
        if (mod === 'at') continue; // `at` is time-triggered, not device-event triggered
        if (rule.trigger.deviceName !== deviceName || rule.trigger.reading !== reading) continue;

        const nowTriggerOk = evaluateAutomationComparison(
          value,
          rule.trigger.operator,
          rule.trigger.value
        );
        const allCondsOk = (rule.conditions || []).every((c) => {
          const cDev = devMap.get(c.deviceName);
          return cDev
            ? evaluateAutomationComparison(cDev.readings[c.reading], c.operator, c.value)
            : false;
        });

        if (nowTriggerOk && allCondsOk) {
          executeAutomationRule(rule, false, false);
        } else if (
          mod === 'DOIF' &&
          (rule.elseActions?.length || 0) > 0 &&
          evaluateAutomationComparison(prevValue, rule.trigger.operator, rule.trigger.value)
        ) {
          executeAutomationRule(rule, false, true);
        }
      }
    },
    [applySingleReadingUpdate, executeAutomationRule]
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

      updateActivePage(
        (page) => ({
          ...page,
          widgets: [...page.widgets, widget],
        }),
        { label: `„${device.alias}“ hinzugefügt` }
      );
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

      updateActivePage(
        (page) => ({
          ...page,
          widgets: [...page.widgets, temp],
        }),
        { label: `„${device.alias}“ hinzugefügt` }
      );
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
      updateActivePage(
        (page) => ({
          ...page,
          widgets: [...page.widgets, widget],
        }),
        { label: `Kachel „${widget.title}“ hinzugefügt` }
      );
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
      updateActivePage(
        (page) => ({
          ...page,
          widgets: [...page.widgets, temp],
        }),
        { label: `Kachel „${temp.title}“ hinzugefügt` }
      );
      setSelectedWidgetId(temp.id);
    },
    [project.devices, activePage, updateActivePage]
  );

  const handleMoveWidget = useCallback(
    (widgetId: string, col: number, row: number) => {
      updateActivePage(
        (page) => {
          const target = page.widgets.find((w) => w.id === widgetId);
          if (!target) return page;
          const nextCol = Math.min(Math.max(1, col), Math.max(1, page.columns - target.colSpan + 1));
          const nextRow = Math.max(1, row);
          if (target.col === nextCol && target.row === nextRow) return page;
          return {
            ...page,
            widgets: page.widgets.map((w) =>
              w.id === widgetId ? { ...w, col: nextCol, row: nextRow } : w
            ),
          };
        },
        { label: 'Kachel verschoben' }
      );
    },
    [updateActivePage]
  );

  const handleResizeWidget = useCallback(
    (widgetId: string, colSpan: number, rowSpan: number) => {
      updateActivePage(
        (page) => {
          const target = page.widgets.find((w) => w.id === widgetId);
          if (!target || (target.colSpan === colSpan && target.rowSpan === rowSpan)) {
            return page;
          }
          return {
            ...page,
            widgets: page.widgets.map((w) =>
              w.id === widgetId ? { ...w, colSpan, rowSpan } : w
            ),
          };
        },
        { label: 'Kachelgröße geändert', coalesceKey: `resize:${widgetId}` }
      );
    },
    [updateActivePage]
  );

  const handleUpdateWidget = useCallback(
    (widgetId: string, patch: Partial<DashboardWidget>) => {
      const patchKey = Object.keys(patch).sort().join(',');
      updateActivePage(
        (page) => ({
          ...page,
          widgets: page.widgets.map((w) => (w.id === widgetId ? { ...w, ...patch } : w)),
        }),
        {
          label: 'Kachel bearbeitet',
          coalesceKey: `widget:${widgetId}:${patchKey}`,
        }
      );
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
      updateActivePage(
        (page) => ({
          ...page,
          widgets: [...page.widgets, copy],
        }),
        { label: `„${source.title}“ dupliziert` }
      );
      setSelectedWidgetId(copy.id);
    },
    [activePage, updateActivePage]
  );

  const handleDeleteWidget = useCallback(
    (widgetId: string) => {
      const existing = activePage.widgets.find((w) => w.id === widgetId);
      updateActivePage(
        (page) => ({
          ...page,
          widgets: page.widgets.filter((w) => w.id !== widgetId),
        }),
        { label: existing ? `„${existing.title}“ gelöscht` : 'Kachel gelöscht' }
      );
      setSelectedWidgetId((prev) => (prev === widgetId ? null : prev));
    },
    [activePage.widgets, updateActivePage]
  );

  // Keyboard shortcuts for Undo (Ctrl/Cmd+Z), Redo (Ctrl/Cmd+Shift+Z / Ctrl+Y), and Delete selected widget
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        activeTab !== 'editor' ||
        backgroundModalOpen ||
        templateModalOpen ||
        aiDrawerOpen ||
        configModalOpen
      )
        return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if (mod && !e.altKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedWidgetId) {
        e.preventDefault();
        handleDeleteWidget(selectedWidgetId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    backgroundModalOpen,
    templateModalOpen,
    aiDrawerOpen,
    configModalOpen,
    selectedWidgetId,
    handleUndo,
    handleRedo,
    handleDeleteWidget,
  ]);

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
    commitPagesChange((pages) => [...pages, newPage], {
      label: `Seite „${newPage.name}“ erstellt`,
      nextActivePageId: newId,
    });
    setSelectedWidgetId(null);
  };

  const handleDeletePage = (pageId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (project.pages.length <= 1) return;
    const targetPage = project.pages.find((p) => p.id === pageId);
    const remaining = project.pages.filter((p) => p.id !== pageId);
    commitPagesChange(() => remaining, {
      label: targetPage ? `Seite „${targetPage.name}“ gelöscht` : 'Seite gelöscht',
      nextActivePageId: activePageId === pageId ? remaining[0].id : undefined,
    });
    if (activePageId === pageId) {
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
        commitPagesChange((pages) => [...pages, newPage], {
          label: `KI-Seite „${result.pageName}“ erstellt`,
          nextActivePageId: newId,
        });
        setSelectedWidgetId(null);
        setActiveTab('editor');
        showToast(`KI-Seite „${result.pageName}“ mit ${result.widgets.length} Kacheln erstellt`);
      } else {
        updateActivePage(
          (page) => ({
            ...page,
            name: result.pageName || page.name,
            columns: result.columns,
            background: result.background ?? page.background,
            widgets: result.widgets,
          }),
          { label: `KI-Umbau „${result.pageName}“` }
        );
        setSelectedWidgetId(null);
        showToast(`Seite „${result.pageName}“ aktualisiert (${result.widgets.length} Kacheln)`);
      }
    },
    [commitPagesChange, updateActivePage, showToast]
  );

  const handleOpenConfigAnalyzer = useCallback((mode: 'paste' | 'existing' = 'paste') => {
    setConfigModalInitialMode(mode);
    setConfigModalOpen(true);
  }, []);

  const handleApplyConfigAutoBuild = useCallback(
    (payload: ConfigAutoBuildPayload) => {
      const { pages: generatedPages, devices: analyzedDevices, automations, applyMode, importAutomations } =
        payload;
      if (generatedPages.length === 0) return;

      const nextActiveId = generatedPages[0].id;
      const totalWidgets = generatedPages.reduce((sum, p) => sum + p.widgets.length, 0);

      // Update pages through history stack so full Undo (Strg+Z) works cleanly
      commitPagesChange(
        (existingPages) =>
          applyMode === 'replace' ? generatedPages : [...existingPages, ...generatedPages],
        {
          label: `Auto-Dashboard (${generatedPages.length} ${
            generatedPages.length === 1 ? 'Seite' : 'Seiten'
          })`,
          nextActivePageId: nextActiveId,
        }
      );

      // Sync analyzed devices and optional detected notify automations
      setProject((prev) => {
        let nextDevices: FhemDevice[];
        if (applyMode === 'replace') {
          nextDevices = analyzedDevices;
        } else {
          const map = new Map(prev.devices.map((d) => [d.name, d]));
          for (const d of analyzedDevices) {
            map.set(d.name, d);
          }
          nextDevices = Array.from(map.values());
        }

        let nextAutomations = prev.automations || [];
        if (importAutomations && automations.length > 0) {
          if (applyMode === 'replace') {
            nextAutomations = automations;
          } else {
            const existingNames = new Set(nextAutomations.map((a) => a.fhemName));
            const uniqueNew = automations.filter((a) => !existingNames.has(a.fhemName));
            nextAutomations = [...uniqueNew, ...nextAutomations];
          }
        }

        return {
          ...prev,
          devices: nextDevices,
          automations: nextAutomations,
        };
      });

      setSelectedWidgetId(null);
      setActiveTab('editor');

      const autoSuffix =
        importAutomations && automations.length > 0
          ? ` · ${automations.length} Automationen`
          : '';
      showToast(
        `${generatedPages.length} ${
          generatedPages.length === 1 ? 'Dashboard' : 'Dashboards'
        } automatisch erstellt (${totalWidgets} Kacheln${autoSuffix})`
      );
    },
    [commitPagesChange, showToast]
  );

  /* ------------------------- AUTOMATION OPERATIONS ------------------------- */
  const handleAddAutomation = (fhemModule: AutomationFhemModule = 'DOIF'): AutomationRule => {
    const currentRules = projectRef.current.automations || [];
    const created = createNewAutomationRule(
      projectRef.current.devices,
      currentRules.length,
      fhemModule
    );
    setProject((prev) => ({
      ...prev,
      automations: [created, ...(prev.automations || [])],
    }));
    showToast(`${fhemModule}-Regel „${created.name}“ erstellt`);
    return created;
  };

  const handleUpdateAutomation = (ruleId: string, patch: Partial<AutomationRule>) => {
    setProject((prev) => ({
      ...prev,
      automations: (prev.automations || []).map((r) =>
        r.id === ruleId ? { ...r, ...patch } : r
      ),
    }));
  };

  const handleDuplicateAutomation = (ruleId: string): AutomationRule | null => {
    const source = (projectRef.current.automations || []).find((r) => r.id === ruleId);
    if (!source) return null;
    const mod = resolveAutomationModule(source);
    const prefix = getModulePrefix(mod);
    const copy: AutomationRule = {
      ...source,
      id: `auto_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: `${source.name} (Kopie)`,
      fhemName: sanitizeFhemIdentifier(`${source.fhemName}_Kopie`, `${prefix}Kopie`, prefix),
      atSchedule: source.atSchedule ? { ...source.atSchedule } : undefined,
      conditions: (source.conditions || []).map((c, idx) => ({
        ...c,
        id: `cond_${Date.now()}_${idx}`,
      })),
      actions: source.actions.map((a, idx) => ({
        ...a,
        id: `act_${Date.now()}_${idx}`,
      })),
      elseActions: (source.elseActions || []).map((a, idx) => ({
        ...a,
        id: `else_${Date.now()}_${idx}`,
      })),
    };
    setProject((prev) => ({
      ...prev,
      automations: [copy, ...(prev.automations || [])],
    }));
    showToast(`Regel „${source.name}“ dupliziert`);
    return copy;
  };

  const handleDeleteAutomation = (ruleId: string) => {
    const target = (projectRef.current.automations || []).find((r) => r.id === ruleId);
    setProject((prev) => ({
      ...prev,
      automations: (prev.automations || []).filter((r) => r.id !== ruleId),
    }));
    if (target) {
      showToast(`Regel „${target.name}“ gelöscht`);
    }
  };

  const handleApplyTemplate = useCallback(
    (templateId: DashboardStyleId, mode: TemplateApplyMode) => {
      const tpl = getTemplateDefinition(templateId);

      if (mode === 'layout-and-style') {
        const nextPages = buildTemplatePages(templateId, projectRef.current.devices);
        commitPagesChange(() => nextPages, {
          label: `Vorlage „${tpl.name}“ geladen`,
          nextActivePageId: nextPages[0]?.id,
        });
        setProject((prev) => ({
          ...prev,
          dashboardStyle: templateId,
          theme: tpl.recommendedTheme,
        }));
        setSelectedWidgetId(null);
        showToast(`Vorlage „${tpl.name}“ angewendet (${nextPages.length} Seiten)`);
      } else {
        setProject((prev) => ({
          ...prev,
          dashboardStyle: templateId,
          theme: tpl.recommendedTheme,
        }));
        showToast(`Design-Stil „${tpl.name}“ auf aktuelle Seiten angewendet`);
      }
    },
    [commitPagesChange, showToast]
  );

  const handleResetDemo = () => {
    commitPagesChange(() => DEFAULT_PAGES, {
      label: 'Standard-Dashboard wiederhergestellt',
      nextActivePageId: DEFAULT_PAGES[0].id,
    });
    setProject((prev) => ({
      ...prev,
      name: 'Mein FHEM Smart Home',
      theme: 'dark',
      dashboardStyle: 'lovelace',
      devices: DEFAULT_FHEM_DEVICES,
      automations: DEFAULT_AUTOMATIONS,
    }));
    setSelectedWidgetId(null);
    showToast('Standard-Dashboard wiederhergestellt');
  };

  const navItems: { id: ActiveWorkspaceTab; label: string }[] = [
    { id: 'editor', label: 'Editor' },
    { id: 'preview', label: 'Vorschau' },
    { id: 'automations', label: 'Automationen' },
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
            {activeTab === 'editor' && (
              <div className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151B28] p-0.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.past.length === 0}
                  title={
                    history.past.length > 0
                      ? `Rückgängig: ${history.past[history.past.length - 1].label} (Strg+Z)`
                      : 'Rückgängig (Strg+Z)'
                  }
                  aria-label="Rückgängig"
                  className="h-7 w-7 rounded-md inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-35 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-default"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={history.future.length === 0}
                  title={
                    history.future.length > 0
                      ? `Wiederholen: ${history.future[0].label} (Strg+Y)`
                      : 'Wiederholen (Strg+Y)'
                  }
                  aria-label="Wiederholen"
                  className="h-7 w-7 rounded-md inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-35 disabled:hover:bg-transparent transition-colors cursor-pointer disabled:cursor-default"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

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
              onClick={() => setTemplateModalOpen(true)}
              title="Aus 5 verschiedenen Dashboard-Vorlagen und Design-Stilen wählen"
              className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-[#151B28] text-slate-700 dark:text-slate-200 hover:border-sky-500/60 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              Vorlagen
            </button>

            <button
              type="button"
              onClick={() => handleOpenConfigAnalyzer('paste')}
              title="fhem.cfg oder jsonlist2 einlesen und Dashboards automatisch aufbauen"
              className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-[#151B28] text-slate-700 dark:text-slate-200 hover:border-sky-500/60 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              Config-Import
            </button>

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
              onOpenConfigAnalyzer={() => handleOpenConfigAnalyzer('paste')}
            />
            <GridCanvas
              page={activePage}
              pages={project.pages}
              devices={project.devices}
              theme={project.theme}
              dashboardStyle={project.dashboardStyle || 'lovelace'}
              selectedWidgetId={selectedWidgetId}
              isEditorMode={true}
              onSelectWidget={setSelectedWidgetId}
              onSelectPage={(id) => {
                setActivePageId(id);
                setSelectedWidgetId(null);
              }}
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
              onUpdatePage={(patch) => {
                const key = Object.keys(patch).sort().join(',');
                updateActivePage((p) => ({ ...p, ...patch }), {
                  label: 'background' in patch ? 'Hintergrund geändert' : 'Seiteneinstellungen geändert',
                  coalesceKey: `page:${activePage.id}:${key}`,
                });
              }}
            />
          </>
        )}

        {activeTab === 'preview' && (
          <GridCanvas
            page={activePage}
            pages={project.pages}
            devices={project.devices}
            theme={project.theme}
            dashboardStyle={project.dashboardStyle || 'lovelace'}
            selectedWidgetId={null}
            isEditorMode={false}
            onSelectWidget={() => {}}
            onSelectPage={(id) => {
              setActivePageId(id);
              setSelectedWidgetId(null);
            }}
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

        {activeTab === 'automations' && (
          <AutomationBuilderView
            rules={project.automations || []}
            devices={project.devices}
            onAddRule={handleAddAutomation}
            onUpdateRule={handleUpdateAutomation}
            onDuplicateRule={handleDuplicateAutomation}
            onDeleteRule={handleDeleteAutomation}
            onTestRule={(rule) => executeAutomationRule(rule, true)}
            onOpenCodeExport={(fmt) => {
              setCodeExportFormat(fmt);
              setActiveTab('code');
            }}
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
            onOpenConfigAnalyzer={handleOpenConfigAnalyzer}
          />
        )}

        {activeTab === 'code' && (
          <CodeExportView
            project={project}
            activePage={activePage}
            initialFormat={codeExportFormat}
            onImportProjectJson={(loaded) => {
              setProject({
                ...loaded,
                dashboardStyle: loaded.dashboardStyle || 'lovelace',
                automations: Array.isArray(loaded.automations)
                  ? loaded.automations
                  : DEFAULT_AUTOMATIONS,
              });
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
                onChange={(nextBg) =>
                  updateActivePage((p) => ({ ...p, background: nextBg }), {
                    label: 'Hintergrund geändert',
                    coalesceKey: `page:${activePage.id}:background`,
                  })
                }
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
        builtinAvailable={builtinAiAvailable}
        serverCustomLlmConfigured={serverCustomLlmConfigured}
        onProviderModeChange={setAiProviderMode}
        customConfig={customAiConfig}
        onCustomConfigChange={(patch) =>
          setCustomAiConfig((prev) => ({ ...prev, ...patch }))
        }
        onSaveCustomConfig={() => {
          persistAiConfigToStorage(aiProviderMode, customAiConfig);
          showToast(
            customAiConfig.rememberApiKey
              ? 'LLM-Einstellungen inkl. API-Key gespeichert'
              : 'LLM-Einstellungen gespeichert (Key nur für diese Sitzung)'
          );
        }}
        onClearApiKey={() => {
          const cleared = { ...customAiConfig, apiKey: '' };
          setCustomAiConfig(cleared);
          persistAiConfigToStorage(aiProviderMode, cleared);
          showToast('Gespeicherter API-Key gelöscht');
        }}
        onApplyGeneratedPage={handleApplyGeneratedPage}
      />

      {/* Dashboard Templates & Design Styles Gallery Modal */}
      <TemplateGalleryModal
        open={templateModalOpen}
        currentStyle={project.dashboardStyle || 'lovelace'}
        deviceCount={project.devices.length}
        onClose={() => setTemplateModalOpen(false)}
        onApplyTemplate={handleApplyTemplate}
      />

      {/* FHEM Config-Analyzer & Auto-Dashboard-Builder Modal */}
      <ConfigAnalyzerModal
        open={configModalOpen}
        initialMode={configModalInitialMode}
        existingDevices={project.devices}
        onClose={() => setConfigModalOpen(false)}
        onApplyAutoBuild={handleApplyConfigAutoBuild}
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
