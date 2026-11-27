import React, { useEffect, useState } from 'react';
import { Check, Image as ImageIcon, Link2, X } from 'lucide-react';
import {
  BACKGROUND_GALLERY_IMAGES,
  BACKGROUND_PATTERNS,
  getPatternCssStyle,
  isValidBackgroundUrl,
} from '../data/pageBackgrounds';
import { BackgroundPatternId, PageBackground } from '../types/ftui';

interface BackgroundPickerProps {
  background?: PageBackground;
  theme: 'dark' | 'light';
  onChange: (next: PageBackground) => void;
  compact?: boolean;
}

export const BackgroundPicker: React.FC<BackgroundPickerProps> = ({
  background,
  theme,
  onChange,
  compact = false,
}) => {
  const current: PageBackground = background || { type: 'none' };
  const [urlInput, setUrlInput] = useState(
    current.type === 'image' && current.imageUrl && !current.imageUrl.startsWith('/src/assets/images/')
      ? current.imageUrl
      : ''
  );
  const [urlError, setUrlError] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (
      current.type === 'image' &&
      current.imageUrl &&
      !current.imageUrl.startsWith('/src/assets/images/')
    ) {
      setUrlInput(current.imageUrl);
    } else if (current.type !== 'image') {
      setUrlError('');
    }
  }, [current.type, current.imageUrl]);

  const activeSection: 'none' | 'pattern' | 'gallery' | 'url' =
    current.type === 'none'
      ? 'none'
      : current.type === 'pattern'
      ? 'pattern'
      : current.imageUrl?.startsWith('/src/assets/images/')
      ? 'gallery'
      : 'url';

  const [viewTab, setViewTab] = useState<'pattern' | 'gallery' | 'url'>(
    activeSection === 'url' ? 'url' : activeSection === 'gallery' ? 'gallery' : 'gallery'
  );

  useEffect(() => {
    if (activeSection === 'pattern' || activeSection === 'gallery' || activeSection === 'url') {
      setViewTab(activeSection);
    }
  }, [activeSection]);

  const handleSelectPattern = (patternId: BackgroundPatternId) => {
    onChange({
      type: 'pattern',
      patternId,
    });
  };

  const handleSelectGalleryImage = (url: string) => {
    setUrlError('');
    onChange({
      type: 'image',
      imageUrl: url,
      overlayOpacity: current.overlayOpacity ?? (theme === 'dark' ? 45 : 35),
      blur: current.blur ?? 0,
    });
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!isValidBackgroundUrl(trimmed)) {
      setUrlError('Bitte eine gültige http://, https:// oder lokale Pfad-URL eingeben.');
      return;
    }
    setUrlError('');
    onChange({
      type: 'image',
      imageUrl: trimmed,
      overlayOpacity: current.overlayOpacity ?? (theme === 'dark' ? 45 : 35),
      blur: current.blur ?? 0,
    });
  };

  const handleClear = () => {
    setUrlError('');
    onChange({ type: 'none' });
  };

  return (
    <div className="space-y-3.5">
      {/* Header + Reset */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Seitenhintergrund
        </span>
        {current.type !== 'none' && (
          <button
            type="button"
            onClick={handleClear}
            className="text-[11px] font-medium text-slate-500 hover:text-rose-500 inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3 h-3" />
            Entfernen
          </button>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setViewTab('gallery')}
          className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            viewTab === 'gallery'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Galerie
        </button>
        <button
          type="button"
          onClick={() => setViewTab('pattern')}
          className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            viewTab === 'pattern'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Muster
        </button>
        <button
          type="button"
          onClick={() => setViewTab('url')}
          className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            viewTab === 'url'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Bild-URL
        </button>
      </div>

      {/* Gallery Grid */}
      {viewTab === 'gallery' && (
        <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
          {BACKGROUND_GALLERY_IMAGES.map((item) => {
            const isSelected = current.type === 'image' && current.imageUrl === item.url;
            const hasFailed = failedImages[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectGalleryImage(item.url)}
                className={`group relative rounded-xl overflow-hidden text-left border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isSelected
                    ? 'border-sky-500 ring-2 ring-sky-500/25'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div
                  className="aspect-video w-full relative overflow-hidden"
                  style={{ background: item.fallbackGradient }}
                >
                  {!hasFailed ? (
                    <img
                      src={item.url}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/60">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  {isSelected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                  <div className="absolute bottom-1.5 left-2 right-2">
                    <div className="text-[11px] font-semibold text-white truncate leading-tight">
                      {item.label}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Pattern Swatches */}
      {viewTab === 'pattern' && (
        <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
          {BACKGROUND_PATTERNS.map((pat) => {
            const isSelected = current.type === 'pattern' && current.patternId === pat.id;
            return (
              <button
                key={pat.id}
                type="button"
                onClick={() => handleSelectPattern(pat.id)}
                className={`relative rounded-xl overflow-hidden text-left border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isSelected
                    ? 'border-sky-500 ring-2 ring-sky-500/25'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div
                  className="h-14 w-full bg-[#F4F6F9] dark:bg-[#0B0F17] relative"
                  style={getPatternCssStyle(pat.id, theme)}
                >
                  {isSelected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <div className="px-2.5 py-1.5 bg-white dark:bg-[#151B28] border-t border-slate-100 dark:border-slate-800/80">
                  <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {pat.label}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {pat.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Custom URL Input */}
      {viewTab === 'url' && (
        <form onSubmit={handleApplyUrl} className="space-y-2.5">
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Direkte Bild-URL oder FHEM-Pfad (z.B. <span className="font-mono">/fhem/images/bg.jpg</span>)
            </label>
            <div className="flex gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (urlError) setUrlError('');
                  }}
                  placeholder="https://beispiel.de/raum.jpg"
                  className="w-full h-9 pl-8 pr-2.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="submit"
                className="h-9 px-3 rounded-lg text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              >
                Anwenden
              </button>
            </div>
            {urlError && <p className="text-[11px] text-rose-500 mt-1">{urlError}</p>}
          </div>
        </form>
      )}

      {/* Image Readability Controls (Overlay & Blur) */}
      {current.type === 'image' && current.imageUrl && (
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Abdunklung / Kontrastschicht
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {current.overlayOpacity ?? 45}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={85}
              step={5}
              value={current.overlayOpacity ?? 45}
              onChange={(e) =>
                onChange({
                  ...current,
                  overlayOpacity: Number(e.target.value),
                })
              }
              className="w-full accent-sky-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Weichzeichner
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {current.blur ?? 0} px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={16}
              step={1}
              value={current.blur ?? 0}
              onChange={(e) =>
                onChange({
                  ...current,
                  blur: Number(e.target.value),
                })
              }
              className="w-full accent-sky-500"
            />
          </div>
        </div>
      )}
    </div>
  );
};
