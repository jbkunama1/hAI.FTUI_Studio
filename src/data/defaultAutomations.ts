import { AutomationFhemModule, AutomationRule, FhemDevice } from '../types/ftui';
import { getModulePrefix } from '../utils/automationExport';

export const DEFAULT_AUTOMATIONS: AutomationRule[] = [
  {
    id: 'auto_window_heating',
    name: 'Terrassentür offen → Heizung absenken',
    fhemName: 'doif_Terrasse_Heizung',
    fhemModule: 'DOIF',
    description:
      'Senkt die Solltemperatur im Wohnzimmer auf 16°C bei offener Tür und stellt sie per DOELSE beim Schließen wieder her.',
    enabled: true,
    doifAlways: false,
    trigger: {
      deviceName: 'WZ_Terrassentuer',
      reading: 'state',
      operator: 'eq',
      value: 'open',
    },
    conditions: [],
    actions: [
      {
        id: 'act_wh_1',
        deviceName: 'WZ_Thermostat_Clima',
        command: 'desired-temp',
        value: '16.0',
        delaySec: 0,
      },
    ],
    elseActions: [
      {
        id: 'else_wh_1',
        deviceName: 'WZ_Thermostat_Clima',
        command: 'desired-temp',
        value: '21.5',
        delaySec: 0,
      },
    ],
  },
  {
    id: 'auto_pv_surplus',
    name: 'PV-Überschuss → Büro-Steckdose ein',
    fhemName: 'doif_PV_Ueberschuss_Buero',
    fhemModule: 'DOIF',
    description:
      'Schaltet die Büro-Steckdose tagsüber automatisch ein, wenn der Wechselrichter mindestens 2000 W liefert.',
    enabled: true,
    doifAlways: false,
    doifTimeRange: '08:00-18:00',
    trigger: {
      deviceName: 'PV_Wechselrichter',
      reading: 'power',
      operator: 'gte',
      value: '2000',
    },
    conditions: [
      {
        id: 'cond_pv_1',
        deviceName: 'BU_Schreibtisch_Plug',
        reading: 'state',
        operator: 'eq',
        value: 'off',
      },
    ],
    actions: [
      {
        id: 'act_pv_1',
        deviceName: 'BU_Schreibtisch_Plug',
        command: 'on',
        value: '',
        delaySec: 0,
      },
    ],
    elseActions: [],
  },
  {
    id: 'auto_sunset_evening',
    name: 'Sonnenuntergang → Licht dimmen & Rollladen',
    fhemName: 'at_Sonnenuntergang_Wohnzimmer',
    fhemModule: 'at',
    description:
      'Fährt bei Sonnenuntergang automatisch den Terrassen-Rollladen herunter und dimmt die Stehlampe auf 35 %.',
    enabled: true,
    trigger: {
      deviceName: '',
      reading: 'state',
      operator: 'eq',
      value: 'on',
    },
    atSchedule: {
      mode: 'sunset',
      time: '19:30:00',
      astroOffsetMin: 0,
      weekdays: 'all',
    },
    conditions: [],
    actions: [
      {
        id: 'act_ev_1',
        deviceName: 'WZ_Stehlampe',
        command: 'pct',
        value: '35',
        delaySec: 0,
      },
      {
        id: 'act_ev_2',
        deviceName: 'WZ_Rollladen_Terrasse',
        command: 'pct',
        value: '15',
        delaySec: 2,
      },
    ],
  },
];

export function createNewAutomationRule(
  devices: FhemDevice[],
  count: number,
  fhemModule: AutomationFhemModule = 'DOIF'
): AutomationRule {
  const triggerDev =
    devices.find((d) => d.category === 'contact' || d.category === 'sensor') || devices[0];
  const actionDev =
    devices.find((d) => d.setList.length > 0 && d.name !== triggerDev?.name) || devices[0];
  const triggerReading = triggerDev ? Object.keys(triggerDev.readings)[0] || 'state' : 'state';
  const defaultVal =
    triggerDev?.category === 'contact'
      ? 'open'
      : triggerDev?.readings[triggerReading] !== undefined
      ? String(triggerDev.readings[triggerReading])
      : 'on';
  const defaultCmd = actionDev?.setList[0] || 'on';
  const prefix = getModulePrefix(fhemModule);

  return {
    id: `auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name:
      fhemModule === 'at'
        ? `Neuer Zeitplan ${count + 1}`
        : `Neue ${fhemModule}-Regel ${count + 1}`,
    fhemName: `${prefix}Regel_${count + 1}`,
    fhemModule,
    description: '',
    enabled: true,
    doifAlways: false,
    doifTimeRange: '',
    trigger: {
      deviceName: triggerDev?.name || '',
      reading: triggerReading,
      operator: 'eq',
      value: defaultVal,
    },
    atSchedule: {
      mode: 'daily',
      time: '07:00:00',
      astroOffsetMin: 0,
      weekdays: 'all',
    },
    conditions: [],
    actions: [
      {
        id: `act_${Date.now()}_1`,
        deviceName: actionDev?.name || '',
        command: defaultCmd,
        value: defaultCmd === 'pct' ? '50' : defaultCmd === 'desired-temp' ? '21.0' : '',
        delaySec: 0,
      },
    ],
    elseActions: [],
  };
}
