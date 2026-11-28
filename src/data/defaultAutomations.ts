import { AutomationRule, FhemDevice } from '../types/ftui';

export const DEFAULT_AUTOMATIONS: AutomationRule[] = [
  {
    id: 'auto_window_heating',
    name: 'Terrassentür offen → Heizung absenken',
    fhemName: 'ntf_Terrasse_Heizung_Absenken',
    description: 'Senkt die Solltemperatur im Wohnzimmer automatisch auf 16°C, sobald die Terrassentür geöffnet wird.',
    enabled: true,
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
  },
  {
    id: 'auto_pv_surplus',
    name: 'PV-Überschuss → Büro-Steckdose ein',
    fhemName: 'ntf_PV_Ueberschuss_Buero',
    description: 'Schaltet die Büro-Steckdose automatisch ein, wenn der Wechselrichter mindestens 2000 W liefert.',
    enabled: true,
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
  },
  {
    id: 'auto_evening_scene',
    name: 'Abendmodus → Licht dimmen & Rollladen',
    fhemName: 'ntf_Abendmodus_Wohnzimmer',
    description: 'Schaltet die Deckenleuchte aus, dimmt die Stehlampe auf 35 % und fährt den Terrassen-Rollladen herunter.',
    enabled: true,
    trigger: {
      deviceName: 'Szene_Abendmodus',
      reading: 'state',
      operator: 'eq',
      value: 'Abend',
    },
    conditions: [],
    actions: [
      {
        id: 'act_ev_1',
        deviceName: 'WZ_Deckenlicht',
        command: 'off',
        value: '',
        delaySec: 0,
      },
      {
        id: 'act_ev_2',
        deviceName: 'WZ_Stehlampe',
        command: 'pct',
        value: '35',
        delaySec: 0,
      },
      {
        id: 'act_ev_3',
        deviceName: 'WZ_Rollladen_Terrasse',
        command: 'pct',
        value: '15',
        delaySec: 2,
      },
    ],
  },
];

export function createNewAutomationRule(devices: FhemDevice[], count: number): AutomationRule {
  const triggerDev = devices.find((d) => d.category === 'contact' || d.category === 'sensor') || devices[0];
  const actionDev = devices.find((d) => d.setList.length > 0 && d.name !== triggerDev?.name) || devices[0];
  const triggerReading = triggerDev ? Object.keys(triggerDev.readings)[0] || 'state' : 'state';
  const defaultVal =
    triggerDev?.category === 'contact'
      ? 'open'
      : triggerDev?.readings[triggerReading] !== undefined
      ? String(triggerDev.readings[triggerReading])
      : 'on';
  const defaultCmd = actionDev?.setList[0] || 'on';

  return {
    id: `auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: `Neue Regel ${count + 1}`,
    fhemName: `ntf_Regel_${count + 1}`,
    description: '',
    enabled: true,
    trigger: {
      deviceName: triggerDev?.name || '',
      reading: triggerReading,
      operator: 'eq',
      value: defaultVal,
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
  };
}
