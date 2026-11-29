import { BACKGROUND_GALLERY_IMAGES, BACKGROUND_PATTERNS } from '../data/pageBackgrounds';
import {
  BackgroundPatternId,
  DashboardPage,
  DashboardWidget,
  FhemDevice,
  PageBackground,
  WidgetAccent,
  WidgetIconName,
  WidgetType,
} from '../types/ftui';

export type AiProviderMode = 'builtin' | 'custom';

export interface CustomAiProviderConfig {
  presetId: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  useServerProxy: boolean;
  rememberApiKey: boolean;
}

export interface CustomProviderPreset {
  id: string;
  label: string;
  baseUrl: string;
  defaultModel: string;
  requiresKey: boolean;
  defaultUseProxy: boolean;
}

export const CUSTOM_AI_PRESETS: CustomProviderPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresKey: true,
    defaultUseProxy: true,
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    requiresKey: true,
    defaultUseProxy: true,
  },
  {
    id: 'gemini-openai',
    label: 'Gemini API',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.5-flash',
    requiresKey: true,
    defaultUseProxy: true,
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    requiresKey: true,
    defaultUseProxy: true,
  },
  {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    requiresKey: true,
    defaultUseProxy: true,
  },
  {
    id: 'mistral',
    label: 'Mistral',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
    requiresKey: true,
    defaultUseProxy: true,
  },
  {
    id: 'ollama',
    label: 'Ollama / Lokal',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    requiresKey: false,
    defaultUseProxy: false,
  },
  {
    id: 'custom',
    label: 'Eigene URL',
    baseUrl: '',
    defaultModel: '',
    requiresKey: true,
    defaultUseProxy: true,
  },
];

const VALID_WIDGET_TYPES: WidgetType[] = [
  'light',
  'switch',
  'thermostat',
  'shutter',
  'sensor',
  'energy',
  'contact',
  'weather',
  'weather-display',
  'clock',
  'media',
  'chart',
  'scene',
];

const VALID_ACCENTS: WidgetAccent[] = ['amber', 'sky', 'emerald', 'rose', 'indigo', 'slate'];

const VALID_ICONS: WidgetIconName[] = [
  'lightbulb',
  'lamp',
  'power',
  'plug',
  'thermometer',
  'flame',
  'droplets',
  'blinds',
  'zap',
  'door',
  'shield',
  'cloud',
  'clock',
  'music',
  'activity',
  'home',
  'tv',
  'fan',
  'play',
  'moon',
];

const VALID_PATTERNS: BackgroundPatternId[] = ['dots', 'grid', 'diagonal', 'aurora', 'blueprint'];

// Prompt-Größenbegrenzung (verhindert HTTP 413 / Token-Limits bei großen FHEM-Installationen)
const MAX_PROMPT_DEVICES = 120;
const MAX_INVENTORY_CHARS = 28000;
const MAX_SETLIST_ENTRIES = 8;
const MAX_READINGS_PER_DEVICE = 15;

function selectRelevantDevices(devices: FhemDevice[], userPrompt?: string): FhemDevice[] {
  if (devices.length <= MAX_PROMPT_DEVICES) return devices;

  const words = (userPrompt ?? '')
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/)
    .filter((w) => w.length >= 3);
  if (words.length === 0) return devices.slice(0, MAX_PROMPT_DEVICES);

  const scored = devices.map((d) => {
    const haystack = [d.name, d.alias, d.room, d.category, d.fhemType]
      .map((v) => String(v ?? ''))
      .join(' ')
      .toLowerCase();
    let score = 0;
    for (const w of words) {
      if (haystack.includes(w)) score++;
    }
    return { d, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, MAX_PROMPT_DEVICES).map((x) => x.d);
}

export function buildAiSystemPrompt(
  devices: FhemDevice[],
  currentPage?: DashboardPage,
  userPrompt?: string
): string {
  const selected = selectRelevantDevices(devices, userPrompt);

  let deviceInventory = selected.map((d) => {
    const entry: Record<string, unknown> = {
      name: d.name,
      alias: d.alias,
      room: d.room,
      fhemType: d.fhemType,
      category: d.category,
      readings: Object.keys(d.readings).slice(0, MAX_READINGS_PER_DEVICE),
      setList: (d.setList ?? []).slice(0, MAX_SETLIST_ENTRIES),
    };
    if (d.history && d.history.length > 0) entry.hasHistory = true;
    return entry;
  });

  while (JSON.stringify(deviceInventory).length > MAX_INVENTORY_CHARS && deviceInventory.length > 10) {
    deviceInventory = deviceInventory.slice(0, Math.floor(deviceInventory.length * 0.8));
  }

  const inventoryNote =
    deviceInventory.length < devices.length
      ? `\nHINWEIS: Aus Platzgründen wurden nur ${deviceInventory.length} von ${devices.length} Geräten übermittelt (nach Relevanz zur Anfrage). Verwende ausschließlich diese Geräte.`
      : '';

  const galleryInfo = BACKGROUND_GALLERY_IMAGES.map((g) => ({
    id: g.id,
    label: g.label,
    url: g.url,
  }));

  const patternInfo = BACKGROUND_PATTERNS.map((p) => p.id);

  const currentPageContext = currentPage
    ? `\nAktuelle Seite zum Bearbeiten/Referenzieren: "${currentPage.name}" (${currentPage.columns} Spalten, ${currentPage.widgets.length} Kacheln).`
    : '';

  return `Du bist ein Experte für FHEM FTUI3 und modernes Home-Assistant-Dashboard-Design.
Deine Aufgabe ist es, aus den VORHANDENEN FHEM-Geräten des Nutzers eine fertige, optisch ausgewogene Dashboard-Seite als reines JSON-Objekt zu erstellen.

REGELN (STRIKT EINHALTEN):
1. Verwende AUSSCHLIESSLICH FHEM-Gerätenamen ("deviceName") aus der untenstehenden Geräteliste! Erfinde NIEMALS neue Gerätenamen. (Ausnahme: Widget-Typ "clock" braucht keinen deviceName, setze dort "").
2. Verwende nur gültige Readings des jeweiligen Geräts.
3. Plane das 6-Spalten-Raster (columns: 6) so, dass sich KEINE Kacheln überlappen und die Zeilen harmonisch gefüllt sind (z.B. 2+2+2 = 6 oder 3+3 = 6 oder 2+2+1+1 = 6).
4. Antworte AUSSCHLIESSLICH mit gültigem JSON ohne Markdown-Erklärung davor oder danach.
5. Schreibe "summary" und Kacheltitel auf natürlichem Deutsch.

VERFÜGBARE WIDGET-TYPEN & EMPFOHLENE GRÖSSEN:
- "light": Licht/Dimmer (colSpan: 2, rowSpan: 1; reading: "state", secondaryReading: "pct")
- "switch": Kompakter Schalter (colSpan: 1, rowSpan: 1; reading: "state")
- "thermostat": Heizung mit Drehregler (colSpan: 2, rowSpan: 2; reading: "measured-temp", secondaryReading: "desired-temp", unit: "°C")
- "shutter": Rollladen (colSpan: 2, rowSpan: 1; reading: "pct", unit: "%")
- "energy": Strom/Steckdose (colSpan: 2, rowSpan: 1; reading: "power", secondaryReading: "energy_today", unit: "W")
- "sensor": Messwert mit Sparkline (colSpan: 2, rowSpan: 1; z.B. reading: "temperature" oder "power")
- "contact": Tür-/Fensterkontakt (colSpan: 1, rowSpan: 1; reading: "state")
- "weather": Kompakte Wetterkarte (colSpan: 2, rowSpan: 2; reading: "temperature", unit: "°C")
- "weather-display": Ausführliche Wetter-Anzeige für FHEM Weather / OpenWeatherMap mit Wind, Luftdruck & 4-Tage-Vorhersage (colSpan: 3, rowSpan: 2; reading: "temp_c" oder "temperature", secondaryReading: "humidity", unit: "°C")
- "media": Sonos/Medienplayer (colSpan: 2, rowSpan: 1; reading: "state", secondaryReading: "Volume")
- "chart": 24h-Verlaufsdiagramm (colSpan: 3, rowSpan: 2; ideal für Geräte mit hasHistory: true)
- "clock": Digitale Uhr & Datum (colSpan: 2, rowSpan: 1; deviceName: "")
- "scene": Szene/Aktion (colSpan: 1, rowSpan: 1; reading: "state")

GÜLTIGE AKZENTFARBEN: ${VALID_ACCENTS.join(', ')}
GÜLTIGE SYMBOLE: ${VALID_ICONS.join(', ')}
GÜLTIGE HINTERGRUNDMUSTER: ${patternInfo.join(', ')}
VERFÜGBARE GALERIE-HINTERGRUNDBILDER:
${JSON.stringify(galleryInfo)}

VORHANDENE FHEM-GERÄTE DES NUTZERS:
${JSON.stringify(deviceInventory)}${inventoryNote}
${currentPageContext}

ERWARTETES JSON-SCHEMA:
{
  "summary": "Kurze deutsche Beschreibung, was erstellt wurde",
  "pageName": "Name der Seite (z.B. Wohnzimmer)",
  "columns": 6,
  "background": {
    "type": "none" | "pattern" | "image",
    "patternId": "dots",
    "imageUrl": "/src/assets/images/...",
    "overlayOpacity": 45,
    "blur": 0
  },
  "widgets": [
    {
      "type": "light",
      "title": "Deckenleuchte",
      "subtitle": "Wohnzimmer",
      "deviceName": "WZ_Deckenlicht",
      "reading": "state",
      "secondaryReading": "pct",
      "unit": "%",
      "icon": "lightbulb",
      "accent": "amber",
      "col": 1,
      "row": 1,
      "colSpan": 2,
      "rowSpan": 1
    }
  ]
}`;
}

export interface GeneratedPageResult {
  summary: string;
  pageName: string;
  columns: number;
  background?: PageBackground;
  widgets: DashboardWidget[];
}

export function extractJsonObject(rawText: string): Record<string, unknown> {
  // Strip <think>...</think> reasoning blocks produced by DeepSeek-R1 / Qwen3 / etc.
  const withoutThink = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fencedMatch = withoutThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : withoutThink;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Die KI-Antwort enthielt kein gültiges JSON-Layout.');
  }

  const jsonSlice = candidate.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(jsonSlice) as Record<string, unknown>;
  } catch {
    // Minor cleanup for trailing commas produced by some open-weight LLMs
    const cleaned = jsonSlice.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(cleaned) as Record<string, unknown>;
  }
}

/**
 * Validates AI-generated widgets against real FHEM devices and resolves any grid collisions.
 */
export function normalizeAiPageResponse(
  raw: Record<string, unknown>,
  devices: FhemDevice[]
): GeneratedPageResult {
  const deviceMap = new Map(devices.map((d) => [d.name, d]));
  const columnsRaw = Number(raw.columns);
  const columns = [4, 6, 8].includes(columnsRaw) ? columnsRaw : 6;
  const pageName =
    typeof raw.pageName === 'string' && raw.pageName.trim()
      ? raw.pageName.trim().slice(0, 40)
      : 'KI-Dashboard';
  const summary =
    typeof raw.summary === 'string' && raw.summary.trim()
      ? raw.summary.trim()
      : `Seite „${pageName}“ wurde aus deinen FHEM-Geräten erstellt.`;

  // Normalize background
  let background: PageBackground | undefined;
  if (raw.background && typeof raw.background === 'object') {
    const bgObj = raw.background as Record<string, unknown>;
    if (bgObj.type === 'pattern' && VALID_PATTERNS.includes(bgObj.patternId as BackgroundPatternId)) {
      background = {
        type: 'pattern',
        patternId: bgObj.patternId as BackgroundPatternId,
      };
    } else if (bgObj.type === 'image' && typeof bgObj.imageUrl === 'string' && bgObj.imageUrl.trim()) {
      const url = bgObj.imageUrl.trim();
      const matchedGallery = BACKGROUND_GALLERY_IMAGES.find(
        (g) => g.url === url || g.id === url
      );
      if (matchedGallery) {
        background = {
          type: 'image',
          imageUrl: matchedGallery.url,
          overlayOpacity: clampNum(bgObj.overlayOpacity, 0, 85, 45),
          blur: clampNum(bgObj.blur, 0, 16, 0),
        };
      }
    } else if (bgObj.type === 'none') {
      background = { type: 'none' };
    }
  }

  const rawWidgets = Array.isArray(raw.widgets) ? raw.widgets : [];
  const occupied = new Set<string>();
  const normalizedWidgets: DashboardWidget[] = [];

  for (let i = 0; i < rawWidgets.length; i++) {
    const item = rawWidgets[i] as Record<string, unknown>;
    if (!item || typeof item !== 'object') continue;

    const type: WidgetType = VALID_WIDGET_TYPES.includes(item.type as WidgetType)
      ? (item.type as WidgetType)
      : 'sensor';

    let deviceName = typeof item.deviceName === 'string' ? item.deviceName.trim() : '';
    let matchedDevice = deviceMap.get(deviceName);

    // Fuzzy fallback by alias if AI used alias instead of FHEM define name
    if (!matchedDevice && deviceName && type !== 'clock') {
      const lower = deviceName.toLowerCase();
      matchedDevice = devices.find(
        (d) => d.name.toLowerCase() === lower || d.alias.toLowerCase() === lower
      );
      if (matchedDevice) deviceName = matchedDevice.name;
    }

    // Skip non-clock widgets whose device doesn't exist in user's inventory
    if (type !== 'clock' && !matchedDevice) {
      continue;
    }

    const deviceReadings = matchedDevice ? Object.keys(matchedDevice.readings) : [];
    let reading = typeof item.reading === 'string' ? item.reading.trim() : '';
    if (type !== 'clock' && matchedDevice && !deviceReadings.includes(reading)) {
      reading =
        type === 'thermostat' && deviceReadings.includes('measured-temp')
          ? 'measured-temp'
          : type === 'weather-display' && deviceReadings.includes('temp_c')
          ? 'temp_c'
          : type === 'weather-display' && deviceReadings.includes('temperature')
          ? 'temperature'
          : type === 'energy' && deviceReadings.includes('power')
          ? 'power'
          : type === 'shutter' && deviceReadings.includes('pct')
          ? 'pct'
          : deviceReadings[0] || 'state';
    }

    let secondaryReading =
      typeof item.secondaryReading === 'string' && item.secondaryReading.trim()
        ? item.secondaryReading.trim()
        : undefined;
    if (secondaryReading && matchedDevice && !deviceReadings.includes(secondaryReading)) {
      secondaryReading = undefined;
    }

    const colSpan = clampNum(
      item.colSpan,
      1,
      columns,
      type === 'chart' || type === 'weather-display' ? 3 : 2
    );
    const rowSpan = clampNum(
      item.rowSpan,
      1,
      4,
      type === 'thermostat' || type === 'weather' || type === 'weather-display' || type === 'chart'
        ? 2
        : 1
    );

    const desiredCol = clampNum(item.col, 1, Math.max(1, columns - colSpan + 1), 1);
    const desiredRow = clampNum(item.row, 1, 30, 1);

    const placement = placeWithoutCollision(occupied, columns, desiredCol, desiredRow, colSpan, rowSpan);

    const icon: WidgetIconName = VALID_ICONS.includes(item.icon as WidgetIconName)
      ? (item.icon as WidgetIconName)
      : defaultIconForType(type);

    const accent: WidgetAccent = VALID_ACCENTS.includes(item.accent as WidgetAccent)
      ? (item.accent as WidgetAccent)
      : defaultAccentForType(type);

    normalizedWidgets.push({
      id: `w_ai_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      title:
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim()
          : matchedDevice?.alias || 'Kachel',
      subtitle:
        typeof item.subtitle === 'string' && item.subtitle.trim()
          ? item.subtitle.trim()
          : matchedDevice?.room,
      deviceName: type === 'clock' ? '' : deviceName,
      reading: type === 'clock' ? '' : reading,
      secondaryReading,
      setCommand:
        typeof item.setCommand === 'string'
          ? item.setCommand
          : matchedDevice?.setList[0],
      unit: typeof item.unit === 'string' ? item.unit : defaultUnitForReading(reading),
      min: typeof item.min === 'number' ? item.min : type === 'thermostat' ? 14 : 0,
      max: typeof item.max === 'number' ? item.max : type === 'thermostat' ? 28 : 100,
      step: typeof item.step === 'number' ? item.step : type === 'thermostat' ? 0.5 : 5,
      icon,
      accent,
      col: placement.col,
      row: placement.row,
      colSpan,
      rowSpan,
      sceneCommand:
        type === 'scene'
          ? typeof item.sceneCommand === 'string'
            ? item.sceneCommand
            : matchedDevice?.setList[0] || 'on'
          : undefined,
      weatherConfig:
        type === 'weather-display'
          ? {
              modulePreset: 'auto',
              showForecast: true,
              showMetrics: true,
              forecastDays: 4,
              iconSet: 'kleinklima',
            }
          : undefined,
    });
  }

  if (normalizedWidgets.length === 0) {
    throw new Error(
      'Es konnten keine passenden Kacheln aus den vorhandenen FHEM-Geräten erzeugt werden. Formuliere deine Anfrage etwas konkreter.'
    );
  }

  return {
    summary,
    pageName,
    columns,
    background,
    widgets: normalizedWidgets,
  };
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (Number.isNaN(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function placeWithoutCollision(
  occupied: Set<string>,
  columns: number,
  desiredCol: number,
  desiredRow: number,
  colSpan: number,
  rowSpan: number
): { col: number; row: number } {
  const canPlace = (col: number, row: number) => {
    for (let r = row; r < row + rowSpan; r++) {
      for (let c = col; c < col + colSpan; c++) {
        if (occupied.has(`${c}:${r}`)) return false;
      }
    }
    return true;
  };

  const mark = (col: number, row: number) => {
    for (let r = row; r < row + rowSpan; r++) {
      for (let c = col; c < col + colSpan; c++) {
        occupied.add(`${c}:${r}`);
      }
    }
  };

  if (canPlace(desiredCol, desiredRow)) {
    mark(desiredCol, desiredRow);
    return { col: desiredCol, row: desiredRow };
  }

  for (let row = 1; row <= 40; row++) {
    for (let col = 1; col <= Math.max(1, columns - colSpan + 1); col++) {
      if (canPlace(col, row)) {
        mark(col, row);
        return { col, row };
      }
    }
  }

  mark(1, 1);
  return { col: 1, row: 1 };
}

function defaultIconForType(type: WidgetType): WidgetIconName {
  switch (type) {
    case 'light':
      return 'lightbulb';
    case 'switch':
      return 'power';
    case 'thermostat':
      return 'thermometer';
    case 'shutter':
      return 'blinds';
    case 'energy':
      return 'zap';
    case 'contact':
      return 'door';
    case 'weather':
    case 'weather-display':
      return 'cloud';
    case 'clock':
      return 'clock';
    case 'media':
      return 'music';
    case 'scene':
      return 'play';
    default:
      return 'activity';
  }
}

function defaultAccentForType(type: WidgetType): WidgetAccent {
  switch (type) {
    case 'light':
    case 'thermostat':
      return 'amber';
    case 'energy':
      return 'emerald';
    case 'contact':
      return 'rose';
    case 'media':
    case 'scene':
      return 'indigo';
    case 'clock':
      return 'slate';
    default:
      return 'sky';
  }
}

function defaultUnitForReading(reading: string): string {
  if (reading.includes('temp')) return '°C';
  if (reading === 'power') return 'W';
  if (reading === 'pct' || reading === 'humidity' || reading === 'Volume') return '%';
  if (reading.includes('energy')) return 'kWh';
  return '';
}

function normalizeOpenAiBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.endsWith('/chat/completions')) {
    return trimmed.slice(0, -'/chat/completions'.length);
  }
  if (trimmed.endsWith('/models')) {
    return trimmed.slice(0, -'/models'.length);
  }
  try {
    const parsed = new URL(trimmed);
    // If user entered only the domain (e.g. https://api.openai.com or http://192.168.1.5:11434), append /v1
    if (parsed.pathname === '' || parsed.pathname === '/') {
      return `${trimmed}/v1`;
    }
  } catch {
    // Keep as-is, caller will validate
  }
  return trimmed;
}

export function buildChatCompletionsUrl(baseUrl: string): string {
  const normalized = normalizeOpenAiBaseUrl(baseUrl);
  if (!normalized) return '';
  return `${normalized}/chat/completions`;
}

export function buildModelsUrl(baseUrl: string): string {
  const normalized = normalizeOpenAiBaseUrl(baseUrl);
  if (!normalized) return '';
  return `${normalized}/models`;
}

function isPublicHttpsUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h.endsWith('.local') ||
      h.endsWith('.internal') ||
      /^192\.168\./.test(h) ||
      /^10\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export interface CustomAiConnectionTestResult {
  ok: boolean;
  message: string;
  models: string[];
  usedProxy: boolean;
}

export async function testCustomAiConnection(
  customConfig: CustomAiProviderConfig
): Promise<CustomAiConnectionTestResult> {
  if (!customConfig.baseUrl.trim()) {
    return {
      ok: false,
      message: 'Bitte gib zuerst eine API Basis-URL ein.',
      models: [],
      usedProxy: customConfig.useServerProxy,
    };
  }

  const modelsEndpoint = buildModelsUrl(customConfig.baseUrl);
  const chatEndpoint = buildChatCompletionsUrl(customConfig.baseUrl);
  const canProxy = isPublicHttpsUrl(modelsEndpoint);
  const shouldUseProxy = customConfig.useServerProxy && canProxy;

  // 1. Try /models first (fast, zero token cost, returns real model list)
  const tryModelsViaProxy = async (): Promise<string[]> => {
    const res = await fetch('/api/ai/custom-models', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint: modelsEndpoint,
        apiKey: customConfig.apiKey.trim(),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `HTTP ${res.status} beim Modellabruf.`);
    }
    return Array.isArray(data.models) ? data.models : [];
  };

  const tryModelsDirect = async (): Promise<string[]> => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (customConfig.apiKey.trim()) {
      headers['Authorization'] = `Bearer ${customConfig.apiKey.trim()}`;
    }
    const res = await fetch(modelsEndpoint, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(12000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = extractUpstreamError(data, res.status);
      throw new Error(msg);
    }
    const rawList = Array.isArray((data as { data?: unknown[] })?.data)
      ? (data as { data: Array<{ id?: string }> }).data
      : Array.isArray(data)
      ? (data as Array<{ id?: string }>)
      : [];
    return rawList
      .map((m) => (typeof m?.id === 'string' ? m.id.trim() : ''))
      .filter(Boolean)
      .slice(0, 120);
  };

  try {
    let models: string[];
    let usedProxy = shouldUseProxy;
    if (shouldUseProxy) {
      models = await tryModelsViaProxy();
    } else {
      try {
        models = await tryModelsDirect();
      } catch (directErr) {
        // Automatic CORS fallback for public HTTPS APIs
        if (canProxy && directErr instanceof TypeError) {
          models = await tryModelsViaProxy();
          usedProxy = true;
        } else {
          throw directErr;
        }
      }
    }

    return {
      ok: true,
      models,
      usedProxy,
      message:
        models.length > 0
          ? `Verbindung erfolgreich · ${models.length} Modelle verfügbar.`
          : 'Verbindung zum Endpunkt erfolgreich.',
    };
  } catch (modelsErr) {
    // Some OpenAI-compatible gateways don't implement GET /models — verify with a minimal chat ping if model is set
    const errMsg = modelsErr instanceof Error ? modelsErr.message : String(modelsErr);
    if (errMsg.includes('401') || errMsg.includes('403') || errMsg.includes('abgelehnt') || errMsg.includes('ungültig')) {
      return { ok: false, message: errMsg, models: [], usedProxy: shouldUseProxy };
    }

    if (customConfig.model.trim()) {
      try {
        const pingPayload = {
          model: customConfig.model.trim(),
          messages: [{ role: 'user', content: 'Antworte nur mit OK.' }],
          max_tokens: 8,
        };
        if (shouldUseProxy) {
          const res = await fetch('/api/ai/custom-proxy', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              endpoint: chatEndpoint,
              apiKey: customConfig.apiKey.trim(),
              payload: pingPayload,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
        } else {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (customConfig.apiKey.trim()) {
            headers['Authorization'] = `Bearer ${customConfig.apiKey.trim()}`;
          }
          const res = await fetch(chatEndpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify(pingPayload),
            signal: AbortSignal.timeout(15000),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(extractUpstreamError(data, res.status));
        }

        return {
          ok: true,
          models: [],
          usedProxy: shouldUseProxy,
          message: `Verbindung erfolgreich · Modell „${customConfig.model.trim()}“ antwortet.`,
        };
      } catch (pingErr) {
        return {
          ok: false,
          models: [],
          usedProxy: shouldUseProxy,
          message:
            pingErr instanceof Error
              ? pingErr.message
              : 'Verbindung zum KI-Anbieter fehlgeschlagen.',
        };
      }
    }

    return {
      ok: false,
      models: [],
      usedProxy: shouldUseProxy,
      message: errMsg || 'Verbindung zum KI-Anbieter fehlgeschlagen.',
    };
  }
}

export async function requestAiPageGeneration(params: {
  prompt: string;
  devices: FhemDevice[];
  currentPage?: DashboardPage;
  providerMode: AiProviderMode;
  customConfig: CustomAiProviderConfig;
}): Promise<GeneratedPageResult> {
  const { prompt, devices, currentPage, providerMode, customConfig } = params;
  const systemPrompt = buildAiSystemPrompt(devices, currentPage, prompt);

  if (providerMode === 'builtin') {
    const res = await fetch('/api/ai/generate-page', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        systemPrompt,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        data?.error || `Server-Fehler (${res.status}) beim Aufruf der integrierten KI.`
      );
    }
    const parsed = extractJsonObject(String(data.text || ''));
    return normalizeAiPageResponse(parsed, devices);
  }

  // Custom OpenAI-compatible provider (BYOK)
  if (!customConfig.baseUrl.trim()) {
    throw new Error('Bitte gib eine API Basis-URL für deinen KI-Anbieter ein.');
  }
  if (!customConfig.model.trim()) {
    throw new Error('Bitte gib einen Modellnamen ein (z. B. gpt-4o-mini, deepseek-chat oder llama3.2).');
  }

  const endpoint = buildChatCompletionsUrl(customConfig.baseUrl);
  const modelName = customConfig.model.trim();
  const isReasoningModel = /^(o1|o3|o4|gpt-5|deepseek-reasoner)/i.test(modelName);

  const requestBody: Record<string, unknown> = {
    model: modelName,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt },
    ],
  };
  if (!isReasoningModel) {
    requestBody.temperature = 0.2;
  }

  const callViaProxy = async (): Promise<GeneratedPageResult> => {
    const res = await fetch('/api/ai/custom-proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint,
        apiKey: customConfig.apiKey.trim(),
        payload: requestBody,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Fehler vom KI-Anbieter (${res.status}).`);
    }
    const content = extractOpenAiContent(data);
    return normalizeAiPageResponse(extractJsonObject(content), devices);
  };

  const canProxy = isPublicHttpsUrl(endpoint);
  if (customConfig.useServerProxy && canProxy) {
    return callViaProxy();
  }

  // Direct browser fetch (for local Ollama / LAN LLMs or when proxy disabled)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (customConfig.apiKey.trim()) {
    headers['Authorization'] = `Bearer ${customConfig.apiKey.trim()}`;
  }

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(60000),
    });
  } catch {
    // Auto-fallback to hardened server proxy if a public HTTPS API failed due to browser CORS
    if (canProxy) {
      return callViaProxy();
    }
    throw new Error(
      'Verbindung zum lokalen KI-Endpunkt fehlgeschlagen. Prüfe URL, Port und ob CORS (z. B. OLLAMA_ORIGINS=*) freigegeben ist.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractUpstreamError(data, res.status));
  }

  const content = extractOpenAiContent(data);
  return normalizeAiPageResponse(extractJsonObject(content), devices);
}

function extractUpstreamError(data: unknown, status: number): string {
  const errField = (data as { error?: { message?: string } | string; message?: string })?.error;
  if (typeof errField === 'object' && errField?.message) return errField.message;
  if (typeof errField === 'string' && errField.trim()) return errField;
  if (typeof (data as { message?: string })?.message === 'string') {
    return (data as { message: string }).message;
  }
  if (status === 401 || status === 403) {
    return 'API-Key wurde vom KI-Anbieter abgelehnt (HTTP 401/403). Bitte Key prüfen.';
  }
  if (status === 404) {
    return 'API-Endpunkt oder Modell nicht gefunden (HTTP 404). Bitte Basis-URL und Modell prüfen.';
  }
  return `KI-Anbieter meldete HTTP ${status}.`;
}

function extractOpenAiContent(data: unknown): string {
  const obj = data as {
    choices?: Array<{
      message?: {
        content?: string | Array<{ type?: string; text?: string }>;
      };
      text?: string;
    }>;
    message?: { content?: string };
    text?: string;
  };

  const rawContent =
    obj?.choices?.[0]?.message?.content ??
    obj?.choices?.[0]?.text ??
    obj?.message?.content ??
    obj?.text;

  if (typeof rawContent === 'string' && rawContent.trim()) {
    return rawContent;
  }

  if (Array.isArray(rawContent)) {
    const joined = rawContent
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('\n')
      .trim();
    if (joined) return joined;
  }

  throw new Error('Die Antwort des KI-Anbieters enthielt keinen Textinhalt.');
}
