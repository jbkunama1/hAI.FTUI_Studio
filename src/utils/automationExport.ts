import {
  AtScheduleConfig,
  AtScheduleMode,
  AutomationAction,
  AutomationFhemModule,
  AutomationOperator,
  AutomationRule,
  FhemDevice,
} from '../types/ftui';

export const OPERATOR_LABELS: Record<AutomationOperator, { label: string; symbol: string }> = {
  eq: { label: 'ist gleich', symbol: '=' },
  neq: { label: 'ist ungleich', symbol: '≠' },
  gt: { label: 'größer als', symbol: '>' },
  gte: { label: 'mindestens', symbol: '≥' },
  lt: { label: 'kleiner als', symbol: '<' },
  lte: { label: 'höchstens', symbol: '≤' },
  contains: { label: 'enthält', symbol: '∋' },
};

export const AT_MODE_LABELS: Record<AtScheduleMode, string> = {
  daily: 'Täglich zur Uhrzeit (*HH:MM:SS)',
  once: 'Einmalig zur Uhrzeit (HH:MM:SS)',
  interval: 'Wiederkehrendes Intervall (+*HH:MM:SS)',
  sunrise: 'Sonnenaufgang (sunrise)',
  sunset: 'Sonnenuntergang (sunset)',
};

export function getModulePrefix(mod: AutomationFhemModule): string {
  if (mod === 'DOIF') return 'doif_';
  if (mod === 'at') return 'at_';
  return 'ntf_';
}

export function resolveAutomationModule(rule: AutomationRule): AutomationFhemModule {
  if (rule.fhemModule === 'DOIF' || rule.fhemModule === 'at' || rule.fhemModule === 'notify') {
    return rule.fhemModule;
  }
  if (rule.fhemName?.toLowerCase().startsWith('at_')) return 'at';
  if (rule.fhemName?.toLowerCase().startsWith('ntf_')) return 'notify';
  return 'DOIF';
}

export function sanitizeFhemIdentifier(
  raw: string,
  fallback = 'doif_Automation',
  prefix = 'doif_'
): string {
  const cleaned = raw
    .trim()
    .replace(/ä/gi, 'ae')
    .replace(/ö/gi, 'oe')
    .replace(/ü/gi, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-zA-Z0-9_.]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^[a-zA-Z]/.test(cleaned) ? cleaned : `${prefix}${cleaned}`;
}

export function normalizeTimeWithSeconds(raw: string, fallback = '07:00:00'): string {
  const trimmed = raw.trim();
  if (/^\d{1,2}:\d{2}:\d{2}$/.test(trimmed)) {
    const [h, m, s] = trimmed.split(':');
    return `${h.padStart(2, '0')}:${m}:${s}`;
  }
  if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
    const [h, m] = trimmed.split(':');
    return `${h.padStart(2, '0')}:${m}:00`;
  }
  return fallback;
}

export function formatAtTimespec(schedule?: AtScheduleConfig): string {
  const cfg: AtScheduleConfig = schedule || { mode: 'daily', time: '07:00:00', weekdays: 'all' };
  const offsetSec = Math.round((cfg.astroOffsetMin || 0) * 60);

  switch (cfg.mode) {
    case 'once':
      return normalizeTimeWithSeconds(cfg.time, '22:00:00');
    case 'interval':
      return `+*${normalizeTimeWithSeconds(cfg.time, '00:15:00')}`;
    case 'sunrise':
      return offsetSec === 0 ? '*{sunrise(0)}' : `*{sunrise(${offsetSec})}`;
    case 'sunset':
      return offsetSec === 0 ? '*{sunset(0)}' : `*{sunset(${offsetSec})}`;
    case 'daily':
    default:
      return `*${normalizeTimeWithSeconds(cfg.time, '07:00:00')}`;
  }
}

export function formatRuleTriggerSummary(rule: AutomationRule): string {
  const mod = resolveAutomationModule(rule);
  if (mod === 'at') {
    const cfg = rule.atSchedule || { mode: 'daily', time: '07:00:00', weekdays: 'all' };
    const dayTag =
      cfg.weekdays === 'workdays'
        ? ' · Werktags'
        : cfg.weekdays === 'weekend'
        ? ' · Wochenende'
        : '';
    if (cfg.mode === 'sunrise') {
      const off = cfg.astroOffsetMin || 0;
      return `Sonnenaufgang${off !== 0 ? ` (${off > 0 ? `+${off}` : off} Min)` : ''}${dayTag}`;
    }
    if (cfg.mode === 'sunset') {
      const off = cfg.astroOffsetMin || 0;
      return `Sonnenuntergang${off !== 0 ? ` (${off > 0 ? `+${off}` : off} Min)` : ''}${dayTag}`;
    }
    if (cfg.mode === 'interval') {
      return `Alle ${normalizeTimeWithSeconds(cfg.time, '00:15:00')}${dayTag}`;
    }
    if (cfg.mode === 'once') {
      return `Einmalig ${normalizeTimeWithSeconds(cfg.time, '22:00:00')}`;
    }
    return `Täglich ${normalizeTimeWithSeconds(cfg.time, '07:00:00')}${dayTag}`;
  }

  const opSymbol = OPERATOR_LABELS[rule.trigger.operator].symbol;
  const timeSuffix =
    mod === 'DOIF' && rule.doifTimeRange?.trim() ? ` · [${rule.doifTimeRange.trim()}]` : '';
  return `${rule.trigger.deviceName || '–'}:${rule.trigger.reading} ${opSymbol} ${
    rule.trigger.value || '–'
  }${timeSuffix}`;
}

function escapePerlString(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$').replace(/@/g, '\\@');
}

function escapeRegexLiteral(val: string): string {
  return val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escHtml(value: string | number | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function evaluateAutomationComparison(
  actual: string | number | undefined,
  operator: AutomationOperator,
  expectedRaw: string
): boolean {
  if (actual === undefined) return false;
  const actualStr = String(actual).trim();
  const expectedStr = expectedRaw.trim();
  const actualNum = Number(actualStr.replace(',', '.'));
  const expectedNum = Number(expectedStr.replace(',', '.'));
  const bothNumeric =
    actualStr !== '' &&
    expectedStr !== '' &&
    !Number.isNaN(actualNum) &&
    !Number.isNaN(expectedNum);

  switch (operator) {
    case 'eq':
      return bothNumeric
        ? actualNum === expectedNum
        : actualStr.toLowerCase() === expectedStr.toLowerCase();
    case 'neq':
      return bothNumeric
        ? actualNum !== expectedNum
        : actualStr.toLowerCase() !== expectedStr.toLowerCase();
    case 'gt':
      return bothNumeric ? actualNum > expectedNum : actualStr > expectedStr;
    case 'gte':
      return bothNumeric ? actualNum >= expectedNum : actualStr >= expectedStr;
    case 'lt':
      return bothNumeric ? actualNum < expectedNum : actualStr < expectedStr;
    case 'lte':
      return bothNumeric ? actualNum <= expectedNum : actualStr <= expectedStr;
    case 'contains':
      return actualStr.toLowerCase().includes(expectedStr.toLowerCase());
    default:
      return false;
  }
}

export function isRuleCurrentlyMatched(rule: AutomationRule, devices: FhemDevice[]): boolean {
  const mod = resolveAutomationModule(rule);
  const map = new Map(devices.map((d) => [d.name, d]));

  if (mod !== 'at') {
    const trigDev = map.get(rule.trigger.deviceName);
    if (!trigDev) return false;
    const trigVal = trigDev.readings[rule.trigger.reading];
    if (!evaluateAutomationComparison(trigVal, rule.trigger.operator, rule.trigger.value)) {
      return false;
    }
  }

  for (const cond of rule.conditions || []) {
    const condDev = map.get(cond.deviceName);
    if (!condDev) return false;
    const condVal = condDev.readings[cond.reading];
    if (!evaluateAutomationComparison(condVal, cond.operator, cond.value)) {
      return false;
    }
  }

  return true;
}

export function formatRawFhemSetCommand(action: AutomationAction): string {
  const dev = action.deviceName.trim() || 'FHEM_Device';
  const cmd = action.command.trim() || 'on';
  const val = action.value?.trim() || '';
  return val ? `set ${dev} ${cmd} ${val}` : `set ${dev} ${cmd}`;
}

export function formatFhemActionCommand(action: AutomationAction): string {
  const setCmd = formatRawFhemSetCommand(action);
  if (action.delaySec && action.delaySec > 0) {
    return `sleep ${Math.round(action.delaySec)}; ${setCmd}`;
  }
  return setCmd;
}

function buildPerlConditionExpr(
  deviceName: string,
  reading: string,
  operator: AutomationOperator,
  value: string
): string {
  const dev = escapePerlString(deviceName || 'FHEM_Device');
  const rdg = escapePerlString(reading || 'state');
  const trimmed = value.trim();
  const isNumeric = trimmed !== '' && !Number.isNaN(Number(trimmed.replace(',', '.')));
  const numVal = trimmed.replace(',', '.');
  const strVal = escapePerlString(trimmed);

  switch (operator) {
    case 'gt':
      return `ReadingsNum("${dev}", "${rdg}", 0) > ${isNumeric ? numVal : 0}`;
    case 'gte':
      return `ReadingsNum("${dev}", "${rdg}", 0) >= ${isNumeric ? numVal : 0}`;
    case 'lt':
      return `ReadingsNum("${dev}", "${rdg}", 0) < ${isNumeric ? numVal : 0}`;
    case 'lte':
      return `ReadingsNum("${dev}", "${rdg}", 0) <= ${isNumeric ? numVal : 0}`;
    case 'neq':
      return isNumeric
        ? `ReadingsNum("${dev}", "${rdg}", 0) != ${numVal}`
        : `ReadingsVal("${dev}", "${rdg}", "") ne "${strVal}"`;
    case 'contains':
      return `ReadingsVal("${dev}", "${rdg}", "") =~ /${escapeRegexLiteral(trimmed)}/i`;
    case 'eq':
    default:
      return isNumeric
        ? `ReadingsNum("${dev}", "${rdg}", 0) == ${numVal}`
        : `ReadingsVal("${dev}", "${rdg}", "") eq "${strVal}"`;
  }
}

function buildDoifConditionExpr(
  deviceName: string,
  reading: string,
  operator: AutomationOperator,
  value: string
): string {
  const dev = deviceName.trim() || 'FHEM_Device';
  const rdg = reading.trim() || 'state';
  const ref = rdg === 'state' ? `[${dev}]` : `[${dev}:${rdg}]`;
  const trimmed = value.trim();
  const isNumeric = trimmed !== '' && !Number.isNaN(Number(trimmed.replace(',', '.')));
  const numVal = trimmed.replace(',', '.');
  const strVal = escapePerlString(trimmed);

  switch (operator) {
    case 'gt':
      return `${ref} > ${isNumeric ? numVal : 0}`;
    case 'gte':
      return `${ref} >= ${isNumeric ? numVal : 0}`;
    case 'lt':
      return `${ref} < ${isNumeric ? numVal : 0}`;
    case 'lte':
      return `${ref} <= ${isNumeric ? numVal : 0}`;
    case 'neq':
      return isNumeric ? `${ref} != ${numVal}` : `${ref} ne "${strVal}"`;
    case 'contains':
      return `${ref} =~ "${strVal}"`;
    case 'eq':
    default:
      return isNumeric ? `${ref} == ${numVal}` : `${ref} eq "${strVal}"`;
  }
}

function buildDoifActionBranch(actions: AutomationAction[]): {
  branchCode: string;
  waitSpec: string;
} {
  if (actions.length === 0) {
    return { branchCode: '()', waitSpec: '0' };
  }
  const hasDelay = actions.some((a) => (a.delaySec || 0) > 0);
  if (!hasDelay) {
    const joined = actions.map(formatRawFhemSetCommand).join(', ');
    return { branchCode: `(${joined})`, waitSpec: '0' };
  }

  // Idiomatic DOIF sequential blocks with `attr <name> wait <s1>,<s2>`
  const blocks = actions.map((a) => `(${formatRawFhemSetCommand(a)})`).join(' ');
  const waitSpec = actions.map((a) => Math.max(0, Math.round(a.delaySec || 0))).join(',');
  return { branchCode: blocks, waitSpec };
}

/**
 * Generates authentic FHEM `define <name> DOIF (...) (...) [DOELSE (...)]` configuration.
 */
export function generateFhemDoifCode(rule: AutomationRule): string {
  const fhemName = sanitizeFhemIdentifier(rule.fhemName || rule.name, 'doif_Automation', 'doif_');
  const condParts: string[] = [
    buildDoifConditionExpr(
      rule.trigger.deviceName,
      rule.trigger.reading,
      rule.trigger.operator,
      rule.trigger.value
    ),
    ...(rule.conditions || []).map((c) =>
      buildDoifConditionExpr(c.deviceName, c.reading, c.operator, c.value)
    ),
  ];

  const timeRange = rule.doifTimeRange?.trim();
  if (timeRange) {
    condParts.push(`[${timeRange}]`);
  }

  const mainBranch = buildDoifActionBranch(rule.actions);
  const elseActions = rule.elseActions || [];
  const hasElse = elseActions.length > 0;
  const elseBranch = hasElse ? buildDoifActionBranch(elseActions) : null;

  const lines: string[] = [];
  lines.push(`# ${rule.name}${rule.description ? ` — ${rule.description}` : ''}`);

  if (hasElse && elseBranch) {
    lines.push(
      `define ${fhemName} DOIF (${condParts.join(' and ')}) ${mainBranch.branchCode} DOELSE ${elseBranch.branchCode}`
    );
  } else {
    lines.push(`define ${fhemName} DOIF (${condParts.join(' and ')}) ${mainBranch.branchCode}`);
  }

  lines.push(`attr ${fhemName} alias ${rule.name}`);
  lines.push(`attr ${fhemName} room Automationen`);

  if (rule.doifAlways) {
    lines.push(`attr ${fhemName} do always`);
  }

  const mainHasWait = rule.actions.some((a) => (a.delaySec || 0) > 0);
  const elseHasWait = elseActions.some((a) => (a.delaySec || 0) > 0);
  if (mainHasWait || elseHasWait) {
    const waitAttr =
      hasElse && elseBranch ? `${mainBranch.waitSpec}:${elseBranch.waitSpec}` : mainBranch.waitSpec;
    lines.push(`attr ${fhemName} wait ${waitAttr}`);
  }

  if (!rule.enabled) {
    lines.push(`attr ${fhemName} disable 1`);
  }

  return lines.join('\n');
}

/**
 * Generates authentic FHEM `define <name> at <timespec> <command>` configuration.
 */
export function generateFhemAtCode(rule: AutomationRule): string {
  const fhemName = sanitizeFhemIdentifier(rule.fhemName || rule.name, 'at_Zeitplan', 'at_');
  const timespec = formatAtTimespec(rule.atSchedule);
  const fhemCommands = rule.actions.map(formatFhemActionCommand);
  const weekdays = rule.atSchedule?.weekdays || 'all';
  const extraConds = rule.conditions || [];
  const needsPerlIf = weekdays !== 'all' || extraConds.length > 0;

  const lines: string[] = [];
  lines.push(`# ${rule.name}${rule.description ? ` — ${rule.description}` : ''}`);

  if (!needsPerlIf) {
    const body =
      fhemCommands.length > 0 ? fhemCommands.join('; ') : `Log 3, "${fhemName} ausgeführt"`;
    lines.push(`define ${fhemName} at ${timespec} ${body}`);
  } else {
    const exprs: string[] = [];
    if (weekdays === 'workdays') exprs.push('!$we');
    if (weekdays === 'weekend') exprs.push('$we');
    for (const c of extraConds) {
      exprs.push(buildPerlConditionExpr(c.deviceName, c.reading, c.operator, c.value));
    }

    lines.push(`define ${fhemName} at ${timespec} {\\`);
    lines.push(`  if (${exprs.join(' && ')}) {\\`);
    if (fhemCommands.length > 0) {
      for (const cmd of fhemCommands) {
        lines.push(`    fhem("${escapePerlString(cmd)}");\\`);
      }
    } else {
      lines.push(`    Log 3, "${escapePerlString(fhemName)} ausgeführt";\\`);
    }
    lines.push(`  }\\`);
    lines.push(`}`);
  }

  lines.push(`attr ${fhemName} alias ${rule.name}`);
  lines.push(`attr ${fhemName} room Automationen`);
  if (!rule.enabled) {
    lines.push(`attr ${fhemName} disable 1`);
  }

  return lines.join('\n');
}

/**
 * Generates authentic FHEM `define <name> notify ...` configuration for a single automation rule.
 */
export function generateFhemNotifyCode(rule: AutomationRule): string {
  const fhemName = sanitizeFhemIdentifier(rule.fhemName || rule.name, 'ntf_Automation', 'ntf_');
  const trigDev = rule.trigger.deviceName.trim() || 'FHEM_Device';
  const trigReading = rule.trigger.reading.trim() || 'state';
  const trigVal = rule.trigger.value.trim();
  const actions = rule.actions.length > 0 ? rule.actions : [];
  const fhemCommands = actions.map(formatFhemActionCommand);
  const hasExtraConditions = (rule.conditions?.length || 0) > 0;

  const lines: string[] = [];
  lines.push(`# ${rule.name}${rule.description ? ` — ${rule.description}` : ''}`);

  const isSimpleExactMatch =
    !hasExtraConditions &&
    rule.trigger.operator === 'eq' &&
    trigVal.length > 0 &&
    !/\s/.test(trigVal);

  if (isSimpleExactMatch) {
    const pattern =
      trigReading === 'state'
        ? `${trigDev}:${escapeRegexLiteral(trigVal)}`
        : `${trigDev}:${escapeRegexLiteral(trigReading)}:\\s*${escapeRegexLiteral(trigVal)}`;
    const body = fhemCommands.length > 0 ? fhemCommands.join('; ') : `Log 3, "${fhemName} ausgelöst"`;
    lines.push(`define ${fhemName} notify ${pattern} ${body}`);
  } else {
    const eventPattern =
      trigReading === 'state'
        ? `${trigDev}:.*`
        : `${trigDev}:${escapeRegexLiteral(trigReading)}:.*`;

    const exprs: string[] = [
      buildPerlConditionExpr(trigDev, trigReading, rule.trigger.operator, trigVal),
      ...(rule.conditions || []).map((c) =>
        buildPerlConditionExpr(c.deviceName, c.reading, c.operator, c.value)
      ),
    ];

    lines.push(`define ${fhemName} notify ${eventPattern} {\\`);
    lines.push(`  if (${exprs.join(' && ')}) {\\`);
    if (fhemCommands.length > 0) {
      for (const cmd of fhemCommands) {
        lines.push(`    fhem("${escapePerlString(cmd)}");\\`);
      }
    } else {
      lines.push(`    Log 3, "${escapePerlString(fhemName)} ausgelöst";\\`);
    }
    lines.push(`  }\\`);
    lines.push(`}`);
  }

  lines.push(`attr ${fhemName} alias ${rule.name}`);
  lines.push(`attr ${fhemName} room Automationen`);
  if (!rule.enabled) {
    lines.push(`attr ${fhemName} disable 1`);
  }

  return lines.join('\n');
}

/**
 * Generates the appropriate FHEM definition (DOIF, at, or notify) for a single rule.
 */
export function generateFhemAutomationCode(rule: AutomationRule): string {
  const mod = resolveAutomationModule(rule);
  if (mod === 'DOIF') return generateFhemDoifCode(rule);
  if (mod === 'at') return generateFhemAtCode(rule);
  return generateFhemNotifyCode(rule);
}

export function generateAllFhemAutomationsCode(rules: AutomationRule[]): string {
  const header = [
    '# ==========================================================================',
    '# FTUI Studio — FHEM Automationen (DOIF / at / notify)',
    '# Direkt in die FHEM-Befehlszeile (Raw definition) oder fhem.cfg einfügen',
    '# und anschließend mit "save" speichern.',
    '# ==========================================================================',
    '',
  ];

  if (rules.length === 0) {
    return [...header, '# Noch keine Automationen definiert.'].join('\n');
  }

  const blocks = rules.map((r) => generateFhemAutomationCode(r)).join('\n\n');
  return `${header.join('\n')}${blocks}\n`;
}

// Backwards-compatible export alias
export const generateAllFhemNotifiesCode = generateAllFhemAutomationsCode;

/**
 * Generates an interactive FTUI3 grid tile to monitor, toggle (enable/disable),
 * and manually execute a FHEM DOIF / at / notify rule inside FTUI3.
 */
export function generateFtui3AutomationTile(
  rule: AutomationRule,
  index = 0,
  indent = '    '
): string {
  const mod = resolveAutomationModule(rule);
  const prefix = getModulePrefix(mod);
  const fhemName = sanitizeFhemIdentifier(rule.fhemName || rule.name, `${prefix}Automation`, prefix);
  const col = (index % 3) * 2 + 1;
  const row = Math.floor(index / 3) + 1;
  const summary = `${mod} · ${formatRuleTriggerSummary(rule)}`;

  const triggerCmd =
    mod === 'DOIF'
      ? `set ${fhemName} cmd_1`
      : mod === 'at'
      ? `set ${fhemName} execNow`
      : `trigger ${fhemName}`;

  const triggerLabel =
    mod === 'DOIF' ? 'cmd_1' : mod === 'at' ? 'Jetzt' : 'Auslösen';

  const hasDoelse = mod === 'DOIF' && (rule.elseActions?.length || 0) > 0;

  return [
    `${indent}<ftui-grid-tile row="${row}" col="${col}" width="2" height="1" shape="round">`,
    `${indent}  <header>${escHtml(rule.name)}</header>`,
    `${indent}  <ftui-column gap="0.45em" align-items="center">`,
    `${indent}    <ftui-label text="${escHtml(summary)}" size="0" color="medium"></ftui-label>`,
    `${indent}    <ftui-row align-items="center" justify-content="around">`,
    `${indent}      <ftui-switch [(value)]="${escHtml(fhemName)}:disable" states="1,0" color="sky"></ftui-switch>`,
    `${indent}      <ftui-button (value)="${escHtml(triggerCmd)}" fill="outline" color="sky">${triggerLabel}</ftui-button>`,
    ...(hasDoelse
      ? [
          `${indent}      <ftui-button (value)="set ${escHtml(fhemName)} cmd_2" fill="outline" color="medium">DOELSE</ftui-button>`,
        ]
      : []),
    `${indent}    </ftui-row>`,
    `${indent}    <ftui-label [text]="${escHtml(fhemName)}:state" size="0" color="medium"></ftui-label>`,
    `${indent}  </ftui-column>`,
    `${indent}</ftui-grid-tile>`,
  ].join('\n');
}

export function generateFtui3AutomationsHtml(
  rules: AutomationRule[],
  theme: 'dark' | 'light'
): string {
  const tiles = rules
    .map((rule, idx) => generateFtui3AutomationTile(rule, idx, '    '))
    .join('\n\n');

  const fhemComment = rules
    .map((r) => generateFhemAutomationCode(r))
    .join('\n\n')
    .replace(/--/g, '- -');

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Automationen — FHEM FTUI3</title>
  <script src="ftui.js" type="module"></script>
  <link href="ftui.css" rel="stylesheet" />
  <link href="themes/${theme === 'dark' ? 'dark-theme.css' : 'bright-theme.css'}" rel="stylesheet" />
  <style>
    :root {
      --grid-tile-radius: 16px;
      --grid-gap: 14px;
    }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
    }
  </style>
</head>
<body>
  <!--
    Zugehörige FHEM Automationen (DOIF / at / notify — in FHEM einfügen & speichern):

${fhemComment || '    # Keine Automationen vorhanden'}
  -->
  <ftui-grid base-width="140" base-height="132" margin="14">
${tiles || '    <!-- Noch keine Automationen definiert -->'}
  </ftui-grid>
</body>
</html>
`;
}
