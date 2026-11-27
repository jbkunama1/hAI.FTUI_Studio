import type React from 'react';
import { BackgroundPatternId, PageBackground } from '../types/ftui';

export interface GalleryBackgroundItem {
  id: string;
  label: string;
  subtitle: string;
  url: string;
  fallbackGradient: string;
}

export const BACKGROUND_GALLERY_IMAGES: GalleryBackgroundItem[] = [
  {
    id: 'nordic-living',
    label: 'Wohnzimmer Abend',
    subtitle: 'Warmes Raumlicht',
    url: '/src/assets/images/bg_nordic_living_1795777637083.jpg',
    fallbackGradient: 'linear-gradient(135deg, #1f1a17 0%, #3b2d22 50%, #141923 100%)',
  },
  {
    id: 'alpine-twilight',
    label: 'Alpen Dämmerung',
    subtitle: 'Blaue Stunde',
    url: '/src/assets/images/bg_alpine_twilight_1795777636370.jpg',
    fallbackGradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 55%, #0b1120 100%)',
  },
  {
    id: 'dark-slate-arch',
    label: 'Sichtbeton & Schiefer',
    subtitle: 'Minimalistische Architektur',
    url: '/src/assets/images/bg_dark_slate_arch_1795777641238.jpg',
    fallbackGradient: 'linear-gradient(135deg, #1e242b 0%, #333c47 50%, #11151b 100%)',
  },
  {
    id: 'botanical-glass',
    label: 'Botanik Glas',
    subtitle: 'Strukturglas & Grün',
    url: '/src/assets/images/bg_botanical_glass_1795777639094.jpg',
    fallbackGradient: 'linear-gradient(135deg, #0c1f1a 0%, #17382e 50%, #0a1412 100%)',
  },
];

export interface BackgroundPatternItem {
  id: BackgroundPatternId;
  label: string;
  description: string;
}

export const BACKGROUND_PATTERNS: BackgroundPatternItem[] = [
  {
    id: 'dots',
    label: 'Punktraster',
    description: 'Feine Matrix-Punkte',
  },
  {
    id: 'grid',
    label: 'Feines Gitter',
    description: 'Dezente Linienstruktur',
  },
  {
    id: 'diagonal',
    label: 'Diagonale Linien',
    description: 'Sanfte Schraffur',
  },
  {
    id: 'aurora',
    label: 'Sanftes Leuchten',
    description: 'Weicher Lichtverlauf',
  },
  {
    id: 'blueprint',
    label: 'Architektur-Raster',
    description: 'Präzises Doppelgitter',
  },
];

export function getPatternCssStyle(
  patternId: BackgroundPatternId,
  theme: 'dark' | 'light'
): React.CSSProperties {
  const isDark = theme === 'dark';

  switch (patternId) {
    case 'dots':
      return {
        backgroundImage: `radial-gradient(${
          isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(71, 85, 105, 0.18)'
        } 1.15px, transparent 1.15px)`,
        backgroundSize: '22px 22px',
      };

    case 'grid':
      return {
        backgroundImage: `linear-gradient(to right, ${
          isDark ? 'rgba(148, 163, 184, 0.09)' : 'rgba(71, 85, 105, 0.08)'
        } 1px, transparent 1px), linear-gradient(to bottom, ${
          isDark ? 'rgba(148, 163, 184, 0.09)' : 'rgba(71, 85, 105, 0.08)'
        } 1px, transparent 1px)`,
        backgroundSize: '36px 36px',
      };

    case 'diagonal':
      return {
        backgroundImage: `repeating-linear-gradient(135deg, ${
          isDark ? 'rgba(148, 163, 184, 0.075)' : 'rgba(71, 85, 105, 0.065)'
        } 0px, ${
          isDark ? 'rgba(148, 163, 184, 0.075)' : 'rgba(71, 85, 105, 0.065)'
        } 1px, transparent 1px, transparent 16px)`,
      };

    case 'aurora':
      return {
        backgroundImage: isDark
          ? 'radial-gradient(ellipse 70% 55% at 15% 10%, rgba(14, 165, 233, 0.14), transparent 65%), radial-gradient(ellipse 60% 50% at 85% 90%, rgba(245, 158, 11, 0.11), transparent 65%)'
          : 'radial-gradient(ellipse 70% 55% at 15% 10%, rgba(14, 165, 233, 0.12), transparent 65%), radial-gradient(ellipse 60% 50% at 85% 90%, rgba(245, 158, 11, 0.09), transparent 65%)',
      };

    case 'blueprint':
      return {
        backgroundImage: `linear-gradient(to right, ${
          isDark ? 'rgba(56, 189, 248, 0.10)' : 'rgba(2, 132, 199, 0.09)'
        } 1px, transparent 1px), linear-gradient(to bottom, ${
          isDark ? 'rgba(56, 189, 248, 0.10)' : 'rgba(2, 132, 199, 0.09)'
        } 1px, transparent 1px), linear-gradient(to right, ${
          isDark ? 'rgba(56, 189, 248, 0.04)' : 'rgba(2, 132, 199, 0.04)'
        } 1px, transparent 1px), linear-gradient(to bottom, ${
          isDark ? 'rgba(56, 189, 248, 0.04)' : 'rgba(2, 132, 199, 0.04)'
        } 1px, transparent 1px)`,
        backgroundSize: '80px 80px, 80px 80px, 20px 20px, 20px 20px',
      };
  }
}

export function isValidBackgroundUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getExportBackgroundCss(
  bg: PageBackground | undefined,
  theme: 'dark' | 'light'
): string {
  if (!bg || bg.type === 'none') return '';

  if (bg.type === 'pattern' && bg.patternId) {
    const style = getPatternCssStyle(bg.patternId, theme);
    const rules: string[] = [];
    if (style.backgroundImage) rules.push(`background-image: ${style.backgroundImage};`);
    if (style.backgroundSize) rules.push(`background-size: ${style.backgroundSize};`);
    return rules.join('\n      ');
  }

  if (bg.type === 'image' && bg.imageUrl && isValidBackgroundUrl(bg.imageUrl)) {
    const safeUrl = bg.imageUrl.replace(/["'()\\\n\r]/g, '');
    const overlay = Math.max(0, Math.min(85, bg.overlayOpacity ?? 45)) / 100;
    const scrimColor =
      theme === 'dark' ? `rgba(11, 15, 23, ${overlay.toFixed(2)})` : `rgba(244, 246, 249, ${overlay.toFixed(2)})`;
    return [
      `background-image: linear-gradient(${scrimColor}, ${scrimColor}), url("${safeUrl}");`,
      `background-size: cover;`,
      `background-position: center;`,
      `background-attachment: fixed;`,
    ].join('\n      ');
  }

  return '';
}
