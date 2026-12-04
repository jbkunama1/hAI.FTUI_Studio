import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Upload } from 'lucide-react';
import { DashboardPage, FtuiProject } from '../types/ftui';
import {
  generateAllFhemAutomationsCode,
  generateFtui3AutomationsHtml,
} from '../utils/automationExport';
import { generateFtui3PageHtml, generateFullProjectFtui3Html } from '../utils/ftuiExport';

export type CodeExportFormat =
  | 'full-html'
  | 'page-html'
  | 'fhem-notify'
  | 'ftui-automations'
  | 'project-json';

interface CodeExportViewProps {
  project: FtuiProject;
  activePage: DashboardPage;
  initialFormat?: CodeExportFormat;
  onImportProjectJson: (project: FtuiProject) => void;
}

export const CodeExportView: React.FC<CodeExportViewProps> = ({
  project,
  activePage,
  initialFormat = 'full-html',
  onImportProjectJson,
}) => {
  const [format, setFormat] = useState<CodeExportFormat>(initialFormat);
  const [copied, setCopied] = useState(false);
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFormat(initialFormat);
  }, [initialFormat]);

  const automations = project.automations || [];

  const code = useMemo(() => {
    if (format === 'full-html') return generateFullProjectFtui3Html(project);
    if (format === 'page-html')
      return generateFtui3PageHtml(activePage, project.theme, project.dashboardStyle || 'lovelace');
    if (format === 'fhem-notify') return generateAllFhemAutomationsCode(automations);
    if (format === 'ftui-automations')
      return generateFtui3AutomationsHtml(automations, project.theme);
    return JSON.stringify(project, null, 2);
  }, [format, project, activePage, automations]);

  const filename = useMemo(() => {
    if (format === 'full-html') return 'index.html';
    if (format === 'page-html') {
      const slug = activePage.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return `ftui-${slug || 'seite'}.html`;
    }
    if (format === 'fhem-notify') return 'fhem-automations.cfg';
    if (format === 'ftui-automations') return 'ftui-automationen.html';
    return 'ftui-studio-projekt.json';
  }, [format, activePage.name]);

  const formatLabel = useMemo(() => {
    if (format === 'fhem-notify') return 'FHEM DOIF / at / notify Definitionen';
    if (format === 'ftui-automations') return 'FTUI3 Automations-Kacheln + FHEM-Definitionen';
    if (format === 'project-json') return 'FTUI Studio Projekt-JSON';
    return 'FTUI3 Web Components';
  }, [format]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const mime =
      format === 'project-json'
        ? 'application/json;charset=utf-8'
        : format === 'fhem-notify'
        ? 'text/plain;charset=utf-8'
        : 'text/html;charset=utf-8';
    const blob = new Blob([code], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as FtuiProject;
        if (!Array.isArray(parsed.pages) || !Array.isArray(parsed.devices)) {
          setImportError('Die JSON-Datei ist kein gültiges FTUI-Studio-Projekt.');
          return;
        }
        onImportProjectJson(parsed);
      } catch {
        setImportError('Datei konnte nicht als JSON gelesen werden.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-[1160px] mx-auto space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
              FTUI3 HTML, FHEM-Automationen (DOIF / at) &amp; Projekt-Export
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Fertiger FTUI3-Code für deinen FHEM-Server (z.B.{' '}
              <code className="font-mono text-xs text-slate-700 dark:text-slate-300">
                /opt/fhem/www/ftui/index.html
              </code>
              ), fertige FHEM-<code className="font-mono text-xs text-slate-700 dark:text-slate-300">DOIF</code>/
              <code className="font-mono text-xs text-slate-700 dark:text-slate-300">at</code>-Definitionen
              sowie JSON-Projekt-Backups.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              JSON laden
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151B28] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Kopiert' : 'Kopieren'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="h-9 px-4 rounded-lg text-xs font-medium inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {filename} herunterladen
            </button>
          </div>
        </div>

        {importError && <p className="text-xs text-rose-500">{importError}</p>}

        {/* Output Format Switcher */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setFormat('full-html')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                format === 'full-html'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Alle Seiten (FTUI3)
            </button>
            <button
              type="button"
              onClick={() => setFormat('page-html')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                format === 'page-html'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Nur „{activePage.name}“
            </button>
            <button
              type="button"
              onClick={() => setFormat('fhem-notify')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                format === 'fhem-notify'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              FHEM DOIF / at ({automations.length})
            </button>
            <button
              type="button"
              onClick={() => setFormat('ftui-automations')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                format === 'ftui-automations'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              FTUI3 Automationen
            </button>
            <button
              type="button"
              onClick={() => setFormat('project-json')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                format === 'project-json'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Projekt (.json)
            </button>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {code.split('\n').length} Zeilen · {(code.length / 1024).toFixed(1)} KB
          </div>
        </div>

        {/* Code Viewer */}
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] overflow-hidden shadow-sm">
          <div className="px-4 py-2.5 border-b border-slate-800/90 flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>{filename}</span>
            <span>{formatLabel}</span>
          </div>
          <pre className="p-5 overflow-x-auto text-xs leading-relaxed font-mono text-slate-200 max-h-[68vh]">
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
