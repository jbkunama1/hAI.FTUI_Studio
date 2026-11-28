import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileJson,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { parseFhemJsonList2 } from '../data/defaultFhemDevices';
import {
  FhemConnectionConfig,
  FhemDevice,
  FhemDeviceCategory,
  FhemSyncStatus,
} from '../types/ftui';

interface DevicesViewProps {
  devices: FhemDevice[];
  fhemConfig: FhemConnectionConfig;
  fhemSyncStatus: FhemSyncStatus;
  onUpdateFhemConfig: (patch: Partial<FhemConnectionConfig>) => void;
  onSyncFhemNow: () => Promise<void>;
  onAddDevice: (device: FhemDevice) => void;
  onImportDevices: (devices: FhemDevice[], mode: 'merge' | 'replace') => void;
  onUpdateReading: (deviceName: string, reading: string, value: string | number) => void;
  onDeleteDevice: (deviceName: string) => void;
  onResetDevices: () => void;
  onAddToDashboard: (device: FhemDevice) => void;
  onOpenConfigAnalyzer: (mode: 'paste' | 'existing') => void;
}

const SAMPLE_JSONLIST2 = JSON.stringify(
  {
    Arg: '',
    Results: [
      {
        Name: 'BAD_Spiegellicht',
        Internals: { NAME: 'BAD_Spiegellicht', TYPE: 'HUEDevice', STATE: 'on' },
        Readings: {
          state: { Value: 'on' },
          pct: { Value: '85' },
        },
        Attributes: { alias: 'Spiegellicht Bad', room: 'Badezimmer' },
        PossibleSets: 'on off toggle pct:slider,0,1,100',
      },
      {
        Name: 'BAD_Thermostat',
        Internals: { NAME: 'BAD_Thermostat', TYPE: 'HM-CC-RT-DN', STATE: 'T: 22.1' },
        Readings: {
          'measured-temp': { Value: '22.1' },
          'desired-temp': { Value: '23.0' },
          humidity: { Value: '61' },
          ValvePosition: { Value: '55' },
        },
        Attributes: { alias: 'Heizung Bad', room: 'Badezimmer' },
        PossibleSets: 'desired-temp controlMode',
      },
      {
        Name: 'GARAGE_Tor_Kontakt',
        Internals: { NAME: 'GARAGE_Tor_Kontakt', TYPE: 'HM-Sec-SCo', STATE: 'closed' },
        Readings: {
          state: { Value: 'closed' },
          battery: { Value: 'ok' },
        },
        Attributes: { alias: 'Garagentor', room: 'Außen' },
        PossibleSets: '',
      },
      {
        Name: 'OWM_Wetter_Zuhause',
        Internals: { NAME: 'OWM_Wetter_Zuhause', TYPE: 'Weather', STATE: 'T: 18.4 °C F: 52 %' },
        Readings: {
          temp_c: { Value: '18.4' },
          feelsLike: { Value: '17.8' },
          condition: { Value: 'Sonnig' },
          icon: { Value: 'sunny' },
          humidity: { Value: '52' },
          pressure: { Value: '1021' },
          wind_speed: { Value: '12' },
          wind_direction: { Value: 'W' },
          cloudCover: { Value: '15' },
          fc1_day_of_week: { Value: 'Heute' },
          fc1_high_c: { Value: '20' },
          fc1_low_c: { Value: '11' },
          fc1_icon: { Value: 'sunny' },
          fc2_day_of_week: { Value: 'Morgen' },
          fc2_high_c: { Value: '17' },
          fc2_low_c: { Value: '9' },
          fc2_icon: { Value: 'partly_cloudy' },
          fc3_day_of_week: { Value: 'So' },
          fc3_high_c: { Value: '15' },
          fc3_low_c: { Value: '8' },
          fc3_icon: { Value: 'rain' },
          fc4_day_of_week: { Value: 'Mo' },
          fc4_high_c: { Value: '19' },
          fc4_low_c: { Value: '10' },
          fc4_icon: { Value: 'sunny' },
        },
        Attributes: { alias: 'OpenWeatherMap Zuhause', room: 'Außen' },
        PossibleSets: 'update',
      },
    ],
  },
  null,
  2
);

export const DevicesView: React.FC<DevicesViewProps> = ({
  devices,
  fhemConfig,
  fhemSyncStatus,
  onUpdateFhemConfig,
  onSyncFhemNow,
  onAddDevice,
  onImportDevices,
  onUpdateReading,
  onDeleteDevice,
  onResetDevices,
  onAddToDashboard,
  onOpenConfigAnalyzer,
}) => {
  const [search, setSearch] = useState('');
  const [roomFilter, setRoomFilter] = useState('Alle');
  const [panelMode, setPanelMode] = useState<'none' | 'add' | 'import'>('none');
  const [showFhemPassword, setShowFhemPassword] = useState(false);

  // Manual device form state
  const [newName, setNewName] = useState('');
  const [newAlias, setNewAlias] = useState('');
  const [newRoom, setNewRoom] = useState('Wohnzimmer');
  const [newType, setNewType] = useState('HUEDevice');
  const [newCategory, setNewCategory] = useState<FhemDeviceCategory>('light');
  const [formError, setFormError] = useState('');

  // jsonlist2 import state
  const [jsonInput, setJsonInput] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importError, setImportError] = useState('');

  const rooms = useMemo(
    () => ['Alle', ...Array.from(new Set(devices.map((d) => d.room))).sort()],
    [devices]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      if (roomFilter !== 'Alle' && d.room !== roomFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.alias.toLowerCase().includes(q) ||
        d.fhemType.toLowerCase().includes(q) ||
        d.room.toLowerCase().includes(q)
      );
    });
  }, [devices, search, roomFilter]);

  const handleCreateDevice = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim().replace(/\s+/g, '_');
    if (!cleanName) {
      setFormError('Bitte einen gültigen FHEM-Gerätenamen angeben.');
      return;
    }
    if (devices.some((d) => d.name === cleanName)) {
      setFormError('Ein Gerät mit diesem Namen existiert bereits.');
      return;
    }

    const defaultReadings: Record<FhemDeviceCategory, Record<string, string | number>> = {
      light: { state: 'on', pct: 80 },
      climate: { 'measured-temp': 21.0, 'desired-temp': 21.5, humidity: 48, ValvePosition: 25 },
      shutter: { state: '100', pct: 100 },
      energy: { state: 'on', power: 95, energy_today: 1.2 },
      contact: { state: 'closed', battery: 'ok' },
      media: { state: 'PAUSED', currentTitle: 'Radio', currentArtist: 'Stream', Volume: 30 },
      weather: {
        state: 'T: 17.5 °C F: 55 % W: 14 km/h P: 1016 hPa',
        temp_c: 17.5,
        feelsLike: 16.8,
        condition: 'Leicht bewölkt',
        icon: 'partly_cloudy',
        humidity: 55,
        pressure: 1016,
        wind_speed: 14,
        wind_direction: 'W',
        cloudCover: 30,
        fc1_day_of_week: 'Heute',
        fc1_high_c: 19,
        fc1_low_c: 10,
        fc1_icon: 'partly_cloudy',
        fc1_pop: 15,
        fc2_day_of_week: 'Morgen',
        fc2_high_c: 16,
        fc2_low_c: 8,
        fc2_icon: 'rain',
        fc2_pop: 65,
        fc3_day_of_week: 'So',
        fc3_high_c: 21,
        fc3_low_c: 11,
        fc3_icon: 'sunny',
        fc3_pop: 5,
        fc4_day_of_week: 'Mo',
        fc4_high_c: 18,
        fc4_low_c: 9,
        fc4_icon: 'cloudy',
        fc4_pop: 20,
      },
      scene: { state: 'bereit' },
      sensor: { state: '21.5', temperature: 21.5, humidity: 46 },
    };

    const defaultSets: Record<FhemDeviceCategory, string[]> = {
      light: ['on', 'off', 'toggle', 'pct'],
      climate: ['desired-temp', 'controlMode'],
      shutter: ['on', 'off', 'stop', 'pct'],
      energy: ['on', 'off', 'toggle'],
      contact: [],
      media: ['Play', 'Pause', 'Next', 'Previous', 'Volume'],
      weather: ['update'],
      scene: ['on', 'off'],
      sensor: [],
    };

    onAddDevice({
      name: cleanName,
      alias: newAlias.trim() || cleanName.replace(/_/g, ' '),
      room: newRoom.trim() || 'Allgemein',
      fhemType: newType.trim() || 'dummy',
      category: newCategory,
      readings: defaultReadings[newCategory],
      setList: defaultSets[newCategory],
    });

    setNewName('');
    setNewAlias('');
    setFormError('');
    setPanelMode('none');
  };

  const handleRunImport = () => {
    setImportError('');
    const { devices: parsed, error } = parseFhemJsonList2(jsonInput);
    if (error) {
      setImportError(error);
      return;
    }
    onImportDevices(parsed, importMode);
    setJsonInput('');
    setPanelMode('none');
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-[1200px] mx-auto space-y-6">
        {/* Header Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
              FHEM-Geräteverwaltung
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Verwalte deine FHEM-Geräte, teste Live-Readings oder importiere direkt per{' '}
              <code className="font-mono text-xs text-slate-700 dark:text-slate-300">
                jsonlist2
              </code>{' '}
              aus deinem FHEM-Server.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenConfigAnalyzer('paste')}
              className="h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="w-4 h-4" />
              Config-Analyzer &amp; Auto-Dashboard
            </button>

            <button
              type="button"
              onClick={() => setPanelMode(panelMode === 'import' ? 'none' : 'import')}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 border transition-colors cursor-pointer whitespace-nowrap ${
                panelMode === 'import'
                  ? 'border-sky-500 bg-sky-500/12 text-sky-600 dark:text-sky-400'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <FileJson className="w-4 h-4" />
              jsonlist2-Import
            </button>

            <button
              type="button"
              onClick={() => setPanelMode(panelMode === 'add' ? 'none' : 'add')}
              className="h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Gerät anlegen
            </button>
          </div>
        </div>

        {/* FHEM Server Connection & Live JSON Sync Panel */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 mt-0.5">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  FHEM Server-Verbindung & Live-Sync
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Ruft Gerätestatus live per JSON-Anfrage (<span className="font-mono">jsonlist2&amp;XHR=1</span>) direkt von deiner FHEM-Instanz ab.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSyncFhemNow()}
                disabled={fhemSyncStatus.state === 'syncing' || !fhemConfig.serverUrl.trim()}
                className="h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-45 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {fhemSyncStatus.state === 'syncing' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                Jetzt synchronisieren
              </button>

              <button
                type="button"
                disabled={!fhemConfig.serverUrl.trim()}
                onClick={() =>
                  onUpdateFhemConfig({
                    liveSyncEnabled: !fhemConfig.liveSyncEnabled,
                    pollIntervalSec:
                      !fhemConfig.liveSyncEnabled && fhemConfig.pollIntervalSec === 0
                        ? 10
                        : fhemConfig.pollIntervalSec,
                  })
                }
                className={`h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap ${
                  fhemConfig.liveSyncEnabled
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {fhemConfig.liveSyncEnabled ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Auto-Sync stoppen
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Auto-Sync starten
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Connection Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                FHEM Server-URL
              </label>
              <input
                type="url"
                value={fhemConfig.serverUrl}
                onChange={(e) => onUpdateFhemConfig({ serverUrl: e.target.value })}
                placeholder="https://fhem.meinedomain.de oder http://192.168.178.20:8083"
                className="w-full h-9 px-3 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Benutzername (opt.)
              </label>
              <input
                type="text"
                value={fhemConfig.username}
                onChange={(e) => onUpdateFhemConfig({ username: e.target.value })}
                placeholder="fhemuser"
                autoComplete="off"
                className="w-full h-9 px-3 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Passwort (nur Sitzungsspeicher)
              </label>
              <div className="relative">
                <input
                  type={showFhemPassword ? 'text' : 'password'}
                  value={fhemConfig.password}
                  onChange={(e) => onUpdateFhemConfig({ password: e.target.value })}
                  placeholder="••••••••"
                  autoComplete="off"
                  className="w-full h-9 pl-3 pr-9 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowFhemPassword((s) => !s)}
                  aria-label={showFhemPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showFhemPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Intervall
              </label>
              <select
                value={fhemConfig.pollIntervalSec}
                onChange={(e) =>
                  onUpdateFhemConfig({ pollIntervalSec: Number(e.target.value) })
                }
                className="w-full h-9 px-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              >
                <option value={0}>Manuell</option>
                <option value={5}>Alle 5 Sek.</option>
                <option value={10}>Alle 10 Sek.</option>
                <option value={30}>Alle 30 Sek.</option>
                <option value={60}>Alle 60 Sek.</option>
              </select>
            </div>
          </div>

          {/* Advanced Sync Options */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
            <div className="md:col-span-4">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Optionaler FHEM-Filter (devspec)
              </label>
              <input
                type="text"
                value={fhemConfig.filterSpec}
                onChange={(e) => onUpdateFhemConfig({ filterSpec: e.target.value })}
                placeholder="leer = alle Geräte, z. B. room=Wohnzimmer"
                className="w-full h-8 px-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sync-Modus
              </label>
              <select
                value={fhemConfig.syncMode}
                onChange={(e) =>
                  onUpdateFhemConfig({
                    syncMode: e.target.value as 'merge' | 'replace',
                  })
                }
                className="w-full h-8 px-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              >
                <option value="merge">Zusammenführen (Status aktualisieren)</option>
                <option value="replace">Geräteliste ersetzen</option>
              </select>
            </div>

            <div className="md:col-span-5 flex flex-col justify-end gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fhemConfig.liveCommandsEnabled}
                  onChange={(e) =>
                    onUpdateFhemConfig({ liveCommandsEnabled: e.target.checked })
                  }
                  className="accent-sky-500"
                />
                <span>Schaltbefehle (<span className="font-mono">set</span>) direkt an FHEM senden</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fhemConfig.useServerProxy}
                  onChange={(e) => onUpdateFhemConfig({ useServerProxy: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>Über Server-Proxy abrufen (für öffentliche HTTPS-URLs ohne CORS)</span>
              </label>
            </div>
          </div>

          {/* Live Sync Feedback Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
            {fhemSyncStatus.state === 'error' && fhemSyncStatus.errorMessage ? (
              <div className="flex items-start gap-2 text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{fhemSyncStatus.errorMessage}</span>
              </div>
            ) : fhemSyncStatus.state === 'connected' && fhemSyncStatus.lastSyncAt ? (
              <div className="flex flex-wrap items-center justify-between gap-3 w-full">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="tabular-nums">
                    Synchronisiert um {fhemSyncStatus.lastSyncAt} · {fhemSyncStatus.syncedDeviceCount} Geräte geladen
                    {fhemSyncStatus.csrfToken ? ' · CSRF-Token erkannt' : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenConfigAnalyzer('existing')}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Dashboards daraus automatisch aufbauen
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 w-full">
                <span className="text-slate-500 dark:text-slate-400">
                  Tipp für direkten Browser-Abruf im Heimnetz: in FHEM{' '}
                  <code className="font-mono text-slate-700 dark:text-slate-300">attr WEB CORS 1</code>{' '}
                  setzen.
                </span>
                {devices.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenConfigAnalyzer('existing')}
                    className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Aktuelle {devices.length} Geräte analysieren
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* jsonlist2 Importer Panel */}
        {panelMode === 'import' && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  FHEM <span className="font-mono">jsonlist2</span> Import
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Rufe in FHEM{' '}
                  <code className="font-mono text-slate-700 dark:text-slate-300">
                    http://dein-fhem:8083/fhem?cmd=jsonlist2&amp;XHR=1
                  </code>{' '}
                  auf und füge die JSON-Ausgabe unten ein.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJsonInput(SAMPLE_JSONLIST2)}
                className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Beispiel-jsonlist2 einfügen
              </button>
            </div>

            <textarea
              rows={7}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='{"Arg":"", "Results":[ { "Name":"WZ_Licht", "Internals":{ "TYPE":"HUEDevice" }, ... } ]}'
              className="w-full p-3 rounded-xl font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
            />

            {importError && <p className="text-xs text-rose-500">{importError}</p>}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'merge'}
                    onChange={() => setImportMode('merge')}
                    className="accent-sky-500"
                  />
                  <span>Mit bestehenden Geräten zusammenführen</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="accent-sky-500"
                  />
                  <span>Geräteliste ersetzen</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPanelMode('none')}
                  className="h-9 px-3.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleRunImport}
                  disabled={!jsonInput.trim()}
                  className="h-9 px-4 rounded-lg text-xs font-medium inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Geräte importieren
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Manual Device Creation Panel */}
        {panelMode === 'add' && (
          <form
            onSubmit={handleCreateDevice}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Neues FHEM-Gerät manuell anlegen
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  FHEM-Name (define)
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="z.B. FL_Deckenlicht"
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Anzeigename (alias)
                </label>
                <input
                  type="text"
                  value={newAlias}
                  onChange={(e) => setNewAlias(e.target.value)}
                  placeholder="z.B. Flurlicht"
                  className="w-full h-9 px-3 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Raum (room)
                </label>
                <input
                  type="text"
                  value={newRoom}
                  onChange={(e) => setNewRoom(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  FHEM-Modul (TYPE)
                </label>
                <input
                  type="text"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  placeholder="HUEDevice, Shelly..."
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Kategorie
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as FhemDeviceCategory)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                >
                  <option value="light">Licht / Dimmer</option>
                  <option value="climate">Thermostat / Klima</option>
                  <option value="shutter">Rollladen</option>
                  <option value="energy">Energie / Steckdose</option>
                  <option value="sensor">Sensor</option>
                  <option value="contact">Fenster / Tür</option>
                  <option value="media">Medienplayer</option>
                  <option value="weather">Wetter</option>
                  <option value="scene">Szene / Dummy</option>
                </select>
              </div>
            </div>
            {formError && <p className="text-xs text-rose-500">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPanelMode('none')}
                className="h-9 px-3.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
              >
                Speichern
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {rooms.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoomFilter(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  roomFilter === r
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-[#151B28] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="FHEM-Gerät filtern..."
                className="w-full h-9 pl-9 pr-3 text-xs rounded-lg bg-white dark:bg-[#151B28] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={onResetDevices}
              title="Beispielgeräte wiederherstellen"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Standard
            </button>
          </div>
        </div>

        {/* High-Density FHEM Device Table */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">FHEM-Name</th>
                  <th className="py-3 px-4">Alias & Raum</th>
                  <th className="py-3 px-4">Typ</th>
                  <th className="py-3 px-4">Live-Readings (Simulierbar)</th>
                  <th className="py-3 px-4 text-right">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {filtered.map((dev) => {
                  const stateStr = String(dev.readings.state ?? '');
                  const canQuickToggle =
                    stateStr === 'on' ||
                    stateStr === 'off' ||
                    stateStr === 'open' ||
                    stateStr === 'closed' ||
                    stateStr === 'tilted';

                  const handleQuickSimToggle = () => {
                    if (stateStr === 'on') onUpdateReading(dev.name, 'state', 'off');
                    else if (stateStr === 'off') onUpdateReading(dev.name, 'state', 'on');
                    else if (stateStr === 'closed') onUpdateReading(dev.name, 'state', 'open');
                    else if (stateStr === 'open') onUpdateReading(dev.name, 'state', 'tilted');
                    else if (stateStr === 'tilted') onUpdateReading(dev.name, 'state', 'closed');
                  };

                  return (
                    <tr
                      key={dev.name}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {dev.name}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {dev.alias}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {dev.room}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {dev.fhemType}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                          {Object.entries(dev.readings)
                            .slice(0, 4)
                            .map(([k, v]) => (
                              <span key={k}>
                                <span className="text-slate-400">{k}:</span> {String(v)}
                              </span>
                            ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {canQuickToggle && (
                            <button
                              type="button"
                              onClick={handleQuickSimToggle}
                              className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              Status wechseln
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onAddToDashboard(dev)}
                            className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-sky-500/12 text-sky-600 dark:text-sky-400 hover:bg-sky-500 hover:text-white transition-colors cursor-pointer"
                          >
                            + Auf Seite
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteDevice(dev.name)}
                            aria-label={`${dev.name} löschen`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500 dark:text-slate-400">
                      Keine Geräte für diesen Filter vorhanden.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
