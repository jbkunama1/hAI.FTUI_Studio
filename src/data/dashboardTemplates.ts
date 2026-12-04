import {
  DashboardPage,
  DashboardStyleId,
  DashboardWidget,
  FhemDevice,
  FhemDeviceCategory,
} from '../types/ftui';
import { DEFAULT_PAGES } from './defaultDashboard';
import { BACKGROUND_GALLERY_IMAGES } from './pageBackgrounds';

export interface DashboardTemplateDefinition {
  id: DashboardStyleId;
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  recommendedTheme: 'dark' | 'light';
  gridSummary: string;
  highlights: string[];
  isDefault?: boolean;
  isScreenshotInspired?: boolean;
}

export interface DashboardStyleVisualConfig {
  id: DashboardStyleId;
  gapPx: number;
  tileRadiusPx: number;
  ftuiTileShape: 'round' | 'square';
  canvasBgClass: string;
  tileRadiusClass: string;
  tileSurfaceClass: string;
  tileSurfaceWithImageClass: string;
  tileBorderClass: string;
  tileBorderWithImageClass: string;
  slotClass: string;
  exportRootCss: (theme: 'dark' | 'light') => string;
  exportExtraCss: (theme: 'dark' | 'light') => string;
}

export const DASHBOARD_TEMPLATES: DashboardTemplateDefinition[] = [
  {
    id: 'lovelace',
    name: 'Home Assistant Modern',
    shortLabel: 'Modern (Standard)',
    tagline: 'Ausgewogene Kacheln im modernen Smart-Home-Stil',
    description:
      'Das aktuelle Standard-Design mit 6-Spalten-Raster, weichen Abrundungen, dezentem Punktraster und klarer Hierarchie für Alltag, Klima und Energie.',
    recommendedTheme: 'dark',
    gridSummary: '6 Spalten · 2 Seiten',
    highlights: ['Standard beim Start', 'Ausgewogene Kachel-Karten', 'Hell & Dunkel optimiert'],
    isDefault: true,
  },
  {
    id: 'ftui-classic-wallboard',
    name: 'FTUI3 Classic Wallboard',
    shortLabel: 'FTUI3 Wallboard',
    tagline: 'Schwarzes Wandtablet mit farbigen Messwerten & Nav-Buttons',
    description:
      'Direkt an deiner FTUI-Umsetzung orientiert: tiefschwarze Matrix, flache anthrazitfarbene Rechteck-Kacheln, abgerundete dunkle Überschriften-Boxen, farbcodierte Großwerte und farbige START/LICHT/HEIZUNG-Buttons.',
    recommendedTheme: 'dark',
    gridSummary: '8 Spalten · 3 Seiten',
    highlights: ['Dein FTUI-Stil als Vorlage', 'Farbige Messwert-Spalten', 'START · LICHT · HEIZUNG Nav'],
    isScreenshotInspired: true,
  },
  {
    id: 'glass-architect',
    name: 'Glassmorphism Smart Wall',
    shortLabel: 'Glassmorphism',
    tagline: 'Transluzente Milchglas-Kacheln über Vollbild-Architekturfoto',
    description:
      'Großzügiges 4-Spalten-Wandpanel mit weichem Blur-Effekt, feinen Lichtkanten und atmosphärischem Hintergrundbild für Wohnbereich und Flur.',
    recommendedTheme: 'dark',
    gridSummary: '4 Spalten · 2 Seiten',
    highlights: ['Milchglas-Effekt (Blur)', 'Vollbild-Galeriefoto', 'Große Fokus-Kacheln'],
  },
  {
    id: 'industrial-cockpit',
    name: 'Technisches Leitstand-Cockpit',
    shortLabel: 'Leitstand',
    tagline: 'Kompaktes 8-Spalten-Telemetrie-Board für PV, Energie & Sensoren',
    description:
      'Technisches Engineering-Layout im dunklen Blueprint-Raster mit scharfen 6px-Kanten, Monospace-Zahlen, 24h-Verlaufsdiagrammen und maximaler Informationsdichte.',
    recommendedTheme: 'dark',
    gridSummary: '8 Spalten · 2 Seiten',
    highlights: ['8-Spalten High-Density', 'Blueprint-Raster & Charts', 'Präzise Monospace-Werte'],
  },
  {
    id: 'nordic-minimal',
    name: 'Nordic Minimal Light',
    shortLabel: 'Nordic Light',
    tagline: 'Ruhiges helles Tageslicht-Design im skandinavischen Stil',
    description:
      'Reduziertes, tageslichttaugliches Wandtablet-Layout auf warmem Off-White mit klaren 20px-Karten, viel Weißraum und schnellem Zugriff auf Licht, Wetter und Räume.',
    recommendedTheme: 'light',
    gridSummary: '4 Spalten · 2 Seiten',
    highlights: ['Tageslicht-optimiert', 'Warmes Off-White & Weiß', 'Ruhige 4-Spalten-Struktur'],
  },
];

export function getTemplateDefinition(styleId?: DashboardStyleId): DashboardTemplateDefinition {
  return (
    DASHBOARD_TEMPLATES.find((t) => t.id === styleId) || DASHBOARD_TEMPLATES[0]
  );
}

export function getDashboardStyleConfig(styleId?: DashboardStyleId): DashboardStyleVisualConfig {
  switch (styleId) {
    case 'ftui-classic-wallboard':
      return {
        id: 'ftui-classic-wallboard',
        gapPx: 10,
        tileRadiusPx: 3,
        ftuiTileShape: 'square',
        canvasBgClass: 'bg-black text-white',
        tileRadiusClass: 'rounded-[3px]',
        tileSurfaceClass: 'bg-[#212121] text-white',
        tileSurfaceWithImageClass: 'bg-[#212121]/92 text-white backdrop-blur-xs',
        tileBorderClass: 'border-[#2b2b2b] hover:border-[#3d3d3d]',
        tileBorderWithImageClass: 'border-[#333333] hover:border-[#4a4a4a]',
        slotClass: 'rounded-[3px] border border-dashed border-neutral-800 bg-neutral-950/60',
        exportRootCss: () => `      --grid-tile-radius: 3px;
      --grid-gap: 10px;
      --view-background-color: #000000;
      --grid-tile-background-color: #212121;
      --grid-header-background-color: #333333;`,
        exportExtraCss: () => `    body {
      background-color: #000000;
      color: #f3f4f6;
    }
    ftui-grid-tile {
      background: #212121;
      border-radius: 3px;
      border: 1px solid #2b2b2b;
      box-shadow: none;
    }
    ftui-grid-tile header {
      background: #333333;
      color: #f3f4f6;
      border-radius: 14px;
      margin: 10px 12px 6px;
      padding: 6px 12px;
      text-align: center;
      font-weight: 500;
    }
    nav.ftui-nav {
      background: #141414;
      border-bottom: 2px solid #000000;
    }
    nav.ftui-nav ftui-tab {
      border-radius: 2px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }`,
      };

    case 'glass-architect':
      return {
        id: 'glass-architect',
        gapPx: 18,
        tileRadiusPx: 24,
        ftuiTileShape: 'round',
        canvasBgClass: 'bg-slate-950',
        tileRadiusClass: 'rounded-3xl',
        tileSurfaceClass:
          'bg-white/72 dark:bg-slate-900/52 backdrop-blur-xl shadow-lg',
        tileSurfaceWithImageClass:
          'bg-white/65 dark:bg-slate-950/48 backdrop-blur-xl shadow-lg',
        tileBorderClass:
          'border-white/60 dark:border-white/15 hover:border-white/85 dark:hover:border-white/28',
        tileBorderWithImageClass:
          'border-white/50 dark:border-white/18 hover:border-white/80 dark:hover:border-white/30',
        slotClass:
          'rounded-3xl border border-dashed border-white/25 bg-white/10 dark:bg-black/20',
        exportRootCss: () => `      --grid-tile-radius: 24px;
      --grid-gap: 18px;`,
        exportExtraCss: (theme) => `    ftui-grid-tile {
      background: ${theme === 'dark' ? 'rgba(15, 23, 42, 0.52)' : 'rgba(255, 255, 255, 0.68)'};
      border: 1px solid ${theme === 'dark' ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.55)'};
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border-radius: 24px;
      box-shadow: 0 12px 32px rgba(2, 6, 23, 0.22);
    }`,
      };

    case 'industrial-cockpit':
      return {
        id: 'industrial-cockpit',
        gapPx: 10,
        tileRadiusPx: 6,
        ftuiTileShape: 'square',
        canvasBgClass: 'bg-[#ECEFF4] dark:bg-[#080C12]',
        tileRadiusClass: 'rounded-md',
        tileSurfaceClass: 'bg-white dark:bg-[#0E1520]',
        tileSurfaceWithImageClass: 'bg-white/90 dark:bg-[#0E1520]/88 backdrop-blur-md',
        tileBorderClass:
          'border-slate-300/90 dark:border-cyan-500/22 hover:border-sky-500/60 dark:hover:border-cyan-400/50',
        tileBorderWithImageClass:
          'border-slate-300/80 dark:border-cyan-500/28 hover:border-sky-500/60 dark:hover:border-cyan-400/55',
        slotClass:
          'rounded-md border border-dashed border-slate-300 dark:border-cyan-500/20 bg-slate-200/40 dark:bg-cyan-950/15',
        exportRootCss: () => `      --grid-tile-radius: 6px;
      --grid-gap: 10px;`,
        exportExtraCss: (theme) => `    body {
      background-color: ${theme === 'dark' ? '#080c12' : '#eceff4'};
      font-family: "JetBrains Mono", "Inter", monospace;
    }
    ftui-grid-tile {
      background: ${theme === 'dark' ? '#0e1520' : '#ffffff'};
      border: 1px solid ${theme === 'dark' ? 'rgba(6, 182, 212, 0.25)' : '#cbd5e1'};
      border-radius: 6px;
    }
    ftui-grid-tile header {
      text-transform: uppercase;
      font-size: 0.72rem;
      letter-spacing: 0.08em;
      border-bottom: 1px solid ${theme === 'dark' ? 'rgba(6, 182, 212, 0.16)' : '#e2e8f0'};
      padding: 6px 10px;
    }`,
      };

    case 'nordic-minimal':
      return {
        id: 'nordic-minimal',
        gapPx: 18,
        tileRadiusPx: 20,
        ftuiTileShape: 'round',
        canvasBgClass: 'bg-[#F3F2EE] dark:bg-[#15181F]',
        tileRadiusClass: 'rounded-[20px]',
        tileSurfaceClass: 'bg-white dark:bg-[#1D212A]',
        tileSurfaceWithImageClass: 'bg-white/90 dark:bg-[#1D212A]/88 backdrop-blur-md',
        tileBorderClass:
          'border-stone-200/90 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700',
        tileBorderWithImageClass:
          'border-stone-200/80 dark:border-stone-700/70 hover:border-stone-300',
        slotClass:
          'rounded-[20px] border border-dashed border-stone-300/80 dark:border-stone-800 bg-stone-200/30 dark:bg-stone-900/25',
        exportRootCss: () => `      --grid-tile-radius: 20px;
      --grid-gap: 18px;`,
        exportExtraCss: (theme) => `    body {
      background-color: ${theme === 'dark' ? '#15181f' : '#f3f2ee'};
    }
    ftui-grid-tile {
      background: ${theme === 'dark' ? '#1d212a' : '#ffffff'};
      border: 1px solid ${theme === 'dark' ? '#292e3a' : '#e7e5e4'};
      border-radius: 20px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }`,
      };

    case 'lovelace':
    default:
      return {
        id: 'lovelace',
        gapPx: 14,
        tileRadiusPx: 16,
        ftuiTileShape: 'round',
        canvasBgClass: '',
        tileRadiusClass: 'rounded-2xl',
        tileSurfaceClass: 'bg-white dark:bg-[#151B28]',
        tileSurfaceWithImageClass: 'bg-white/86 dark:bg-[#131926]/82 backdrop-blur-md',
        tileBorderClass:
          'border-slate-200/90 dark:border-slate-800/90 shadow-xs hover:border-slate-300 dark:hover:border-slate-700',
        tileBorderWithImageClass:
          'border-white/50 dark:border-white/12 shadow-sm hover:border-white/80 dark:hover:border-white/25',
        slotClass:
          'rounded-2xl border border-dashed border-slate-200/90 dark:border-slate-800/75 bg-slate-100/40 dark:bg-slate-900/25',
        exportRootCss: () => `      --grid-tile-radius: 16px;
      --grid-gap: 14px;`,
        exportExtraCss: () => '',
      };
  }
}

/* -------------------------------------------------------------------------- */
/* SMART DEVICE PICKERS FOR TEMPLATE LAYOUT GENERATORS                        */
/* -------------------------------------------------------------------------- */

function byCategory(devices: FhemDevice[], cat: FhemDeviceCategory): FhemDevice[] {
  return devices.filter((d) => d.category === cat);
}

function pick(list: FhemDevice[], idx: number, fallback?: FhemDevice): FhemDevice | undefined {
  return list[idx] || list[0] || fallback;
}

function getTempReading(d?: FhemDevice): string {
  if (!d) return 'temperature';
  if ('temp_c' in d.readings) return 'temp_c';
  if ('measured-temp' in d.readings) return 'measured-temp';
  if ('temperature' in d.readings) return 'temperature';
  return Object.keys(d.readings)[0] || 'temperature';
}

function getPowerReading(d?: FhemDevice): string {
  if (!d) return 'power';
  if ('power' in d.readings) return 'power';
  if ('consumption' in d.readings) return 'consumption';
  return Object.keys(d.readings)[0] || 'power';
}

function getEnergyReading(d?: FhemDevice): string | undefined {
  if (!d) return 'energy_today';
  if ('energy_today' in d.readings) return 'energy_today';
  if ('energy' in d.readings) return 'energy';
  if ('total' in d.readings) return 'total';
  return undefined;
}

function wid(prefix: string, idx: number): string {
  return `tpl_${prefix}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
}

/* -------------------------------------------------------------------------- */
/* 2. FTUI3 CLASSIC WALLBOARD LAYOUT (Inspired by user's screenshot)          */
/* -------------------------------------------------------------------------- */
function buildClassicWallboardPages(devices: FhemDevice[]): DashboardPage[] {
  const weatherList = byCategory(devices, 'weather');
  const weatherDev =
    weatherList.find((d) => 'temp_c' in d.readings || 'pressure' in d.readings) ||
    weatherList[0];
  const lights = byCategory(devices, 'light');
  const climates = byCategory(devices, 'climate');
  const sensors = byCategory(devices, 'sensor');
  const energies = byCategory(devices, 'energy');
  const contacts = byCategory(devices, 'contact');
  const shutters = byCategory(devices, 'shutter');
  const scenes = byCategory(devices, 'scene');

  const energyMain =
    energies.find((d) => 'energy_today' in d.readings) || energies[0];
  const solarDev =
    energies.find((d) => d.name.toLowerCase().includes('solar') || d.name.toLowerCase().includes('pv')) ||
    energies[1] ||
    energyMain;
  const indoorSensor =
    sensors.find((d) => 'temperature' in d.readings && 'humidity' in d.readings) ||
    climates[0] ||
    sensors[0];
  const secondClimate = climates[1] || climates[0] || indoorSensor;
  const thirdClimate = climates[2] || climates[0] || indoorSensor;

  const startWidgets: DashboardWidget[] = [
    // Left vertical Weather + Thermometer bar (col 1..2, row 1..3) — mirrors screenshot left column
    {
      id: wid('wb', 1),
      type: 'weather',
      title: weatherDev?.alias || 'Wetter aussen',
      subtitle: 'Aussenthermometer',
      deviceName: weatherDev?.name || 'Wetter_Lokal',
      reading: getTempReading(weatherDev),
      secondaryReading: 'humidity',
      unit: '°',
      icon: 'cloud',
      accent: 'sky',
      col: 1,
      row: 1,
      colSpan: 2,
      rowSpan: 3,
    },
    // Top center Date/Clock + START / LICHT / HEIZUNG Nav Bar (col 3..6, row 1)
    {
      id: wid('wb', 2),
      type: 'clock',
      title: 'FTUI Wallboard',
      subtitle: 'START · LICHT · HEIZUNG',
      deviceName: '',
      reading: 'state',
      icon: 'clock',
      accent: 'sky',
      col: 3,
      row: 1,
      colSpan: 4,
      rowSpan: 1,
    },
    // Top right: FühlTemp (col 7, row 1)
    {
      id: wid('wb', 3),
      type: 'sensor',
      title: 'FühlTemp',
      subtitle: 'Gefühlt',
      deviceName: weatherDev?.name || 'Wetter_Lokal',
      reading:
        weatherDev && 'feelsLike' in weatherDev.readings
          ? 'feelsLike'
          : getTempReading(weatherDev),
      unit: '°',
      icon: 'thermometer',
      accent: 'slate', // renders bright yellow in classic wallboard
      col: 7,
      row: 1,
      colSpan: 1,
      rowSpan: 1,
    },
    // Top far right: Fenster/Status (col 8, row 1)
    {
      id: wid('wb', 4),
      type: 'contact',
      title: contacts[0]?.alias || 'Haustür',
      subtitle: 'Status',
      deviceName: contacts[0]?.name || 'Flur_Haustuer',
      reading: 'state',
      icon: 'door',
      accent: 'amber',
      col: 8,
      row: 1,
      colSpan: 1,
      rowSpan: 1,
    },
    // Bottom Row 2..3 — Column 3: Temperatur aussen + Feuchtigkeit aussen (orange + blue)
    {
      id: wid('wb', 5),
      type: 'sensor',
      title: 'Temperatur aussen',
      subtitle: 'Feuchtigkeit aussen',
      deviceName: weatherDev?.name || 'Wetter_Lokal',
      reading: getTempReading(weatherDev),
      secondaryReading: 'humidity',
      unit: '°',
      icon: 'thermometer',
      accent: 'amber',
      col: 3,
      row: 2,
      colSpan: 1,
      rowSpan: 2,
    },
    // Column 4: Luftdruck aktuell + Wind Geschw. (green + yellow)
    {
      id: wid('wb', 6),
      type: 'sensor',
      title: 'Luftdruck aktuell',
      subtitle: 'Wind Geschw.',
      deviceName: weatherDev?.name || 'Wetter_Lokal',
      reading: weatherDev && 'pressure' in weatherDev.readings ? 'pressure' : 'humidity',
      secondaryReading:
        weatherDev && 'wind_speed' in weatherDev.readings
          ? 'wind_speed'
          : weatherDev && 'wind' in weatherDev.readings
          ? 'wind'
          : undefined,
      unit: weatherDev && 'pressure' in weatherDev.readings ? 'hPa' : '%',
      icon: 'activity',
      accent: 'emerald',
      col: 4,
      row: 2,
      colSpan: 1,
      rowSpan: 2,
    },
    // Column 5: Stromzähler heute + Leistung (crimson + amber)
    {
      id: wid('wb', 7),
      type: 'energy',
      title: 'Stromzähler heute',
      subtitle: energyMain?.alias || 'Verbrauch',
      deviceName: energyMain?.name || 'Strom_Gesamt',
      reading: getPowerReading(energyMain),
      secondaryReading: getEnergyReading(energyMain),
      unit: 'W',
      icon: 'zap',
      accent: 'rose',
      col: 5,
      row: 2,
      colSpan: 1,
      rowSpan: 2,
    },
    // Column 6: Temperatur innen + Feuchtigkeit innen (orange + blue)
    {
      id: wid('wb', 8),
      type: 'sensor',
      title: 'Temperatur innen',
      subtitle: 'Feuchtigkeit innen',
      deviceName: indoorSensor?.name || 'WZ_Thermostat',
      reading: getTempReading(indoorSensor),
      secondaryReading:
        indoorSensor && 'humidity' in indoorSensor.readings ? 'humidity' : undefined,
      unit: '°',
      icon: 'thermometer',
      accent: 'amber',
      col: 6,
      row: 2,
      colSpan: 1,
      rowSpan: 2,
    },
    // Column 7..8: Large Room Display (e.g. Keller / Wohnzimmer / Solar — giant yellow number like right side of screenshot!)
    {
      id: wid('wb', 9),
      type: 'sensor',
      title: secondClimate?.alias || 'Wohnbereich',
      subtitle:
        solarDev && solarDev.name !== energyMain?.name
          ? `${solarDev.alias} aktiv`
          : 'Raumtemperatur',
      deviceName: secondClimate?.name || 'SZ_Thermostat',
      reading: getTempReading(secondClimate),
      unit: '°',
      icon: 'thermometer',
      accent: 'slate', // big yellow hero numeral in wallboard
      col: 7,
      row: 2,
      colSpan: 2,
      rowSpan: 2,
    },
  ];

  // Page 2: LICHT
  const lightWidgets: DashboardWidget[] = [
    {
      id: wid('wbl', 1),
      type: 'clock',
      title: 'Beleuchtung',
      subtitle: 'Lichtsteuerung',
      deviceName: '',
      reading: 'state',
      icon: 'clock',
      accent: 'sky',
      col: 1,
      row: 1,
      colSpan: 4,
      rowSpan: 1,
    },
    ...(scenes.slice(0, 2).map((sc, idx) => ({
      id: wid('wbl_sc', idx),
      type: 'scene' as const,
      title: sc.alias,
      subtitle: sc.room,
      deviceName: sc.name,
      reading: 'state',
      sceneCommand: sc.setList[0] || 'on',
      icon: (idx === 0 ? 'moon' : 'power') as DashboardWidget['icon'],
      accent: (idx === 0 ? 'indigo' : 'rose') as DashboardWidget['accent'],
      col: 5 + idx * 2,
      row: 1,
      colSpan: 2,
      rowSpan: 1,
    }))),
    ...lights.slice(0, 6).map((dev, idx) => {
      const col = (idx % 4) * 2 + 1;
      const row = Math.floor(idx / 4) + 2;
      return {
        id: wid('wbl_d', idx),
        type: 'light' as const,
        title: dev.alias,
        subtitle: dev.room,
        deviceName: dev.name,
        reading: 'state',
        secondaryReading: 'pct' in dev.readings ? 'pct' : undefined,
        setCommand: 'toggle',
        min: 0,
        max: 100,
        step: 5,
        icon: 'lightbulb' as const,
        accent: 'amber' as const,
        col,
        row,
        colSpan: 2,
        rowSpan: 1,
      };
    }),
  ];

  // Page 3: HEIZUNG
  const heatingWidgets: DashboardWidget[] = [
    {
      id: wid('wbh', 1),
      type: 'clock',
      title: 'Heizung & Klima',
      subtitle: 'Raumregelung',
      deviceName: '',
      reading: 'state',
      icon: 'clock',
      accent: 'rose',
      col: 1,
      row: 1,
      colSpan: 4,
      rowSpan: 1,
    },
    ...contacts.slice(0, 2).map((c, idx) => ({
      id: wid('wbh_c', idx),
      type: 'contact' as const,
      title: c.alias,
      subtitle: c.room,
      deviceName: c.name,
      reading: 'state',
      icon: 'door' as const,
      accent: 'emerald' as const,
      col: 5 + idx * 2,
      row: 1,
      colSpan: 2,
      rowSpan: 1,
    })),
    ...(climates.length > 0 ? climates : [thirdClimate].filter(Boolean) as FhemDevice[])
      .slice(0, 4)
      .map((dev, idx) => ({
        id: wid('wbh_t', idx),
        type: 'thermostat' as const,
        title: dev.alias,
        subtitle: dev.room,
        deviceName: dev.name,
        reading: getTempReading(dev),
        secondaryReading: 'desired-temp' in dev.readings ? 'desired-temp' : 'desiredTemperature',
        unit: '°C',
        min: 14,
        max: 28,
        step: 0.5,
        icon: 'thermometer' as const,
        accent: 'rose' as const,
        col: (idx % 4) * 2 + 1,
        row: Math.floor(idx / 4) * 2 + 2,
        colSpan: 2,
        rowSpan: 2,
      })),
    ...(shutters[0]
      ? [
          {
            id: wid('wbh_sh', 1),
            type: 'shutter' as const,
            title: shutters[0].alias,
            subtitle: shutters[0].room,
            deviceName: shutters[0].name,
            reading: 'pct',
            unit: '%',
            min: 0,
            max: 100,
            step: 5,
            icon: 'blinds' as const,
            accent: 'sky' as const,
            col: 1,
            row: 4,
            colSpan: 4,
            rowSpan: 1,
          },
        ]
      : []),
  ];

  return [
    {
      id: 'page_wallboard_start',
      name: 'START',
      icon: 'home',
      columns: 8,
      rowHeight: 150,
      background: { type: 'none' },
      widgets: startWidgets,
    },
    {
      id: 'page_wallboard_licht',
      name: 'LICHT',
      icon: 'lightbulb',
      columns: 8,
      rowHeight: 140,
      background: { type: 'none' },
      widgets: lightWidgets,
    },
    {
      id: 'page_wallboard_heizung',
      name: 'HEIZUNG',
      icon: 'flame',
      columns: 8,
      rowHeight: 140,
      background: { type: 'none' },
      widgets: heatingWidgets,
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* 3. GLASSMORPHISM SMART WALL LAYOUT                                         */
/* -------------------------------------------------------------------------- */
function buildGlassArchitectPages(devices: FhemDevice[]): DashboardPage[] {
  const weatherDev = byCategory(devices, 'weather')[0];
  const lights = byCategory(devices, 'light');
  const climates = byCategory(devices, 'climate');
  const media = byCategory(devices, 'media')[0];
  const scenes = byCategory(devices, 'scene');
  const energies = byCategory(devices, 'energy');
  const shutters = byCategory(devices, 'shutter');
  const sensors = byCategory(devices, 'sensor');

  const alpineBg =
    BACKGROUND_GALLERY_IMAGES.find((img) => img.id === 'alpine-twilight')?.url ||
    BACKGROUND_GALLERY_IMAGES[0]?.url;
  const archBg =
    BACKGROUND_GALLERY_IMAGES.find((img) => img.id === 'dark-slate-arch')?.url ||
    BACKGROUND_GALLERY_IMAGES[0]?.url;

  const mainWidgets: DashboardWidget[] = [
    {
      id: wid('gl', 1),
      type: 'clock',
      title: 'Zuhause',
      subtitle: 'Smart Wall',
      deviceName: '',
      reading: 'state',
      icon: 'clock',
      accent: 'sky',
      col: 1,
      row: 1,
      colSpan: 2,
      rowSpan: 1,
    },
    {
      id: wid('gl', 2),
      type: 'weather-display',
      title: weatherDev?.alias || 'Wetter',
      subtitle: weatherDev?.fhemType || 'OpenWeatherMap',
      deviceName: weatherDev?.name || 'Wetter_Lokal',
      reading: getTempReading(weatherDev),
      secondaryReading: 'humidity',
      unit: '°C',
      icon: 'cloud',
      accent: 'sky',
      col: 3,
      row: 1,
      colSpan: 2,
      rowSpan: 2,
      weatherConfig: {
        modulePreset: 'auto',
        showForecast: true,
        showMetrics: true,
        forecastDays: 3,
        iconSet: 'kleinklima',
      },
    },
    ...(pick(lights, 0)
      ? [
          {
            id: wid('gl', 3),
            type: 'light' as const,
            title: pick(lights, 0)!.alias,
            subtitle: pick(lights, 0)!.room,
            deviceName: pick(lights, 0)!.name,
            reading: 'state',
            secondaryReading: 'pct' in pick(lights, 0)!.readings ? 'pct' : undefined,
            setCommand: 'toggle',
            min: 0,
            max: 100,
            step: 5,
            icon: 'lightbulb' as const,
            accent: 'amber' as const,
            col: 1,
            row: 2,
            colSpan: 2,
            rowSpan: 1,
          },
        ]
      : []),
    ...(pick(climates, 0)
      ? [
          {
            id: wid('gl', 4),
            type: 'thermostat' as const,
            title: pick(climates, 0)!.alias,
            subtitle: pick(climates, 0)!.room,
            deviceName: pick(climates, 0)!.name,
            reading: getTempReading(pick(climates, 0)),
            secondaryReading: 'desired-temp',
            unit: '°C',
            min: 14,
            max: 28,
            step: 0.5,
            icon: 'thermometer' as const,
            accent: 'rose' as const,
            col: 1,
            row: 3,
            colSpan: 2,
            rowSpan: 2,
          },
        ]
      : []),
    ...(media
      ? [
          {
            id: wid('gl', 5),
            type: 'media' as const,
            title: media.alias,
            subtitle: media.room,
            deviceName: media.name,
            reading: 'state',
            secondaryReading: 'Volume',
            icon: 'music' as const,
            accent: 'indigo' as const,
            col: 3,
            row: 3,
            colSpan: 2,
            rowSpan: 1,
          },
        ]
      : []),
    ...scenes.slice(0, 2).map((sc, idx) => ({
      id: wid('gl_sc', idx),
      type: 'scene' as const,
      title: sc.alias,
      subtitle: 'Szene',
      deviceName: sc.name,
      reading: 'state',
      sceneCommand: sc.setList[0] || 'on',
      icon: (idx === 0 ? 'moon' : 'power') as DashboardWidget['icon'],
      accent: (idx === 0 ? 'indigo' : 'rose') as DashboardWidget['accent'],
      col: 3 + idx,
      row: 4,
      colSpan: 1,
      rowSpan: 1,
    })),
  ];

  const energyWidgets: DashboardWidget[] = [
    ...energies.slice(0, 2).map((dev, idx) => ({
      id: wid('gle', idx),
      type: 'energy' as const,
      title: dev.alias,
      subtitle: dev.room,
      deviceName: dev.name,
      reading: getPowerReading(dev),
      secondaryReading: getEnergyReading(dev),
      setCommand: dev.setList.includes('toggle') ? 'toggle' : undefined,
      unit: 'W',
      icon: 'zap' as const,
      accent: (idx === 0 ? 'emerald' : 'amber') as DashboardWidget['accent'],
      col: idx * 2 + 1,
      row: 1,
      colSpan: 2,
      rowSpan: 1,
    })),
    ...(energies[0] || sensors[0]
      ? [
          {
            id: wid('gle_ch', 1),
            type: 'chart' as const,
            title: `${(energies[0] || sensors[0]).alias} (24h)`,
            deviceName: (energies[0] || sensors[0]).name,
            reading: energies[0] ? getPowerReading(energies[0]) : getTempReading(sensors[0]),
            unit: energies[0] ? 'W' : '°C',
            icon: 'activity' as const,
            accent: 'emerald' as const,
            col: 1,
            row: 2,
            colSpan: 4,
            rowSpan: 2,
          },
        ]
      : []),
    ...shutters.slice(0, 2).map((sh, idx) => ({
      id: wid('gle_sh', idx),
      type: 'shutter' as const,
      title: sh.alias,
      subtitle: sh.room,
      deviceName: sh.name,
      reading: 'pct',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      icon: 'blinds' as const,
      accent: 'sky' as const,
      col: idx * 2 + 1,
      row: 4,
      colSpan: 2,
      rowSpan: 1,
    })),
  ];

  return [
    {
      id: 'page_glass_wall',
      name: 'Wohnwand',
      icon: 'home',
      columns: 4,
      rowHeight: 152,
      background: {
        type: 'image',
        imageUrl: alpineBg,
        overlayOpacity: 36,
        blur: 2,
      },
      widgets: mainWidgets,
    },
    {
      id: 'page_glass_energy',
      name: 'Energie & Klima',
      icon: 'zap',
      columns: 4,
      rowHeight: 152,
      background: {
        type: 'image',
        imageUrl: archBg,
        overlayOpacity: 44,
        blur: 2,
      },
      widgets: energyWidgets,
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* 4. INDUSTRIAL COCKPIT LAYOUT (8-Column Technical SCADA)                    */
/* -------------------------------------------------------------------------- */
function buildIndustrialCockpitPages(devices: FhemDevice[]): DashboardPage[] {
  const weatherDev = byCategory(devices, 'weather')[0];
  const energies = byCategory(devices, 'energy');
  const sensors = byCategory(devices, 'sensor');
  const contacts = byCategory(devices, 'contact');
  const climates = byCategory(devices, 'climate');
  const lights = byCategory(devices, 'light');
  const shutters = byCategory(devices, 'shutter');
  const media = byCategory(devices, 'media')[0];
  const scenes = byCategory(devices, 'scene');

  const cockpitWidgets: DashboardWidget[] = [
    {
      id: wid('ic', 1),
      type: 'clock',
      title: 'SYSTEMZEIT',
      subtitle: 'FHEM LEITSTAND',
      deviceName: '',
      reading: 'state',
      icon: 'clock',
      accent: 'sky',
      col: 1,
      row: 1,
      colSpan: 2,
      rowSpan: 1,
    },
    ...energies.slice(0, 2).map((dev, idx) => ({
      id: wid('ic_e', idx),
      type: 'energy' as const,
      title: dev.alias,
      subtitle: dev.fhemType,
      deviceName: dev.name,
      reading: getPowerReading(dev),
      secondaryReading: getEnergyReading(dev),
      setCommand: dev.setList.includes('toggle') ? 'toggle' : undefined,
      unit: 'W',
      icon: 'zap' as const,
      accent: (idx === 0 ? 'emerald' : 'amber') as DashboardWidget['accent'],
      col: 3 + idx * 2,
      row: 1,
      colSpan: 2,
      rowSpan: 1,
    })),
    ...contacts.slice(0, 2).map((c, idx) => ({
      id: wid('ic_c', idx),
      type: 'contact' as const,
      title: c.alias,
      subtitle: c.room,
      deviceName: c.name,
      reading: 'state',
      icon: 'shield' as const,
      accent: 'emerald' as const,
      col: 7 + idx,
      row: 1,
      colSpan: 1,
      rowSpan: 1,
    })),
    // Row 2..3: 24h Energy Chart (col 1..4) + Weather Display (col 5..8)
    ...(energies[0]
      ? [
          {
            id: wid('ic_ch1', 1),
            type: 'chart' as const,
            title: `${energies[0].alias} · Lastgang 24h`,
            deviceName: energies[0].name,
            reading: getPowerReading(energies[0]),
            unit: 'W',
            icon: 'activity' as const,
            accent: 'emerald' as const,
            col: 1,
            row: 2,
            colSpan: 4,
            rowSpan: 2,
          },
        ]
      : []),
    {
      id: wid('ic_w', 1),
      type: 'weather-display',
      title: weatherDev?.alias || 'Wetterstation',
      subtitle: weatherDev?.fhemType || 'Weather',
      deviceName: weatherDev?.name || 'Wetter_Lokal',
      reading: getTempReading(weatherDev),
      secondaryReading: 'humidity',
      unit: '°C',
      icon: 'cloud',
      accent: 'sky',
      col: 5,
      row: 2,
      colSpan: 4,
      rowSpan: 2,
      weatherConfig: {
        modulePreset: 'auto',
        showForecast: true,
        showMetrics: true,
        forecastDays: 4,
        iconSet: 'kleinklima',
      },
    },
    // Row 4: Sensors & 2nd chart / Shutters
    ...(climates[0]
      ? [
          {
            id: wid('ic_ch2', 1),
            type: 'chart' as const,
            title: `${climates[0].alias} · Temperaturverlauf`,
            deviceName: climates[0].name,
            reading: getTempReading(climates[0]),
            unit: '°C',
            icon: 'thermometer' as const,
            accent: 'amber' as const,
            col: 1,
            row: 4,
            colSpan: 4,
            rowSpan: 2,
          },
        ]
      : []),
    ...sensors.slice(0, 2).map((s, idx) => ({
      id: wid('ic_s', idx),
      type: 'sensor' as const,
      title: s.alias,
      subtitle: s.room,
      deviceName: s.name,
      reading: getTempReading(s),
      secondaryReading: 'humidity' in s.readings ? 'humidity' : undefined,
      unit: 'temperature' in s.readings ? '°C' : 'ppm',
      icon: 'activity' as const,
      accent: 'sky' as const,
      col: 5 + idx * 2,
      row: 4,
      colSpan: 2,
      rowSpan: 1,
    })),
    ...(shutters[0]
      ? [
          {
            id: wid('ic_sh', 1),
            type: 'shutter' as const,
            title: shutters[0].alias,
            subtitle: shutters[0].room,
            deviceName: shutters[0].name,
            reading: 'pct',
            unit: '%',
            min: 0,
            max: 100,
            step: 5,
            icon: 'blinds' as const,
            accent: 'sky' as const,
            col: 5,
            row: 5,
            colSpan: 4,
            rowSpan: 1,
          },
        ]
      : []),
  ];

  const actorWidgets: DashboardWidget[] = [
    ...lights.slice(0, 4).map((l, idx) => ({
      id: wid('ica_l', idx),
      type: 'light' as const,
      title: l.alias,
      subtitle: l.room,
      deviceName: l.name,
      reading: 'state',
      secondaryReading: 'pct' in l.readings ? 'pct' : undefined,
      setCommand: 'toggle',
      min: 0,
      max: 100,
      step: 5,
      icon: 'lightbulb' as const,
      accent: 'amber' as const,
      col: (idx % 4) * 2 + 1,
      row: 1,
      colSpan: 2,
      rowSpan: 1,
    })),
    ...climates.slice(0, 2).map((t, idx) => ({
      id: wid('ica_t', idx),
      type: 'thermostat' as const,
      title: t.alias,
      subtitle: t.room,
      deviceName: t.name,
      reading: getTempReading(t),
      secondaryReading: 'desired-temp',
      unit: '°C',
      min: 14,
      max: 28,
      step: 0.5,
      icon: 'thermometer' as const,
      accent: 'rose' as const,
      col: idx * 2 + 1,
      row: 2,
      colSpan: 2,
      rowSpan: 2,
    })),
    ...(media
      ? [
          {
            id: wid('ica_m', 1),
            type: 'media' as const,
            title: media.alias,
            subtitle: media.room,
            deviceName: media.name,
            reading: 'state',
            secondaryReading: 'Volume',
            icon: 'music' as const,
            accent: 'indigo' as const,
            col: 5,
            row: 2,
            colSpan: 4,
            rowSpan: 1,
          },
        ]
      : []),
    ...scenes.slice(0, 2).map((sc, idx) => ({
      id: wid('ica_sc', idx),
      type: 'scene' as const,
      title: sc.alias,
      subtitle: sc.room,
      deviceName: sc.name,
      reading: 'state',
      sceneCommand: sc.setList[0] || 'on',
      icon: (idx === 0 ? 'moon' : 'power') as DashboardWidget['icon'],
      accent: (idx === 0 ? 'indigo' : 'rose') as DashboardWidget['accent'],
      col: 5 + idx * 2,
      row: 3,
      colSpan: 2,
      rowSpan: 1,
    })),
  ];

  return [
    {
      id: 'page_cockpit_main',
      name: 'Leitstand',
      icon: 'activity',
      columns: 8,
      rowHeight: 122,
      background: { type: 'pattern', patternId: 'blueprint' },
      widgets: cockpitWidgets,
    },
    {
      id: 'page_cockpit_actors',
      name: 'Aktoren & Räume',
      icon: 'plug',
      columns: 8,
      rowHeight: 126,
      background: { type: 'pattern', patternId: 'grid' },
      widgets: actorWidgets,
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* 5. NORDIC MINIMAL LIGHT LAYOUT (4-Column Airy Wall Tablet)                 */
/* -------------------------------------------------------------------------- */
function buildNordicMinimalPages(devices: FhemDevice[]): DashboardPage[] {
  const weatherDev = byCategory(devices, 'weather')[0];
  const lights = byCategory(devices, 'light');
  const climates = byCategory(devices, 'climate');
  const media = byCategory(devices, 'media')[0];
  const scenes = byCategory(devices, 'scene');
  const shutters = byCategory(devices, 'shutter');
  const contacts = byCategory(devices, 'contact');
  const sensors = byCategory(devices, 'sensor');

  const homeWidgets: DashboardWidget[] = [
    {
      id: wid('nm', 1),
      type: 'clock',
      title: 'Guten Tag',
      subtitle: 'Zuhause',
      deviceName: '',
      reading: 'state',
      icon: 'clock',
      accent: 'slate',
      col: 1,
      row: 1,
      colSpan: 1,
      rowSpan: 1,
    },
    {
      id: wid('nm', 2),
      type: 'weather-display',
      title: weatherDev?.alias || 'Wetter',
      subtitle: weatherDev?.fhemType || 'Lokal',
      deviceName: weatherDev?.name || 'Wetter_Lokal',
      reading: getTempReading(weatherDev),
      secondaryReading: 'humidity',
      unit: '°C',
      icon: 'cloud',
      accent: 'sky',
      col: 2,
      row: 1,
      colSpan: 3,
      rowSpan: 2,
      weatherConfig: {
        modulePreset: 'auto',
        showForecast: true,
        showMetrics: true,
        forecastDays: 4,
        iconSet: 'kleinklima',
      },
    },
    ...(scenes[0]
      ? [
          {
            id: wid('nm', 3),
            type: 'scene' as const,
            title: scenes[0].alias,
            subtitle: 'Schnellszene',
            deviceName: scenes[0].name,
            reading: 'state',
            sceneCommand: scenes[0].setList[0] || 'on',
            icon: 'moon' as const,
            accent: 'indigo' as const,
            col: 1,
            row: 2,
            colSpan: 1,
            rowSpan: 1,
          },
        ]
      : []),
    ...lights.slice(0, 2).map((l, idx) => ({
      id: wid('nm_l', idx),
      type: 'light' as const,
      title: l.alias,
      subtitle: l.room,
      deviceName: l.name,
      reading: 'state',
      secondaryReading: 'pct' in l.readings ? 'pct' : undefined,
      setCommand: 'toggle',
      min: 0,
      max: 100,
      step: 5,
      icon: (idx === 0 ? 'lightbulb' : 'lamp') as DashboardWidget['icon'],
      accent: 'amber' as const,
      col: idx * 2 + 1,
      row: 3,
      colSpan: 2,
      rowSpan: 1,
    })),
    ...(climates[0]
      ? [
          {
            id: wid('nm_t', 1),
            type: 'thermostat' as const,
            title: climates[0].alias,
            subtitle: climates[0].room,
            deviceName: climates[0].name,
            reading: getTempReading(climates[0]),
            secondaryReading: 'desired-temp',
            unit: '°C',
            min: 14,
            max: 28,
            step: 0.5,
            icon: 'thermometer' as const,
            accent: 'emerald' as const,
            col: 1,
            row: 4,
            colSpan: 2,
            rowSpan: 2,
          },
        ]
      : []),
    ...(media
      ? [
          {
            id: wid('nm_m', 1),
            type: 'media' as const,
            title: media.alias,
            subtitle: media.room,
            deviceName: media.name,
            reading: 'state',
            secondaryReading: 'Volume',
            icon: 'music' as const,
            accent: 'slate' as const,
            col: 3,
            row: 4,
            colSpan: 2,
            rowSpan: 1,
          },
        ]
      : []),
    ...(scenes[1]
      ? [
          {
            id: wid('nm_sc2', 1),
            type: 'scene' as const,
            title: scenes[1].alias,
            subtitle: 'Alles aus',
            deviceName: scenes[1].name,
            reading: 'state',
            sceneCommand: scenes[1].setList[0] || 'off',
            icon: 'power' as const,
            accent: 'rose' as const,
            col: 3,
            row: 5,
            colSpan: 2,
            rowSpan: 1,
          },
        ]
      : []),
  ];

  const comfortWidgets: DashboardWidget[] = [
    ...shutters.slice(0, 2).map((sh, idx) => ({
      id: wid('nmc_sh', idx),
      type: 'shutter' as const,
      title: sh.alias,
      subtitle: sh.room,
      deviceName: sh.name,
      reading: 'pct',
      unit: '%',
      min: 0,
      max: 100,
      step: 5,
      icon: 'blinds' as const,
      accent: 'sky' as const,
      col: idx * 2 + 1,
      row: 1,
      colSpan: 2,
      rowSpan: 1,
    })),
    ...contacts.slice(0, 2).map((c, idx) => ({
      id: wid('nmc_c', idx),
      type: 'contact' as const,
      title: c.alias,
      subtitle: c.room,
      deviceName: c.name,
      reading: 'state',
      icon: 'door' as const,
      accent: 'emerald' as const,
      col: idx * 2 + 1,
      row: 2,
      colSpan: 2,
      rowSpan: 1,
    })),
    ...sensors.slice(0, 2).map((s, idx) => ({
      id: wid('nmc_s', idx),
      type: 'sensor' as const,
      title: s.alias,
      subtitle: s.room,
      deviceName: s.name,
      reading: getTempReading(s),
      secondaryReading: 'humidity' in s.readings ? 'humidity' : undefined,
      unit: 'temperature' in s.readings ? '°C' : '',
      icon: 'droplets' as const,
      accent: 'sky' as const,
      col: idx * 2 + 1,
      row: 3,
      colSpan: 2,
      rowSpan: 1,
    })),
  ];

  return [
    {
      id: 'page_nordic_home',
      name: 'Zuhause',
      icon: 'home',
      columns: 4,
      rowHeight: 150,
      background: { type: 'none' },
      widgets: homeWidgets,
    },
    {
      id: 'page_nordic_comfort',
      name: 'Komfort & Schutz',
      icon: 'shield',
      columns: 4,
      rowHeight: 145,
      background: { type: 'none' },
      widgets: comfortWidgets,
    },
  ];
}

export function buildTemplatePages(
  styleId: DashboardStyleId,
  devices: FhemDevice[]
): DashboardPage[] {
  switch (styleId) {
    case 'ftui-classic-wallboard':
      return buildClassicWallboardPages(devices);
    case 'glass-architect':
      return buildGlassArchitectPages(devices);
    case 'industrial-cockpit':
      return buildIndustrialCockpitPages(devices);
    case 'nordic-minimal':
      return buildNordicMinimalPages(devices);
    case 'lovelace':
    default:
      return DEFAULT_PAGES.map((p) => ({
        ...p,
        widgets: p.widgets.map((w) => ({ ...w })),
      }));
  }
}
