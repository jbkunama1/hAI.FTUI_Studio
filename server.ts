import 'dotenv/config';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // link-local
    }
    if (lower.startsWith('::ffff:')) {
      return isBlockedIp(lower.slice(7));
    }
    return false;
  }

  return true;
}

async function validatePublicHttpsBaseUrl(rawUrl: string, requiredSuffix?: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Ungültige Server-URL.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(
      'Der Server-Proxy erlaubt aus Sicherheitsgründen nur öffentliche HTTPS-Endpunkte. Lokale Netzadressen (z. B. 192.168.x.x oder localhost) bitte direkt im Browser ohne Proxy ansprechen.'
    );
  }

  if (parsed.username || parsed.password) {
    throw new Error('Zugangsdaten direkt in der URL sind nicht zulässig.');
  }

  if (requiredSuffix && !parsed.pathname.endsWith(requiredSuffix)) {
    throw new Error(`Der Endpunkt muss auf ${requiredSuffix} enden.`);
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Lokale oder interne Hosts sind über den Server-Proxy nicht erlaubt.');
  }

  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new Error('Private oder lokale IP-Adressen sind über den Server-Proxy nicht erlaubt.');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isBlockedIp(r.address))) {
    throw new Error('Ziel-Host löst auf eine nicht erlaubte private oder lokale IP-Adresse auf.');
  }

  return parsed;
}

function encodeBasicAuth(username: unknown, password: unknown): string | null {
  const user = typeof username === 'string' ? username : '';
  const pass = typeof password === 'string' ? password : '';
  if (!user && !pass) return null;
  return `Basic ${Buffer.from(`${user}:${pass}`, 'utf8').toString('base64')}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // AI provider availability check (never returns any API key)
  app.get('/api/ai/status', (_req, res) => {
    const serverCustomBaseUrl = (process.env.CUSTOM_LLM_BASE_URL || '').trim();
    const serverCustomModel = (process.env.CUSTOM_LLM_MODEL || '').trim();
    const serverCustomHasKey = Boolean((process.env.CUSTOM_LLM_API_KEY || '').trim());
    res.json({
      builtinAvailable: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      serverCustomLlmConfigured: Boolean(serverCustomBaseUrl && serverCustomHasKey),
      serverCustomLlmBaseUrl: serverCustomBaseUrl || undefined,
      serverCustomLlmModel: serverCustomModel || undefined,
    });
  });

  // 1. Built-in Server-Side Gemini Page Generator
  app.post('/api/ai/generate-page', async (req, res) => {
    try {
      const { prompt, systemPrompt } = req.body ?? {};
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 4000) {
        res.status(400).json({ error: 'Bitte gib eine gültige Beschreibung für die gewünschte Seite ein.' });
        return;
      }
      if (typeof systemPrompt !== 'string' || !systemPrompt.trim() || systemPrompt.length > 40000) {
        res.status(400).json({ error: 'Ungültiger Gerätekontext.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Für die integrierte KI ist kein serverseitiger API-Schlüssel hinterlegt. Du kannst stattdessen oben auf „Eigener Anbieter“ wechseln und deine eigene URL samt API-Key eintragen.',
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt.trim(),
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
        },
      });

      const text = response.text;
      if (!text) {
        res.status(502).json({ error: 'Die KI hat keine verwertbare Antwort zurückgegeben.' });
        return;
      }

      res.json({ text });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fehler bei der KI-Generierung.';
      res.status(502).json({ error: msg });
    }
  });

  // 2. Hardened Public HTTPS Proxy for User-Provided OpenAI-Compatible APIs (when browser CORS blocks)
  app.post('/api/ai/custom-proxy', async (req, res) => {
    try {
      const { endpoint, apiKey, payload } = req.body ?? {};
      if (typeof endpoint !== 'string' || !endpoint.trim()) {
        res.status(400).json({ error: 'Bitte eine API-URL angeben.' });
        return;
      }
      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.messages)) {
        res.status(400).json({ error: 'Ungültige Anfrage-Nutzlast.' });
        return;
      }

      const validatedUrl = await validatePublicHttpsBaseUrl(endpoint.trim(), '/chat/completions');

      let resolvedKey = typeof apiKey === 'string' ? apiKey.trim() : '';
      // Optional server-side env fallback strictly when target origin matches CUSTOM_LLM_BASE_URL
      if (!resolvedKey && process.env.CUSTOM_LLM_API_KEY && process.env.CUSTOM_LLM_BASE_URL) {
        try {
          const envUrl = new URL(process.env.CUSTOM_LLM_BASE_URL.trim());
          if (envUrl.origin === validatedUrl.origin) {
            resolvedKey = process.env.CUSTOM_LLM_API_KEY.trim();
          }
        } catch {
          // Ignore malformed env URL
        }
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Title': 'FTUI Studio',
      };
      if (resolvedKey) {
        headers['Authorization'] = `Bearer ${resolvedKey}`;
      }

      const modelName = String(payload.model || '').trim();
      const isReasoningModel = /^(o1|o3|o4|gpt-5|deepseek-reasoner)/i.test(modelName);
      const upstreamBody: Record<string, unknown> = {
        model: modelName,
        messages: payload.messages,
      };
      if (!isReasoningModel && typeof payload.temperature === 'number') {
        upstreamBody.temperature = payload.temperature;
      }
      if (typeof payload.max_tokens === 'number' && payload.max_tokens > 0) {
        upstreamBody.max_tokens = Math.min(8192, Math.round(payload.max_tokens));
      }

      const upstream = await fetch(validatedUrl.toString(), {
        method: 'POST',
        headers,
        body: JSON.stringify(upstreamBody),
        redirect: 'error',
        signal: AbortSignal.timeout(60000),
      });

      const rawText = await upstream.text();
      let data: unknown = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!upstream.ok) {
        const errObj = (data as { error?: { message?: string } | string; message?: string })?.error;
        const message =
          typeof errObj === 'object' && errObj?.message
            ? errObj.message
            : typeof errObj === 'string'
            ? errObj
            : typeof (data as { message?: string })?.message === 'string'
            ? (data as { message: string }).message
            : upstream.status === 401 || upstream.status === 403
            ? 'API-Key wurde vom KI-Anbieter abgelehnt (HTTP 401/403). Bitte Key und Berechtigungen prüfen.'
            : upstream.status === 404
            ? `Endpunkt oder Modell „${modelName}“ nicht gefunden (HTTP 404). Bitte Basis-URL und Modellnamen prüfen.`
            : `KI-Anbieter antwortete mit Status ${upstream.status}.`;
        res.status(upstream.status).json({ error: message });
        return;
      }

      res.json(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Proxy-Anfrage fehlgeschlagen.';
      res.status(400).json({ error: msg });
    }
  });

  // 2b. Hardened Public HTTPS Proxy to list models & test custom OpenAI-compatible LLM credentials
  app.post('/api/ai/custom-models', async (req, res) => {
    try {
      const { endpoint, apiKey } = req.body ?? {};
      if (typeof endpoint !== 'string' || !endpoint.trim()) {
        res.status(400).json({ error: 'Bitte eine API-URL angeben.' });
        return;
      }

      const validatedUrl = await validatePublicHttpsBaseUrl(endpoint.trim(), '/models');

      let resolvedKey = typeof apiKey === 'string' ? apiKey.trim() : '';
      if (!resolvedKey && process.env.CUSTOM_LLM_API_KEY && process.env.CUSTOM_LLM_BASE_URL) {
        try {
          const envUrl = new URL(process.env.CUSTOM_LLM_BASE_URL.trim());
          if (envUrl.origin === validatedUrl.origin) {
            resolvedKey = process.env.CUSTOM_LLM_API_KEY.trim();
          }
        } catch {
          // Ignore malformed env URL
        }
      }

      const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Title': 'FTUI Studio',
      };
      if (resolvedKey) {
        headers['Authorization'] = `Bearer ${resolvedKey}`;
      }

      const upstream = await fetch(validatedUrl.toString(), {
        method: 'GET',
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });

      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const errObj = (data as { error?: { message?: string } | string })?.error;
        const message =
          typeof errObj === 'object' && errObj?.message
            ? errObj.message
            : typeof errObj === 'string'
            ? errObj
            : upstream.status === 401 || upstream.status === 403
            ? 'API-Key ungültig oder nicht autorisiert (HTTP 401/403).'
            : `Modellabruf fehlgeschlagen (HTTP ${upstream.status}).`;
        res.status(upstream.status).json({ error: message });
        return;
      }

      const rawList = Array.isArray((data as { data?: unknown[] })?.data)
        ? (data as { data: Array<{ id?: string }> }).data
        : Array.isArray(data)
        ? (data as Array<{ id?: string }>)
        : [];

      const models = rawList
        .map((m) => (typeof m?.id === 'string' ? m.id.trim() : ''))
        .filter(Boolean)
        .slice(0, 120);

      res.json({ models });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verbindungstest fehlgeschlagen.';
      res.status(400).json({ error: msg });
    }
  });

  // 3. Hardened Public HTTPS Proxy for FHEM Live JSON Sync (jsonlist2)
  app.post('/api/fhem/sync', async (req, res) => {
    try {
      const { serverUrl, username, password, filterSpec } = req.body ?? {};
      if (typeof serverUrl !== 'string' || !serverUrl.trim()) {
        res.status(400).json({ error: 'Bitte eine FHEM Server-URL angeben.' });
        return;
      }

      const cleanBase = serverUrl.trim().replace(/\/+$/, '').replace(/\/fhem$/, '');
      const validated = await validatePublicHttpsBaseUrl(cleanBase);

      const safeFilter =
        typeof filterSpec === 'string' && /^[a-zA-Z0-9_=.,:\-\s]{0,120}$/.test(filterSpec.trim())
          ? filterSpec.trim()
          : '';

      const basePath = validated.pathname.replace(/\/+$/, '');
      const target = new URL(`${basePath}/fhem`, validated.origin);
      target.searchParams.set('cmd', safeFilter ? `jsonlist2 ${safeFilter}` : 'jsonlist2');
      target.searchParams.set('XHR', '1');

      const headers: Record<string, string> = {
        Accept: 'application/json, text/plain, */*',
      };
      const authHeader = encodeBasicAuth(username, password);
      if (authHeader) {
        headers['Authorization'] = authHeader;
      }

      const upstream = await fetch(target.toString(), {
        method: 'GET',
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });

      if (upstream.status === 401 || upstream.status === 403) {
        res.status(upstream.status).json({
          error: 'Authentifizierung bei FHEM fehlgeschlagen (HTTP 401/403).',
        });
        return;
      }

      if (!upstream.ok) {
        res.status(upstream.status).json({
          error: `FHEM antwortete mit HTTP ${upstream.status}.`,
        });
        return;
      }

      const csrfToken = upstream.headers.get('X-FHEM-csrfToken') || '';
      const raw = await upstream.text();
      res.json({ raw, csrfToken });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'FHEM-Synchronisation fehlgeschlagen.';
      res.status(400).json({ error: msg });
    }
  });

  // 4. Hardened Public HTTPS Proxy for FHEM Live `set` Commands
  app.post('/api/fhem/command', async (req, res) => {
    try {
      const { serverUrl, username, password, csrfToken, command } = req.body ?? {};
      if (typeof serverUrl !== 'string' || !serverUrl.trim()) {
        res.status(400).json({ error: 'Bitte eine FHEM Server-URL angeben.' });
        return;
      }
      if (
        typeof command !== 'string' ||
        !/^set\s+[a-zA-Z0-9_.-]+(?:\s+[a-zA-Z0-9_.:+-]+){1,4}$/.test(command.trim())
      ) {
        res.status(400).json({ error: 'Ungültiges FHEM set-Befehlsformat.' });
        return;
      }

      const cleanBase = serverUrl.trim().replace(/\/+$/, '').replace(/\/fhem$/, '');
      const validated = await validatePublicHttpsBaseUrl(cleanBase);

      const basePath = validated.pathname.replace(/\/+$/, '');
      const target = new URL(`${basePath}/fhem`, validated.origin);
      target.searchParams.set('cmd', command.trim());
      target.searchParams.set('XHR', '1');
      if (typeof csrfToken === 'string' && csrfToken.trim()) {
        target.searchParams.set('fwcsrf', csrfToken.trim());
      }

      const headers: Record<string, string> = {};
      const authHeader = encodeBasicAuth(username, password);
      if (authHeader) {
        headers['Authorization'] = authHeader;
      }

      const upstream = await fetch(target.toString(), {
        method: 'POST',
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      });

      if (!upstream.ok) {
        res.status(upstream.status).json({
          error: `FHEM-Befehl abgelehnt (HTTP ${upstream.status}).`,
        });
        return;
      }

      res.json({ ok: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'FHEM-Befehl fehlgeschlagen.';
      res.status(400).json({ error: msg });
    }
  });

  if (IS_PROD) {
    const distPath =
      path.basename(__dirname) === 'dist' ? __dirname : path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FTUI Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
