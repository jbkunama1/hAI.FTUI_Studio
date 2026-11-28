<div align="center">

<img src="src/assets/images/ftui_studio_banner_1795861248454.jpg" alt="FTUI Studio — Visueller FHEM FTUI3 Dashboard Builder" width="100%" />

# 🏠 FTUI Studio
### ✨ Visueller Drag-&-Drop Dashboard Builder für FHEM FTUI3 im modernen Home-Assistant-Stil

<p>
  <a href="#-deployment-im-heimnetz-docker--ghcr--portainer">
    <img src="https://img.shields.io/badge/Docker-Multi--Arch%20(amd64%20%7C%20arm64)-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Multi-Arch" />
  </a>
  <a href=".github/workflows/docker-ghcr.yml">
    <img src="https://img.shields.io/badge/GHCR-GitHub%20Container%20Registry-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GHCR Workflow" />
  </a>
  <a href="docker-compose.portainer.yml">
    <img src="https://img.shields.io/badge/Portainer-Stack%20Ready-13BEF9?style=for-the-badge&logo=portainer&logoColor=white" alt="Portainer Ready" />
  </a>
  <a href="#-laufendes-fhem-einbinden">
    <img src="https://img.shields.io/badge/FHEM-FTUI3%20%26%20jsonlist2-F59E0B?style=for-the-badge&logo=homeassistant&logoColor=white" alt="FHEM FTUI3" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Express-Node.js%2022-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22" />
  <img src="https://img.shields.io/badge/Widgets-13%20Templates-10B981?style=flat-square&logo=iconify&logoColor=white" alt="13 Widget Templates" />
  <img src="https://img.shields.io/badge/KI--Assistent-BYOK%20%7C%20Ollama%20%7C%20Gemini-8B5CF6?style=flat-square&logo=openai&logoColor=white" alt="AI Assistant" />
  <img src="https://img.shields.io/badge/Betrieb-100%25%20LAN--f%C3%A4hig-EC4899?style=flat-square&logo=linux&logoColor=white" alt="LAN Ready" />
</p>

<p>
  <a href="#-highlights--funktionen">✨ Funktionen</a> •
  <a href="#-vorgefertigte-widget-templates">🧩 Widgets</a> •
  <a href="#-architektur--datenfluss">🗺️ Architektur</a> •
  <a href="#-deployment-im-heimnetz-docker--ghcr--portainer">🐳 Docker & Portainer</a> •
  <a href="#-laufendes-fhem-einbinden">🔌 FHEM Live-Sync</a> •
  <a href="#-ki-assistent-konfigurieren">🤖 KI-Assistent</a> •
  <a href="#-lokale-entwicklung">🛠️ Entwicklung</a>
</p>

</div>

---

## 🎯 Worum geht es?

**FTUI Studio** ist ein moderner, browserbasierter **Visual Builder für FHEM Tablet UI 3 (FTUI3)**. Statt `<ftui-grid-tile>`-Layouts von Hand in HTML zusammenzuschreiben, verbindest du deine echte FHEM-Instanz, ziehst deine Geräte per **Drag & Drop** auf ein responsives Kachelraster im **Home-Assistant-Look** und exportierst am Ende eine fertige, direkt nutzbare **FTUI3 `index.html`** für deinen FHEM-Server.

---

## ✨ Highlights & Funktionen

| Bereich | Beschreibung |
| :--- | :--- |
| 🖱️ **Drag-&-Drop Raster-Editor** | Platziere FHEM-Geräte oder Widget-Templates frei im 4-, 6- oder 8-Spalten-Raster, ändere Kachelgrößen per Ziehen und verwalte beliebig viele Dashboard-Seiten. |
| ↩️ **Undo / Redo Verlauf** | Bis zu **40 Schritte** rückgängig machen & wiederholen per Toolbar oder Tastenkürzel (`Strg+Z`, `Strg+Y` / `Strg+Umschalt+Z`, `Entf`). |
| 🎨 **Seitenhintergründe & Themes** | Wähle pro Seite aus kuratierten Galerie-Wallpapern, 5 dezenten CSS-Mustern oder eigenen Bild-URLs inkl. Weichzeichner, Abdunklung sowie **Dark & Light Mode**. |
| 🔌 **FHEM Live-Sync & Steuerung** | Lädt echte Geräte & Readings direkt per `jsonlist2&XHR=1` (manuell oder Auto-Polling alle 5–60 Sek.) und sendet optional `set`-Befehle inkl. `X-FHEM-csrfToken` live an FHEM. |
| 🌦️ **Detail-Wetter-Anzeige** | Vorgefertigtes Template speziell für FHEM-Module wie `Weather`, `OpenWeatherMap` und `PROPLANTA` mit gefühlter Temperatur, Wind, Luftdruck, Bewölkung & interaktiver 3/4-Tage-Vorhersage. |
| 🤖 **KI-Seiten-Assistent** | Beschreibe deine Wunschseite in normaler Sprache (*„Bau mir eine Wohnzimmer-Seite mit Licht, Heizung und Wetter“*) — die KI nutzt ausschließlich deine vorhandenen FHEM-Geräte. Freie Anbieterwahl (OpenAI, OpenRouter, Groq, Mistral, lokales Ollama oder Gemini). |
| 📤 **Sofortiger FTUI3-Export** | Live-Code-Vorschau für jede einzelne Kachel, Multi-Page-`index.html`-Download inkl. Hintergrund-CSS sowie Projekt-Backup als `.json`. |

---

## 🧩 Vorgefertigte Widget-Templates

Alle 13 Kacheln sind interaktiv in der Vorschau testbar und erzeugen sauberes FTUI3-HTML:

| Emoji | Widget-Template | FTUI3-Elemente | Standardgröße | Typische FHEM-Module |
| :---: | :--- | :--- | :---: | :--- |
| 💡 | **Licht & Dimmer** | `<ftui-switch>` + `<ftui-slider>` | `2×1` | `HUEDevice`, `MQTT2_DEVICE`, `Zigbee` |
| 🔘 | **Schalter / Taster** | `<ftui-switch>` | `1×1` | `Shelly`, `dummy`, `IT`, `HM-LC-Sw` |
| 🌡️ | **Thermostat** | `<ftui-knob>` + `<ftui-label>` | `2×2` | `HM-CC-RT-DN`, `MAX`, `CUL_HM`, `ZWave` |
| 🪟 | **Rollladen** | `<ftui-slider>` + `<ftui-button>` | `2×1` | `HM-LC-Bl1PBU-FM`, `Shelly2.5`, `Somfy` |
| 📈 | **Sensor / Messwert** | `<ftui-label>` + Sparkline | `2×1` | `HM-WDS40-TH-I`, `ModbusAttr`, `LaCrosse` |
| ⚡ | **Energie & Leistung** | `<ftui-label>` + `<ftui-switch>` | `2×1` | `Shelly`, `Tasmota`, `OBIS`, `Stromzähler` |
| 🚪 | **Fenster / Tür** | `<ftui-icon>` + `<ftui-label>` | `1×1` | `HM-Sec-SCo`, `HM-Sec-RHS`, `Aqara` |
| ⛅ | **Wetterkarte** | `<ftui-weather>` | `2×2` | `PROPLANTA`, `DWD_OpenData` |
| 🌦️ | **Wetter-Anzeige** *(Neu)* | `<ftui-weather>` + Detail-Telemetry & 4-Tage-Vorhersage | `3×2` | `Weather`, `OpenWeatherMap`, `PROPLANTA` |
| 🎵 | **Medienplayer** | `<ftui-button>` + `<ftui-slider>` | `2×1` | `SONOSPLAYER`, `MPD`, `Spotify` |
| 📊 | **Verlaufsdiagramm** | `<ftui-chart>` + `<ftui-chart-data>` | `3×2` | `FileLog`, `DbLog` |
| 🕒 | **Uhr & Datum** | `<ftui-clock>` | `2×1` | Lokalzeit (kein FHEM-Gerät nötig) |
| 🎬 | **Szene / Aktion** | `<ftui-button>` | `1×1` | `LightScene`, `dummy`, `notify`, `DOIF` |

---

## 🗺️ Architektur & Datenfluss

```mermaid
flowchart LR
    subgraph LAN["🏠 Dein Heimnetz / Server-Stack"]
        FHEM["⚡ FHEM Server<br/>(:8083 · jsonlist2 & set)"]
        DOCKER["🐳 FTUI Studio Container<br/>(Portainer · Port 3000)"]
        OLLAMA["🧠 Optional: Lokales Ollama<br/>oder externer KI-Anbieter"]
    end

    BROWSER["🖥️ Browser<br/>Drag & Drop Editor + Vorschau"]
    EXPORT["📄 Fertige FTUI3 index.html<br/>(/opt/fhem/www/ftui/)"]

    BROWSER <-->|"HTTP im LAN"| DOCKER
    BROWSER <-->|"Live-Sync (jsonlist2) & set-Befehle"| FHEM
    BROWSER -.->|"Optional: KI-Seitenbau"| OLLAMA
    BROWSER -->|"Exportieren"| EXPORT
    EXPORT -->|"Einbinden"| FHEM

    style LAN fill:#0f172a,stroke:#38bdf8,stroke-width:2px,color:#f8fafc
    style DOCKER fill:#0284c7,stroke:#7dd3fc,color:#ffffff
    style FHEM fill:#d97706,stroke:#fcd34d,color:#ffffff
    style OLLAMA fill:#7c3aed,stroke:#c4b5fd,color:#ffffff
    style BROWSER fill:#059669,stroke:#6ee7b7,color:#ffffff
    style EXPORT fill:#334155,stroke:#94a3b8,color:#f8fafc
```

---

## 🐳 Deployment im Heimnetz (Docker / GHCR / Portainer)

Dieses Repository bringt alles für automatische Multi-Arch-Builds (`linux/amd64` für Server/Mini-PC & `linux/arm64` für Raspberry Pi) bereits mit:

1. **🔄 Automatischer Build über GitHub Actions**
   - Der Workflow [`.github/workflows/docker-ghcr.yml`](.github/workflows/docker-ghcr.yml) startet automatisch bei jedem Push auf `main`/`master`, bei Versions-Tags (`v1.0.0`) oder manuell über **Actions → Run workflow**.
   - Das fertige Image landet automatisch unter:
     ```text
     ghcr.io/<dein-github-user>/<dein-repo>:latest
     ```
   - **Hinweis für Portainer:** Setze das Paket nach dem ersten Build in GitHub unter **Packages → Package settings** auf **Public** — oder hinterlege in Portainer unter **Registries** einen GitHub Personal Access Token mit `read:packages`.

2. **🚢 In Portainer als Stack deployen**
   - Kopiere den Inhalt aus [`docker-compose.portainer.yml`](docker-compose.portainer.yml) in Portainer unter **Stacks → Add stack**:

   ```yaml
   services:
     ftui-studio:
       image: ghcr.io/<dein-github-user>/<dein-repo>:latest
       container_name: ftui-studio
       restart: unless-stopped
       ports:
         - "3000:3000"
       environment:
         - NODE_ENV=production
         - PORT=3000
         # Optional: nur nötig für die serverseitige Gemini-KI
         # - GEMINI_API_KEY=dein_api_key
   ```

3. **🌐 Im LAN öffnen**
   - Rufe `http://<deine-server-ip>:3000` im Browser auf. Ein integrierter Container-Healthcheck prüft laufend `/api/health`.

---

## 🔌 Laufendes FHEM einbinden

### Option A: Live-Sync im Editor (empfohlen im LAN)
1. Öffne in FTUI Studio den Reiter **Geräte** → **FHEM Server-Verbindung & Live-Sync**.
2. Setze einmalig in deinem FHEMWEB-Device CORS frei, damit dein Browser JSON-Antworten direkt lesen darf:
   ```text
   attr WEB CORS 1
   save
   ```
3. Trage deine FHEM-URL (z. B. `http://192.168.178.20:8083`) sowie optional Benutzername/Passwort und einen `devspec`-Filter (z. B. `room=Wohnzimmer`) ein.
4. Klicke auf **Jetzt synchronisieren** oder starte **Auto-Sync** (alle 5–60 Sek.). Mit der Checkbox **Schaltbefehle (`set`) direkt an FHEM senden** schaltest du deine Geräte live aus der Vorschau.

> 🔐 **Datenschutz & Sicherheit:** FHEM-Passwörter und KI-API-Keys werden **niemals** im `localStorage` gespeichert, sondern verbleiben ausschließlich im flüchtigen Sitzungsspeicher des Browsers.

### Option B: Manueller `jsonlist2`-Import (funktioniert immer)
1. Öffne im Heimnetz `http://<dein-fhem>:8083/fhem?cmd=jsonlist2&XHR=1`.
2. Kopiere die JSON-Ausgabe und füge sie unter **Geräte → Manueller jsonlist2-Import** ein.

---

## 🤖 KI-Assistent konfigurieren

Im Editor über **🤖 KI-Assistent** kannst du komplette Dashboard-Seiten automatisch aus deinen echten FHEM-Geräten generieren lassen:

| Modus / Anbieter | Basis-URL | Besonderheit |
| :--- | :--- | :--- |
| 🏠 **Ollama (Lokal im LAN)** | `http://localhost:11434/v1` | 100 % lokal, kein API-Key nötig |
| ⚡ **OpenAI** | `https://api.openai.com/v1` | BYOK (`gpt-4o-mini` u. a.) |
| 🌐 **OpenRouter** | `https://openrouter.ai/api/v1` | Zugriff auf hunderte Modelle |
| 🚀 **Groq / Mistral** | `https://api.groq.com/openai/v1` | Sehr schnelle Antwortzeiten |
| ✨ **Integrierte Gemini-KI** | Serverseitig via `GEMINI_API_KEY` | Optional in `.env` / Portainer konfigurierbar |

---

## 🛠️ Lokale Entwicklung

**Voraussetzungen:** Node.js 22+

```bash
# 1. Abhängigkeiten installieren
npm install

# 2. Optional: Umgebungsvariablen anlegen
cp .env.example .env

# 3. Entwicklungsserver starten (Port 3000)
npm run dev

# 4. TypeScript-Prüfung & Produktions-Build
npm run lint
npm run build
```

### 📂 Projektstruktur

```text
├── .github/workflows/
│   └── docker-ghcr.yml          # Multi-Arch Docker Build & Push zu GHCR
├── Dockerfile                   # Multi-Stage Node 22 Alpine Container
├── docker-compose.portainer.yml # Fertige Portainer-Stack-Vorlage
├── server.ts                    # Express-Server (Healthcheck, optionale Proxies, SPA)
├── index.html                   # App-Einstiegspunkt, Favicon & OpenGraph-Metadaten
└── src/
    ├── components/
    │   ├── GridCanvas.tsx       # Drag-&-Drop Raster mit Resize & Hintergründen
    │   ├── LeftSidebar.tsx      # FHEM-Gerätebrowser & Widget-Template-Palette
    │   ├── RightInspector.tsx   # Kachel- & Seiteneinstellungen + Live FTUI3-Code
    │   ├── DevicesView.tsx      # FHEM Live-Sync, jsonlist2-Import & Simulation
    │   ├── AiAssistantDrawer.tsx# KI-Seiten-Assistent (BYOK & Built-in)
    │   ├── BackgroundPicker.tsx # Galerie, Muster & URL-Hintergrundwähler
    │   ├── CodeExportView.tsx   # FTUI3 index.html & JSON-Export/Import
    │   └── widgets/
    │       └── WidgetRenderer.tsx # Alle 13 interaktiven Smart-Home-Kacheln
    ├── data/                    # Beispielgeräte, Vorlagen & Hintergrund-Galerie
    ├── types/                   # TypeScript-Datenmodelle (ftui.ts)
    └── utils/                   # FHEM-Client, KI-Layout-Builder & FTUI3-Generator
```

---

<div align="center">

Gebaut für moderne **FHEM FTUI3** Smart-Home-Dashboards im eigenen Server-Stack 🏡⚡

</div>
