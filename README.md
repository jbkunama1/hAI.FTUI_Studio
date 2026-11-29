<div align="center">

<img src="src/assets/images/ftui_studio_banner_1795861248454.jpg" alt="FTUI Studio — Visueller FHEM FTUI3 Dashboard Builder" width="100%" />

# 🏠 FTUI Studio
### ✨ Visueller Drag-&-Drop Dashboard Builder, Config-Analyzer & Automation Builder für FHEM FTUI3

<p>
  <a href="#-deployment-im-heimnetz-docker--ghcr--portainer">
    <img src="https://img.shields.io/badge/Docker-Multi--Arch%20(amd64%20%7C%20arm64)-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Multi-Arch" />
  </a>
  <a href=".github/workflows/docker-ghcr.yml">
    <img src="https://img.shields.io/badge/GHCR-jbkunama1%2Fhai.ftui__studio-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GHCR Workflow" />
  </a>
  <a href="docker-compose.portainer.yml">
    <img src="https://img.shields.io/badge/Portainer-Stack%20Ready-13BEF9?style=for-the-badge&logo=portainer&logoColor=white" alt="Portainer Ready" />
  </a>
  <a href="#-laufendes-fhem-einbinden">
    <img src="https://img.shields.io/badge/FHEM-FTUI3%20%7C%20fhem.cfg%20%7C%20notify-F59E0B?style=for-the-badge&logo=homeassistant&logoColor=white" alt="FHEM FTUI3" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Express-Node.js%2022-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22" />
  <img src="https://img.shields.io/badge/Widgets-13%20Templates-10B981?style=flat-square&logo=iconify&logoColor=white" alt="13 Widget Templates" />
  <img src="https://img.shields.io/badge/Auto--Dashboard-fhem.cfg%20%26%20jsonlist2-0EA5E9?style=flat-square&logo=files&logoColor=white" alt="Config Analyzer" />
  <img src="https://img.shields.io/badge/Automationen-Wenn%20%E2%86%92%20Und%20%E2%86%92%20Dann-F97316?style=flat-square&logo=nodered&logoColor=white" alt="Automation Builder" />
  <img src="https://img.shields.io/badge/KI--Assistent-BYOK%20%7C%20Ollama%20%7C%20Gemini-8B5CF6?style=flat-square&logo=openai&logoColor=white" alt="AI Assistant" />
  <img src="https://img.shields.io/badge/Betrieb-100%25%20LAN--f%C3%A4hig-EC4899?style=flat-square&logo=linux&logoColor=white" alt="LAN Ready" />
</p>

<p>
  <a href="#-highlights--funktionen">✨ Funktionen</a> •
  <a href="#-fhem-config-analyzer--auto-dashboard-builder">🧠 Config-Analyzer</a> •
  <a href="#-visueller-automation-builder-fhem-notify--ftui3">⚡ Automationen</a> •
  <a href="#-vorgefertigte-widget-templates">🧩 Widgets</a> •
  <a href="#-architektur--datenfluss">🗺️ Architektur</a> •
  <a href="#-deployment-im-heimnetz-docker--ghcr--portainer">🐳 Docker & Portainer</a> •
  <a href="#-laufendes-fhem-einbinden">🔌 FHEM Live-Sync</a> •
  <a href="#-ki-assistent-konfigurieren">🤖 KI-Assistent</a>
</p>

</div>

---

## 🎯 Worum geht es?

**FTUI Studio** ist ein moderner, browserbasierter **Visual Builder für FHEM Tablet UI 3 (FTUI3)** im Stil von Home Assistant Lovelace. Statt `<ftui-grid-tile>`-Layouts oder `notify`-Definitionen mühsam von Hand zu schreiben, liest du einfach deine **`fhem.cfg`** ein oder verbindest dein laufendes FHEM per **Live-Sync** — FTUI Studio analysiert automatisch deine Module, passt Widgets (wie OpenWeatherMap, PROPLANTA, Thermostate, Dimmer oder Energie-Plugs) an, baut fertige Multi-Page-Dashboards auf und exportiert sauberes **FTUI3-HTML** sowie **FHEM-`notify`-Definitionen**.

---

## ✨ Highlights & Funktionen

| Bereich | Beschreibung |
| :--- | :--- |
| 🧠 **Config-Analyzer & Auto-Dashboard** *(Neu)* | Liest `fhem.cfg`, `fhem.save`, `jsonlist2` oder live synchronisierte Geräte ein, erkennt Räume, Aliase, Module & `notify`-Regeln, passt Widgets samt Readings automatisch an und generiert kollisionsfreie Multi-Page-Dashboards. |
| ⚡ **Visueller Automation Builder** *(Neu)* | Erstellt **Wenn → Und → Dann**-Regeln auf Basis echter FHEM-Gerätestatus mit Live-Test, Vorschau-Auslösung und 1-Klick-Export als **FHEM `notify`** (`.cfg`) sowie **FTUI3-Automationskacheln**. |
| 🖱️ **Drag-&-Drop Raster-Editor** | Platziere FHEM-Geräte oder Widget-Templates frei im 4-, 6- oder 8-Spalten-Raster, ändere Kachelgrößen per Ziehen und verwalte beliebig viele Dashboard-Seiten. |
| ↩️ **Undo / Redo Verlauf** | Bis zu **40 Schritte** rückgängig machen & wiederholen — inkl. komplettem Auto-Dashboard-Aufbau (`Strg+Z`, `Strg+Y` / `Strg+Umschalt+Z`, `Entf`). |
| 🎨 **Seitenhintergründe & Themes** | Wähle pro Seite aus kuratierten Galerie-Wallpapern, 5 dezenten CSS-Mustern oder eigenen Bild-URLs inkl. Weichzeichner, Abdunklung sowie **Dark & Light Mode**. |
| 🔌 **FHEM Live-Sync & Steuerung** | Lädt echte Geräte & Readings direkt per `jsonlist2&XHR=1` (manuell oder Auto-Polling alle 5–60 Sek.) und sendet optional `set`-Befehle inkl. `X-FHEM-csrfToken` live an FHEM. |
| 🌦️ **Detail-Wetter-Anzeige** | Vorgefertigtes Template speziell für `Weather`, `OpenWeatherMap` und `PROPLANTA` mit gefühlter Temperatur, Wind, Luftdruck, Bewölkung & 3/4-Tage-Vorhersage. |
| 🤖 **KI-Seiten-Assistent** | Beschreibe deine Wunschseite in normaler Sprache (*„Bau mir eine Wohnzimmer-Seite mit Licht, Heizung und Wetter“*). Relevanzfilter & Prompt-Limit schützen auch bei sehr großen FHEM-Instanzen vor Token-/HTTP-413-Fehlern. |
| 📤 **Multi-Format Export** | Exportiert fertige Multi-Page-`index.html`, Einzel-Seiten, `fhem-automations.cfg` (`notify`), `ftui-automationen.html` und vollständige Projekt-Backups (`.json`). |

---

## 🧠 FHEM Config-Analyzer & Auto-Dashboard-Builder

Über **Config-Import** in der Editor-Leiste (oder unter **Geräte → Config-Analyzer & Auto-Dashboard**) baut FTUI Studio deine Dashboards vollautomatisch auf:

1. **📥 Drei flexible Quellen (100 % lokal im Browser)**
   - `fhem.cfg` / `fhem.save` per Drag & Drop hochladen oder direkt einfügen (inkl. Zeilenfortsetzungen `\`, `define`/`defmod`, `attr`, `setstate`).
   - `jsonlist2`-JSON-Dump hochladen oder einfügen (automatische Formaterkennung).
   - Bereits geladene oder per **Live-Sync** abgerufene Geräte direkt per 1-Klick analysieren.
2. **🔧 Intelligente Modul- & Widget-Anpassung**
   - **Wettermodule**: Unterscheidet automatisch zwischen `OpenWeatherMap` (`temp_c`, `fc1..fc4`, OWM-Icons), Standard-`Weather` / `DWD_OpenData` und `PROPLANTA` (`temperature`, `fc0..fc2`).
   - **Licht vs. Schalter**: Dimmbare Leuchten (`HUEDevice`, `subType dimmer`, `pct`/`brightness`) werden als `2×1`-Dimmer angelegt; reine Schaltaktoren (`Shelly1`, `FS20`, `IT`) als kompakte `1×1`-Schalter.
   - **Thermostate & Rollläden**: Erkennt Homematic (`measured-temp`/`desired-temp`, `pct`), MAX! (`temperature`/`desiredTemperature`) und `ROLLO` (`position`) und bindet die passenden Readings.
   - **Energie & Sensoren**: Passt Tasmota (`ENERGY_Power`/`ENERGY_Today`), Shelly, SolarEdge/PV und CO₂/Klima-Sensoren inkl. Einheiten (`W`, `°C`, `%`, `ppm`) und optionaler 24h-Verlaufsdiagramme an.
   - **System-Bereinigung & `notify`-Erkennung**: Überspringt reine Infrastrukturmodule (`FHEMWEB`, `FileLog`, `HUEBridge`, `MQTT2_SERVER` …) und übernimmt bestehende `notify`-Definitionen auf Wunsch direkt in den Automation Builder.
3. **📐 Vier automatische Layout-Strategien**
   - **Übersicht + Raum-Seiten** *(Standard)* — kuratierte Startseite plus je eine Seite pro FHEM-Raum
   - **Nur Raum-Seiten** — je ein Dashboard pro ausgewähltem Raum
   - **Nach Gewerken** — *Wetter & Klima*, *Licht & Rollladen*, *Energie & Leistung*, *Sicherheit & Medien*
   - **Kompakte Einzel-Übersicht** — alles übersichtlich auf einer Wandtablet-Seite

---

## ⚡ Visueller Automation Builder (FHEM `notify` & FTUI3)

Im Reiter **Automationen** erstellst du Smart-Home-Regeln ohne Perl-Syntax zu tippen:

- **1. Wenn (Trigger)**: FHEM-Gerät, Reading, Vergleichsoperator (`=`, `≠`, `>`, `≥`, `<`, `≤`, `enthält`) und Zielwert — inklusive Live-Statusanzeige.
- **2. Und (Optionale Bedingungen)**: Beliebig viele Zusatzprüfungen auf weitere FHEM-Geräte (z. B. nur wenn Fenster offen oder PV-Leistung > 1500 W).
- **3. Dann (Aktionen)**: Ein oder mehrere FHEM-`set`-Befehle inkl. optionaler Verzögerung (`sleep`).
- **Live-Test & Export**: Jede Regel lässt sich per Klick testen oder live in der **Vorschau** auslösen. Der Live-Export erzeugt direkt kopierbare **FHEM `notify`-Definitionen** (direkte `set`-Kommandos oder saubere Perl-`ReadingsNum`/`ReadingsVal`-Blöcke) sowie passende **FTUI3-Steuerkacheln** zum Aktivieren/Deaktivieren und manuellen Triggern.

---

## 🧩 Vorgefertigte Widget-Templates

Alle 13 Kacheln sind interaktiv in der Vorschau testbar und erzeugen sauberes FTUI3-HTML:

| Emoji | Widget-Template | FTUI3-Elemente | Standardgröße | Typische FHEM-Module |
| :---: | :--- | :--- | :---: | :--- |
| 💡 | **Licht & Dimmer** | `<ftui-switch>` + `<ftui-slider>` | `2×1` | `HUEDevice`, `MQTT2_DEVICE`, `Zigbee` |
| 🔘 | **Schalter / Taster** | `<ftui-switch>` | `1×1` | `Shelly`, `dummy`, `IT`, `HM-LC-Sw` |
| 🌡️ | **Thermostat** | `<ftui-knob>` + `<ftui-label>` | `2×2` | `HM-CC-RT-DN`, `MAX`, `CUL_HM`, `ZWave` |
| 🪟 | **Rollladen** | `<ftui-slider>` + `<ftui-button>` | `2×1` | `HM-LC-Bl1PBU-FM`, `ROLLO`, `Shelly2.5`, `Somfy` |
| 📈 | **Sensor / Messwert** | `<ftui-label>` + Sparkline | `2×1` | `HM-WDS40-TH-I`, `ModbusAttr`, `LaCrosse` |
| ⚡ | **Energie & Leistung** | `<ftui-label>` + `<ftui-switch>` | `2×1` | `Shelly`, `TASMOTA_DEVICE`, `SOLAREDGE`, `OBIS` |
| 🚪 | **Fenster / Tür** | `<ftui-icon>` + `<ftui-label>` | `1×1` | `HM-Sec-SCo`, `HM-Sec-RHS`, `Aqara` |
| ⛅ | **Wetterkarte** | `<ftui-weather>` | `2×2` | `PROPLANTA`, `DWD_OpenData` |
| 🌦️ | **Wetter-Anzeige** | `<ftui-weather>` + Detail-Metriken & 3/4-Tage-Vorhersage | `3×2` | `Weather`, `OpenWeatherMap`, `PROPLANTA` |
| 🎵 | **Medienplayer** | `<ftui-button>` + `<ftui-slider>` | `2×1` | `SONOSPLAYER`, `DENON_AVR`, `ENIGMA2`, `MPD` |
| 📊 | **Verlaufsdiagramm** | `<ftui-chart>` + `<ftui-chart-data>` | `3×2` | `FileLog`, `DbLog` |
| 🕒 | **Uhr & Datum** | `<ftui-clock>` | `2×1` | Lokalzeit (kein FHEM-Gerät nötig) |
| 🎬 | **Szene / Aktion** | `<ftui-button>` | `1×1` | `LightScene`, `dummy`, `notify`, `DOIF` |

---

## 🗺️ Architektur & Datenfluss

```mermaid
flowchart LR
    subgraph LAN["🏠 Dein Heimnetz / Server-Stack"]
        FHEM["⚡ FHEM Server<br/>(:8083 · jsonlist2, fhem.cfg & set)"]
        DOCKER["🐳 FTUI Studio Container<br/>(Portainer · Port 3000)"]
        OLLAMA["🧠 Optional: Lokales Ollama<br/>oder externer KI-Anbieter"]
    end

    BROWSER["🖥️ Browser<br/>Editor · Config-Analyzer · Automationen"]
    EXPORT["📄 Export-Dateien<br/>FTUI3 index.html & fhem-automations.cfg"]

    BROWSER <-->|"HTTP im LAN"| DOCKER
    BROWSER <-->|"Live-Sync (jsonlist2) & set-Befehle"| FHEM
    FHEM -.->|"fhem.cfg Upload / Paste"| BROWSER
    BROWSER -.->|"Optional: KI-Seitenbau"| OLLAMA
    BROWSER -->|"Exportieren"| EXPORT
    EXPORT -->|"FTUI3 & notify einbinden"| FHEM

    style LAN fill:#0f172a,stroke:#38bdf8,stroke-width:2px,color:#f8fafc
    style DOCKER fill:#0284c7,stroke:#7dd3fc,color:#ffffff
    style FHEM fill:#d97706,stroke:#fcd34d,color:#ffffff
    style OLLAMA fill:#7c3aed,stroke:#c4b5fd,color:#ffffff
    style BROWSER fill:#059669,stroke:#6ee7b7,color:#ffffff
    style EXPORT fill:#334155,stroke:#94a3b8,color:#f8fafc
```

---

## 🐳 Deployment im Heimnetz (Docker / GHCR / Portainer)

Dieses Repository enthält einen produktionsfertigen Multi-Arch-Workflow (`linux/amd64` für Server/Mini-PC & `linux/arm64` für Raspberry Pi):

1. **🔄 Automatischer Build über GitHub Actions**
   - Der Workflow [`.github/workflows/docker-ghcr.yml`](.github/workflows/docker-ghcr.yml) baut automatisch bei jedem Push auf `main`, bei Pull Requests (Build-Test ohne Push), bei Versions-Tags (`v1.0.0`) oder manuell über **Actions → Run workflow** (inkl. Concurrency-Schutz & automatischer Kleinschreibung des Image-Namens).
   - Das fertige Image landet in der GitHub Container Registry:
     ```text
     ghcr.io/jbkunama1/hai.ftui_studio:latest
     ```
   - **Hinweis für Portainer:** Setze das Paket nach dem ersten Build in GitHub unter **Packages → Package settings** auf **Public** — oder hinterlege in Portainer unter **Registries** einen GitHub Personal Access Token mit `read:packages`.

2. **🚢 In Portainer als Stack deployen**
   - Nutze [`docker-compose.portainer.yml`](docker-compose.portainer.yml) direkt in Portainer unter **Stacks → Add stack** (Port flexibel per `PORT`-Variable konfigurierbar, Standard `3000`):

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
         # Optional: nur für die integrierte Gemini-KI
         # - GEMINI_API_KEY=dein_api_key
       networks:
         - highfishNetwork

   networks:
     highfishNetwork:
       external: true
   ```

   *(Falls du kein externes Docker-Netzwerk `highfishNetwork` nutzt, kannst du den `networks`-Block einfach entfernen.)*

3. **🌐 Im LAN öffnen**
   - Rufe `http://<deine-server-ip>:3000` (bzw. deinen gewählten `${PORT}`) im Browser auf. Der dynamische Container-Healthcheck prüft laufend `http://127.0.0.1:${PORT}/api/health`.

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
4. Klicke auf **Jetzt synchronisieren** oder starte **Auto-Sync** (alle 5–60 Sek.). Über **Dashboards daraus automatisch aufbauen** kannst du direkt aus deinen Live-Geräten fertige Raum-Dashboards erzeugen.

> 🔐 **Datenschutz & Sicherheit:** FHEM-Passwörter und KI-API-Keys werden **niemals** im `localStorage` gespeichert, sondern verbleiben ausschließlich im flüchtigen Sitzungsspeicher des Browsers.

### Option B: `fhem.cfg` oder `jsonlist2` direkt einlesen
1. Klicke im Editor auf **Config-Import** (oder unter **Geräte → Config-Analyzer & Auto-Dashboard**).
2. Lade deine `fhem.cfg` / `fhem.save` hoch oder füge die Ausgabe von `http://<dein-fhem>:8083/fhem?cmd=jsonlist2&XHR=1` ein.
3. Prüfe alle automatisch erkannten Module & Widget-Anpassungen und erzeuge deine Dashboards mit einem Klick.

---

## 🤖 KI-Assistent konfigurieren

Im Editor über **🤖 KI-Assistent** kannst du komplette Dashboard-Seiten per Freitext aus deinen echten FHEM-Geräten generieren lassen. Bei großen FHEM-Installationen filtert FTUI Studio automatisch die relevantesten Geräte zur Anfrage und begrenzt die Prompt-Größe, um Token-Limits und `HTTP 413`-Fehler zu vermeiden.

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
npm install --legacy-peer-deps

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
│   └── docker-ghcr.yml              # Multi-Arch Docker Build & Push zu GHCR (inkl. PR-Check)
├── Dockerfile                       # Multi-Stage Node 22 Alpine Container (--legacy-peer-deps)
├── docker-compose.portainer.yml     # Fertige Portainer-Stack-Vorlage (GHCR + ${PORT})
├── server.ts                        # Express-Server (Healthcheck, optionale Proxies, SPA)
├── index.html                       # App-Einstiegspunkt, Favicon & OpenGraph-Metadaten
└── src/
    ├── components/
    │   ├── GridCanvas.tsx           # Drag-&-Drop Raster mit Resize & Hintergründen
    │   ├── LeftSidebar.tsx          # FHEM-Gerätebrowser & Widget-Template-Palette
    │   ├── RightInspector.tsx       # Kachel- & Seiteneinstellungen + Live FTUI3-Code
    │   ├── ConfigAnalyzerModal.tsx  # fhem.cfg / jsonlist2 Analyzer & Auto-Dashboard-Builder
    │   ├── AutomationBuilderView.tsx# Visueller Wenn-Und-Dann Automation Builder
    │   ├── DevicesView.tsx          # FHEM Live-Sync, jsonlist2-Import & Simulation
    │   ├── AiAssistantDrawer.tsx    # KI-Seiten-Assistent (BYOK & Built-in)
    │   ├── BackgroundPicker.tsx     # Galerie, Muster & URL-Hintergrundwähler
    │   ├── CodeExportView.tsx       # FTUI3 HTML, FHEM notify (.cfg) & JSON-Export/Import
    │   └── widgets/
    │       └── WidgetRenderer.tsx   # Alle 13 interaktiven Smart-Home-Kacheln
    ├── data/                        # Beispielgeräte, Automationen, Vorlagen & Hintergrund-Galerie
    ├── types/                       # TypeScript-Datenmodelle (ftui.ts)
    └── utils/                       # Config-Analyzer, Automation-Export, FHEM-Client, KI-Builder & FTUI3-Export
```

---

<div align="center">

Gebaut für moderne **FHEM FTUI3** Smart-Home-Dashboards im eigenen Server-Stack 🏡⚡

</div>
