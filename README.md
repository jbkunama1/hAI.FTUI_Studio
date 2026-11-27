<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0ea5e9,100:8b5cf6&height=200&section=header&text=FTUI%20Studio&fontSize=64&fontColor=ffffff&animation=fadeIn&desc=Drag-and-Drop%20Dashboard-Builder%20f%C3%BCr%20FHEM%20FTUI3&descSize=18&descAlignY=72" alt="FTUI Studio Banner" width="100%" />

[![Build & Push to GHCR](https://img.shields.io/github/actions/workflow/status/jbkunama1/hAI.FTUI_Studio/docker-ghcr.yml?branch=main&logo=githubactions&logoColor=white&label=GHCR%20Build&style=for-the-badge)](https://github.com/jbkunama1/hAI.FTUI_Studio/actions/workflows/docker-ghcr.yml)
[![GHCR](https://img.shields.io/badge/GHCR-ghcr.io-2496ED?logo=github&logoColor=white&style=for-the-badge)](https://github.com/jbkunama1/hAI.FTUI_Studio/pkgs/container/hai.ftui_studio)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white&style=for-the-badge)](#-schnellstart-mit-docker)
[![Arch](https://img.shields.io/badge/amd64%20%7C%20arm64-multi--arch-FF6F00?logo=raspberrypi&logoColor=white&style=for-the-badge)](#-cicd-ghcr-workflow)

![Node](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white&style=flat-square)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black&style=flat-square)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white&style=flat-square)
![Tailwind](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=flat-square)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white&style=flat-square)
![Gemini](https://img.shields.io/badge/Gemini-8E75B2?logo=googlegemini&logoColor=white&style=flat-square)
![FHEM](https://img.shields.io/badge/FHEM-FTUI3-E6522C?style=flat-square)
![Portainer](https://img.shields.io/badge/Portainer-ready-13BEF9?logo=portainer&logoColor=white&style=flat-square)

![Last Commit](https://img.shields.io/github/last-commit/jbkunama1/hAI.FTUI_Studio?logo=git&logoColor=white&style=flat-square&color=success)
![Stars](https://img.shields.io/github/stars/jbkunama1/hAI.FTUI_Studio?style=flat-square&logo=github&color=yellow)
![Issues](https://img.shields.io/github/issues/jbkunama1/hAI.FTUI_Studio?style=flat-square&color=orange)
![Repo Size](https://img.shields.io/github/repo-size/jbkunama1/hAI.FTUI_Studio?style=flat-square&color=blueviolet)

**Visueller Drag-and-Drop-Builder für FHEM FTUI3 – mit Home-Assistant-Look, Live-Gerätesimulation, `jsonlist2`-Import und FTUI3-HTML-Export.**

[🚀 Schnellstart](#-schnellstart-mit-docker) · [🐳 Portainer](#-portainer-stack) · [⚙️ Konfiguration](#️-konfiguration) · [🔒 Sicherheit](#-sicherheitshinweise) · [🔄 CI/CD](#-cicd-ghcr-workflow)

</div>

---

## ✨ Features

| | Feature | Beschreibung |
|---|---|---|
| 🧱 | **Drag-and-Drop-Editor** | FTUI3-Dashboards visuell bauen (React 19, Vite, Tailwind CSS 4) |
| 📥 | **jsonlist2-Import** | FHEM-Geräte live per Server-Proxy synchronisieren |
| 🎮 | **Live-Simulation** | Geräte testen und `set`-Befehle direkt an FHEM senden |
| 📤 | **FTUI3-Export** | Fertiges Dashboard als HTML exportieren |
| 🤖 | **KI-Seitengenerator** | Integriertes Gemini oder eigener OpenAI-kompatibler Anbieter |
| 🥧 | **Multi-Arch** | `linux/amd64` + `linux/arm64` – läuft auch auf dem Raspberry Pi |

## 🧩 Architektur

```mermaid
flowchart LR
    B["🌐 Browser<br/>React 19 + Vite"] -->|"/api/*"| S["🟢 Express-Server<br/>Node 22"]
    S -->|"jsonlist2 / set<br/>(HTTPS)"| F["🏠 FHEM<br/>FTUI3"]
    S -->|"generate-page"| G["✨ Gemini API"]
    S -->|"custom-proxy<br/>/chat/completions"| O["🧠 OpenAI-kompatibler<br/>Anbieter"]
    B -.->|"Export"| H["📄 FTUI3-HTML"]

    style B fill:#61DAFB,stroke:#0ea5e9,color:#000
    style S fill:#339933,stroke:#166534,color:#fff
    style F fill:#E6522C,stroke:#9a3412,color:#fff
    style G fill:#8E75B2,stroke:#5b21b6,color:#fff
    style O fill:#f59e0b,stroke:#b45309,color:#000
    style H fill:#3b82f6,stroke:#1d4ed8,color:#fff
```

## 🚀 Schnellstart mit Docker

```bash
docker run -d --name ftui-studio \
  -p 3000:3000 \
  --restart unless-stopped \
  ghcr.io/jbkunama1/hai.ftui_studio:latest
```

👉 Danach: `http://<host>:3000`

Anderer Port (z. B. 8080) – `PORT` und Port-Mapping müssen übereinstimmen:

```bash
docker run -d --name ftui-studio \
  -e PORT=8080 -p 8080:8080 \
  ghcr.io/jbkunama1/hai.ftui_studio:latest
```

Mit integrierter Gemini-KI und eigenem Netzwerk:

```bash
docker run -d --name ftui-studio -p 3000:3000 \
  --network highfishNetwork \
  -e GEMINI_API_KEY=dein_api_key \
  ghcr.io/jbkunama1/hai.ftui_studio:latest
```

## 🐳 Portainer-Stack

`docker-compose.portainer.yml` als Stack einfügen:

```yaml
services:
  ftui-studio:
    image: ghcr.io/jbkunama1/hai.ftui_studio:latest
    container_name: ftui-studio
    restart: unless-stopped
    ports:
      - "${PORT:-3000}:${PORT:-3000}"
    environment:
      - NODE_ENV=production
      - PORT=${PORT:-3000}
      # - GEMINI_API_KEY=dein_api_key
    networks:
      - highfishNetwork

networks:
  highfishNetwork:
    external: true
```

> [!IMPORTANT]
> Das Netzwerk `highfishNetwork` ist als **extern** eingebunden und muss vor dem Deployment existieren – in Portainer unter *Networks* anlegen oder per `docker network create highfishNetwork`.

> 💡 **Anderer Port?** In Portainer unter *Environment variables* `PORT` setzen (z. B. `PORT=8080`). Host- und Container-Port sind identisch; ohne Angabe gilt `3000`.

> 💡 **Privates Package?** In Portainer unter *Registries* GHCR mit einem Personal Access Token (`read:packages`) hinterlegen.

## ⚙️ Konfiguration

| Variable | Standard | Beschreibung |
|---|---|---|
| `PORT` | `3000` | Port von Server, Host-Mapping (Compose) und Healthcheck |
| `NODE_ENV` | `production` (Image) | Betriebsmodus |
| `GEMINI_API_KEY` | – | Optional, nur für die integrierte Gemini-KI |

## 🔌 API-Endpunkte

| Methode | Endpunkt | Zweck |
|---|---|---|
| ![GET](https://img.shields.io/badge/GET-22c55e?style=flat-square) | `/api/health` | Healthcheck (`{"status":"ok"}`) |
| ![POST](https://img.shields.io/badge/POST-3b82f6?style=flat-square) | `/api/ai/generate-page` | Seitengenerierung via Gemini |
| ![POST](https://img.shields.io/badge/POST-3b82f6?style=flat-square) | `/api/ai/custom-proxy` | Proxy zu eigenem OpenAI-kompatiblem Anbieter |
| ![POST](https://img.shields.io/badge/POST-3b82f6?style=flat-square) | `/api/fhem/sync` | FHEM `jsonlist2` abrufen |
| ![POST](https://img.shields.io/badge/POST-3b82f6?style=flat-square) | `/api/fhem/command` | FHEM-`set`-Befehl senden |

## 🔒 Sicherheitshinweise

> [!WARNING]
> Die Proxys akzeptieren nur **öffentliche HTTPS-Ziele**. `localhost`, `.local`, `.internal` sowie private und Link-Local-IPs werden blockiert (SSRF-Schutz).

- 🏠 **FHEM im LAN:** Server-URL direkt im Browser ansprechen oder FHEM per Reverse-Proxy (z. B. Cloudflare Tunnel) über HTTPS bereitstellen.
- 🔑 **Zugangsdaten** gehören nicht in die URL; sie werden per Basic Auth weitergereicht.
- 🛡️ Der Container läuft als **Nicht-Root-User** (`node`) und hat einen **Healthcheck** (nutzt den konfigurierten `PORT`).

## 🛠️ Entwicklung

```bash
npm install --legacy-peer-deps
cp .env.example .env   # GEMINI_API_KEY eintragen (optional)
npm run dev            # http://localhost:3000
npm run lint           # TypeScript-Check
npm run build          # Produktions-Build (Vite)
```

> 💡 Das Repo enthält nur eine `bun.lock`. `--legacy-peer-deps` verhindert Peer-Konflikte (z. B. `vite` ↔ `esbuild`); der Docker-Build setzt das Flag bereits.

Lokaler Docker-Build:

```bash
docker build -t ftui-studio .
docker run --rm -p 3000:3000 ftui-studio
```

## 🔄 CI/CD: GHCR-Workflow

```mermaid
flowchart LR
    A["📝 Push / PR / Tag"] --> B["📦 Checkout"]
    B --> C["🧰 QEMU + Buildx"]
    C --> D{"Pull Request?"}
    D -- "Ja" --> E["🔨 Nur Build"]
    D -- "Nein" --> F["🔐 GHCR-Login"]
    F --> G["🚀 Build & Push<br/>amd64 + arm64"]

    style A fill:#8b5cf6,color:#fff
    style E fill:#f59e0b,color:#000
    style G fill:#22c55e,color:#000
```

Der Workflow `.github/workflows/docker-ghcr.yml` pusht nach `ghcr.io/jbkunama1/hai.ftui_studio`.

| Auslöser | Verhalten | Tags |
|---|---|---|
| 🟢 Push auf `main` | Build + Push | `main`, `latest`, `sha-<hash>` |
| 🏷️ Tag `vX.Y.Z` | Build + Push | `X.Y.Z`, `X.Y`, `sha-<hash>` |
| 🔀 Pull Request | nur Build (kein Push) | `pr-<nr>` |
| 🖐️ Manuell | Build + Push | wie Branch |

> [!IMPORTANT]
> Unter *Settings → Actions → General → Workflow permissions* **Read and write** aktivieren. Beim ersten Push das Package unter *Packages → Package settings* mit dem Repo verknüpfen und ggf. auf *Public* stellen.

Release erstellen:

```bash
git tag v1.0.0 && git push origin v1.0.0
```

## 📁 Projektstruktur

```
.
├── .github/workflows/docker-ghcr.yml   # CI: Build & Push nach GHCR
├── src/                                # React-Frontend
├── server.ts                           # Express-Server + Proxys
├── Dockerfile                          # Multi-Stage, Non-Root, PORT-Healthcheck
├── docker-compose.portainer.yml        # Portainer-Stack (highfishNetwork)
└── .env.example
```

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:8b5cf6,100:0ea5e9&height=100&section=footer" alt="Footer" width="100%" />

</div>
