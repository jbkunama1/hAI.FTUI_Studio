import { parseFhemJsonList2 } from '../data/defaultFhemDevices';
import {
  AutomationAction,
  AutomationOperator,
  AutomationRule,
  DashboardPage,
  DashboardWidget,
  FhemDevice,
  FhemDeviceCategory,
  PageBackground,
  WeatherDisplayConfig,
  WeatherModulePreset,
  WidgetAccent,
  WidgetIconName,
  WidgetType,
} from '../types/ftui';
import { sanitizeFhemIdentifier } from './automationExport';

export type ConfigSourceFormat = 'fhem-cfg' | 'jsonlist2' | 'existing-devices';

export type AutoLayoutStrategy =
  | 'overview-and-rooms'
  | 'rooms-only'
  | 'by-category'
  | 'single-overview';

export interface AnalyzedDevicePlan {
  device: FhemDevice;
  widgetType: WidgetType;
  reading: string;
  secondaryReading?: string;
  setCommand?: string;
  sceneCommand?: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  icon: WidgetIconName;
  accent: WidgetAccent;
  colSpan: number;
  rowSpan: number;
  weatherConfig?: WeatherDisplayConfig;
  adaptationReason: string;
  detectedModuleHint: string;
  rawAttrs?: Record<string, string>;
}

export interface ConfigAnalysisResult {
  sourceFormat: ConfigSourceFormat;
  devices: FhemDevice[];
  plans: AnalyzedDevicePlan[];
  automations: AutomationRule[];
  rooms: string[];
  skippedInfraCount: number;
  includeFiles: string[];
  warnings: string[];
  error?: string;
}

export interface AutoBuildOptions {
  strategy: AutoLayoutStrategy;
  columns: number;
  includeClock: boolean;
  includeCharts: boolean;
  selectedRooms: string[];
  widgetOverrides: Record<string, WidgetType>;
}

const INFRA_TYPES = new Set([
  'global',
  'fhemweb',
  'telnet',
  'filelog',
  'dblog',
  'eventtypes',
  'autocreate',
  'allowed',
  'svg',
  'huebridge',
  'mqtt2_server',
  'mqtt2_client',
  'mqtt',
  'cul',
  'hmlan',
  'hmuartlgw',
  'hmccu',
  'sonos',
  'deconz',
  'zigbee2mqtt',
  'telegrambot',
  'pushover',
  'notify',
  'at',
  'doif',
  'watchdog',
  'structure',
  'readingsgroup',
  'weblink',
  'actiondetector',
  'virtual',
  'cul_hm_vccu',
  'fhem2fhem',
  'calendar',
  'holiday',
  'twilight',
  'sunrise_el',
  'configdb',
]);

const META_ROOMS = new Set([
  'hidden',
  'unsorted',
  'alexa',
  'homekit',
  'googleassistant',
  'siri',
  'mqtt2_device',
  'cul_hm',
  'huedevice',
  'shelly',
  'zwave',
  'knx',
  'hmccu',
  'fhem',
  'log',
  'logs',
  'plots',
  'notify',
  'doif',
]);

export const SAMPLE_FHEM_CFG = `# Beispiel fhem.cfg — Typisches deutsches Smart Home
attr global userattr devStateIcon icon room alias group webCmd

# Infrastruktur (wird automatisch erkannt & übersprungen)
define WEB FHEMWEB 8083 global
attr WEB CORS 1
define hueBridge HUEBridge 192.168.178.30
define mqttServer MQTT2_SERVER 1883 global
define FileLog_WZ_Thermostat FileLog ./log/WZ_Thermostat-%Y.log WZ_Thermostat

# Wetter-Module (automatische Erkennung: OpenWeatherMap & PROPLANTA)
define OWM_Zuhause Weather API=OpenWeatherMapAPI,apikey=DEMO location=52.5200,13.4050 interval=1800
attr OWM_Zuhause alias Wetter Berlin (OWM)
attr OWM_Zuhause room Außen,Wetter

define Wetter_Proplanta PROPLANTA Berlin de
attr Wetter_Proplanta alias Agrarwetter Proplanta
attr Wetter_Proplanta room Außen

# Wohnzimmer: Licht, Heizung, Rollladen, Fenster, Audio
define WZ_Deckenlicht HUEDevice 1 IODev=hueBridge
attr WZ_Deckenlicht alias Deckenleuchte
attr WZ_Deckenlicht room Wohnzimmer,Licht
attr WZ_Deckenlicht subType dimmer
attr WZ_Deckenlicht webCmd pct:toggle:on:off
setstate WZ_Deckenlicht on
setstate WZ_Deckenlicht 2026-11-28 14:10:00 pct 75

define WZ_Ambient_LED HUEDevice 2 IODev=hueBridge
attr WZ_Ambient_LED alias Stehlampe Sofa
attr WZ_Ambient_LED room Wohnzimmer,Licht
attr WZ_Ambient_LED subType extcolordimmer
attr WZ_Ambient_LED webCmd pct:ct:on:off
setstate WZ_Ambient_LED on
setstate WZ_Ambient_LED 2026-11-28 14:10:00 pct 45

define WZ_Heizung_Clima CUL_HM 4A12B304
attr WZ_Heizung_Clima alias Heizung Wohnzimmer
attr WZ_Heizung_Clima model HM-CC-RT-DN
attr WZ_Heizung_Clima subType thermostat
attr WZ_Heizung_Clima room Wohnzimmer,Heizung
setstate WZ_Heizung_Clima 2026-11-28 14:12:00 measured-temp 21.3
setstate WZ_Heizung_Clima 2026-11-28 14:12:00 desired-temp 22.0
setstate WZ_Heizung_Clima 2026-11-28 14:12:00 ValvePosition 38

define WZ_Rollladen_Terrasse CUL_HM 5B33C1
attr WZ_Rollladen_Terrasse alias Rollladen Terrasse
attr WZ_Rollladen_Terrasse model HM-LC-Bl1PBU-FM
attr WZ_Rollladen_Terrasse subType blindActuator
attr WZ_Rollladen_Terrasse room Wohnzimmer,Rollladen
setstate WZ_Rollladen_Terrasse 2026-11-28 14:00:00 pct 80

define WZ_Terrassentuer CUL_HM 6C44D2
attr WZ_Terrassentuer alias Terrassentür
attr WZ_Terrassentuer model HM-Sec-RHS
attr WZ_Terrassentuer subType threeStateSensor
attr WZ_Terrassentuer room Wohnzimmer,Sicherheit
setstate WZ_Terrassentuer closed

define Sonos_Wohnzimmer SONOSPLAYER Sonos_Wohnzimmer
attr Sonos_Wohnzimmer alias Sonos Beam
attr Sonos_Wohnzimmer room Wohnzimmer,Multimedia
setstate Sonos_Wohnzimmer PLAYING
setstate Sonos_Wohnzimmer 2026-11-28 14:05:00 Volume 32
setstate Sonos_Wohnzimmer 2026-11-28 14:05:00 currentTitle Nightcall
setstate Sonos_Wohnzimmer 2026-11-28 14:05:00 currentArtist Kavinsky

# Küche & Büro: Steckdosen, Licht & Kontakte
define KU_Arbeitsplatte Shelly 192.168.178.41
attr KU_Arbeitsplatte alias LED Arbeitsplatte
attr KU_Arbeitsplatte model shelly1
attr KU_Arbeitsplatte room Küche
attr KU_Arbeitsplatte webCmd on:off
setstate KU_Arbeitsplatte off

define KU_Kaffeemaschine Shelly 192.168.178.42
attr KU_Kaffeemaschine alias Kaffeemaschine
attr KU_Kaffeemaschine model shellyplug
attr KU_Kaffeemaschine room Küche,Energie
setstate KU_Kaffeemaschine on
setstate KU_Kaffeemaschine 2026-11-28 14:10:00 power 1120
setstate KU_Kaffeemaschine 2026-11-28 14:10:00 energy_today 0.9

define KU_Fenster CUL_HM 6C44D9
attr KU_Fenster alias Küchenfenster
attr KU_Fenster model HM-Sec-SCo
attr KU_Fenster room Küche,Sicherheit
setstate KU_Fenster open

define BU_Schreibtisch TASMOTA_DEVICE tasmota_buero
attr BU_Schreibtisch alias Schreibtisch Steckdose
attr BU_Schreibtisch room Büro,Energie
setstate BU_Schreibtisch on
setstate BU_Schreibtisch 2026-11-28 14:10:00 ENERGY_Power 142
setstate BU_Schreibtisch 2026-11-28 14:10:00 ENERGY_Today 1.8

define BU_Klima_Sensor MQTT2_DEVICE zigbee_buero_th
attr BU_Klima_Sensor alias Raumklima Büro
attr BU_Klima_Sensor room Büro
setstate BU_Klima_Sensor 2026-11-28 14:11:00 temperature 20.8
setstate BU_Klima_Sensor 2026-11-28 14:11:00 humidity 47
setstate BU_Klima_Sensor 2026-11-28 14:11:00 co2 590

# Schlafzimmer
define SZ_Thermostat MAX HeatingThermostat 12ab34
attr SZ_Thermostat alias Heizung Schlafzimmer
attr SZ_Thermostat room Schlafzimmer,Heizung
setstate SZ_Thermostat 2026-11-28 14:10:00 temperature 18.4
setstate SZ_Thermostat 2026-11-28 14:10:00 desiredTemperature 18.0
setstate SZ_Thermostat 2026-11-28 14:10:00 valveposition 10

define SZ_Rollladen ROLLO
attr SZ_Rollladen alias Rollladen Schlafzimmer
attr SZ_Rollladen room Schlafzimmer,Rollladen
setstate SZ_Rollladen 2026-11-28 14:00:00 position 100

define SZ_Nachttisch HUEDevice 4 IODev=hueBridge
attr SZ_Nachttisch alias Nachttischlampe
attr SZ_Nachttisch room Schlafzimmer,Licht
attr SZ_Nachttisch subType dimmer
setstate SZ_Nachttisch off

# Energie & Szenen
define PV_Wechselrichter SOLAREDGE 192.168.178.55
attr PV_Wechselrichter alias PV-Erzeugung Dach
attr PV_Wechselrichter room Energie
setstate PV_Wechselrichter 2026-11-28 14:12:00 power 3120
setstate PV_Wechselrichter 2026-11-28 14:12:00 energy_today 19.4

define Haus_Stromzaehler MQTT2_DEVICE tasmota_sml
attr Haus_Stromzaehler alias Haus Stromzähler
attr Haus_Stromzaehler room Energie
setstate Haus_Stromzaehler 2026-11-28 14:12:00 power 580
setstate Haus_Stromzaehler 2026-11-28 14:12:00 energy_today 7.6

define Szene_Abendmodus LightScene WZ_Deckenlicht WZ_Ambient_LED WZ_Rollladen_Terrasse
attr Szene_Abendmodus alias Abendmodus
attr Szene_Abendmodus room Wohnzimmer
attr Szene_Abendmodus webCmd scene Abend:scene Kino:scene Aus

define Szene_AllesAus dummy
attr Szene_AllesAus alias Alle Lichter aus
attr Szene_AllesAus room Allgemein
attr Szene_AllesAus setList on off
attr Szene_AllesAus webCmd on

# Bestehende FHEM DOIF- und at-Automationen (werden ebenfalls erkannt!)
define doif_Terrasse_Heizung DOIF ([WZ_Terrassentuer] eq "open") (set WZ_Heizung_Clima desired-temp 16.0) DOELSE (set WZ_Heizung_Clima desired-temp 21.5)
attr doif_Terrasse_Heizung alias Terrassentür offen → Heizung absenken
attr doif_Terrasse_Heizung room Automationen

define at_Abend_Licht at *{sunset(0)} set WZ_Ambient_LED pct 35; set WZ_Rollladen_Terrasse pct 15
attr at_Abend_Licht alias Sonnenuntergang → Licht & Rollladen
attr at_Abend_Licht room Automationen
`;

interface RawCfgDevice {
  name: string;
  fhemType: string;
  defArgs: string;
  attrs: Record<string, string>;
  readings: Record<string, string | number>;
}

/**
 * Joins backslash-continued FHEM config lines into logical statements.
 */
function preprocessFhemCfgLines(rawText: string): string[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const joined: string[] = [];
  let buffer = '';

  for (const rawLine of lines) {
    const trimmedRight = rawLine.trimEnd();
    const trimmed = trimmedRight.trim();
    if (!buffer && (!trimmed || trimmed.startsWith('#'))) {
      continue;
    }

    if (trimmedRight.endsWith('\\')) {
      buffer += trimmedRight.slice(0, -1) + ' ';
    } else {
      buffer += rawLine;
      const clean = buffer.trim();
      if (clean && !clean.startsWith('#')) {
        joined.push(clean);
      }
      buffer = '';
    }
  }

  if (buffer.trim() && !buffer.trim().startsWith('#')) {
    joined.push(buffer.trim());
  }

  return joined;
}

function pickPrimaryRoom(rawRoom?: string): string {
  if (!rawRoom) return 'Allgemein';
  const candidates = rawRoom
    .split(',')
    .map((r) => r.trim())
    .filter(Boolean);
  if (candidates.length === 0) return 'Allgemein';
  const physical = candidates.find((r) => !META_ROOMS.has(r.toLowerCase()));
  return physical || candidates[0];
}

function parseNumericIfPossible(raw: string): string | number {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/^(-?\d+(?:[.,]\d+)?)$/);
  if (match) {
    const n = Number(match[1].replace(',', '.'));
    if (!Number.isNaN(n)) return n;
  }
  return trimmed;
}

function extractSetActionsFromFhemBody(body: string, prefix: string): AutomationAction[] {
  const actions: AutomationAction[] = [];
  const setRegex = /\bset\s+([A-Za-z0-9_.-]+)\s+([A-Za-z0-9_.-]+)(?:\s+([^;),}"'\n]+))?/g;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = setRegex.exec(body)) !== null) {
    const targetDev = match[1];
    const command = match[2];
    const value = match[3]?.trim();
    actions.push({
      id: `${prefix}_${Date.now()}_${idx++}_${Math.random().toString(36).slice(2, 5)}`,
      deviceName: targetDev,
      command,
      value: value || undefined,
    });
  }
  return actions;
}

function mapFhemOperator(rawOp: string): AutomationOperator {
  switch (rawOp.trim()) {
    case 'ne':
    case '!=':
      return 'neq';
    case '>':
      return 'gt';
    case '>=':
      return 'gte';
    case '<':
      return 'lt';
    case '<=':
      return 'lte';
    case '=~':
      return 'contains';
    case 'eq':
    case '==':
    default:
      return 'eq';
  }
}

function parseDoifDefinition(raw: RawCfgDevice): AutomationRule | null {
  const args = raw.defArgs.trim();
  // Match leading condition block `(<cond>)` and command block `(<cmds>)` + optional `DOELSE (<elseCmds>)`
  const condMatch = args.match(/^\(([^)]+(?:\([^)]*\)[^)]*)*)\)\s*([\s\S]+)$/);
  if (!condMatch) return null;

  const condExpr = condMatch[1].trim();
  const rest = condMatch[2].trim();

  // Split DOELSE if present
  const doelseSplit = rest.split(/\bDOELSE\b/i);
  const mainBody = doelseSplit[0] || '';
  const elseBody = doelseSplit[1] || '';

  const actions = extractSetActionsFromFhemBody(mainBody, 'act_doif');
  if (actions.length === 0) return null;
  const elseActions = elseBody ? extractSetActionsFromFhemBody(elseBody, 'else_doif') : [];

  // Extract optional DOIF time range like [07:00-22:00]
  const timeRangeMatch = condExpr.match(/\[(\d{1,2}:\d{2}(?::\d{2})?\s*-\s*\d{1,2}:\d{2}(?::\d{2})?)\]/);
  const doifTimeRange = timeRangeMatch ? timeRangeMatch[1].replace(/\s+/g, '') : '';

  // Extract [Device] or [Device:reading] <op> <value> comparisons
  const compRegex =
    /\[([A-Za-z0-9_.-]+)(?::([A-Za-z0-9_.-]+))?\]\s*(eq|ne|==|!=|>=|<=|>|<|=~)\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))/g;
  const parsedConds: {
    deviceName: string;
    reading: string;
    operator: AutomationOperator;
    value: string;
  }[] = [];

  let cm: RegExpExecArray | null;
  while ((cm = compRegex.exec(condExpr)) !== null) {
    parsedConds.push({
      deviceName: cm[1],
      reading: cm[2] || 'state',
      operator: mapFhemOperator(cm[3]),
      value: (cm[4] ?? cm[5] ?? cm[6] ?? '').trim(),
    });
  }

  // Fallback for event-only DOIF trigger like [Device:"open"]
  if (parsedConds.length === 0) {
    const evtMatch = condExpr.match(/\[([A-Za-z0-9_.-]+):"?([^"\]]+)"?\]/);
    if (evtMatch) {
      parsedConds.push({
        deviceName: evtMatch[1],
        reading: 'state',
        operator: 'eq',
        value: evtMatch[2].trim(),
      });
    }
  }

  if (parsedConds.length === 0) return null;

  const [first, ...others] = parsedConds;
  const alias = raw.attrs.alias || raw.name.replace(/^doif_/i, '').replace(/_/g, ' ');

  return {
    id: `auto_cfg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: alias,
    fhemName: sanitizeFhemIdentifier(raw.name, 'doif_Regel', 'doif_'),
    fhemModule: 'DOIF',
    description: raw.attrs.comment || 'Aus fhem.cfg importiert (DOIF)',
    enabled: raw.attrs.disable !== '1',
    doifAlways: (raw.attrs.do || '').toLowerCase() === 'always',
    doifTimeRange,
    trigger: first,
    conditions: others.map((c, idx) => ({
      id: `cond_doif_${Date.now()}_${idx}`,
      ...c,
    })),
    actions,
    elseActions,
  };
}

function parseAtDefinition(raw: RawCfgDevice): AutomationRule | null {
  const args = raw.defArgs.trim();
  const spaceIdx = args.search(/\s+/);
  if (spaceIdx <= 0) return null;

  const timespec = args.slice(0, spaceIdx).trim();
  const cmdPart = args.slice(spaceIdx).trim();
  const actions = extractSetActionsFromFhemBody(cmdPart, 'act_at');
  if (actions.length === 0) return null;

  let mode: 'daily' | 'once' | 'interval' | 'sunrise' | 'sunset' = 'daily';
  let time = '07:00:00';
  let astroOffsetMin = 0;

  if (/sunrise/i.test(timespec)) {
    mode = 'sunrise';
    const off = timespec.match(/sunrise\([^,)]*?(?:,\s*)?(-?\d+)/i);
    if (off) astroOffsetMin = Math.round(Number(off[1]) / 60);
  } else if (/sunset/i.test(timespec)) {
    mode = 'sunset';
    const off = timespec.match(/sunset\([^,)]*?(?:,\s*)?(-?\d+)/i);
    if (off) astroOffsetMin = Math.round(Number(off[1]) / 60);
  } else if (timespec.startsWith('+*')) {
    mode = 'interval';
    time = timespec.slice(2).trim() || '00:15:00';
  } else if (timespec.startsWith('*')) {
    mode = 'daily';
    time = timespec.slice(1).trim() || '07:00:00';
  } else {
    mode = 'once';
    time = timespec;
  }

  const weekdays: 'all' | 'workdays' | 'weekend' = /!\$we\b/.test(cmdPart)
    ? 'workdays'
    : /\$we\b/.test(cmdPart)
    ? 'weekend'
    : 'all';

  const alias = raw.attrs.alias || raw.name.replace(/^at_/i, '').replace(/_/g, ' ');
  return {
    id: `auto_cfg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: alias,
    fhemName: sanitizeFhemIdentifier(raw.name, 'at_Zeitplan', 'at_'),
    fhemModule: 'at',
    description: raw.attrs.comment || `Aus fhem.cfg importiert (at ${timespec})`,
    enabled: raw.attrs.disable !== '1',
    trigger: {
      deviceName: '',
      reading: 'state',
      operator: 'eq',
      value: 'on',
    },
    atSchedule: {
      mode,
      time,
      astroOffsetMin,
      weekdays,
    },
    conditions: [],
    actions,
  };
}

function parseNotifyDefinition(raw: RawCfgDevice): AutomationRule | null {
  // Format: <pattern> <command>
  const args = raw.defArgs.trim();
  const spaceIdx = args.search(/\s+/);
  if (spaceIdx <= 0) return null;

  const pattern = args.slice(0, spaceIdx).trim();
  const cmdPart = args.slice(spaceIdx).trim();
  if (!pattern || !cmdPart) return null;

  // Parse simple device:reading/value pattern like WZ_Terrassentuer:open or WZ_Sensor:temperature:.*
  const cleanPattern = pattern.replace(/^\(/, '').replace(/\)$/, '');
  const parts = cleanPattern.split(':');
  const triggerDevice = parts[0]?.replace(/[^a-zA-Z0-9_.-]/g, '') || '';
  if (!triggerDevice) return null;

  let triggerReading = 'state';
  let triggerValue = 'on';
  const triggerOperator: AutomationOperator = 'eq';

  if (parts.length === 2) {
    triggerValue = parts[1].replace(/^\^|\$$/g, '').replace(/\.\*/g, '') || 'on';
  } else if (parts.length >= 3) {
    triggerReading = parts[1] || 'state';
    triggerValue = parts.slice(2).join(':').replace(/^\^|\$$/g, '').replace(/\.\*/g, '') || 'on';
  }

  const actions = extractSetActionsFromFhemBody(cmdPart, 'act_cfg');
  if (actions.length === 0) return null;

  const alias = raw.attrs.alias || raw.name.replace(/^ntf_/i, '').replace(/_/g, ' ');
  return {
    id: `auto_cfg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: alias,
    fhemName: sanitizeFhemIdentifier(raw.name, 'ntf_Regel', 'ntf_'),
    fhemModule: 'notify',
    description: raw.attrs.comment || `Aus fhem.cfg importiert (${pattern})`,
    enabled: raw.attrs.disable !== '1',
    trigger: {
      deviceName: triggerDevice,
      reading: triggerReading,
      operator: triggerOperator,
      value: triggerValue,
    },
    conditions: [],
    actions,
  };
}

function buildDefaultReadingsForParsedDevice(
  fhemType: string,
  category: FhemDeviceCategory,
  defArgs: string,
  attrs: Record<string, string>,
  existingReadings: Record<string, string | number>
): { readings: Record<string, string | number>; setList: string[] } {
  const r: Record<string, string | number> = { ...existingReadings };
  const lowerType = fhemType.toLowerCase();
  const lowerArgs = defArgs.toLowerCase();
  const lowerModel = (attrs.model || '').toLowerCase();
  const lowerSub = (attrs.subType || attrs.subtype || '').toLowerCase();
  const webCmdTokens = (attrs.webCmd || '')
    .split(/[:\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const setListAttr = (attrs.setList || '')
    .split(/\s+/)
    .map((s) => s.split(':')[0].trim())
    .filter(Boolean);

  let setList = Array.from(new Set([...setListAttr, ...webCmdTokens]));

  switch (category) {
    case 'weather': {
      const isProplanta = lowerType.includes('proplanta');
      if (isProplanta) {
        if (!('temperature' in r)) r.temperature = 16.5;
        if (!('humidity' in r)) r.humidity = 58;
        if (!('wind' in r)) r.wind = 14;
        if (!('condition' in r)) r.condition = 'partly_cloudy';
        if (!('state' in r)) r.state = 'Leicht bewölkt';
        if (!('fc0_tempMax' in r)) r.fc0_tempMax = 19;
        if (!('fc0_tempMin' in r)) r.fc0_tempMin = 9;
        if (!('fc1_tempMax' in r)) r.fc1_tempMax = 16;
        if (!('fc1_tempMin' in r)) r.fc1_tempMin = 8;
        if (!('fc2_tempMax' in r)) r.fc2_tempMax = 20;
        if (!('fc2_tempMin' in r)) r.fc2_tempMin = 10;
      } else {
        // Weather / OpenWeatherMap / DWD
        if (!('temp_c' in r)) r.temp_c = 17.4;
        if (!('feelsLike' in r)) r.feelsLike = 16.8;
        if (!('condition' in r)) r.condition = lowerArgs.includes('openweather') ? 'Leicht bewölkt' : 'Heiter';
        if (!('icon' in r)) r.icon = 'partly_cloudy';
        if (!('humidity' in r)) r.humidity = 54;
        if (!('pressure' in r)) r.pressure = 1018;
        if (!('wind_speed' in r)) r.wind_speed = 15;
        if (!('wind_direction' in r)) r.wind_direction = 'W';
        if (!('cloudCover' in r)) r.cloudCover = 30;
        if (!('fc1_day_of_week' in r)) r.fc1_day_of_week = 'Heute';
        if (!('fc1_high_c' in r)) r.fc1_high_c = 19;
        if (!('fc1_low_c' in r)) r.fc1_low_c = 10;
        if (!('fc1_icon' in r)) r.fc1_icon = 'partly_cloudy';
        if (!('fc1_pop' in r)) r.fc1_pop = 15;
        if (!('fc2_day_of_week' in r)) r.fc2_day_of_week = 'Morgen';
        if (!('fc2_high_c' in r)) r.fc2_high_c = 16;
        if (!('fc2_low_c' in r)) r.fc2_low_c = 8;
        if (!('fc2_icon' in r)) r.fc2_icon = 'rain';
        if (!('fc2_pop' in r)) r.fc2_pop = 65;
        if (!('fc3_day_of_week' in r)) r.fc3_day_of_week = 'Überm.';
        if (!('fc3_high_c' in r)) r.fc3_high_c = 21;
        if (!('fc3_low_c' in r)) r.fc3_low_c = 11;
        if (!('fc3_icon' in r)) r.fc3_icon = 'sunny';
        if (!('fc3_pop' in r)) r.fc3_pop = 5;
        if (!('fc4_day_of_week' in r)) r.fc4_day_of_week = 'Tag 4';
        if (!('fc4_high_c' in r)) r.fc4_high_c = 18;
        if (!('fc4_low_c' in r)) r.fc4_low_c = 9;
        if (!('fc4_icon' in r)) r.fc4_icon = 'cloudy';
        if (!('fc4_pop' in r)) r.fc4_pop = 25;
      }
      if (setList.length === 0) setList = ['update'];
      break;
    }
    case 'climate': {
      const isMax = lowerType === 'max' || 'desiredTemperature' in r;
      if (isMax) {
        if (!('temperature' in r)) r.temperature = 20.5;
        if (!('desiredTemperature' in r)) r.desiredTemperature = 21.0;
        if (!('valveposition' in r)) r.valveposition = 28;
        if (setList.length === 0) setList = ['desiredTemperature'];
      } else {
        if (!('measured-temp' in r) && !('temperature' in r)) r['measured-temp'] = 21.2;
        if (!('desired-temp' in r)) r['desired-temp'] = 21.5;
        if (!('ValvePosition' in r)) r.ValvePosition = 32;
        if (!('humidity' in r)) r.humidity = 48;
        if (setList.length === 0) setList = ['desired-temp', 'controlMode'];
      }
      break;
    }
    case 'shutter': {
      const usesPosition = lowerType === 'rollo' || 'position' in r;
      if (usesPosition) {
        if (!('position' in r)) r.position = 100;
        if (!('pct' in r)) r.pct = r.position;
        if (!('state' in r)) r.state = String(r.position);
      } else {
        if (!('pct' in r)) r.pct = 100;
        if (!('state' in r)) r.state = String(r.pct);
      }
      if (setList.length === 0) setList = ['on', 'off', 'stop', usesPosition ? 'position' : 'pct'];
      break;
    }
    case 'light': {
      if (!('state' in r)) r.state = 'off';
      const isDimmer =
        lowerSub.includes('dimmer') ||
        lowerType.includes('hue') ||
        lowerModel.includes('dim') ||
        webCmdTokens.some((t) => ['pct', 'dim', 'brightness', 'ct'].includes(t.toLowerCase())) ||
        'pct' in r ||
        'brightness' in r;
      if (isDimmer && !('pct' in r) && !('brightness' in r)) {
        r.pct = r.state === 'on' ? 75 : 0;
      }
      if (setList.length === 0) {
        setList = isDimmer ? ['on', 'off', 'toggle', 'pct'] : ['on', 'off', 'toggle'];
      }
      break;
    }
    case 'energy': {
      const hasTasmotaPower = 'ENERGY_Power' in r;
      if (!hasTasmotaPower && !('power' in r)) r.power = 120;
      if (!('ENERGY_Today' in r) && !('energy_today' in r)) r.energy_today = 1.4;
      if (!('state' in r)) r.state = 'on';
      const isSwitchable =
        lowerType.includes('shelly') ||
        lowerType.includes('tasmota') ||
        lowerModel.includes('plug') ||
        lowerModel.includes('pmsw') ||
        setList.includes('on') ||
        setList.includes('toggle');
      if (isSwitchable && setList.length === 0) {
        setList = ['on', 'off', 'toggle'];
      }
      break;
    }
    case 'contact': {
      if (!('state' in r)) r.state = 'closed';
      if (!('battery' in r)) r.battery = 'ok';
      break;
    }
    case 'media': {
      if (!('state' in r)) r.state = 'PAUSED';
      if (!('Volume' in r) && !('volume' in r)) r.Volume = 30;
      if (!('currentTitle' in r)) r.currentTitle = 'Bereit';
      if (setList.length === 0) setList = ['Play', 'Pause', 'Next', 'Previous', 'Volume'];
      break;
    }
    case 'scene': {
      if (!('state' in r)) r.state = 'bereit';
      if (setList.length === 0) {
        if (lowerType === 'lightscene') {
          setList = ['scene Abend', 'scene Aus'];
        } else {
          setList = ['on', 'off'];
        }
      }
      break;
    }
    case 'sensor':
    default: {
      if (Object.keys(r).length === 0) {
        r.state = '21.0';
        r.temperature = 21.0;
      }
      break;
    }
  }

  return { readings: r, setList };
}

function inferCategoryFromCfg(
  name: string,
  fhemType: string,
  defArgs: string,
  attrs: Record<string, string>,
  readings: Record<string, string | number>
): FhemDeviceCategory {
  const lowerType = fhemType.toLowerCase();
  const lowerName = `${name} ${attrs.alias || ''} ${attrs.group || ''}`.toLowerCase();
  const lowerModel = (attrs.model || '').toLowerCase();
  const lowerSub = (attrs.subType || attrs.subtype || '').toLowerCase();
  const generic = (attrs.genericDeviceType || '').toLowerCase();
  const lowerArgs = defArgs.toLowerCase();
  const lowerWebCmd = (attrs.webCmd || '').toLowerCase();

  // 1. Explicit genericDeviceType (Homebridge / Alexa / Google Assistant attribute)
  if (generic === 'light') return 'light';
  if (generic === 'thermostat' || generic === 'heater') return 'climate';
  if (generic === 'blind' || generic === 'windowcovering') return 'shutter';
  if (generic === 'contact' || generic === 'garage' || generic === 'lock') return 'contact';
  if (generic === 'outlet') return 'energy';
  if (generic === 'thermometer' || generic === 'humiditysensor') return 'sensor';

  // 2. Weather modules (Weather, OpenWeatherMap, PROPLANTA, DWD, DarkSky, BrightSky)
  if (
    lowerType === 'weather' ||
    lowerType.includes('openweather') ||
    lowerType.includes('proplanta') ||
    lowerType.includes('dwd') ||
    lowerType.includes('darksky') ||
    lowerType.includes('brightsky') ||
    lowerType.includes('wunderground') ||
    lowerArgs.includes('openweather') ||
    'temp_c' in readings ||
    'fc1_high_c' in readings ||
    'fc0_tempMax' in readings
  ) {
    return 'weather';
  }

  // 3. Thermostats & Climate
  if (
    lowerSub.includes('thermostat') ||
    lowerModel.includes('rt-dn') ||
    lowerModel.includes('tc-it') ||
    lowerModel.includes('etrv') ||
    lowerType === 'fht' ||
    (lowerType === 'max' && (lowerArgs.includes('thermostat') || 'desiredTemperature' in readings)) ||
    'desired-temp' in readings ||
    'desiredTemperature' in readings ||
    lowerName.includes('thermostat') ||
    lowerName.includes('heizung')
  ) {
    return 'climate';
  }

  // 4. Shutters & Blinds
  if (
    lowerSub.includes('blind') ||
    lowerType === 'rollo' ||
    lowerType.includes('shutter') ||
    lowerType.includes('somfy') ||
    lowerModel.includes('bl1') ||
    lowerModel.includes('broll') ||
    lowerModel.includes('froll') ||
    lowerName.includes('rollladen') ||
    lowerName.includes('rollo') ||
    lowerName.includes('jalousie') ||
    lowerName.includes('markise')
  ) {
    return 'shutter';
  }

  // 5. Media players
  if (
    lowerType.includes('sonos') ||
    lowerType.includes('denon') ||
    lowerType.includes('yamaha') ||
    lowerType.includes('enigma') ||
    lowerType.includes('mpd') ||
    lowerType.includes('spotify') ||
    lowerType.includes('kodi') ||
    lowerType.includes('squeezebox') ||
    lowerType.includes('chromecast') ||
    'currentTitle' in readings
  ) {
    return 'media';
  }

  // 6. Window / Door / Garage Contacts
  if (
    lowerSub.includes('threestatesensor') ||
    lowerModel.includes('sec-sc') ||
    lowerModel.includes('sec-rhs') ||
    lowerModel.includes('swdo') ||
    (lowerType === 'max' && lowerArgs.includes('shuttercontact')) ||
    readings.state === 'open' ||
    readings.state === 'closed' ||
    readings.state === 'tilted' ||
    lowerName.includes('fenster') ||
    lowerName.includes('tuer') ||
    lowerName.includes('tür') ||
    lowerName.includes('kontakt') ||
    lowerName.includes('garagentor')
  ) {
    return 'contact';
  }

  // 7. Scenes & LightScene
  if (
    lowerType === 'lightscene' ||
    lowerName.includes('szene') ||
    lowerName.includes('scene') ||
    lowerName.includes('modus') ||
    lowerName.includes('allesaus') ||
    lowerName.includes('allelichteraus')
  ) {
    return 'scene';
  }

  // 8. Energy / Solar / Power plugs
  if (
    lowerType.includes('solaredge') ||
    lowerType.includes('kostal') ||
    lowerType.includes('sma') ||
    lowerType.includes('fronius') ||
    lowerType.includes('vzlogger') ||
    lowerType.includes('obis') ||
    lowerModel.includes('plug') ||
    lowerModel.includes('pmsw') ||
    lowerModel.includes('shellyplug') ||
    lowerModel.includes('shellyem') ||
    lowerModel.includes('shelly3em') ||
    'power' in readings ||
    'ENERGY_Power' in readings ||
    'energy_today' in readings ||
    'ENERGY_Today' in readings ||
    lowerName.includes('strom') ||
    lowerName.includes('pv_') ||
    lowerName.includes('solar') ||
    lowerName.includes('steckdose') ||
    lowerName.includes('plug') ||
    lowerName.includes('kaffee') ||
    lowerName.includes('waschmaschine') ||
    lowerName.includes('wallbox')
  ) {
    return 'energy';
  }

  // 9. Lights & Switches
  if (
    lowerType.includes('hue') ||
    lowerType.includes('tradfri') ||
    lowerType.includes('wled') ||
    lowerType.includes('milight') ||
    lowerType.includes('wifilight') ||
    lowerSub.includes('dimmer') ||
    lowerSub.includes('switch') ||
    lowerType === 'shelly' ||
    lowerType === 'fs20' ||
    lowerType === 'it' ||
    lowerName.includes('licht') ||
    lowerName.includes('lampe') ||
    lowerName.includes('led') ||
    lowerName.includes('spot') ||
    lowerName.includes('leuchte') ||
    (lowerWebCmd.includes('on') && lowerWebCmd.includes('off'))
  ) {
    return 'light';
  }

  // 10. Sensors (Temperature, Humidity, CO2, Lux, etc.)
  if (
    lowerSub.includes('thsensor') ||
    lowerModel.includes('wds') ||
    lowerType.includes('xiaomi') ||
    lowerType.includes('lacrosse') ||
    lowerType.includes('sysmon') ||
    lowerType.includes('fritzbox') ||
    'temperature' in readings ||
    'humidity' in readings ||
    'co2' in readings ||
    lowerName.includes('sensor') ||
    lowerName.includes('klima') ||
    lowerName.includes('temp')
  ) {
    return 'sensor';
  }

  if (lowerType === 'dummy') {
    return 'scene';
  }

  return 'sensor';
}

/**
 * Analyzes a single FhemDevice + optional raw cfg metadata and adapts
 * the ideal widget type, readings, size, icon, and module-specific config (e.g. Weather presets).
 */
export function buildDeviceWidgetPlan(
  device: FhemDevice,
  defArgs = '',
  rawAttrs?: Record<string, string>
): AnalyzedDevicePlan {
  const lowerType = device.fhemType.toLowerCase();
  const lowerArgs = defArgs.toLowerCase();
  const lowerSub = (rawAttrs?.subType || rawAttrs?.subtype || '').toLowerCase();
  const lowerModel = (rawAttrs?.model || '').toLowerCase();
  const lowerName = `${device.name} ${device.alias}`.toLowerCase();
  const r = device.readings;

  // 1. WEATHER — Detailed adaptation for OpenWeatherMap, Weather, PROPLANTA, DWD
  if (device.category === 'weather') {
    const isProplanta =
      lowerType.includes('proplanta') ||
      ('fc0_tempMax' in r && !('temp_c' in r));
    const isOwm =
      lowerType.includes('openweather') ||
      lowerArgs.includes('openweather') ||
      lowerName.includes('owm') ||
      lowerName.includes('openweather');

    let modulePreset: WeatherModulePreset = 'weather';
    let reading = 'temp_c' in r ? 'temp_c' : 'temperature' in r ? 'temperature' : 'state';
    let iconSet: 'kleinklima' | 'owm' | 'basmilius' = 'kleinklima';
    let forecastDays: 3 | 4 = 4;
    let detectedModuleHint = device.fhemType;
    let adaptationReason = 'FHEM Weather-Modul erkannt → Detail-Wetter-Anzeige (temp_c, 4-Tage-Vorhersage)';

    if (isProplanta) {
      modulePreset = 'proplanta';
      reading = 'temperature' in r ? 'temperature' : 'temp_c';
      forecastDays = 3;
      iconSet = 'kleinklima';
      detectedModuleHint = 'PROPLANTA';
      adaptationReason = 'PROPLANTA-Modul erkannt → Readings auf temperature & fc0..fc2 angepasst';
    } else if (isOwm) {
      modulePreset = 'openweathermap';
      reading = 'temp_c' in r ? 'temp_c' : 'temperature';
      forecastDays = 4;
      iconSet = 'owm';
      detectedModuleHint = 'OpenWeatherMap';
      adaptationReason = 'OpenWeatherMap erkannt → Wetter-Anzeige mit OWM-Icons, Wind, Druck & 4-Tage-Trend';
    } else if (lowerType.includes('dwd')) {
      modulePreset = 'weather';
      detectedModuleHint = 'DWD_OpenData';
      adaptationReason = 'DWD-Wettermodul erkannt → Detail-Wetter-Anzeige mit Metriken & Vorhersage';
    }

    return {
      device,
      widgetType: 'weather-display',
      reading,
      secondaryReading: 'humidity' in r ? 'humidity' : undefined,
      unit: '°C',
      icon: 'cloud',
      accent: 'sky',
      colSpan: 3,
      rowSpan: 2,
      weatherConfig: {
        modulePreset,
        showForecast: true,
        showMetrics: true,
        forecastDays,
        iconSet,
      },
      adaptationReason,
      detectedModuleHint,
      rawAttrs,
    };
  }

  // 2. CLIMATE / THERMOSTAT — Adapts MAX vs Homematic vs MQTT/Zigbee readings
  if (device.category === 'climate') {
    const isMax = lowerType === 'max' || 'desiredTemperature' in r;
    const primary = isMax
      ? 'temperature'
      : 'measured-temp' in r
      ? 'measured-temp'
      : 'temperature' in r
      ? 'temperature'
      : 'measured-temp';
    const secondary = isMax
      ? 'desiredTemperature'
      : 'desired-temp' in r
      ? 'desired-temp'
      : 'desired-temp';

    return {
      device,
      widgetType: 'thermostat',
      reading: primary,
      secondaryReading: secondary,
      setCommand: secondary,
      unit: '°C',
      min: 14,
      max: 28,
      step: 0.5,
      icon: 'thermometer',
      accent: 'amber',
      colSpan: 2,
      rowSpan: 2,
      adaptationReason: isMax
        ? 'MAX!-Thermostat erkannt → Readings temperature / desiredTemperature zugewiesen'
        : 'Heizungsthermostat erkannt → Soll/Ist-Regler (measured-temp / desired-temp)',
      detectedModuleHint: rawAttrs?.model || device.fhemType,
      rawAttrs,
    };
  }

  // 3. SHUTTER / BLINDS — Adapts pct vs position
  if (device.category === 'shutter') {
    const posReading =
      'pct' in r
        ? 'pct'
        : 'position' in r || lowerType === 'rollo'
        ? 'position'
        : 'pct';
    return {
      device,
      widgetType: 'shutter',
      reading: posReading,
      setCommand: posReading,
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      icon: 'blinds',
      accent: 'sky',
      colSpan: 2,
      rowSpan: 1,
      adaptationReason: `Rollladenaktor erkannt → Auf/Stopp/Ab & Schieberegler auf Reading „${posReading}“`,
      detectedModuleHint: rawAttrs?.model || device.fhemType,
      rawAttrs,
    };
  }

  // 4. LIGHT vs COMPACT SWITCH — Adapts dimmable lights (2×1) vs simple relay switches (1×1)
  if (device.category === 'light') {
    const dimReading =
      'pct' in r
        ? 'pct'
        : 'brightness' in r
        ? 'brightness'
        : 'dim' in r
        ? 'dim'
        : lowerSub.includes('dimmer') ||
          lowerType.includes('hue') ||
          device.setList.includes('pct')
        ? 'pct'
        : undefined;

    if (dimReading) {
      return {
        device,
        widgetType: 'light',
        reading: 'state',
        secondaryReading: dimReading,
        setCommand: dimReading,
        unit: '%',
        min: 0,
        max: 100,
        step: 5,
        icon: lowerName.includes('steh') || lowerName.includes('tisch') ? 'lamp' : 'lightbulb',
        accent: 'amber',
        colSpan: 2,
        rowSpan: 1,
        adaptationReason: `Dimmbare Leuchte (${device.fhemType}) → Licht-Kachel mit Helligkeitsregler (${dimReading})`,
        detectedModuleHint: rawAttrs?.subType || device.fhemType,
        rawAttrs,
      };
    }

    return {
      device,
      widgetType: 'switch',
      reading: 'state',
      setCommand: 'toggle',
      icon: lowerName.includes('licht') || lowerName.includes('led') ? 'lightbulb' : 'power',
      accent: 'amber',
      colSpan: 1,
      rowSpan: 1,
      adaptationReason: `Schaltaktor ohne Dimmer (${device.fhemType}) → Kompakte 1×1 Schalter-Kachel`,
      detectedModuleHint: rawAttrs?.model || device.fhemType,
      rawAttrs,
    };
  }

  // 5. ENERGY & POWER — Adapts Tasmota ENERGY_Power vs Shelly/MQTT power + optional toggle
  if (device.category === 'energy') {
    const powerReading =
      'ENERGY_Power' in r
        ? 'ENERGY_Power'
        : 'power' in r
        ? 'power'
        : 'total_act_power' in r
        ? 'total_act_power'
        : 'power';
    const energyReading =
      'ENERGY_Today' in r
        ? 'ENERGY_Today'
        : 'energy_today' in r
        ? 'energy_today'
        : undefined;
    const switchable =
      device.setList.includes('toggle') ||
      device.setList.includes('on') ||
      lowerType.includes('shelly') ||
      lowerType.includes('tasmota') ||
      lowerModel.includes('plug');

    return {
      device,
      widgetType: 'energy',
      reading: powerReading,
      secondaryReading: energyReading,
      setCommand: switchable ? 'toggle' : undefined,
      unit: 'W',
      icon: switchable ? 'plug' : 'zap',
      accent: 'emerald',
      colSpan: 2,
      rowSpan: 1,
      adaptationReason: switchable
        ? `Schaltbare Mess-Steckdose → Energie-Kachel (${powerReading}) mit Ein/Aus-Schalter`
        : `Leistungs-/PV-Messgerät → Energie-KPI (${powerReading}${energyReading ? ` & ${energyReading}` : ''})`,
      detectedModuleHint: rawAttrs?.model || device.fhemType,
      rawAttrs,
    };
  }

  // 6. CONTACT (Window / Door / Garage)
  if (device.category === 'contact') {
    return {
      device,
      widgetType: 'contact',
      reading: 'state',
      icon: lowerName.includes('garage') || lowerName.includes('alarm') ? 'shield' : 'door',
      accent: 'rose',
      colSpan: 1,
      rowSpan: 1,
      adaptationReason: 'Tür-/Fensterkontakt erkannt → Kompakte 1×1 Status-Kachel (Offen/Gekippt/Zu)',
      detectedModuleHint: rawAttrs?.model || device.fhemType,
      rawAttrs,
    };
  }

  // 7. MEDIA
  if (device.category === 'media') {
    const volReading = 'Volume' in r ? 'Volume' : 'volume' in r ? 'volume' : 'Volume';
    return {
      device,
      widgetType: 'media',
      reading: 'state',
      secondaryReading: volReading,
      setCommand: volReading,
      min: 0,
      max: 100,
      step: 2,
      icon: lowerType.includes('enigma') || lowerName.includes('tv') ? 'tv' : 'music',
      accent: 'indigo',
      colSpan: 2,
      rowSpan: 1,
      adaptationReason: `Medienplayer (${device.fhemType}) → Wiedergabe-Steuerung & Lautstärke (${volReading})`,
      detectedModuleHint: device.fhemType,
      rawAttrs,
    };
  }

  // 8. SCENE
  if (device.category === 'scene') {
    const firstSceneCmd =
      device.setList.find((s) => s.toLowerCase().startsWith('scene')) ||
      device.setList[0] ||
      'on';
    return {
      device,
      widgetType: 'scene',
      reading: 'state',
      setCommand: firstSceneCmd,
      sceneCommand: firstSceneCmd,
      icon: lowerName.includes('abend') || lowerName.includes('nacht') ? 'moon' : 'play',
      accent: 'indigo',
      colSpan: 1,
      rowSpan: 1,
      adaptationReason: `Szene / Auslöser erkannt → Direkt-Aktionstaste („set ${device.name} ${firstSceneCmd}“)`,
      detectedModuleHint: device.fhemType,
      rawAttrs,
    };
  }

  // 9. SENSOR — Adapts temperature / humidity / co2 / power / lux readings + units
  const primaryReading =
    'temperature' in r
      ? 'temperature'
      : 'measured-temp' in r
      ? 'measured-temp'
      : 'power' in r
      ? 'power'
      : 'co2' in r
      ? 'co2'
      : 'humidity' in r
      ? 'humidity'
      : 'lux' in r
      ? 'lux'
      : 'state';

  const secondaryReading =
    primaryReading === 'temperature' && 'humidity' in r
      ? 'humidity'
      : primaryReading === 'power' && 'energy_today' in r
      ? 'energy_today'
      : 'co2' in r && primaryReading !== 'co2'
      ? 'co2'
      : undefined;

  const unitMap: Record<string, string> = {
    temperature: '°C',
    'measured-temp': '°C',
    humidity: '%',
    power: 'W',
    co2: 'ppm',
    lux: 'lx',
    pressure: 'hPa',
  };
  const unit = unitMap[primaryReading] || '';
  const icon: WidgetIconName =
    primaryReading === 'temperature' || primaryReading === 'measured-temp'
      ? 'thermometer'
      : primaryReading === 'humidity'
      ? 'droplets'
      : primaryReading === 'power'
      ? 'zap'
      : 'activity';
  const accent: WidgetAccent =
    primaryReading === 'power' ? 'emerald' : primaryReading === 'temperature' ? 'amber' : 'sky';

  return {
    device,
    widgetType: 'sensor',
    reading: primaryReading,
    secondaryReading,
    unit,
    icon,
    accent,
    colSpan: 2,
    rowSpan: 1,
    adaptationReason: `Messsensor erkannt → Sensor-Kachel auf Reading „${primaryReading}“${unit ? ` (${unit})` : ''}${secondaryReading ? ` + ${secondaryReading}` : ''}`,
    detectedModuleHint: rawAttrs?.model || device.fhemType,
    rawAttrs,
  };
}

/**
 * Generates realistic synthetic 24h history points for energy/climate sensors so charts look alive immediately.
 */
function generatePreviewHistory(device: FhemDevice): { time: string; value: number }[] | undefined {
  const r = device.readings;
  const rawPower = Number(r.power ?? r.ENERGY_Power);
  if (!Number.isNaN(rawPower) && (device.category === 'energy' || 'power' in r || 'ENERGY_Power' in r)) {
    const base = Math.max(80, rawPower);
    const factors = [0.35, 0.28, 0.62, 0.85, 1.15, 0.94, 1.0];
    const times = ['06:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00'];
    return times.map((time, idx) => ({
      time,
      value: Math.round(base * factors[idx]),
    }));
  }
  const rawTemp = Number(r['measured-temp'] ?? r.temperature);
  if (!Number.isNaN(rawTemp) && (device.category === 'climate' || 'temperature' in r)) {
    const offsets = [-1.4, -0.9, -0.4, 0.1, 0.4, 0.2, 0];
    const times = ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
    return times.map((time, idx) => ({
      time,
      value: Number((rawTemp + offsets[idx]).toFixed(1)),
    }));
  }
  return undefined;
}

/**
 * Parses and analyzes raw FHEM configuration (`fhem.cfg` OR `jsonlist2` JSON).
 */
export function analyzeFhemConfigText(rawInput: string): ConfigAnalysisResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      sourceFormat: 'fhem-cfg',
      devices: [],
      plans: [],
      automations: [],
      rooms: [],
      skippedInfraCount: 0,
      includeFiles: [],
      warnings: [],
      error: 'Bitte füge eine fhem.cfg oder jsonlist2-Ausgabe ein.',
    };
  }

  // Auto-detect JSON (`jsonlist2`)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = parseFhemJsonList2(trimmed);
    if (parsed.error) {
      return {
        sourceFormat: 'jsonlist2',
        devices: [],
        plans: [],
        automations: [],
        rooms: [],
        skippedInfraCount: 0,
        includeFiles: [],
        warnings: [],
        error: parsed.error,
      };
    }
    return analyzeExistingDevices(parsed.devices, 'jsonlist2');
  }

  // Parse `fhem.cfg`
  const statements = preprocessFhemCfgLines(trimmed);
  const rawDevices = new Map<string, RawCfgDevice>();
  const includeFiles: string[] = [];
  const warnings: string[] = [];

  for (const line of statements) {
    // include ./FHEM/foo.cfg
    const incMatch = line.match(/^include\s+(.+)$/i);
    if (incMatch) {
      includeFiles.push(incMatch[1].trim());
      continue;
    }

    // define / defmod <name> <TYPE> [args...]
    const defMatch = line.match(/^(?:define|defmod)\s+([^\s]+)\s+([^\s]+)(?:\s+([\s\S]*))?$/i);
    if (defMatch) {
      const name = defMatch[1].trim();
      const fhemType = defMatch[2].trim();
      const defArgs = (defMatch[3] || '').trim();
      const existing = rawDevices.get(name);
      rawDevices.set(name, {
        name,
        fhemType,
        defArgs,
        attrs: existing?.attrs || {},
        readings: existing?.readings || {},
      });
      continue;
    }

    // attr <name> <attrName> <value>
    const attrMatch = line.match(/^attr\s+([^\s]+)\s+([^\s]+)(?:\s+([\s\S]*))?$/i);
    if (attrMatch) {
      const targetName = attrMatch[1].trim();
      const attrName = attrMatch[2].trim();
      const attrVal = (attrMatch[3] || '').trim();
      const dev = rawDevices.get(targetName);
      if (dev) {
        dev.attrs[attrName] = attrVal;
      }
      continue;
    }

    // setstate <name> [<YYYY-MM-DD HH:MM:SS> <reading>] <value>
    const stateMatch = line.match(/^setstate\s+([^\s]+)\s+([\s\S]+)$/i);
    if (stateMatch) {
      const targetName = stateMatch[1].trim();
      const rest = stateMatch[2].trim();
      const dev = rawDevices.get(targetName);
      if (dev) {
        const timed = rest.match(/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}\s+([^\s]+)\s+([\s\S]+)$/);
        if (timed) {
          dev.readings[timed[1]] = parseNumericIfPossible(timed[2]);
        } else {
          dev.readings.state = parseNumericIfPossible(rest);
        }
      }
    }
  }

  if (rawDevices.size === 0) {
    return {
      sourceFormat: 'fhem-cfg',
      devices: [],
      plans: [],
      automations: [],
      rooms: [],
      skippedInfraCount: 0,
      includeFiles,
      warnings,
      error:
        'Keine gültigen FHEM-Definitionen („define ...“) gefunden. Lade eine fhem.cfg oder eine jsonlist2-JSON-Datei hoch.',
    };
  }

  const devices: FhemDevice[] = [];
  const plans: AnalyzedDevicePlan[] = [];
  const automations: AutomationRule[] = [];
  let skippedInfraCount = 0;

  for (const raw of rawDevices.values()) {
    const lowerType = raw.fhemType.toLowerCase();

    if (lowerType === 'doif') {
      const parsedRule = parseDoifDefinition(raw);
      if (parsedRule) {
        automations.push(parsedRule);
      } else {
        skippedInfraCount++;
      }
      continue;
    }

    if (lowerType === 'at') {
      const parsedRule = parseAtDefinition(raw);
      if (parsedRule) {
        automations.push(parsedRule);
      } else {
        skippedInfraCount++;
      }
      continue;
    }

    if (lowerType === 'notify') {
      const parsedRule = parseNotifyDefinition(raw);
      if (parsedRule) {
        automations.push(parsedRule);
      } else {
        skippedInfraCount++;
      }
      continue;
    }

    if (INFRA_TYPES.has(lowerType)) {
      skippedInfraCount++;
      continue;
    }

    // Skip explicitly hidden rooms unless it's a weather module
    const rawRoom = raw.attrs.room || '';
    if (
      rawRoom.toLowerCase() === 'hidden' &&
      !lowerType.includes('weather') &&
      !lowerType.includes('proplanta')
    ) {
      skippedInfraCount++;
      continue;
    }

    const category = inferCategoryFromCfg(
      raw.name,
      raw.fhemType,
      raw.defArgs,
      raw.attrs,
      raw.readings
    );
    const { readings, setList } = buildDefaultReadingsForParsedDevice(
      raw.fhemType,
      category,
      raw.defArgs,
      raw.attrs,
      raw.readings
    );

    const device: FhemDevice = {
      name: raw.name,
      alias: raw.attrs.alias || raw.name.replace(/_/g, ' '),
      room: pickPrimaryRoom(raw.attrs.room),
      fhemType: raw.attrs.model && lowerType === 'cul_hm' ? raw.attrs.model : raw.fhemType,
      category,
      readings,
      setList,
    };
    device.history = generatePreviewHistory(device);

    devices.push(device);
    plans.push(buildDeviceWidgetPlan(device, raw.defArgs, raw.attrs));
  }

  if (includeFiles.length > 0) {
    warnings.push(
      `${includeFiles.length} externe include-Datei(en) erkannt (${includeFiles
        .slice(0, 3)
        .join(', ')}). Für ein vollständiges Bild inkl. Sub-Configs kannst du alternativ „jsonlist2“ verwenden.`
    );
  }

  if (devices.length === 0) {
    return {
      sourceFormat: 'fhem-cfg',
      devices: [],
      plans: [],
      automations,
      rooms: [],
      skippedInfraCount,
      includeFiles,
      warnings,
      error:
        'Es wurden nur FHEM-Infrastrukturmodule gefunden, aber keine steuerbaren Geräte oder Sensoren.',
    };
  }

  const rooms = sortRoomsLogically(Array.from(new Set(devices.map((d) => d.room))));

  return {
    sourceFormat: 'fhem-cfg',
    devices,
    plans,
    automations,
    rooms,
    skippedInfraCount,
    includeFiles,
    warnings,
  };
}

/**
 * Analyzes already-loaded FhemDevice[] (e.g. from Live-Sync or jsonlist2).
 */
export function analyzeExistingDevices(
  devices: FhemDevice[],
  sourceFormat: ConfigSourceFormat = 'existing-devices'
): ConfigAnalysisResult {
  const enrichedDevices = devices.map((d) => ({
    ...d,
    history: d.history && d.history.length > 0 ? d.history : generatePreviewHistory(d),
  }));
  const plans = enrichedDevices.map((d) => buildDeviceWidgetPlan(d));
  const rooms = sortRoomsLogically(Array.from(new Set(enrichedDevices.map((d) => d.room))));

  return {
    sourceFormat,
    devices: enrichedDevices,
    plans,
    automations: [],
    rooms,
    skippedInfraCount: 0,
    includeFiles: [],
    warnings: [],
    error: enrichedDevices.length === 0 ? 'Keine Geräte zum Analysieren vorhanden.' : undefined,
  };
}

function sortRoomsLogically(rooms: string[]): string[] {
  const priority = [
    'wohnzimmer',
    'küche',
    'kueche',
    'esszimmer',
    'schlafzimmer',
    'badezimmer',
    'bad',
    'büro',
    'buero',
    'flur',
    'kinderzimmer',
    'energie',
    'außen',
    'aussen',
    'garten',
    'wetter',
    'sicherheit',
    'system',
    'allgemein',
  ];
  return rooms.slice().sort((a, b) => {
    const ia = priority.indexOf(a.toLowerCase());
    const ib = priority.indexOf(b.toLowerCase());
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, 'de');
  });
}

function getRoomPageIcon(room: string): WidgetIconName {
  const lower = room.toLowerCase();
  if (lower.includes('wetter') || lower.includes('außen') || lower.includes('aussen') || lower.includes('garten')) return 'cloud';
  if (lower.includes('energie') || lower.includes('pv') || lower.includes('solar') || lower.includes('strom')) return 'zap';
  if (lower.includes('klima') || lower.includes('heizung')) return 'thermometer';
  if (lower.includes('licht')) return 'lightbulb';
  if (lower.includes('sicherheit') || lower.includes('fenster') || lower.includes('tür')) return 'shield';
  if (lower.includes('media') || lower.includes('musik')) return 'music';
  if (lower.includes('schlaf')) return 'moon';
  return 'home';
}

function getRoomBackground(index: number): PageBackground {
  if (index === 0) return { type: 'pattern', patternId: 'aurora' };
  if (index % 2 === 1) return { type: 'pattern', patternId: 'dots' };
  return { type: 'pattern', patternId: 'grid' };
}

/**
 * 2D Grid bin-packer: places widgets cleanly left-to-right, top-to-bottom without any overlaps.
 */
function packWidgetsIntoGrid(
  rawWidgets: Omit<DashboardWidget, 'col' | 'row'>[],
  columns: number
): DashboardWidget[] {
  const occupied = new Set<string>();
  const placed: DashboardWidget[] = [];

  for (const w of rawWidgets) {
    const colSpan = Math.min(w.colSpan, columns);
    const rowSpan = w.rowSpan;
    let foundCol = 1;
    let foundRow = 1;
    let found = false;

    for (let row = 1; row <= 80 && !found; row++) {
      for (let col = 1; col <= columns - colSpan + 1; col++) {
        let fits = true;
        for (let r = row; r < row + rowSpan && fits; r++) {
          for (let c = col; c < col + colSpan; c++) {
            if (occupied.has(`${c}:${r}`)) {
              fits = false;
              break;
            }
          }
        }
        if (fits) {
          foundCol = col;
          foundRow = row;
          found = true;
          break;
        }
      }
    }

    for (let r = foundRow; r < foundRow + rowSpan; r++) {
      for (let c = foundCol; c < foundCol + colSpan; c++) {
        occupied.add(`${c}:${r}`);
      }
    }

    placed.push({
      ...w,
      col: foundCol,
      row: foundRow,
      colSpan,
      rowSpan,
    });
  }

  return placed;
}

function planToWidgetDraft(
  plan: AnalyzedDevicePlan,
  overrideType?: WidgetType,
  suffix = ''
): Omit<DashboardWidget, 'col' | 'row'> {
  const effectiveType = overrideType || plan.widgetType;
  const id = `w_auto_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${suffix}`;

  const defaultDims: Record<WidgetType, { colSpan: number; rowSpan: number }> = {
    'weather-display': { colSpan: 3, rowSpan: 2 },
    weather: { colSpan: 2, rowSpan: 2 },
    thermostat: { colSpan: 2, rowSpan: 2 },
    chart: { colSpan: 3, rowSpan: 2 },
    light: { colSpan: 2, rowSpan: 1 },
    shutter: { colSpan: 2, rowSpan: 1 },
    energy: { colSpan: 2, rowSpan: 1 },
    sensor: { colSpan: 2, rowSpan: 1 },
    media: { colSpan: 2, rowSpan: 1 },
    clock: { colSpan: 2, rowSpan: 1 },
    switch: { colSpan: 1, rowSpan: 1 },
    contact: { colSpan: 1, rowSpan: 1 },
    scene: { colSpan: 1, rowSpan: 1 },
  };

  const dims = overrideType ? defaultDims[effectiveType] : { colSpan: plan.colSpan, rowSpan: plan.rowSpan };

  return {
    id,
    type: effectiveType,
    title: plan.device.alias || plan.device.name,
    subtitle: effectiveType === 'weather-display' ? plan.detectedModuleHint : plan.device.room,
    deviceName: plan.device.name,
    reading: plan.reading,
    secondaryReading: plan.secondaryReading,
    setCommand: plan.setCommand,
    sceneCommand: plan.sceneCommand,
    unit: plan.unit,
    min: plan.min,
    max: plan.max,
    step: plan.step,
    icon: plan.icon,
    accent: plan.accent,
    colSpan: dims.colSpan,
    rowSpan: dims.rowSpan,
    weatherConfig: effectiveType === 'weather-display' ? plan.weatherConfig : undefined,
  };
}

function widgetVisualSortOrder(type: WidgetType): number {
  const order: Record<WidgetType, number> = {
    clock: 0,
    'weather-display': 1,
    weather: 2,
    thermostat: 3,
    chart: 4,
    energy: 5,
    light: 6,
    shutter: 7,
    media: 8,
    sensor: 9,
    switch: 10,
    contact: 11,
    scene: 12,
  };
  return order[type] ?? 20;
}

function createClockWidgetDraft(): Omit<DashboardWidget, 'col' | 'row'> {
  return {
    id: `w_auto_clock_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'clock',
    title: 'Uhrzeit',
    subtitle: 'Lokalzeit',
    deviceName: '',
    reading: '',
    icon: 'clock',
    accent: 'slate',
    colSpan: 2,
    rowSpan: 1,
  };
}

function createChartWidgetDraftForPlan(plan: AnalyzedDevicePlan): Omit<DashboardWidget, 'col' | 'row'> {
  const isEnergy = plan.device.category === 'energy' || plan.reading.toLowerCase().includes('power');
  return {
    id: `w_auto_chart_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'chart',
    title: `${plan.device.alias || plan.device.name} Verlauf`,
    subtitle: 'Letzte 24 Stunden',
    deviceName: plan.device.name,
    reading: plan.reading,
    unit: plan.unit || (isEnergy ? 'W' : '°C'),
    icon: 'activity',
    accent: isEnergy ? 'emerald' : 'sky',
    colSpan: 3,
    rowSpan: 2,
  };
}

/**
 * Generates ready-to-use DashboardPage[] from the analyzed config & user preferences.
 */
export function buildDashboardsFromAnalysis(
  analysis: ConfigAnalysisResult,
  options: AutoBuildOptions
): DashboardPage[] {
  const activePlans = analysis.plans.filter((p) =>
    options.selectedRooms.length === 0 ? true : options.selectedRooms.includes(p.device.room)
  );
  if (activePlans.length === 0) return [];

  const columns = Math.max(4, Math.min(8, options.columns || 6));
  const pages: DashboardPage[] = [];

  const toSortedDrafts = (plans: AnalyzedDevicePlan[], withClock: boolean, withChart: boolean) => {
    const drafts: Omit<DashboardWidget, 'col' | 'row'>[] = [];
    if (withClock) {
      drafts.push(createClockWidgetDraft());
    }

    const mapped = plans
      .map((p) => ({
        plan: p,
        draft: planToWidgetDraft(p, options.widgetOverrides[p.device.name]),
      }))
      .sort((a, b) => widgetVisualSortOrder(a.draft.type) - widgetVisualSortOrder(b.draft.type));

    for (const item of mapped) {
      drafts.push(item.draft);
    }

    if (withChart) {
      const chartCandidate =
        plans.find((p) => p.device.category === 'energy' && p.device.history?.length) ||
        plans.find((p) => p.device.category === 'climate' && p.device.history?.length) ||
        plans.find((p) => p.device.category === 'sensor' && p.device.history?.length);
      if (chartCandidate) {
        drafts.push(createChartWidgetDraftForPlan(chartCandidate));
      }
    }

    return packWidgetsIntoGrid(drafts, columns);
  };

  if (options.strategy === 'single-overview') {
    pages.push({
      id: `page_auto_overview_${Date.now()}`,
      name: 'Smart Home Übersicht',
      icon: 'home',
      columns,
      rowHeight: 132,
      background: getRoomBackground(0),
      widgets: toSortedDrafts(activePlans, options.includeClock, options.includeCharts),
    });
    return pages;
  }

  if (options.strategy === 'by-category') {
    const groups: { id: string; name: string; icon: WidgetIconName; cats: FhemDeviceCategory[] }[] = [
      { id: 'overview', name: 'Wetter & Klima', icon: 'cloud', cats: ['weather', 'climate', 'sensor'] },
      { id: 'lights', name: 'Licht & Rollladen', icon: 'lightbulb', cats: ['light', 'shutter', 'scene'] },
      { id: 'energy', name: 'Energie & Leistung', icon: 'zap', cats: ['energy'] },
      { id: 'security', name: 'Sicherheit & Medien', icon: 'shield', cats: ['contact', 'media'] },
    ];

    let idx = 0;
    for (const g of groups) {
      const groupPlans = activePlans.filter((p) => g.cats.includes(p.device.category));
      if (groupPlans.length === 0) continue;
      pages.push({
        id: `page_auto_${g.id}_${Date.now()}_${idx}`,
        name: g.name,
        icon: g.icon,
        columns,
        rowHeight: 132,
        background: getRoomBackground(idx),
        widgets: toSortedDrafts(
          groupPlans,
          idx === 0 && options.includeClock,
          options.includeCharts && (g.id === 'energy' || g.id === 'overview')
        ),
      });
      idx++;
    }
    return pages;
  }

  // Strategy: 'overview-and-rooms' or 'rooms-only'
  if (options.strategy === 'overview-and-rooms') {
    // Pick a curated highlight set for Übersicht: primary weather, top energy/PV, main climate, up to 3 lights, 2 contacts, 2 scenes
    const picked = new Set<string>();
    const overviewPlans: AnalyzedDevicePlan[] = [];
    const pickUpTo = (predicate: (p: AnalyzedDevicePlan) => boolean, limit: number) => {
      let count = 0;
      for (const p of activePlans) {
        if (count >= limit) break;
        if (!picked.has(p.device.name) && predicate(p)) {
          picked.add(p.device.name);
          overviewPlans.push(p);
          count++;
        }
      }
    };

    pickUpTo((p) => p.device.category === 'weather', 1);
    pickUpTo((p) => p.device.category === 'climate', 1);
    pickUpTo((p) => p.device.category === 'energy', 2);
    pickUpTo((p) => p.device.category === 'light', 3);
    pickUpTo((p) => p.device.category === 'shutter', 1);
    pickUpTo((p) => p.device.category === 'contact', 2);
    pickUpTo((p) => p.device.category === 'scene', 2);

    // If very few devices total, put all of them on overview
    const finalOverviewPlans =
      activePlans.length <= 6 ? activePlans : overviewPlans.length > 0 ? overviewPlans : activePlans.slice(0, 8);

    pages.push({
      id: `page_auto_overview_${Date.now()}`,
      name: 'Übersicht',
      icon: 'home',
      columns,
      rowHeight: 132,
      background: getRoomBackground(0),
      widgets: toSortedDrafts(finalOverviewPlans, options.includeClock, options.includeCharts),
    });
  }

  // Room pages
  const roomNames = sortRoomsLogically(Array.from(new Set(activePlans.map((p) => p.device.room))));
  roomNames.forEach((room, idx) => {
    const roomPlans = activePlans.filter((p) => p.device.room === room);
    if (roomPlans.length === 0) return;
    const isEnergyOrClimateRoom = roomPlans.some(
      (p) => p.device.category === 'energy' || p.device.category === 'climate'
    );
    pages.push({
      id: `page_auto_room_${Date.now()}_${idx}`,
      name: room,
      icon: getRoomPageIcon(room),
      columns,
      rowHeight: 132,
      background: getRoomBackground(idx + 1),
      widgets: toSortedDrafts(
        roomPlans,
        options.strategy === 'rooms-only' && idx === 0 && options.includeClock,
        options.includeCharts && isEnergyOrClimateRoom
      ),
    });
  });

  return pages;
}

export const WIDGET_TYPE_LABELS: Record<WidgetType, string> = {
  'weather-display': 'Wetter-Anzeige (Detail)',
  weather: 'Wetterkarte (Kompakt)',
  thermostat: 'Thermostat',
  light: 'Licht & Dimmer',
  switch: 'Schalter (1×1)',
  shutter: 'Rollladen',
  energy: 'Energie & Leistung',
  sensor: 'Sensor / Messwert',
  contact: 'Fenster / Tür',
  media: 'Medienplayer',
  chart: 'Verlaufsdiagramm',
  clock: 'Uhr & Datum',
  scene: 'Szene / Aktion',
};
