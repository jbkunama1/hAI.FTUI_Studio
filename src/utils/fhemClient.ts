import { parseFhemJsonList2 } from '../data/defaultFhemDevices';
import { FhemConnectionConfig, FhemDevice } from '../types/ftui';

export interface FhemSyncResult {
  devices: FhemDevice[];
  csrfToken: string | null;
  rawCount: number;
}

export function normalizeFhemBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.endsWith('/fhem')) {
    return trimmed.slice(0, -5);
  }
  return trimmed;
}

function buildBasicAuthHeader(username: string, password: string): string | null {
  if (!username.trim() && !password) return null;
  const raw = `${username}:${password}`;
  try {
    const bytes = new TextEncoder().encode(raw);
    let binary = '';
    for (const b of bytes) binary += String.fromCharCode(b);
    return `Basic ${btoa(binary)}`;
  } catch {
    return `Basic ${btoa(raw)}`;
  }
}

export async function fetchFhemDevicesLive(
  config: FhemConnectionConfig
): Promise<FhemSyncResult> {
  const baseUrl = normalizeFhemBaseUrl(config.serverUrl);
  if (!baseUrl) {
    throw new Error('Bitte gib zuerst die FHEM Server-URL ein (z. B. http://192.168.178.20:8083).');
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new Error('Ungültige FHEM Server-URL. Bitte inklusive http:// oder https:// angeben.');
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('Es werden nur http:// oder https:// URLs unterstützt.');
  }

  const filterSpec = config.filterSpec.trim();
  const cmd = filterSpec ? `jsonlist2 ${filterSpec}` : 'jsonlist2';

  if (config.useServerProxy) {
    const res = await fetch('/api/fhem/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serverUrl: baseUrl,
        username: config.username,
        password: config.password,
        filterSpec,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Server-Proxy meldete HTTP ${res.status}.`);
    }

    const rawText = typeof data.raw === 'string' ? data.raw : JSON.stringify(data.payload ?? data);
    const { devices, error } = parseFhemJsonList2(rawText);
    if (error) throw new Error(error);

    return {
      devices,
      csrfToken: typeof data.csrfToken === 'string' && data.csrfToken ? data.csrfToken : null,
      rawCount: devices.length,
    };
  }

  // Direct browser JSON request to FHEMWEB
  const endpoint = new URL(`${baseUrl}/fhem`);
  endpoint.searchParams.set('cmd', cmd);
  endpoint.searchParams.set('XHR', '1');

  const headers: Record<string, string> = {
    Accept: 'application/json, text/plain, */*',
  };
  const auth = buildBasicAuthHeader(config.username, config.password);
  if (auth) {
    headers['Authorization'] = auth;
  }

  let res: Response;
  try {
    res = await fetch(endpoint.toString(), {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
    const isHttpTarget = parsedUrl.protocol === 'http:';
    if (isHttpsPage && isHttpTarget) {
      throw new Error(
        'Direkter HTTP-Abruf wurde vom Browser blockiert (Mixed Content auf einer HTTPS-Seite). Nutze HTTPS für FHEM oder starte FTUI Studio später direkt in deinem lokalen Server-Stack.'
      );
    }
    throw new Error(
      'FHEM-Instanz nicht erreichbar oder durch CORS blockiert. Prüfe in FHEM „attr WEB CORS 1“ oder aktiviere für öffentliche HTTPS-FHEM-URLs den Server-Proxy.'
    );
  }

  if (res.status === 401 || res.status === 403) {
    throw new Error('Authentifizierung fehlgeschlagen (HTTP 401/403). Bitte Benutzername und Passwort prüfen.');
  }
  if (!res.ok) {
    throw new Error(`FHEM antwortete mit HTTP ${res.status}.`);
  }

  const csrfToken = res.headers.get('X-FHEM-csrfToken');
  const rawText = await res.text();
  const { devices, error } = parseFhemJsonList2(rawText);
  if (error) {
    throw new Error(error);
  }

  return {
    devices,
    csrfToken,
    rawCount: devices.length,
  };
}

export async function sendFhemLiveCommand(params: {
  config: FhemConnectionConfig;
  csrfToken: string | null;
  deviceName: string;
  reading: string;
  value: string | number;
}): Promise<void> {
  const { config, csrfToken, deviceName, reading, value } = params;
  const baseUrl = normalizeFhemBaseUrl(config.serverUrl);
  if (!baseUrl || !deviceName) return;

  // Map standard dashboard reading updates to authentic FHEM `set` commands
  let fhemCmd: string;
  if (reading === 'state') {
    fhemCmd = `set ${deviceName} ${value}`;
  } else if (reading === 'pct') {
    fhemCmd = `set ${deviceName} pct ${value}`;
  } else if (reading === 'desired-temp') {
    fhemCmd = `set ${deviceName} desired-temp ${value}`;
  } else if (reading === 'Volume') {
    fhemCmd = `set ${deviceName} Volume ${value}`;
  } else {
    fhemCmd = `set ${deviceName} ${reading} ${value}`;
  }

  if (config.useServerProxy) {
    const res = await fetch('/api/fhem/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serverUrl: baseUrl,
        username: config.username,
        password: config.password,
        csrfToken,
        command: fhemCmd,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || `FHEM-Befehl fehlgeschlagen (HTTP ${res.status}).`);
    }
    return;
  }

  const endpoint = new URL(`${baseUrl}/fhem`);
  endpoint.searchParams.set('cmd', fhemCmd);
  endpoint.searchParams.set('XHR', '1');
  if (csrfToken) {
    endpoint.searchParams.set('fwcsrf', csrfToken);
  }

  const headers: Record<string, string> = {};
  const auth = buildBasicAuthHeader(config.username, config.password);
  if (auth) {
    headers['Authorization'] = auth;
  }

  const res = await fetch(endpoint.toString(), {
    method: 'POST',
    headers,
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`FHEM-Befehl fehlgeschlagen (HTTP ${res.status}).`);
  }
}
