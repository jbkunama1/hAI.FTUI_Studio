import { getDashboardStyleConfig } from '../data/dashboardTemplates';
import { getExportBackgroundCss } from '../data/pageBackgrounds';
import { DashboardPage, DashboardStyleId, DashboardWidget, FtuiProject } from '../types/ftui';

function esc(value: string | number | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function binding(device: string, reading?: string): string {
  if (!device) return 'DeviceName';
  if (!reading || reading === 'state') return device;
  return `${device}:${reading}`;
}

export function generateWidgetFtuiSnippet(
  w: DashboardWidget,
  indent = '    ',
  dashboardStyle: DashboardStyleId = 'lovelace'
): string {
  const dev = esc(w.deviceName || 'FHEM_Device');
  const primaryBind = esc(binding(w.deviceName, w.reading));
  const secondaryBind = w.secondaryReading ? esc(binding(w.deviceName, w.secondaryReading)) : '';
  const unitAttr = w.unit ? ` unit="${esc(w.unit)}"` : '';
  const shape = getDashboardStyleConfig(dashboardStyle).ftuiTileShape;
  const lines: string[] = [];

  lines.push(
    `${indent}<ftui-grid-tile row="${w.row}" col="${w.col}" width="${w.colSpan}" height="${w.rowSpan}" shape="${shape}">`
  );
  lines.push(`${indent}  <header>${esc(w.title)}</header>`);

  switch (w.type) {
    case 'light':
      lines.push(`${indent}  <ftui-column align-items="center" gap="0.75em">`);
      lines.push(`${indent}    <ftui-switch [(value)]="${dev}" color="${esc(w.accent)}"></ftui-switch>`);
      if (w.secondaryReading) {
        lines.push(
          `${indent}    <ftui-slider [(value)]="${secondaryBind}" min="${w.min ?? 0}" max="${w.max ?? 100}" step="${w.step ?? 5}" has-ruler></ftui-slider>`
        );
      }
      lines.push(`${indent}  </ftui-column>`);
      break;

    case 'switch':
      lines.push(`${indent}  <ftui-switch [(value)]="${primaryBind}" color="${esc(w.accent)}"></ftui-switch>`);
      break;

    case 'thermostat':
      lines.push(`${indent}  <ftui-column align-items="center" gap="0.5em">`);
      lines.push(
        `${indent}    <ftui-knob [(value)]="${secondaryBind || `${dev}:desired-temp`}" min="${w.min ?? 14}" max="${w.max ?? 28}" step="${w.step ?? 0.5}" unit="°C" type="handle"></ftui-knob>`
      );
      lines.push(
        `${indent}    <ftui-label [text]="${primaryBind}" unit="°C" size="2"></ftui-label>`
      );
      lines.push(`${indent}  </ftui-column>`);
      break;

    case 'shutter':
      lines.push(`${indent}  <ftui-column gap="0.5em">`);
      lines.push(`${indent}    <ftui-row justify-content="around">`);
      lines.push(`${indent}      <ftui-button (value)="${dev}:on" shape="circle"><ftui-icon name="angle-up"></ftui-icon></ftui-button>`);
      lines.push(`${indent}      <ftui-button (value)="${dev}:stop" shape="circle"><ftui-icon name="stop"></ftui-icon></ftui-button>`);
      lines.push(`${indent}      <ftui-button (value)="${dev}:off" shape="circle"><ftui-icon name="angle-down"></ftui-icon></ftui-button>`);
      lines.push(`${indent}    </ftui-row>`);
      lines.push(
        `${indent}    <ftui-slider [(value)]="${primaryBind}" min="0" max="100" step="5" tooltips="always"></ftui-slider>`
      );
      lines.push(`${indent}  </ftui-column>`);
      break;

    case 'energy':
      lines.push(`${indent}  <ftui-row align-items="center" justify-content="between">`);
      lines.push(`${indent}    <ftui-column>`);
      lines.push(`${indent}      <ftui-label [text]="${primaryBind}"${unitAttr || ' unit="W"'} size="3"></ftui-label>`);
      if (secondaryBind) {
        lines.push(`${indent}      <ftui-label [text]="${secondaryBind}" unit="kWh" color="medium"></ftui-label>`);
      }
      lines.push(`${indent}    </ftui-column>`);
      if (w.setCommand) {
        lines.push(`${indent}    <ftui-switch [(value)]="${dev}"></ftui-switch>`);
      }
      lines.push(`${indent}  </ftui-row>`);
      break;

    case 'contact':
      lines.push(`${indent}  <ftui-column align-items="center" gap="0.5em">`);
      lines.push(
        `${indent}    <ftui-icon [name]="${primaryBind} | map('open:door-open, tilted:window-open, closed:door-closed')" [color]="${primaryBind} | map('open:danger, tilted:warning, closed:success')"></ftui-icon>`
      );
      lines.push(`${indent}    <ftui-label [text]="${primaryBind}"></ftui-label>`);
      lines.push(`${indent}  </ftui-column>`);
      break;

    case 'weather':
      lines.push(`${indent}  <ftui-column align-items="center" gap="0.5em">`);
      lines.push(`${indent}    <ftui-weather [condition]="${dev}:condition"></ftui-weather>`);
      lines.push(`${indent}    <ftui-label [text]="${primaryBind}" unit="°C" size="4"></ftui-label>`);
      lines.push(`${indent}    <ftui-label [text]="${dev}:state" color="medium"></ftui-label>`);
      lines.push(`${indent}  </ftui-column>`);
      break;

    case 'weather-display': {
      const cfg = w.weatherConfig || {};
      const iconSet = esc(cfg.iconSet || 'kleinklima');
      const isProplanta =
        cfg.modulePreset === 'proplanta' ||
        (cfg.modulePreset !== 'weather' &&
          cfg.modulePreset !== 'openweathermap' &&
          w.reading === 'temperature');
      const conditionReading = isProplanta ? 'state' : 'condition';
      const iconReading = isProplanta ? 'condition' : 'icon';
      const windReading = isProplanta ? 'wind' : 'wind_speed';
      const forecastDays = cfg.forecastDays === 3 ? 3 : 4;

      lines.push(`${indent}  <ftui-column gap="0.6em">`);
      lines.push(`${indent}    <ftui-row align-items="center" justify-content="between">`);
      lines.push(`${indent}      <ftui-weather [condition]="${dev}:${iconReading}" icon-set="${iconSet}"></ftui-weather>`);
      lines.push(`${indent}      <ftui-column align-items="right">`);
      lines.push(`${indent}        <ftui-label [text]="${primaryBind}"${unitAttr || ' unit="°C"'} size="4"></ftui-label>`);
      lines.push(`${indent}        <ftui-label [text]="${dev}:${conditionReading}" color="medium"></ftui-label>`);
      lines.push(`${indent}      </ftui-column>`);
      lines.push(`${indent}    </ftui-row>`);

      if (cfg.showMetrics !== false) {
        lines.push(`${indent}    <ftui-row justify-content="around">`);
        lines.push(`${indent}      <ftui-label [text]="${secondaryBind || `${dev}:humidity`}" unit="%" color="medium"></ftui-label>`);
        lines.push(`${indent}      <ftui-label [text]="${dev}:${windReading}" unit=" km/h" color="medium"></ftui-label>`);
        lines.push(`${indent}      <ftui-label [text]="${dev}:pressure" unit=" hPa" color="medium"></ftui-label>`);
        lines.push(`${indent}    </ftui-row>`);
      }

      if (cfg.showForecast !== false && w.rowSpan >= 2) {
        lines.push(`${indent}    <ftui-row justify-content="around">`);
        for (let d = 0; d < forecastDays; d++) {
          const fcIdx = isProplanta ? d : d + 1;
          const highReading = isProplanta ? `fc${fcIdx}_tempMax` : `fc${fcIdx}_high_c`;
          const lowReading = isProplanta ? `fc${fcIdx}_tempMin` : `fc${fcIdx}_low_c`;
          const fcIconReading = isProplanta ? `fc${fcIdx}_weatherDay` : `fc${fcIdx}_icon`;
          lines.push(`${indent}      <ftui-column align-items="center">`);
          if (!isProplanta) {
            lines.push(`${indent}        <ftui-label [text]="${dev}:fc${fcIdx}_day_of_week" size="0" color="medium"></ftui-label>`);
          }
          lines.push(`${indent}        <ftui-weather [condition]="${dev}:${fcIconReading}" icon-set="${iconSet}" size="1"></ftui-weather>`);
          lines.push(`${indent}        <ftui-label [text]="${dev}:${highReading}" unit="°"></ftui-label>`);
          lines.push(`${indent}        <ftui-label [text]="${dev}:${lowReading}" unit="°" color="medium"></ftui-label>`);
          lines.push(`${indent}      </ftui-column>`);
        }
        lines.push(`${indent}    </ftui-row>`);
      }
      lines.push(`${indent}  </ftui-column>`);
      break;
    }

    case 'clock':
      lines.push(`${indent}  <ftui-column align-items="center">`);
      lines.push(`${indent}    <ftui-clock format="hh:mm" size="4"></ftui-clock>`);
      lines.push(`${indent}    <ftui-clock format="eeee, dd. MMMM" color="medium"></ftui-clock>`);
      lines.push(`${indent}  </ftui-column>`);
      break;

    case 'media':
      lines.push(`${indent}  <ftui-column gap="0.5em">`);
      lines.push(`${indent}    <ftui-label [text]="${dev}:currentTitle" size="2"></ftui-label>`);
      lines.push(`${indent}    <ftui-row justify-content="around">`);
      lines.push(`${indent}      <ftui-button (value)="${dev}:Previous"><ftui-icon name="step-backward"></ftui-icon></ftui-button>`);
      lines.push(`${indent}      <ftui-button (value)="${dev}:Play"><ftui-icon name="play"></ftui-icon></ftui-button>`);
      lines.push(`${indent}      <ftui-button (value)="${dev}:Pause"><ftui-icon name="pause"></ftui-icon></ftui-button>`);
      lines.push(`${indent}      <ftui-button (value)="${dev}:Next"><ftui-icon name="step-forward"></ftui-icon></ftui-button>`);
      lines.push(`${indent}    </ftui-row>`);
      lines.push(`${indent}    <ftui-slider [(value)]="${dev}:Volume" min="0" max="100"></ftui-slider>`);
      lines.push(`${indent}  </ftui-column>`);
      break;

    case 'chart':
      lines.push(`${indent}  <ftui-chart title="${esc(w.title)}" unit="${esc(w.unit || '')}" y-label="${esc(w.unit || '')}">`);
      lines.push(
        `${indent}    <ftui-chart-data fill log="FileLog_${dev}" spec="4:${esc(w.reading)}" label="${esc(w.title)}" color="${esc(w.accent)}"></ftui-chart-data>`
      );
      lines.push(`${indent}  </ftui-chart>`);
      break;

    case 'scene':
      lines.push(
        `${indent}  <ftui-button (value)="${dev}:${esc(w.sceneCommand || w.setCommand || 'on')}" fill="solid" color="${esc(w.accent)}">${esc(w.title)}</ftui-button>`
      );
      break;

    case 'sensor':
    default:
      lines.push(`${indent}  <ftui-column align-items="center" gap="0.35em">`);
      lines.push(`${indent}    <ftui-label [text]="${primaryBind}"${unitAttr} size="3"></ftui-label>`);
      if (secondaryBind) {
        lines.push(`${indent}    <ftui-label [text]="${secondaryBind}" color="medium"></ftui-label>`);
      }
      lines.push(`${indent}  </ftui-column>`);
      break;
  }

  lines.push(`${indent}</ftui-grid-tile>`);
  return lines.join('\n');
}

export function generateFtui3PageHtml(
  page: DashboardPage,
  theme: 'dark' | 'light',
  dashboardStyle: DashboardStyleId = 'lovelace'
): string {
  const styleCfg = getDashboardStyleConfig(dashboardStyle);
  const tiles = page.widgets
    .slice()
    .sort((a, b) => a.row - b.row || a.col - b.col)
    .map((w) => generateWidgetFtuiSnippet(w, '    ', dashboardStyle))
    .join('\n\n');

  const bgCss = getExportBackgroundCss(page.background, theme);
  const extraStyleCss = styleCfg.exportExtraCss(theme);

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(page.name)} — FHEM FTUI3</title>
  <!-- FTUI3 Core (Pfad ggf. an deinen FHEM-Server anpassen, z.B. /fhem/ftui/) -->
  <script src="ftui.js" type="module"></script>
  <link href="ftui.css" rel="stylesheet" />
  <link href="themes/${theme === 'dark' ? 'dark-theme.css' : 'bright-theme.css'}" rel="stylesheet" />
  <style>
    :root {
${styleCfg.exportRootCss(theme)}
    }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;${bgCss ? `\n      ${bgCss}` : ''}
    }${extraStyleCss ? `\n${extraStyleCss}` : ''}
  </style>
</head>
<body>
  <ftui-grid base-width="140" base-height="${page.rowHeight}" margin="${styleCfg.gapPx}">
${tiles}
  </ftui-grid>
</body>
</html>
`;
}

export function generateFullProjectFtui3Html(project: FtuiProject): string {
  const dashboardStyle: DashboardStyleId = project.dashboardStyle || 'lovelace';
  const styleCfg = getDashboardStyleConfig(dashboardStyle);

  if (project.pages.length <= 1 && project.pages[0]) {
    return generateFtui3PageHtml(project.pages[0], project.theme, dashboardStyle);
  }

  const navButtons = project.pages
    .map(
      (p, idx) =>
        `    <ftui-tab view="page_${idx + 1}"${idx === 0 ? ' active' : ''}>${esc(p.name)}</ftui-tab>`
    )
    .join('\n');

  const pageBgStyles = project.pages
    .map((page, idx) => {
      const css = getExportBackgroundCss(page.background, project.theme);
      if (!css) return '';
      return `    #page_${idx + 1} {\n      min-height: calc(100vh - 54px);\n      ${css}\n    }`;
    })
    .filter(Boolean)
    .join('\n');

  const views = project.pages
    .map((page, idx) => {
      const tiles = page.widgets
        .slice()
        .sort((a, b) => a.row - b.row || a.col - b.col)
        .map((w) => generateWidgetFtuiSnippet(w, '      ', dashboardStyle))
        .join('\n\n');
      return `  <ftui-tab-view id="page_${idx + 1}">
    <ftui-grid base-width="140" base-height="${page.rowHeight}" margin="${styleCfg.gapPx}">
${tiles}
    </ftui-grid>
  </ftui-tab-view>`;
    })
    .join('\n\n');

  const extraStyleCss = styleCfg.exportExtraCss(project.theme);

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(project.name)} — FHEM FTUI3</title>
  <!-- FTUI3 Core (Pfad an deine FHEM-Installation anpassen) -->
  <script src="ftui.js" type="module"></script>
  <link href="ftui.css" rel="stylesheet" />
  <link href="themes/${project.theme === 'dark' ? 'dark-theme.css' : 'bright-theme.css'}" rel="stylesheet" />
  <style>
    :root {
${styleCfg.exportRootCss(project.theme)}
    }
    body {
      margin: 0;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
    }
    nav.ftui-nav {
      display: flex;
      gap: 12px;
      padding: 14px 20px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.18);
    }${extraStyleCss ? `\n${extraStyleCss}` : ''}${pageBgStyles ? `\n${pageBgStyles}` : ''}
  </style>
</head>
<body>
  <nav class="ftui-nav">
${navButtons}
  </nav>

${views}
</body>
</html>
`;
}
