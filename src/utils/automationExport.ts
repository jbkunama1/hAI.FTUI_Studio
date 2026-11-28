import {
  AutomationAction,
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

export function sanitizeFhemIdentifier(raw: string, fallback = 'ntf_Automation'): string {
  const cleaned = raw
    .trim()
    .replace(/ä/gi, 'ae')
    .replace(/ö/gi, 'oe')
    .replace(/ü/gi, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-zA-Z0-9_.]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^[a-zA-Z]/.test(cleaned) ? cleaned : `ntf_${cleaned}`;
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
  const map = new Map(devices.map((d) => [d.name, d]));
  const trigDev = map.get(rule.trigger.deviceName);
  if (!trigDev) return false;

  const trigVal = trigDev.readings[rule.trigger.reading];
  if (!evaluateAutomationComparison(trigVal, rule.trigger.operator, rule.trigger.value)) {
    return false;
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

export function formatFhemActionCommand(action: AutomationAction): string {
  const dev = action.deviceName.trim() || 'FHEM_Device';
  const cmd = action.command.trim() || 'on';
  const val = action.value?.trim() || '';
  const setCmd = val ? `set ${dev} ${cmd} ${val}` : `set ${dev} ${cmd}`;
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

/**
 * Generates authentic FHEM `define <name> notify ...` configuration for a single automation rule.
 */
export function generateFhemNotifyCode(rule: AutomationRule): string {
  const fhemName = sanitizeFhemIdentifier(rule.fhemName || rule.name);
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

export function generateAllFhemNotifiesCode(rules: AutomationRule[]): string {
  const header = [
    '# ==========================================================================',
    '# FTUI Studio — FHEM Notify Automationen',
    '# Direkt in die FHEM-Befehlszeile (Raw definition) oder fhem.cfg einfügen',
    '# und anschließend mit "save" speichern.',
    '# ==========================================================================',
    '',
  ];

  if (rules.length === 0) {
    return [...header, '# Noch keine Automationen definiert.'].join('\n');
  }

  const blocks = rules.map((r) => generateFhemNotifyCode(r)).join('\n\n');
  return `${header.join('\n')}${blocks}\n`;
}

/**
 * Generates an interactive FTUI3 grid tile to monitor, toggle (enable/disable),
 * and manually trigger a FHEM notify rule inside FTUI3.
 */
export function generateFtui3AutomationTile(
  rule: AutomationRule,
  index = 0,
  indent = '    '
): string {
  const fhemName = sanitizeFhemIdentifier(rule.fhemName || rule.name);
  const col = (index % 3) * 2 + 1;
  const row = Math.floor(index / 3) + 1;
  const trigSummary = `${rule.trigger.deviceName || 'Gerät'}:${rule.trigger.reading} ${
    OPERATOR_LABELS[rule.trigger.operator].symbol
  } ${rule.trigger.value}`;

  return [
    `${indent}<ftui-grid-tile row="${row}" col="${col}" width="2" height="1" shape="round">`,
    `${indent}  <header>${escHtml(rule.name)}</header>`,
    `${indent}  <ftui-column gap="0.45em" align-items="center">`,
    `${indent}    <ftui-label text="${escHtml(trigSummary)}" size="0" color="medium"></ftui-label>`,
    `${indent}    <ftui-row align-items="center" justify-content="around">`,
    `${indent}      <ftui-switch [(value)]="${escHtml(fhemName)}:disable" states="1,0" color="sky"></ftui-switch>`,
    `${indent}      <ftui-button (value)="trigger ${escHtml(fhemName)}" fill="outline" color="sky">Auslösen</ftui-button>`,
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

  const notifyComment = rules
    .map((r) => generateFhemNotifyCode(r))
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
    Zugehörige FHEM Notify-Definitionen (in FHEM einfügen & speichern):

${notifyComment || '    # Keine Automationen vorhanden'}
  -->
  <ftui-grid base-width="140" base-height="132" margin="14">
${tiles || '    <!-- Noch keine Automationen definiert -->'}
  </ftui-grid>
</body>
</html>
`;
}
