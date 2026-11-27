import { DashboardWidget, FhemDevice, FhemDeviceCategory, WidgetAccent, WidgetIconName, WidgetType } from '../types/ftui';

export const DEFAULT_FHEM_DEVICES: FhemDevice[] = [
  {
    name: 'WZ_Deckenlicht',
    alias: 'Deckenleuchte',
    room: 'Wohnzimmer',
    fhemType: 'HUEDevice',
    category: 'light',
    readings: {
      state: 'on',
      pct: 78,
      ct: 320,
      reachable: 1,
    },
    setList: ['on', 'off', 'toggle', 'pct', 'ct'],
  },
  {
    name: 'WZ_Stehlampe',
    alias: 'Stehlampe Sofa',
    room: 'Wohnzimmer',
    fhemType: 'HUEDevice',
    category: 'light',
    readings: {
      state: 'on',
      pct: 45,
      ct: 380,
      reachable: 1,
    },
    setList: ['on', 'off', 'toggle', 'pct', 'ct'],
  },
  {
    name: 'KU_Arbeitsplatte',
    alias: 'LED Arbeitsplatte',
    room: 'Küche',
    fhemType: 'MQTT2_DEVICE',
    category: 'light',
    readings: {
      state: 'off',
      pct: 0,
    },
    setList: ['on', 'off', 'toggle', 'pct'],
  },
  {
    name: 'SZ_Nachttisch',
    alias: 'Nachttischlampe',
    room: 'Schlafzimmer',
    fhemType: 'HUEDevice',
    category: 'light',
    readings: {
      state: 'off',
      pct: 25,
    },
    setList: ['on', 'off', 'toggle', 'pct'],
  },
  {
    name: 'WZ_Thermostat_Clima',
    alias: 'Heizung Wohnzimmer',
    room: 'Wohnzimmer',
    fhemType: 'HM-CC-RT-DN',
    category: 'climate',
    readings: {
      state: 'T: 21.4 desired: 22.0 valve: 42',
      'measured-temp': 21.4,
      'desired-temp': 22.0,
      humidity: 48,
      ValvePosition: 42,
      controlMode: 'auto',
      battery: 'ok',
    },
    setList: ['desired-temp', 'controlMode'],
    history: [
      { time: '06:00', value: 19.2 },
      { time: '08:00', value: 20.1 },
      { time: '10:00', value: 20.8 },
      { time: '12:00', value: 21.2 },
      { time: '14:00', value: 21.6 },
      { time: '16:00', value: 21.5 },
      { time: '18:00', value: 21.4 },
    ],
  },
  {
    name: 'SZ_Thermostat_Clima',
    alias: 'Heizung Schlafzimmer',
    room: 'Schlafzimmer',
    fhemType: 'HM-CC-RT-DN',
    category: 'climate',
    readings: {
      state: 'T: 18.2 desired: 18.0 valve: 0',
      'measured-temp': 18.2,
      'desired-temp': 18.0,
      humidity: 52,
      ValvePosition: 0,
      controlMode: 'auto',
      battery: 'ok',
    },
    setList: ['desired-temp', 'controlMode'],
    history: [
      { time: '06:00', value: 17.8 },
      { time: '09:00', value: 18.0 },
      { time: '12:00', value: 18.4 },
      { time: '15:00', value: 18.3 },
      { time: '18:00', value: 18.2 },
    ],
  },
  {
    name: 'WZ_Rollladen_Terrasse',
    alias: 'Rollladen Terrasse',
    room: 'Wohnzimmer',
    fhemType: 'HM-LC-Bl1PBU-FM',
    category: 'shutter',
    readings: {
      state: '75',
      pct: 75,
      motor: 'stop',
    },
    setList: ['on', 'off', 'stop', 'pct'],
  },
  {
    name: 'SZ_Rollladen_Fenster',
    alias: 'Rollladen Schlafzimmer',
    room: 'Schlafzimmer',
    fhemType: 'HM-LC-Bl1PBU-FM',
    category: 'shutter',
    readings: {
      state: '100',
      pct: 100,
      motor: 'stop',
    },
    setList: ['on', 'off', 'stop', 'pct'],
  },
  {
    name: 'Haus_Stromzaehler',
    alias: 'Gesamtverbrauch',
    room: 'System',
    fhemType: 'MQTT2_DEVICE',
    category: 'energy',
    readings: {
      state: 'on',
      power: 642,
      energy_today: 8.4,
      voltage: 231.4,
    },
    setList: [],
    history: [
      { time: '00:00', value: 210 },
      { time: '04:00', value: 195 },
      { time: '08:00', value: 840 },
      { time: '11:00', value: 520 },
      { time: '14:00', value: 490 },
      { time: '17:00', value: 910 },
      { time: '20:00', value: 642 },
    ],
  },
  {
    name: 'BU_Schreibtisch_Plug',
    alias: 'Steckdose Büro',
    room: 'Büro',
    fhemType: 'Shelly',
    category: 'energy',
    readings: {
      state: 'on',
      power: 118,
      energy_today: 1.6,
    },
    setList: ['on', 'off', 'toggle'],
  },
  {
    name: 'KU_Kaffeemaschine',
    alias: 'Kaffeemaschine',
    room: 'Küche',
    fhemType: 'Shelly',
    category: 'energy',
    readings: {
      state: 'off',
      power: 0,
      energy_today: 0.4,
    },
    setList: ['on', 'off', 'toggle'],
  },
  {
    name: 'PV_Wechselrichter',
    alias: 'PV-Erzeugung',
    room: 'Außen',
    fhemType: 'ModbusAttr',
    category: 'sensor',
    readings: {
      state: '2480 W',
      power: 2480,
      energy_today: 16.8,
      soc: 84,
    },
    setList: [],
    history: [
      { time: '07:00', value: 180 },
      { time: '09:00', value: 1240 },
      { time: '11:00', value: 2890 },
      { time: '13:00', value: 3420 },
      { time: '15:00', value: 2760 },
      { time: '17:00', value: 1120 },
      { time: '19:00', value: 240 },
    ],
  },
  {
    name: 'WZ_Klima_Sensor',
    alias: 'Raumklima Wohnzimmer',
    room: 'Wohnzimmer',
    fhemType: 'HM-WDS40-TH-I',
    category: 'sensor',
    readings: {
      state: 'T: 21.4 H: 48',
      temperature: 21.4,
      humidity: 48,
      co2: 612,
      battery: 'ok',
    },
    setList: [],
    history: [
      { time: '08:00', value: 20.1 },
      { time: '10:00', value: 20.6 },
      { time: '12:00', value: 21.0 },
      { time: '14:00', value: 21.5 },
      { time: '16:00', value: 21.4 },
      { time: '18:00', value: 21.4 },
    ],
  },
  {
    name: 'FL_Haustuer_Kontakt',
    alias: 'Haustür',
    room: 'Flur',
    fhemType: 'HM-Sec-SCo',
    category: 'contact',
    readings: {
      state: 'closed',
      battery: 'ok',
    },
    setList: [],
  },
  {
    name: 'WZ_Terrassentuer',
    alias: 'Terrassentür',
    room: 'Wohnzimmer',
    fhemType: 'HM-Sec-RHS',
    category: 'contact',
    readings: {
      state: 'tilted',
      battery: 'ok',
    },
    setList: [],
  },
  {
    name: 'KU_Fenster_Kontakt',
    alias: 'Küchenfenster',
    room: 'Küche',
    fhemType: 'HM-Sec-SCo',
    category: 'contact',
    readings: {
      state: 'open',
      battery: 'ok',
    },
    setList: [],
  },
  {
    name: 'Sonos_Wohnzimmer',
    alias: 'Sonos Beam',
    room: 'Wohnzimmer',
    fhemType: 'SONOSPLAYER',
    category: 'media',
    readings: {
      state: 'PLAYING',
      currentTitle: 'Midnight City',
      currentArtist: 'M83',
      Volume: 34,
    },
    setList: ['Play', 'Pause', 'Next', 'Previous', 'Volume'],
  },
  {
    name: 'Wetter_Lokal',
    alias: 'Wetter München',
    room: 'Außen',
    fhemType: 'PROPLANTA',
    category: 'weather',
    readings: {
      state: 'heiter',
      temperature: 16.5,
      humidity: 58,
      wind: 14,
      condition: 'partly-cloudy',
      fc0_tempMax: 18,
      fc0_tempMin: 9,
      fc1_tempMax: 15,
      fc1_tempMin: 8,
      fc2_tempMax: 19,
      fc2_tempMin: 10,
    },
    setList: ['update'],
  },
  {
    name: 'OpenWeather_Standort',
    alias: 'OpenWeatherMap Berlin',
    room: 'Außen',
    fhemType: 'Weather',
    category: 'weather',
    readings: {
      state: 'T: 17.2 °C F: 54 % W: 16 km/h P: 1018 hPa',
      temp_c: 17.2,
      feelsLike: 16.4,
      condition: 'Leicht bewölkt',
      icon: 'partly_cloudy',
      code: 30,
      humidity: 54,
      pressure: 1018,
      wind_speed: 16,
      wind_direction: 'NW',
      cloudCover: 35,
      fc1_day_of_week: 'Heute',
      fc1_high_c: 19,
      fc1_low_c: 10,
      fc1_condition: 'Leicht bewölkt',
      fc1_icon: 'partly_cloudy',
      fc1_pop: 15,
      fc2_day_of_week: 'Morgen',
      fc2_high_c: 15,
      fc2_low_c: 8,
      fc2_condition: 'Leichter Regen',
      fc2_icon: 'rain',
      fc2_pop: 70,
      fc3_day_of_week: 'So',
      fc3_high_c: 21,
      fc3_low_c: 11,
      fc3_condition: 'Sonnig',
      fc3_icon: 'sunny',
      fc3_pop: 5,
      fc4_day_of_week: 'Mo',
      fc4_high_c: 18,
      fc4_low_c: 9,
      fc4_condition: 'Bewölkt',
      fc4_icon: 'cloudy',
      fc4_pop: 25,
    },
    setList: ['update'],
  },
  {
    name: 'Szene_Abendmodus',
    alias: 'Abendmodus',
    room: 'System',
    fhemType: 'LightScene',
    category: 'scene',
    readings: {
      state: 'bereit',
      lastTrigger: '20:15',
    },
    setList: ['scene Abend', 'scene Kino', 'scene Aus'],
  },
  {
    name: 'Szene_AlleLichterAus',
    alias: 'Alle Lichter aus',
    room: 'System',
    fhemType: 'dummy',
    category: 'scene',
    readings: {
      state: 'off',
    },
    setList: ['on', 'off'],
  },
];

export interface WidgetTemplateInfo {
  type: WidgetType;
  label: string;
  description: string;
  ftuiTag: string;
  defaultSize: { colSpan: number; rowSpan: number };
  defaultIcon: WidgetIconName;
  defaultAccent: WidgetAccent;
}

export const WIDGET_TEMPLATES: WidgetTemplateInfo[] = [
  {
    type: 'light',
    label: 'Licht & Dimmer',
    description: 'Schalter mit Helligkeitsregler',
    ftuiTag: 'ftui-switch + ftui-slider',
    defaultSize: { colSpan: 2, rowSpan: 1 },
    defaultIcon: 'lightbulb',
    defaultAccent: 'amber',
  },
  {
    type: 'switch',
    label: 'Schalter / Taster',
    description: 'Kompakte Ein/Aus-Kachel',
    ftuiTag: 'ftui-switch',
    defaultSize: { colSpan: 1, rowSpan: 1 },
    defaultIcon: 'power',
    defaultAccent: 'emerald',
  },
  {
    type: 'thermostat',
    label: 'Thermostat',
    description: 'Soll-/Ist-Temperatur & Ventil',
    ftuiTag: 'ftui-knob + ftui-label',
    defaultSize: { colSpan: 2, rowSpan: 2 },
    defaultIcon: 'thermometer',
    defaultAccent: 'amber',
  },
  {
    type: 'shutter',
    label: 'Rollladen',
    description: 'Behanghöhe mit Auf/Stopp/Ab',
    ftuiTag: 'ftui-slider + ftui-button',
    defaultSize: { colSpan: 2, rowSpan: 1 },
    defaultIcon: 'blinds',
    defaultAccent: 'sky',
  },
  {
    type: 'sensor',
    label: 'Sensor / Messwert',
    description: 'KPI-Anzeige mit Sparkline',
    ftuiTag: 'ftui-label',
    defaultSize: { colSpan: 2, rowSpan: 1 },
    defaultIcon: 'activity',
    defaultAccent: 'sky',
  },
  {
    type: 'energy',
    label: 'Energie & Leistung',
    description: 'Watt-Anzeige & Tagesverbrauch',
    ftuiTag: 'ftui-label + ftui-switch',
    defaultSize: { colSpan: 2, rowSpan: 1 },
    defaultIcon: 'zap',
    defaultAccent: 'emerald',
  },
  {
    type: 'contact',
    label: 'Fenster / Tür',
    description: 'Status Offen, Gekippt, Geschlossen',
    ftuiTag: 'ftui-icon + ftui-label',
    defaultSize: { colSpan: 1, rowSpan: 1 },
    defaultIcon: 'door',
    defaultAccent: 'rose',
  },
  {
    type: 'weather',
    label: 'Wetterkarte',
    description: 'Kompaktes Wetter & 3-Tage-Trend',
    ftuiTag: 'ftui-weather',
    defaultSize: { colSpan: 2, rowSpan: 2 },
    defaultIcon: 'cloud',
    defaultAccent: 'sky',
  },
  {
    type: 'weather-display',
    label: 'Wetter-Anzeige',
    description: 'FHEM Weather & OpenWeatherMap Detailansicht',
    ftuiTag: 'ftui-weather + ftui-label',
    defaultSize: { colSpan: 3, rowSpan: 2 },
    defaultIcon: 'cloud',
    defaultAccent: 'sky',
  },
  {
    type: 'media',
    label: 'Medienplayer',
    description: 'Sonos / Audio mit Lautstärke',
    ftuiTag: 'ftui-button + ftui-slider',
    defaultSize: { colSpan: 2, rowSpan: 1 },
    defaultIcon: 'music',
    defaultAccent: 'indigo',
  },
  {
    type: 'chart',
    label: 'Verlaufsdiagramm',
    description: 'Interaktive 24h-Kurve',
    ftuiTag: 'ftui-chart',
    defaultSize: { colSpan: 3, rowSpan: 2 },
    defaultIcon: 'activity',
    defaultAccent: 'sky',
  },
  {
    type: 'clock',
    label: 'Uhr & Datum',
    description: 'Digitale Zeitanzeige',
    ftuiTag: 'ftui-clock',
    defaultSize: { colSpan: 2, rowSpan: 1 },
    defaultIcon: 'clock',
    defaultAccent: 'slate',
  },
  {
    type: 'scene',
    label: 'Szene / Aktion',
    description: 'FHEM-Befehl direkt auslösen',
    ftuiTag: 'ftui-button',
    defaultSize: { colSpan: 1, rowSpan: 1 },
    defaultIcon: 'play',
    defaultAccent: 'indigo',
  },
];

export function createWidgetForDevice(
  device: FhemDevice,
  col: number,
  row: number
): DashboardWidget {
  const id = `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  switch (device.category) {
    case 'light':
      return {
        id,
        type: 'light',
        title: device.alias || device.name,
        subtitle: device.room,
        deviceName: device.name,
        reading: 'state',
        secondaryReading: 'pct' in device.readings ? 'pct' : undefined,
        setCommand: 'pct' in device.readings ? 'pct' : 'toggle',
        unit: '%',
        min: 0,
        max: 100,
        step: 5,
        icon: 'lightbulb',
        accent: 'amber',
        col,
        row,
        colSpan: 2,
        rowSpan: 1,
      };
    case 'climate':
      return {
        id,
        type: 'thermostat',
        title: device.alias || device.name,
        subtitle: device.room,
        deviceName: device.name,
        reading: 'measured-temp' in device.readings ? 'measured-temp' : 'temperature',
        secondaryReading: 'desired-temp',
        setCommand: 'desired-temp',
        unit: '°C',
        min: 14,
        max: 28,
        step: 0.5,
        icon: 'thermometer',
        accent: 'amber',
        col,
        row,
        colSpan: 2,
        rowSpan: 2,
      };
    case 'shutter':
      return {
        id,
        type: 'shutter',
        title: device.alias || device.name,
        subtitle: device.room,
        deviceName: device.name,
        reading: 'pct',
        setCommand: 'pct',
        unit: '%',
        min: 0,
        max: 100,
        step: 5,
        icon: 'blinds',
        accent: 'sky',
        col,
        row,
        colSpan: 2,
        rowSpan: 1,
      };
    case 'energy':
      return {
        id,
        type: 'energy',
        title: device.alias || device.name,
        subtitle: device.room,
        deviceName: device.name,
        reading: 'power',
        secondaryReading: 'energy_today',
        setCommand: device.setList.includes('toggle') ? 'toggle' : undefined,
        unit: 'W',
        icon: 'zap',
        accent: 'emerald',
        col,
        row,
        colSpan: 2,
        rowSpan: 1,
      };
    case 'contact':
      return {
        id,
        type: 'contact',
        title: device.alias || device.name,
        subtitle: device.room,
        deviceName: device.name,
        reading: 'state',
        icon: 'door',
        accent: 'rose',
        col,
        row,
        colSpan: 1,
        rowSpan: 1,
      };
    case 'media':
      return {
        id,
        type: 'media',
        title: device.alias || device.name,
        subtitle: device.room,
        deviceName: device.name,
        reading: 'state',
        secondaryReading: 'Volume',
        setCommand: 'Volume',
        min: 0,
        max: 100,
        step: 2,
        icon: 'music',
        accent: 'indigo',
        col,
        row,
        colSpan: 2,
        rowSpan: 1,
      };
    case 'weather': {
      const lowerType = device.fhemType.toLowerCase();
      const isDetailedWeather =
        lowerType.includes('weather') ||
        lowerType.includes('openweather') ||
        lowerType.includes('dwd') ||
        'temp_c' in device.readings ||
        'fc1_high_c' in device.readings;

      if (isDetailedWeather) {
        return {
          id,
          type: 'weather-display',
          title: device.alias || device.name,
          subtitle: device.fhemType,
          deviceName: device.name,
          reading: 'temp_c' in device.readings ? 'temp_c' : 'temperature',
          secondaryReading: 'humidity' in device.readings ? 'humidity' : undefined,
          unit: '°C',
          icon: 'cloud',
          accent: 'sky',
          col,
          row,
          colSpan: 3,
          rowSpan: 2,
          weatherConfig: {
            modulePreset: lowerType.includes('openweather') ? 'openweathermap' : 'weather',
            showForecast: true,
            showMetrics: true,
            forecastDays: 4,
            iconSet: 'kleinklima',
          },
        };
      }

      return {
        id,
        type: 'weather',
        title: device.alias || device.name,
        subtitle: device.room,
        deviceName: device.name,
        reading: 'temperature' in device.readings ? 'temperature' : 'temp_c',
        secondaryReading: 'humidity',
        unit: '°C',
        icon: 'cloud',
        accent: 'sky',
        col,
        row,
        colSpan: 2,
        rowSpan: 2,
      };
    }
    case 'scene':
      return {
        id,
        type: 'scene',
        title: device.alias || device.name,
        subtitle: 'Szene',
        deviceName: device.name,
        reading: 'state',
        setCommand: device.setList[0] || 'on',
        sceneCommand: device.setList[0] || 'on',
        icon: 'play',
        accent: 'indigo',
        col,
        row,
        colSpan: 1,
        rowSpan: 1,
      };
    case 'sensor':
    default: {
      const primaryReading =
        'temperature' in device.readings
          ? 'temperature'
          : 'power' in device.readings
          ? 'power'
          : 'state';
      const unit = primaryReading === 'temperature' ? '°C' : primaryReading === 'power' ? 'W' : '';
      return {
        id,
        type: 'sensor',
        title: device.alias || device.name,
        subtitle: device.room,
        deviceName: device.name,
        reading: primaryReading,
        secondaryReading: 'humidity' in device.readings ? 'humidity' : 'energy_today' in device.readings ? 'energy_today' : undefined,
        unit,
        icon: primaryReading === 'power' ? 'zap' : 'activity',
        accent: primaryReading === 'power' ? 'emerald' : 'sky',
        col,
        row,
        colSpan: 2,
        rowSpan: 1,
      };
    }
  }
}

export function createWidgetFromTemplate(
  type: WidgetType,
  devices: FhemDevice[],
  col: number,
  row: number
): DashboardWidget {
  const template = WIDGET_TEMPLATES.find((t) => t.type === type) || WIDGET_TEMPLATES[0];
  const id = `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const categoryMap: Record<WidgetType, FhemDeviceCategory | null> = {
    light: 'light',
    switch: 'light',
    thermostat: 'climate',
    shutter: 'shutter',
    sensor: 'sensor',
    energy: 'energy',
    contact: 'contact',
    weather: 'weather',
    'weather-display': 'weather',
    media: 'media',
    chart: 'energy',
    scene: 'scene',
    clock: null,
  };

  const targetCat = categoryMap[type];
  const matchedDevice =
    type === 'weather-display'
      ? devices.find(
          (d) =>
            d.category === 'weather' &&
            (d.fhemType.toLowerCase().includes('weather') ||
              d.fhemType.toLowerCase().includes('openweather') ||
              'temp_c' in d.readings)
        ) || devices.find((d) => d.category === 'weather')
      : targetCat
      ? devices.find((d) => d.category === targetCat) || devices[0]
      : undefined;

  if (type === 'clock') {
    return {
      id,
      type: 'clock',
      title: 'Uhrzeit',
      subtitle: 'Lokalzeit',
      deviceName: '',
      reading: '',
      icon: 'clock',
      accent: 'slate',
      col,
      row,
      colSpan: template.defaultSize.colSpan,
      rowSpan: template.defaultSize.rowSpan,
    };
  }

  if (type === 'weather-display') {
    const isOwmOrWeather =
      matchedDevice &&
      (matchedDevice.fhemType.toLowerCase().includes('weather') ||
        matchedDevice.fhemType.toLowerCase().includes('openweather') ||
        'temp_c' in matchedDevice.readings);
    const primaryReading = matchedDevice
      ? 'temp_c' in matchedDevice.readings
        ? 'temp_c'
        : 'temperature' in matchedDevice.readings
        ? 'temperature'
        : 'state'
      : 'temp_c';

    return {
      id,
      type: 'weather-display',
      title: matchedDevice ? matchedDevice.alias || matchedDevice.name : 'Wetter-Anzeige',
      subtitle: matchedDevice ? matchedDevice.fhemType : 'Weather / OpenWeatherMap',
      deviceName: matchedDevice?.name || '',
      reading: primaryReading,
      secondaryReading:
        matchedDevice && 'humidity' in matchedDevice.readings ? 'humidity' : 'humidity',
      unit: '°C',
      icon: template.defaultIcon,
      accent: template.defaultAccent,
      col,
      row,
      colSpan: template.defaultSize.colSpan,
      rowSpan: template.defaultSize.rowSpan,
      weatherConfig: {
        modulePreset: isOwmOrWeather ? 'weather' : 'auto',
        showForecast: true,
        showMetrics: true,
        forecastDays: 4,
        iconSet: 'kleinklima',
      },
    };
  }

  if (type === 'chart') {
    const chartDev = devices.find((d) => d.history && d.history.length > 0) || matchedDevice;
    const isPower = chartDev && 'power' in chartDev.readings;
    return {
      id,
      type: 'chart',
      title: chartDev ? `${chartDev.alias} Verlauf` : 'Verlaufsdiagramm',
      subtitle: 'Letzte 24 Stunden',
      deviceName: chartDev?.name || '',
      reading: isPower ? 'power' : 'measured-temp',
      unit: isPower ? 'W' : '°C',
      icon: 'activity',
      accent: isPower ? 'emerald' : 'sky',
      col,
      row,
      colSpan: template.defaultSize.colSpan,
      rowSpan: template.defaultSize.rowSpan,
    };
  }

  if (matchedDevice) {
    const base = createWidgetForDevice(matchedDevice, col, row);
    return {
      ...base,
      id,
      type,
      colSpan: template.defaultSize.colSpan,
      rowSpan: template.defaultSize.rowSpan,
      icon: template.defaultIcon,
      accent: template.defaultAccent,
    };
  }

  return {
    id,
    type,
    title: template.label,
    subtitle: 'Nicht verknüpft',
    deviceName: '',
    reading: 'state',
    icon: template.defaultIcon,
    accent: template.defaultAccent,
    col,
    row,
    colSpan: template.defaultSize.colSpan,
    rowSpan: template.defaultSize.rowSpan,
  };
}

/**
 * Parses real FHEM `jsonlist2` output into FhemDevice[]
 */
export function parseFhemJsonList2(rawJson: string): { devices: FhemDevice[]; error?: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const results = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.Results)
      ? parsed.Results
      : null;

    if (!results) {
      return {
        devices: [],
        error: 'Ungültiges Format. Erwartet wird ein FHEM jsonlist2 Objekt mit "Results"-Array.',
      };
    }

    const devices: FhemDevice[] = [];

    for (const item of results) {
      const name: string = item?.Name || item?.Internals?.NAME;
      if (!name) continue;

      const fhemType: string = item?.Internals?.TYPE || 'dummy';
      // Skip purely internal FHEM infrastructure unless explicitly included
      if (['Global', 'FHEMWEB', 'telnet', 'FileLog', 'eventTypes', 'autocreate'].includes(fhemType)) {
        continue;
      }

      const attrs = item?.Attributes || {};
      const alias: string = attrs.alias || name.replace(/_/g, ' ');
      const roomRaw: string = attrs.room || 'Allgemein';
      const room = roomRaw.split(',')[0].trim() || 'Allgemein';

      const readingsObj: Record<string, string | number> = {};
      if (item?.Readings && typeof item.Readings === 'object') {
        for (const [rKey, rVal] of Object.entries(item.Readings)) {
          const val = (rVal as { Value?: unknown })?.Value ?? rVal;
          if (typeof val === 'number') {
            readingsObj[rKey] = val;
          } else if (typeof val === 'string') {
            const num = Number(val);
            readingsObj[rKey] = val.trim() !== '' && !Number.isNaN(num) ? num : val;
          }
        }
      }
      if (!('state' in readingsObj) && item?.Internals?.STATE !== undefined) {
        readingsObj.state = String(item.Internals.STATE);
      }

      const possibleSetsRaw: string = item?.PossibleSets || '';
      const setList = possibleSetsRaw
        .split(/\s+/)
        .map((s) => s.split(':')[0].trim())
        .filter(Boolean)
        .slice(0, 12);

      const category = inferCategory(fhemType, readingsObj, setList);

      devices.push({
        name,
        alias,
        room,
        fhemType,
        category,
        readings: readingsObj,
        setList,
      });
    }

    if (devices.length === 0) {
      return {
        devices: [],
        error: 'Keine kompatiblen FHEM-Geräte in den JSON-Daten gefunden.',
      };
    }

    return { devices };
  } catch {
    return {
      devices: [],
      error: 'JSON konnte nicht geparst werden. Bitte prüfe die Syntax der jsonlist2-Ausgabe.',
    };
  }
}

function inferCategory(
  fhemType: string,
  readings: Record<string, string | number>,
  setList: string[]
): FhemDeviceCategory {
  const lower = fhemType.toLowerCase();
  if (lower.includes('hue') || lower.includes('light') || lower.includes('dimmer')) return 'light';
  if (lower.includes('rt-dn') || lower.includes('thermostat') || 'desired-temp' in readings) return 'climate';
  if (lower.includes('bl1') || lower.includes('blind') || lower.includes('rohm') || lower.includes('shutter')) return 'shutter';
  if (lower.includes('sonos') || lower.includes('mpd') || lower.includes('spotify')) return 'media';
  if (
    lower.includes('proplanta') ||
    lower.includes('weather') ||
    lower.includes('openweather') ||
    lower.includes('dwd') ||
    lower.includes('darksky') ||
    lower.includes('brightsky') ||
    'temp_c' in readings ||
    'fc1_high_c' in readings
  ) {
    return 'weather';
  }
  if (lower.includes('sec-sc') || lower.includes('sec-rhs') || readings.state === 'open' || readings.state === 'closed' || readings.state === 'tilted') return 'contact';
  if (lower.includes('shelly') || 'power' in readings) return 'energy';
  if (lower.includes('scene') || lower.includes('notify')) return 'scene';
  if (setList.includes('on') && setList.includes('off')) return 'light';
  return 'sensor';
}
