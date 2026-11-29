import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  PlugZap,
  Save,
  Send,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardPage, FhemDevice } from '../types/ftui';
import {
  AiProviderMode,
  CUSTOM_AI_PRESETS,
  CustomAiProviderConfig,
  GeneratedPageResult,
  requestAiPageGeneration,
  testCustomAiConnection,
} from '../utils/aiPageBuilder';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  meta?: string;
}

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  devices: FhemDevice[];
  activePage: DashboardPage;
  providerMode: AiProviderMode;
  builtinAvailable: boolean | null;
  serverCustomLlmConfigured: boolean;
  onProviderModeChange: (mode: AiProviderMode) => void;
  customConfig: CustomAiProviderConfig;
  onCustomConfigChange: (patch: Partial<CustomAiProviderConfig>) => void;
  onSaveCustomConfig: () => void;
  onClearApiKey: () => void;
  onApplyGeneratedPage: (result: GeneratedPageResult, target: 'new-page' | 'replace-current') => void;
}

const EXAMPLE_PROMPTS = [
  'Erstelle eine gemütliche Wohnzimmer-Seite mit Lichtern, Heizung, Rollladen, Sonos und dem warmen Wohnzimmer-Hintergrund.',
  'Baue eine Energie- & PV-Übersicht mit Stromzähler, PV-Erzeugung, schaltbaren Steckdosen und 24h-Verlaufsdiagramm.',
  'Erstelle eine Sicherheits- & Statusseite mit allen Tür- und Fensterkontakten, Wetter und Uhrzeit.',
  'Erstelle eine kompakte Schlafzimmer- & Abendseite mit Heizung, Nachttischlampe, Rollladen und Szenen.',
];

export const AiAssistantDrawer: React.FC<AiAssistantDrawerProps> = ({
  open,
  onClose,
  devices,
  activePage,
  providerMode,
  builtinAvailable,
  serverCustomLlmConfigured,
  onProviderModeChange,
  customConfig,
  onCustomConfigChange,
  onSaveCustomConfig,
  onClearApiKey,
  onApplyGeneratedPage,
}) => {
  const [prompt, setPrompt] = useState('');
  const [targetMode, setTargetMode] = useState<'new-page' | 'replace-current'>('new-page');
  const [showSettings, setShowSettings] = useState(
    () =>
      providerMode === 'custom' &&
      (!customConfig.baseUrl.trim() || !customConfig.model.trim() || (!customConfig.apiKey.trim() && customConfig.presetId !== 'ollama' && !serverCustomLlmConfigured))
  );
  const [showApiKey, setShowApiKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Beschreibe einfach, wie deine FTUI-Seite aussehen soll. Ich nutze automatisch deine ${devices.length} vorhandenen FHEM-Geräte und ordne alle Kacheln überlappungsfrei im Raster an.`,
    },
  ]);

  // Keep settings open automatically if custom provider isn't fully configured yet
  useEffect(() => {
    if (!open) return;
    if (
      providerMode === 'custom' &&
      (!customConfig.baseUrl.trim() || !customConfig.model.trim())
    ) {
      setShowSettings(true);
    }
  }, [open, providerMode, customConfig.baseUrl, customConfig.model]);

  if (!open) return null;

  const handleSelectPreset = (presetId: string) => {
    const preset = CUSTOM_AI_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setTestResult(null);
    setAvailableModels([]);
    onCustomConfigChange({
      presetId: preset.id,
      baseUrl: preset.baseUrl || customConfig.baseUrl,
      model: preset.defaultModel || customConfig.model,
      useServerProxy: preset.defaultUseProxy,
    });
  };

  const handleTestConnection = async () => {
    if (testing) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testCustomAiConnection(customConfig);
      setTestResult({ ok: res.ok, message: res.message });
      if (res.models.length > 0) {
        setAvailableModels(res.models);
        if (!customConfig.model.trim()) {
          onCustomConfigChange({ model: res.models[0] });
        }
      }
      if (res.ok && res.usedProxy !== customConfig.useServerProxy) {
        onCustomConfigChange({ useServerProxy: res.usedProxy });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Verbindungstest fehlgeschlagen.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleExplicitSave = () => {
    onSaveCustomConfig();
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleSubmit = async (e?: React.FormEvent, overridePrompt?: string) => {
    e?.preventDefault();
    const text = (overridePrompt ?? prompt).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!overridePrompt) setPrompt('');
    setLoading(true);

    try {
      const result = await requestAiPageGeneration({
        prompt: text,
        devices,
        currentPage: targetMode === 'replace-current' ? activePage : undefined,
        providerMode,
        customConfig,
      });

      onApplyGeneratedPage(result, targetMode);

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: result.summary,
          meta: `${result.pageName} · ${result.widgets.length} Kacheln · ${
            targetMode === 'new-page' ? 'Neue Seite erstellt' : 'Aktuelle Seite aktualisiert'
          }`,
        },
      ]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler bei der Seitengenerierung.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'error',
          text: message,
        },
      ]);
      // Open settings if the error is clearly about missing URL/Model/Key
      if (
        providerMode === 'custom' &&
        (message.includes('API-Key') ||
          message.includes('Basis-URL') ||
          message.includes('Modell') ||
          message.includes('401') ||
          message.includes('403'))
      ) {
        setShowSettings(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const hasKeyOrLocal =
    Boolean(customConfig.apiKey.trim()) ||
    customConfig.presetId === 'ollama' ||
    serverCustomLlmConfigured;

  const activeProviderLabel =
    providerMode === 'builtin'
      ? builtinAvailable === false
        ? 'Integrierte KI (kein Key im Server)'
        : 'Integrierte KI (Gemini)'
      : customConfig.model
      ? `${customConfig.model} · ${
          hasKeyOrLocal
            ? customConfig.rememberApiKey && customConfig.apiKey.trim()
              ? 'Gespeichert'
              : 'Bereit'
            : 'Key fehlt'
        }`
      : 'Eigener LLM-Anbieter (konfigurieren)';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-[460px] h-full bg-white dark:bg-[#111621] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                FTUI KI-Assistent
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {devices.length} FHEM-Geräte verfügbar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Assistent schließen"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Collapsible AI Provider Configuration */}
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D121B] shrink-0">
          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            className="w-full px-5 py-2.5 flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Settings2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span className="font-medium truncate">{activeProviderLabel}</span>
            </span>
            {showSettings ? (
              <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            )}
          </button>

          {showSettings && (
            <div className="px-5 pb-4 pt-2 space-y-3 border-t border-slate-200/70 dark:border-slate-800/70 max-h-[58vh] overflow-y-auto">
              {/* Custom LLM vs Built-in Toggle */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onProviderModeChange('custom')}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    providerMode === 'custom'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Eigener LLM-Anbieter
                </button>
                <button
                  type="button"
                  onClick={() => onProviderModeChange('builtin')}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    providerMode === 'builtin'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Integrierte KI
                </button>
              </div>

              {providerMode === 'builtin' ? (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {builtinAvailable === false
                      ? 'Im Server ist aktuell kein GEMINI_API_KEY hinterlegt. Wechsle auf „Eigener LLM-Anbieter“, um deine eigene API-URL, dein Modell und deinen API-Key dauerhaft einzutragen.'
                      : 'Nutzt den serverseitigen Gemini-Endpunkt über GEMINI_API_KEY ohne eigene Browser-Konfiguration.'}
                  </p>
                  {builtinAvailable === false && (
                    <button
                      type="button"
                      onClick={() => onProviderModeChange('custom')}
                      className="h-8 px-3 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Auf eigenen LLM wechseln
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {/* Provider Presets */}
                  <div className="flex flex-wrap gap-1">
                    {CUSTOM_AI_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          customConfig.presetId === preset.id
                            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                            : 'bg-slate-200/60 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Base URL */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      API Basis-URL (OpenAI-kompatibel)
                    </label>
                    <input
                      type="url"
                      value={customConfig.baseUrl}
                      onChange={(e) => {
                        setTestResult(null);
                        onCustomConfigChange({ baseUrl: e.target.value, presetId: 'custom' });
                      }}
                      placeholder="https://api.openai.com/v1"
                      className="w-full h-8 px-2.5 text-xs font-mono rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  {/* Model + API Key */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Modell
                      </label>
                      <input
                        type="text"
                        list="ftui-custom-ai-models"
                        value={customConfig.model}
                        onChange={(e) => {
                          setTestResult(null);
                          onCustomConfigChange({ model: e.target.value });
                        }}
                        placeholder="gpt-4o-mini"
                        className="w-full h-8 px-2.5 text-xs font-mono rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                      {availableModels.length > 0 && (
                        <datalist id="ftui-custom-ai-models">
                          {availableModels.map((m) => (
                            <option key={m} value={m} />
                          ))}
                        </datalist>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        API-Key {customConfig.presetId === 'ollama' ? '(optional)' : ''}
                      </label>
                      <div className="relative">
                        <input
                          type={showApiKey ? 'text' : 'password'}
                          value={customConfig.apiKey}
                          onChange={(e) => {
                            setTestResult(null);
                            onCustomConfigChange({ apiKey: e.target.value });
                          }}
                          placeholder={
                            serverCustomLlmConfigured
                              ? 'Im Server (.env) hinterlegt'
                              : 'sk-...'
                          }
                          autoComplete="off"
                          className="w-full h-8 pl-2.5 pr-8 text-xs font-mono rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowApiKey((s) => !s)}
                          aria-label={showApiKey ? 'API-Key verbergen' : 'API-Key anzeigen'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {showApiKey ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Quick model dropdown if models were fetched via test */}
                  {availableModels.length > 0 && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                        Verfügbare Modelle vom Anbieter ({availableModels.length})
                      </label>
                      <select
                        value={availableModels.includes(customConfig.model) ? customConfig.model : ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            onCustomConfigChange({ model: e.target.value });
                          }
                        }}
                        className="w-full h-8 px-2.5 text-xs font-mono rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                      >
                        <option value="">Modell aus Liste wählen...</option>
                        {availableModels.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Persistence & Proxy Checkboxes */}
                  <div className="space-y-1.5 pt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customConfig.rememberApiKey}
                        onChange={(e) =>
                          onCustomConfigChange({ rememberApiKey: e.target.checked })
                        }
                        className="mt-0.5 accent-sky-500"
                      />
                      <span>
                        URL, Modell &amp; API-Key dauerhaft in diesem Browser speichern
                      </span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customConfig.useServerProxy}
                        onChange={(e) =>
                          onCustomConfigChange({ useServerProxy: e.target.checked })
                        }
                        className="mt-0.5 accent-sky-500"
                      />
                      <span>
                        Über Server-Proxy senden (verhindert CORS-Fehler bei Cloud-APIs; für lokales Ollama deaktivieren)
                      </span>
                    </label>
                  </div>

                  {/* Test / Save / Clear Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleTestConnection}
                        disabled={testing || !customConfig.baseUrl.trim()}
                        className="h-8 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-500 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {testing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <PlugZap className="w-3.5 h-3.5 text-sky-500" />
                        )}
                        Verbindung testen
                      </button>

                      {customConfig.apiKey.trim() && (
                        <button
                          type="button"
                          onClick={onClearApiKey}
                          title="Gespeicherten API-Key löschen"
                          className="h-8 px-2 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Key löschen
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleExplicitSave}
                      className="h-8 px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {savedFeedback ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Gespeichert
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          Speichern
                        </>
                      )}
                    </button>
                  </div>

                  {/* Connection Test Feedback */}
                  {testResult && (
                    <div
                      className={`rounded-lg px-2.5 py-2 text-[11px] flex items-start gap-2 ${
                        testResult.ok
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25'
                          : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25'
                      }`}
                    >
                      {testResult.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>{testResult.message}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Messages & Prompt Ideas */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-8 bg-sky-600 text-white'
                  : msg.role === 'error'
                  ? 'bg-rose-500/12 border border-rose-500/25 text-rose-700 dark:text-rose-300'
                  : 'mr-4 bg-slate-100 dark:bg-[#171E2E] text-slate-800 dark:text-slate-200'
              }`}
            >
              <div>{msg.text}</div>
              {msg.meta && (
                <div className="mt-1.5 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60 text-[11px] text-slate-500 dark:text-slate-400">
                  {msg.meta}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="mr-4 rounded-2xl px-3.5 py-3 bg-slate-100 dark:bg-[#171E2E] text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2.5">
              <Loader2 className="w-4 h-4 animate-spin text-sky-500 shrink-0" />
              <span>Erstelle Dashboard-Layout aus deinen FHEM-Geräten...</span>
            </div>
          )}

          {/* Quick Prompt Starters */}
          {messages.length <= 2 && !loading && (
            <div className="pt-2 space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-0.5">
                Beispiele zum Ausprobieren
              </div>
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => handleSubmit(undefined, ex)}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-500/60 hover:bg-slate-50 dark:hover:bg-slate-900/60 text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Target Mode & Input Footer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D121B] space-y-2.5 shrink-0"
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Ziel:</span>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setTargetMode('new-page')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  targetMode === 'new-page'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Neue Seite
              </button>
              <button
                type="button"
                onClick={() => setTargetMode('replace-current')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  targetMode === 'replace-current'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                „{activePage.name}“ umbauen
              </button>
            </div>
          </div>

          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="z. B. Mache mir eine Wohnzimmer-Seite mit Lichtern, Heizung und Rollladen..."
              className="flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500 resize-none"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              aria-label="Seite generieren"
              className="h-10 w-10 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
};
