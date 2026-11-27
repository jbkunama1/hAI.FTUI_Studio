# FTUI Studio

[![Build & Push Docker Image to GHCR](https://github.com/jbkunama1/hAI.FTUI_Studio/actions/workflows/docker-ghcr.yml/badge.svg)](https://github.com/jbkunama1/hAI.FTUI_Studio/actions/workflows/docker-ghcr.yml)

Visueller Drag-and-Drop-Dashboard-Builder für **FHEM FTUI3** mit Home-Assistant-Look, Live-Gerätesimulation, `jsonlist2`-Import und FTUI3-HTML-Export.

## Features

- Drag-and-Drop-Editor für FTUI3-Dashboards (React 19, Vite, Tailwind CSS 4)
- Import der FHEM-Geräte per `jsonlist2` (Live-Sync über Server-Proxy)
- Live-Gerätesimulation und `set`-Befehle an FHEM
- Export als FTUI3-HTML
- KI-Seitengenerator: integriertes Gemini oder eigener OpenAI-kompatibler Anbieter (`/chat/completions`)
- Multi-Arch-Image (`linux/amd64`, `linux/arm64`) – läuft auch auf Raspberry Pi

## Schnellstart mit Docker

```bash
docker run -d --name ftui-studio \
  -p 3000:3000 \
  --restart unless-stopped \
  ghcr.io/jbkunama1/hai.ftui_studio:latest
```

Danach: `http://<host>:3000`

Mit integrierter Gemini-KI:

```bash
docker run -d --name ftui-studio -p 3000:3000 \
  -e GEMINI_API_KEY=dein_api_key \
  ghcr.io/jbkunama1/hai.ftui_studio:latest
```

## Portainer-Stack

`docker-compose.portainer.yml` als Stack einfügen:

```yaml
services:
  ftui-studio:
    image: ghcr.io/jbkunama1/hai.ftui_studio:latest
    container_name: ftui-studio
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      # - GEMINI_API_KEY=dein_api_key
```

Ist das Package privat, in Portainer unter *Registries* GHCR mit einem Personal Access Token (`read:packages`) hinterlegen.

## Konfiguration

| Variable | Standard | Beschreibung |
|---|---|---|
| `PORT` | `3000` | Port des Servers |
| `NODE_ENV` | `production` (Image) | Betriebsmodus |
| `GEMINI_API_KEY` | – | Optional, nur für die integrierte Gemini-KI |

## API-Endpunkte

| Endpunkt | Zweck |
|---|---|
| `GET /api/health` | Healthcheck (`{"status":"ok"}`) |
| `POST /api/ai/generate-page` | Seitengenerierung via Gemini |
| `POST /api/ai/custom-proxy` | Proxy zu eigenem OpenAI-kompatiblem Anbieter |
| `POST /api/fhem/sync` | FHEM `jsonlist2` abrufen |
| `POST /api/fhem/command` | FHEM-`set`-Befehl senden |

## Sicherheitshinweise

- Die Proxys akzeptieren nur **öffentliche HTTPS-Ziele**. `localhost`, `.local`, `.internal` und private/Link-Local-IPs werden blockiert (SSRF-Schutz).
- Für FHEM im LAN: Server-URL direkt im Browser ansprechen oder FHEM per Reverse-Proxy (z. B. Cloudflare Tunnel) über HTTPS bereitstellen.
- Zugangsdaten gehören nicht in die URL; sie werden per Basic Auth weitergereicht.
- Der Container läuft als Nicht-Root-User (`node`) und hat einen Healthcheck.

## Entwicklung

```bash
npm install
cp .env.example .env   # GEMINI_API_KEY eintragen (optional)
npm run dev            # http://localhost:3000
npm run lint           # TypeScript-Check
npm run build          # Produktions-Build (Vite)
```

## Docker-Build lokal

```bash
docker build -t ftui-studio .
docker run --rm -p 3000:3000 ftui-studio
```

## CI/CD: GHCR-Workflow

Der Workflow `.github/workflows/docker-ghcr.yml` baut das Image multi-arch und pusht es nach `ghcr.io/jbkunama1/hai.ftui_studio`.

| Auslöser | Verhalten | Tags |
|---|---|---|
| Push auf `main` | Build + Push | `main`, `latest`, `sha-<hash>` |
| Tag `vX.Y.Z` | Build + Push | `X.Y.Z`, `X.Y`, `sha-<hash>` |
| Pull Request | nur Build (kein Push) | `pr-<nr>` |
| Manuell | Build + Push | wie Branch |

Voraussetzung: *Settings → Actions → General → Workflow permissions* auf **Read and write**. Beim ersten Push das Package unter *Packages → Package settings* mit dem Repo verknüpfen und ggf. auf *Public* stellen.

Release erstellen:

```bash
git tag v1.0.0 && git push origin v1.0.0
```

## Projektstruktur

```
.
├── .github/workflows/docker-ghcr.yml   # CI: Build & Push nach GHCR
├── src/                                # React-Frontend
├── server.ts                           # Express-Server + Proxys
├── Dockerfile                          # Multi-Stage, Non-Root
├── docker-compose.portainer.yml        # Portainer-Stack
└── .env.example
```
