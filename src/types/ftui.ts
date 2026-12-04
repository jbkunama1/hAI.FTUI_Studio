export type FhemDeviceCategory =
  | 'light'
  | 'climate'
  | 'shutter'
  | 'sensor'
  | 'energy'
  | 'contact'
  | 'media'
  | 'weather'
  | 'scene';

export interface FhemDevice {
  name: string;
  alias: string;
  room: string;
  fhemType: string; // e.g., HUEDevice, HM-CC-RT-DN, HM-LC-Bl1PBU-FM, MQTT2_DEVICE, Shelly, HM-Sec-SCo
  category: FhemDeviceCategory;
  readings: Record<string, string | number>;
  setList: string[];
  history?: { time: string; value: number }[];
}

export type WidgetType =
  | 'light'
  | 'switch'
  | 'thermostat'
  | 'shutter'
  | 'sensor'
  | 'energy'
  | 'contact'
  | 'weather'
  | 'weather-display'
  | 'clock'
  | 'media'
  | 'chart'
  | 'scene';

export type WeatherModulePreset = 'auto' | 'weather' | 'openweathermap' | 'proplanta';

export interface WeatherDisplayConfig {
  modulePreset?: WeatherModulePreset;
  showForecast?: boolean;
  showMetrics?: boolean;
  forecastDays?: 3 | 4;
  iconSet?: 'kleinklima' | 'owm' | 'basmilius';
}

export type WidgetAccent = 'amber' | 'sky' | 'emerald' | 'rose' | 'indigo' | 'slate';

export type WidgetIconName =
  | 'lightbulb'
  | 'lamp'
  | 'power'
  | 'plug'
  | 'thermometer'
  | 'flame'
  | 'droplets'
  | 'blinds'
  | 'zap'
  | 'door'
  | 'shield'
  | 'cloud'
  | 'clock'
  | 'music'
  | 'activity'
  | 'home'
  | 'tv'
  | 'fan'
  | 'play'
  | 'moon';

export interface DashboardWidget {
  id: string;
  type: WidgetType;
  title: string;
  subtitle?: string;
  deviceName: string;
  reading: string;
  secondaryReading?: string;
  setCommand?: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  icon: WidgetIconName;
  accent: WidgetAccent;
  col: number; // 1-indexed grid column
  row: number; // 1-indexed grid row
  colSpan: number;
  rowSpan: number;
  sceneCommand?: string;
  weatherConfig?: WeatherDisplayConfig;
}

export type PageBackgroundType = 'none' | 'pattern' | 'image';

export type BackgroundPatternId = 'dots' | 'grid' | 'diagonal' | 'aurora' | 'blueprint';

export interface PageBackground {
  type: PageBackgroundType;
  patternId?: BackgroundPatternId;
  imageUrl?: string;
  overlayOpacity?: number; // 0-85 percentage
  blur?: number; // 0-16 px
}

export interface DashboardPage {
  id: string;
  name: string;
  icon: WidgetIconName;
  columns: number;
  rowHeight: number;
  background?: PageBackground;
  widgets: DashboardWidget[];
}

export type AutomationOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains';

export type AutomationFhemModule = 'DOIF' | 'at' | 'notify';

export type AtScheduleMode = 'daily' | 'once' | 'interval' | 'sunrise' | 'sunset';

export interface AtScheduleConfig {
  mode: AtScheduleMode;
  time: string; // HH:MM or HH:MM:SS (e.g. "07:00:00" or interval "00:15:00")
  astroOffsetMin?: number; // Offset in minutes for sunrise/sunset (e.g. -15, +30)
  weekdays?: 'all' | 'workdays' | 'weekend';
}

export interface AutomationTrigger {
  deviceName: string;
  reading: string;
  operator: AutomationOperator;
  value: string;
}

export interface AutomationCondition {
  id: string;
  deviceName: string;
  reading: string;
  operator: AutomationOperator;
  value: string;
}

export interface AutomationAction {
  id: string;
  deviceName: string;
  command: string;
  value?: string;
  delaySec?: number;
}

export interface AutomationRule {
  id: string;
  name: string;
  fhemName: string;
  fhemModule?: AutomationFhemModule;
  description?: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  atSchedule?: AtScheduleConfig;
  doifAlways?: boolean;
  doifTimeRange?: string; // Optional DOIF time window, e.g. "07:00-22:00"
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  elseActions?: AutomationAction[]; // Optional DOELSE actions for DOIF
}

export type DashboardStyleId =
  | 'lovelace'
  | 'ftui-classic-wallboard'
  | 'glass-architect'
  | 'industrial-cockpit'
  | 'nordic-minimal';

export interface FtuiProject {
  version: 1;
  name: string;
  theme: 'dark' | 'light';
  dashboardStyle?: DashboardStyleId;
  pages: DashboardPage[];
  devices: FhemDevice[];
  automations?: AutomationRule[];
}

export type ActiveWorkspaceTab = 'editor' | 'preview' | 'automations' | 'devices' | 'code';

export interface DragPayload {
  source: 'device' | 'widget-template' | 'canvas-widget';
  deviceName?: string;
  widgetType?: WidgetType;
  widgetId?: string;
}

export interface FhemConnectionConfig {
  serverUrl: string;
  username: string;
  password: string; // Kept strictly in session memory, never persisted
  useServerProxy: boolean;
  syncMode: 'merge' | 'replace';
  pollIntervalSec: number; // 0 = manual only, else 5, 10, 30, 60
  liveSyncEnabled: boolean;
  liveCommandsEnabled: boolean;
  filterSpec: string; // Optional FHEM devspec, e.g. "room=Wohnzimmer" or empty for all
}

export interface FhemSyncStatus {
  state: 'idle' | 'syncing' | 'connected' | 'error';
  lastSyncAt: string | null;
  syncedDeviceCount: number;
  csrfToken: string | null;
  errorMessage: string | null;
}
