import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  Check,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  GitBranch,
  Play,
  Plus,
  Search,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  AtScheduleConfig,
  AtScheduleMode,
  AutomationAction,
  AutomationCondition,
  AutomationFhemModule,
  AutomationOperator,
  AutomationRule,
  FhemDevice,
} from '../types/ftui';
import {
  AT_MODE_LABELS,
  OPERATOR_LABELS,
  evaluateAutomationComparison,
  formatAtTimespec,
  formatFhemActionCommand,
  formatRuleTriggerSummary,
  generateFhemAutomationCode,
  generateFtui3AutomationTile,
  getModulePrefix,
  isRuleCurrentlyMatched,
  resolveAutomationModule,
  sanitizeFhemIdentifier,
} from '../utils/automationExport';

interface AutomationBuilderViewProps {
  rules: AutomationRule[];
  devices: FhemDevice[];
  onAddRule: (fhemModule?: AutomationFhemModule) => AutomationRule;
  onUpdateRule: (ruleId: string, patch: Partial<AutomationRule>) => void;
  onDuplicateRule: (ruleId: string) => AutomationRule | null;
  onDeleteRule: (ruleId: string) => void;
  onTestRule: (rule: AutomationRule) => void;
  onOpenCodeExport: (format: 'fhem-notify' | 'ftui-automations') => void;
}

const OPERATORS: AutomationOperator[] = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'contains'];
const FHEM_MODULES: { id: AutomationFhemModule; label: string; hint: string }[] = [
  { id: 'DOIF', label: 'DOIF', hint: 'Zustände, Zeitfenster & DOELSE' },
  { id: 'at', label: 'at (Zeitplan)', hint: 'Uhrzeit, Intervall & Astro' },
  { id: 'notify', label: 'notify', hint: 'Klassisches FHEM-Event' },
];
const AT_MODES: AtScheduleMode[] = ['daily', 'sunset', 'sunrise', 'interval', 'once'];
const STANDARD_COMMANDS = ['on', 'off', 'toggle', 'pct', 'desired-temp', 'Volume', 'stop'];

function commandExpectsValue(cmd: string): boolean {
  const lower = cmd.toLowerCase();
  return (
    lower === 'pct' ||
    lower === 'desired-temp' ||
    lower === 'volume' ||
    lower === 'ct' ||
    lower === 'rgb' ||
    lower === 'dim' ||
    lower === 'value' ||
    lower === 'level'
  );
}

function getValueSuggestions(device: FhemDevice | undefined, reading: string): string[] {
  const suggestions = new Set<string>();
  if (device && reading in device.readings) {
    suggestions.add(String(device.readings[reading]));
  }
  if (reading === 'state') {
    if (device?.category === 'contact') {
      ['open', 'closed', 'tilted'].forEach((s) => suggestions.add(s));
    } else if (device?.category === 'media') {
      ['PLAYING', 'PAUSED', 'STOPPED'].forEach((s) => suggestions.add(s));
    } else {
      ['on', 'off'].forEach((s) => suggestions.add(s));
    }
  } else if (reading === 'pct') {
    ['0', '25', '50', '75', '100'].forEach((s) => suggestions.add(s));
  } else if (reading.includes('temp')) {
    ['16', '18', '20', '22', '24'].forEach((s) => suggestions.add(s));
  }
  return Array.from(suggestions);
}

function swapModulePrefix(currentName: string, nextMod: AutomationFhemModule): string {
  const nextPrefix = getModulePrefix(nextMod);
  const stripped = currentName.replace(/^(doif_|at_|ntf_)/i, '');
  return sanitizeFhemIdentifier(`${nextPrefix}${stripped || 'Regel'}`, `${nextPrefix}Regel`, nextPrefix);
}

export const AutomationBuilderView: React.FC<AutomationBuilderViewProps> = ({
  rules,
  devices,
  onAddRule,
  onUpdateRule,
  onDuplicateRule,
  onDeleteRule,
  onTestRule,
  onOpenCodeExport,
}) => {
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(() => rules[0]?.id ?? null);
  const [search, setSearch] = useState('');
  const [codeTab, setCodeTab] = useState<'fhem' | 'ftui'>('fhem');
  const [copied, setCopied] = useState(false);

  const deviceMap = useMemo(() => new Map(devices.map((d) => [d.name, d])), [devices]);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rules;
    return rules.filter((r) => {
      const mod = resolveAutomationModule(r).toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        r.fhemName.toLowerCase().includes(q) ||
        mod.includes(q) ||
        r.trigger.deviceName.toLowerCase().includes(q) ||
        r.actions.some((a) => a.deviceName.toLowerCase().includes(q)) ||
        (r.elseActions || []).some((a) => a.deviceName.toLowerCase().includes(q))
      );
    });
  }, [rules, search]);

  const activeRule = useMemo(() => {
    if (rules.length === 0) return null;
    return rules.find((r) => r.id === selectedRuleId) || rules[0];
  }, [rules, selectedRuleId]);

  const activeModule: AutomationFhemModule = activeRule
    ? resolveAutomationModule(activeRule)
    : 'DOIF';

  const activeCode = useMemo(() => {
    if (!activeRule) return '';
    if (codeTab === 'fhem') return generateFhemAutomationCode(activeRule);
    const idx = Math.max(0, rules.findIndex((r) => r.id === activeRule.id));
    return generateFtui3AutomationTile(activeRule, idx, '');
  }, [activeRule, codeTab, rules]);

  const handleCreateRule = (mod: AutomationFhemModule = 'DOIF') => {
    const created = onAddRule(mod);
    setSelectedRuleId(created.id);
  };

  const handleDuplicateActive = () => {
    if (!activeRule) return;
    const copy = onDuplicateRule(activeRule.id);
    if (copy) setSelectedRuleId(copy.id);
  };

  const handleCopyCode = () => {
    if (!activeCode) return;
    navigator.clipboard.writeText(activeCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleSwitchModule = (nextMod: AutomationFhemModule) => {
    if (!activeRule) return;
    const patch: Partial<AutomationRule> = {
      fhemModule: nextMod,
      fhemName: swapModulePrefix(activeRule.fhemName || activeRule.name, nextMod),
    };
    if (nextMod === 'at' && !activeRule.atSchedule) {
      patch.atSchedule = {
        mode: 'daily',
        time: '07:00:00',
        astroOffsetMin: 0,
        weekdays: 'all',
      };
    }
    onUpdateRule(activeRule.id, patch);
  };

  const handleUpdateAtSchedule = (patch: Partial<AtScheduleConfig>) => {
    if (!activeRule) return;
    const current: AtScheduleConfig = activeRule.atSchedule || {
      mode: 'daily',
      time: '07:00:00',
      astroOffsetMin: 0,
      weekdays: 'all',
    };
    onUpdateRule(activeRule.id, {
      atSchedule: { ...current, ...patch },
    });
  };

  const handleAddCondition = () => {
    if (!activeRule) return;
    const condDev = devices.find((d) => d.name !== activeRule.trigger.deviceName) || devices[0];
    const condReading = condDev ? Object.keys(condDev.readings)[0] || 'state' : 'state';
    const nextCond: AutomationCondition = {
      id: `cond_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      deviceName: condDev?.name || '',
      reading: condReading,
      operator: 'eq',
      value: condDev ? String(condDev.readings[condReading] ?? 'on') : 'on',
    };
    onUpdateRule(activeRule.id, {
      conditions: [...(activeRule.conditions || []), nextCond],
    });
  };

  const handleUpdateCondition = (condId: string, patch: Partial<AutomationCondition>) => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      conditions: (activeRule.conditions || []).map((c) =>
        c.id === condId ? { ...c, ...patch } : c
      ),
    });
  };

  const handleRemoveCondition = (condId: string) => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      conditions: (activeRule.conditions || []).filter((c) => c.id !== condId),
    });
  };

  const buildNewAction = (branch: 'then' | 'else'): AutomationAction => {
    const actDev = devices.find((d) => d.setList.length > 0) || devices[0];
    const cmd = actDev?.setList[0] || (branch === 'else' ? 'off' : 'on');
    return {
      id: `${branch}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      deviceName: actDev?.name || '',
      command: cmd,
      value: cmd === 'pct' ? (branch === 'else' ? '0' : '50') : cmd === 'desired-temp' ? '21.0' : '',
      delaySec: 0,
    };
  };

  const handleAddAction = () => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      actions: [...activeRule.actions, buildNewAction('then')],
    });
  };

  const handleUpdateAction = (actionId: string, patch: Partial<AutomationAction>) => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      actions: activeRule.actions.map((a) => (a.id === actionId ? { ...a, ...patch } : a)),
    });
  };

  const handleRemoveAction = (actionId: string) => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      actions: activeRule.actions.filter((a) => a.id !== actionId),
    });
  };

  const handleAddElseAction = () => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      elseActions: [...(activeRule.elseActions || []), buildNewAction('else')],
    });
  };

  const handleUpdateElseAction = (actionId: string, patch: Partial<AutomationAction>) => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      elseActions: (activeRule.elseActions || []).map((a) =>
        a.id === actionId ? { ...a, ...patch } : a
      ),
    });
  };

  const handleRemoveElseAction = (actionId: string) => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      elseActions: (activeRule.elseActions || []).filter((a) => a.id !== actionId),
    });
  };

  const triggerDevice = activeRule ? deviceMap.get(activeRule.trigger.deviceName) : undefined;
  const triggerReadings = triggerDevice ? Object.keys(triggerDevice.readings) : ['state'];
  const triggerLiveVal =
    activeRule && triggerDevice ? triggerDevice.readings[activeRule.trigger.reading] : undefined;
  const triggerMatchesNow = activeRule
    ? evaluateAutomationComparison(
        triggerLiveVal,
        activeRule.trigger.operator,
        activeRule.trigger.value
      )
    : false;
  const fullRuleMatchesNow = activeRule ? isRuleCurrentlyMatched(activeRule, devices) : false;

  const atCfg: AtScheduleConfig = activeRule?.atSchedule || {
    mode: 'daily',
    time: '07:00:00',
    astroOffsetMin: 0,
    weekdays: 'all',
  };

  const renderActionRow = (
    action: AutomationAction,
    idx: number,
    canRemove: boolean,
    onUpdate: (id: string, patch: Partial<AutomationAction>) => void,
    onRemove: (id: string) => void
  ) => {
    const aDev = deviceMap.get(action.deviceName);
    const cmdOptions = Array.from(
      new Set([
        ...(aDev?.setList || []),
        ...STANDARD_COMMANDS,
        ...(action.command ? [action.command] : []),
      ])
    );
    const needsVal = commandExpectsValue(action.command) || Boolean(action.value);

    return (
      <div
        key={action.id}
        className="pt-3 border-t border-slate-100 dark:border-slate-800/80 first:border-t-0 first:pt-0 space-y-2"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Ziel-Gerät #{idx + 1}
            </label>
            <select
              value={action.deviceName}
              onChange={(e) => {
                const nextDev = deviceMap.get(e.target.value);
                const nextCmd = nextDev?.setList[0] || action.command || 'on';
                onUpdate(action.id, {
                  deviceName: e.target.value,
                  command: nextCmd,
                  value: commandExpectsValue(nextCmd) ? action.value || '' : '',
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

          <div className="md:col-span-3">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Befehl (<span className="font-mono">set</span>)
            </label>
            <select
              value={action.command}
              onChange={(e) => {
                const nextCmd = e.target.value;
                onUpdate(action.id, {
                  command: nextCmd,
                  value: commandExpectsValue(nextCmd)
                    ? action.value || (nextCmd === 'desired-temp' ? '20.0' : '50')
                    : '',
                });
              }}
              className="w-full h-9 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
            >
              {cmdOptions.map((cmd) => (
                <option key={cmd} value={cmd}>
                  {cmd}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Wert {needsVal ? '' : '(opt.)'}
            </label>
            <input
              type="text"
              value={action.value || ''}
              onChange={(e) => onUpdate(action.id, { value: e.target.value })}
              placeholder={
                action.command === 'desired-temp'
                  ? '16.0'
                  : action.command === 'pct'
                  ? '50'
                  : 'optional'
              }
              className="w-full h-9 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Verzögerung (s)
            </label>
            <input
              type="number"
              min={0}
              max={3600}
              value={action.delaySec ?? 0}
              onChange={(e) =>
                onUpdate(action.id, {
                  delaySec: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full h-9 px-2.5 text-xs font-mono tabular-nums rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="md:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={() => onRemove(action.id)}
              disabled={!canRemove}
              aria-label="Aktion entfernen"
              className="w-9 h-9 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 inline-flex items-center justify-center cursor-pointer disabled:cursor-default"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
          Befehl:{' '}
          <span className="text-slate-600 dark:text-slate-300">
            {formatFhemActionCommand(action)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden">
      {/* Left Rail: Rules Inventory */}
      <aside className="w-[316px] shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111621] flex flex-col h-full overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800/90 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Automationen
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {rules.filter((r) => r.enabled).length} von {rules.length} aktiv · DOIF &amp; at
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleCreateRule('DOIF')}
                title="Neue DOIF-Regel erstellen"
                className="h-8 px-2.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                DOIF
              </button>
              <button
                type="button"
                onClick={() => handleCreateRule('at')}
                title="Neuen at-Zeitplan erstellen"
                className="h-8 px-2.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-sky-500 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Clock className="w-3.5 h-3.5 text-sky-500" />
                at
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="DOIF, at oder Gerät suchen..."
              className="w-full h-9 pl-9 pr-3 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {filteredRules.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {rules.length === 0
                  ? 'Noch keine DOIF- oder at-Regeln vorhanden.'
                  : 'Keine passenden Regeln gefunden.'}
              </p>
              {rules.length === 0 && (
                <button
                  type="button"
                  onClick={() => handleCreateRule('DOIF')}
                  className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Erste DOIF-Regel anlegen
                </button>
              )}
            </div>
          ) : (
            filteredRules.map((rule) => {
              const isSelected = activeRule?.id === rule.id;
              const mod = resolveAutomationModule(rule);
              const modTone =
                mod === 'DOIF'
                  ? 'text-sky-600 dark:text-sky-400'
                  : mod === 'at'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400';

              return (
                <div
                  key={rule.id}
                  onClick={() => setSelectedRuleId(rule.id)}
                  className={`group p-3 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-sky-500/70 bg-sky-500/8 dark:bg-sky-500/10'
                      : 'border-transparent hover:border-slate-200 dark:hover:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {rule.name || 'Unbenannte Regel'}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        <span className={`font-semibold ${modTone}`}>{mod}</span> ·{' '}
                        {formatRuleTriggerSummary(rule)}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 tabular-nums">
                        {rule.enabled ? 'Aktiv' : 'Deaktiviert'} · {rule.actions.length}{' '}
                        {rule.actions.length === 1 ? 'Aktion' : 'Aktionen'}
                        {mod === 'DOIF' && (rule.elseActions?.length || 0) > 0
                          ? ` + DOELSE (${rule.elseActions?.length})`
                          : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={rule.enabled}
                      aria-label={`${rule.name} aktivieren oder deaktivieren`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateRule(rule.id, { enabled: !rule.enabled });
                      }}
                      className={`relative w-9 h-5 rounded-full transition-colors shrink-0 mt-0.5 cursor-pointer ${
                        rule.enabled ? 'bg-sky-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block w-3.5 h-3.5 rounded-full bg-white shadow-xs transform transition-transform ${
                          rule.enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/90 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpenCodeExport('fhem-notify')}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-sky-500" />
            Alle als FHEM-Config exportieren
          </button>
        </div>
      </aside>

      {/* Main Visual Automation Workspace */}
      <div className="flex-1 overflow-y-auto p-6">
        {!activeRule ? (
          <div className="max-w-[820px] mx-auto py-20 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#151B28] p-8 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center mx-auto">
              <GitBranch className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Keine Automation ausgewählt
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Erstelle visuelle FHEM-Regeln als <span className="font-mono">DOIF</span> (mit
              Zeitfenster &amp; <span className="font-mono">DOELSE</span>), als{' '}
              <span className="font-mono">at</span>-Zeitplan (Uhrzeit, Intervall, Astro) oder als{' '}
              <span className="font-mono">notify</span>.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleCreateRule('DOIF')}
                className="h-9 px-4 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                DOIF-Regel erstellen
              </button>
              <button
                type="button"
                onClick={() => handleCreateRule('at')}
                className="h-9 px-4 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-4 h-4 text-sky-500" />
                at-Zeitplan erstellen
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-[960px] mx-auto space-y-5">
            {/* Top Header & Rule Metadata + FHEM Module Switcher */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-4">
              {/* Module Type Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    FHEM-Modul:
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    {FHEM_MODULES.map((m) => {
                      const active = activeModule === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSwitchModule(m.id)}
                          title={m.hint}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {FHEM_MODULES.find((m) => m.id === activeModule)?.hint}
                </span>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex-1 min-w-[240px] space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Regelname
                      </label>
                      <input
                        type="text"
                        value={activeRule.name}
                        onChange={(e) => {
                          const nextName = e.target.value;
                          const prefix = getModulePrefix(activeModule);
                          const prevAutoSlug = sanitizeFhemIdentifier(
                            `${prefix}${activeRule.name}`,
                            `${prefix}Regel`,
                            prefix
                          );
                          const shouldSyncFhemName =
                            !activeRule.fhemName || activeRule.fhemName === prevAutoSlug;
                          onUpdateRule(activeRule.id, {
                            name: nextName,
                            ...(shouldSyncFhemName
                              ? {
                                  fhemName: sanitizeFhemIdentifier(
                                    `${prefix}${nextName}`,
                                    `${prefix}Regel`,
                                    prefix
                                  ),
                                }
                              : {}),
                          });
                        }}
                        placeholder="z. B. Fenster offen → Heizung absenken"
                        className="w-full h-9 px-3 text-sm font-semibold rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        FHEM <span className="font-mono">{activeModule}</span>-Name (
                        <span className="font-mono">define</span>)
                      </label>
                      <input
                        type="text"
                        value={activeRule.fhemName}
                        onChange={(e) =>
                          onUpdateRule(activeRule.id, { fhemName: e.target.value })
                        }
                        placeholder={`${getModulePrefix(activeModule)}Meine_Regel`}
                        className="w-full h-9 px-3 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-4 md:pt-5">
                  <button
                    type="button"
                    onClick={() => onTestRule(activeRule)}
                    className="h-9 px-3.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Regel testen
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateActive}
                    title="Regel duplizieren"
                    className="h-9 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplizieren
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRule(activeRule.id)}
                    title="Regel löschen"
                    aria-label="Regel löschen"
                    className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-rose-500 hover:border-rose-500/40 hover:bg-rose-500/8 inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <span>Status:</span>
                  {activeModule === 'at' ? (
                    <span className="font-mono text-amber-600 dark:text-amber-400">
                      Zeitplan {formatAtTimespec(activeRule.atSchedule)}
                    </span>
                  ) : (
                    <span
                      className={`font-medium ${
                        fullRuleMatchesNow
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {fullRuleMatchesNow
                        ? 'Bedingung aktuell erfüllt'
                        : 'Wartet auf Auslöser'}
                    </span>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={activeRule.enabled}
                    onChange={(e) =>
                      onUpdateRule(activeRule.id, { enabled: e.target.checked })
                    }
                    className="accent-sky-500"
                  />
                  <span>
                    Regel aktiv{activeModule !== 'at' ? ' (reagiert auch live in der Vorschau)' : ''}
                  </span>
                </label>
              </div>
            </div>

            {/* 1. WENN (Trigger or `at` Schedule) Block */}
            {activeModule === 'at' ? (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        1. Wann — FHEM <span className="font-mono">at</span>-Zeitplan
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Startet die Aktionen automatisch zur festen Uhrzeit, im Intervall oder per
                        Astro-Funktion (<span className="font-mono">sunrise</span> /{' '}
                        <span className="font-mono">sunset</span>).
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    {formatAtTimespec(atCfg)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Zeitplan-Typ
                    </label>
                    <select
                      value={atCfg.mode}
                      onChange={(e) =>
                        handleUpdateAtSchedule({ mode: e.target.value as AtScheduleMode })
                      }
                      className="w-full h-9 px-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    >
                      {AT_MODES.map((m) => (
                        <option key={m} value={m}>
                          {AT_MODE_LABELS[m]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {atCfg.mode === 'sunrise' || atCfg.mode === 'sunset' ? (
                    <div className="md:col-span-4">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Zeitversatz in Minuten (z. B. -15 oder +30)
                      </label>
                      <input
                        type="number"
                        min={-180}
                        max={180}
                        step={5}
                        value={atCfg.astroOffsetMin ?? 0}
                        onChange={(e) =>
                          handleUpdateAtSchedule({
                            astroOffsetMin: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-9 px-3 text-xs font-mono tabular-nums rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  ) : (
                    <div className="md:col-span-4">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        {atCfg.mode === 'interval'
                          ? 'Intervall (HH:MM:SS)'
                          : 'Uhrzeit (HH:MM:SS)'}
                      </label>
                      <input
                        type="text"
                        value={atCfg.time}
                        onChange={(e) => handleUpdateAtSchedule({ time: e.target.value })}
                        placeholder={atCfg.mode === 'interval' ? '00:15:00' : '07:00:00'}
                        className="w-full h-9 px-3 text-xs font-mono tabular-nums rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  )}

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Tage-Filter
                    </label>
                    <select
                      value={atCfg.weekdays || 'all'}
                      onChange={(e) =>
                        handleUpdateAtSchedule({
                          weekdays: e.target.value as AtScheduleConfig['weekdays'],
                        })
                      }
                      className="w-full h-9 px-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    >
                      <option value="all">Jeden Tag</option>
                      <option value="workdays">Nur Werktags (!$we)</option>
                      <option value="weekend">Nur Wochenende ($we)</option>
                    </select>
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        1. Wenn — FHEM-Auslöser ({activeModule})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Startet das FHEM-<span className="font-mono">{activeModule}</span>, sobald
                        dieses Gerät den gewählten Zustand oder Schwellwert erreicht.
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Aktuell:{' '}
                    <strong
                      className={
                        triggerMatchesNow
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-700 dark:text-slate-200'
                      }
                    >
                      {triggerLiveVal !== undefined ? String(triggerLiveVal) : '–'}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      FHEM-Gerät
                    </label>
                    <select
                      value={activeRule.trigger.deviceName}
                      onChange={(e) => {
                        const nextDev = deviceMap.get(e.target.value);
                        const nextReadings = nextDev ? Object.keys(nextDev.readings) : ['state'];
                        const nextReading = nextReadings.includes(activeRule.trigger.reading)
                          ? activeRule.trigger.reading
                          : nextReadings[0] || 'state';
                        onUpdateRule(activeRule.id, {
                          trigger: {
                            ...activeRule.trigger,
                            deviceName: e.target.value,
                            reading: nextReading,
                          },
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

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Reading
                    </label>
                    <select
                      value={activeRule.trigger.reading}
                      onChange={(e) =>
                        onUpdateRule(activeRule.id, {
                          trigger: { ...activeRule.trigger, reading: e.target.value },
                        })
                      }
                      className="w-full h-9 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    >
                      {triggerReadings.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Vergleich
                    </label>
                    <select
                      value={activeRule.trigger.operator}
                      onChange={(e) =>
                        onUpdateRule(activeRule.id, {
                          trigger: {
                            ...activeRule.trigger,
                            operator: e.target.value as AutomationOperator,
                          },
                        })
                      }
                      className="w-full h-9 px-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    >
                      {OPERATORS.map((op) => (
                        <option key={op} value={op}>
                          {OPERATOR_LABELS[op].label} ({OPERATOR_LABELS[op].symbol})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Zielwert
                    </label>
                    <input
                      type="text"
                      list={`trigger-vals-${activeRule.id}`}
                      value={activeRule.trigger.value}
                      onChange={(e) =>
                        onUpdateRule(activeRule.id, {
                          trigger: { ...activeRule.trigger, value: e.target.value },
                        })
                      }
                      placeholder="z. B. open, on, 2000"
                      className="w-full h-9 px-3 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                    <datalist id={`trigger-vals-${activeRule.id}`}>
                      {getValueSuggestions(triggerDevice, activeRule.trigger.reading).map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* DOIF-specific Options: Optional Time Window & do always */}
                {activeModule === 'DOIF' && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <label className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        Zeitfenster (opt.):
                      </label>
                      <input
                        type="text"
                        value={activeRule.doifTimeRange || ''}
                        onChange={(e) =>
                          onUpdateRule(activeRule.id, { doifTimeRange: e.target.value })
                        }
                        placeholder="z. B. 07:00-22:00"
                        className="w-40 h-8 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeRule.doifAlways)}
                        onChange={(e) =>
                          onUpdateRule(activeRule.id, { doifAlways: e.target.checked })
                        }
                        className="accent-sky-500"
                      />
                      <span>
                        <span className="font-mono">attr ... do always</span> (bei jedem passenden
                        Event erneut ausführen)
                      </span>
                    </label>
                  </div>
                )}
              </section>
            )}

            {/* Visual Connector */}
            <div className="flex justify-center -my-2">
              <div className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] text-slate-400 flex items-center justify-center">
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* 2. UND (Optional Conditions) Block */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    2. Und — Optionale Zusatzbedingungen
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nur ausführen, wenn weitere FHEM-Geräte bestimmte Zustände erfüllen.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddCondition}
                  className="h-8 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Bedingung
                </button>
              </div>

              {(activeRule.conditions?.length || 0) === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 pt-1">
                  Keine Zusatzbedingung gesetzt — der Auslöser greift immer.
                </p>
              ) : (
                <div className="space-y-2.5 pt-1">
                  {(activeRule.conditions || []).map((cond) => {
                    const cDev = deviceMap.get(cond.deviceName);
                    const cReadings = cDev ? Object.keys(cDev.readings) : ['state'];
                    const cLiveVal = cDev ? cDev.readings[cond.reading] : undefined;
                    const cMatch = evaluateAutomationComparison(cLiveVal, cond.operator, cond.value);

                    return (
                      <div
                        key={cond.id}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center pt-2.5 border-t border-slate-100 dark:border-slate-800/80 first:border-t-0 first:pt-0"
                      >
                        <div className="md:col-span-4">
                          <select
                            value={cond.deviceName}
                            onChange={(e) => {
                              const nextDev = deviceMap.get(e.target.value);
                              const nextRdgs = nextDev ? Object.keys(nextDev.readings) : ['state'];
                              handleUpdateCondition(cond.id, {
                                deviceName: e.target.value,
                                reading: nextRdgs.includes(cond.reading)
                                  ? cond.reading
                                  : nextRdgs[0] || 'state',
                              });
                            }}
                            className="w-full h-9 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                          >
                            {devices.map((d) => (
                              <option key={d.name} value={d.name}>
                                {d.name} ({d.alias})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <select
                            value={cond.reading}
                            onChange={(e) =>
                              handleUpdateCondition(cond.id, { reading: e.target.value })
                            }
                            className="w-full h-9 px-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                          >
                            {cReadings.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <select
                            value={cond.operator}
                            onChange={(e) =>
                              handleUpdateCondition(cond.id, {
                                operator: e.target.value as AutomationOperator,
                              })
                            }
                            className="w-full h-9 px-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                          >
                            {OPERATORS.map((op) => (
                              <option key={op} value={op}>
                                {OPERATOR_LABELS[op].label} ({OPERATOR_LABELS[op].symbol})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-3 flex items-center gap-2">
                          <input
                            type="text"
                            value={cond.value}
                            onChange={(e) =>
                              handleUpdateCondition(cond.id, { value: e.target.value })
                            }
                            placeholder="Wert"
                            className="w-full h-9 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                          />
                          <span
                            title={`Aktueller Wert: ${cLiveVal ?? '–'}`}
                            className={`text-[11px] font-mono shrink-0 ${
                              cMatch
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {cMatch ? 'OK' : '–'}
                          </span>
                        </div>

                        <div className="md:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleRemoveCondition(cond.id)}
                            aria-label="Bedingung entfernen"
                            className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Visual Connector */}
            <div className="flex justify-center -my-2">
              <div className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] text-slate-400 flex items-center justify-center">
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* 3. DANN (Actions) Block */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      3. Dann — FHEM-Aktionen (<span className="font-mono">set</span>)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Führt einen oder mehrere FHEM-Schaltbefehle aus
                      {activeModule === 'DOIF'
                        ? ' (Verzögerungen werden automatisch als DOIF wait-Attribut exportiert).'
                        : '.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAddAction}
                  className="h-8 px-3 rounded-lg text-xs font-medium bg-sky-500/12 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aktion hinzufügen
                </button>
              </div>

              {activeRule.actions.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400">
                  Noch keine Aktion hinterlegt. Füge mindestens einen FHEM-Befehl hinzu.
                </div>
              ) : (
                <div className="space-y-3">
                  {activeRule.actions.map((action, idx) =>
                    renderActionRow(
                      action,
                      idx,
                      activeRule.actions.length > 1,
                      handleUpdateAction,
                      handleRemoveAction
                    )
                  )}
                </div>
              )}
            </section>

            {/* 4. SONST (DOELSE Branch — only for DOIF) */}
            {activeModule === 'DOIF' && (
              <>
                <div className="flex justify-center -my-2">
                  <div className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] text-slate-400 flex items-center justify-center">
                    <GitBranch className="w-3.5 h-3.5" />
                  </div>
                </div>

                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        4. Sonst — Optionale <span className="font-mono">DOELSE</span>-Aktionen
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Wird automatisch ausgeführt, wenn die Bedingung nicht mehr zutrifft (z. B.
                        Fenster wieder zu → Solltemperatur zurücksetzen).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddElseAction}
                      className="h-8 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      DOELSE-Aktion
                    </button>
                  </div>

                  {(activeRule.elseActions?.length || 0) === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Kein DOELSE-Zweig konfiguriert — das DOIF schaltet nur bei erfüllter Bedingung.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {(activeRule.elseActions || []).map((action, idx) =>
                        renderActionRow(
                          action,
                          idx,
                          true,
                          handleUpdateElseAction,
                          handleRemoveElseAction
                        )
                      )}
                    </div>
                  )}
                </section>
              </>
            )}

            {/* Live FHEM DOIF/at/notify & FTUI3 Code Preview */}
            <section className="rounded-2xl border border-slate-800 bg-[#0D111A] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-sky-400" />
                    Live-Export für diese Regel
                  </span>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setCodeTab('fhem')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        codeTab === 'fhem'
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      FHEM {activeModule}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCodeTab('ftui')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        codeTab === 'ftui'
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      FTUI3 Kachel
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenCodeExport(codeTab === 'fhem' ? 'fhem-notify' : 'ftui-automations')
                    }
                    className="text-[11px] font-medium text-slate-400 hover:text-sky-400 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Gesamtexport öffnen
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="text-[11px] font-medium text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    {copied ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    {copied ? 'Kopiert' : 'Kopieren'}
                  </button>
                </div>
              </div>
              <pre className="p-4 overflow-x-auto text-xs leading-relaxed font-mono text-slate-200">
                <code>{activeCode}</code>
              </pre>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
