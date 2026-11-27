import React from 'react';
import {
  Activity,
  Blinds,
  Clock,
  CloudSun,
  DoorOpen,
  Droplets,
  Fan,
  Flame,
  Home,
  LampFloor,
  Lightbulb,
  Moon,
  Music,
  Play,
  Plug,
  Power,
  ShieldCheck,
  Thermometer,
  Tv,
  Zap,
} from 'lucide-react';
import { WidgetIconName } from '../types/ftui';

export const WIDGET_ICON_OPTIONS: { name: WidgetIconName; label: string }[] = [
  { name: 'lightbulb', label: 'Lampe' },
  { name: 'lamp', label: 'Stehlampe' },
  { name: 'power', label: 'Schalter' },
  { name: 'plug', label: 'Steckdose' },
  { name: 'thermometer', label: 'Temperatur' },
  { name: 'flame', label: 'Heizung' },
  { name: 'droplets', label: 'Feuchte' },
  { name: 'blinds', label: 'Rollladen' },
  { name: 'zap', label: 'Energie' },
  { name: 'door', label: 'Tür / Fenster' },
  { name: 'shield', label: 'Sicherheit' },
  { name: 'cloud', label: 'Wetter' },
  { name: 'clock', label: 'Uhr' },
  { name: 'music', label: 'Musik' },
  { name: 'activity', label: 'Sensor / Chart' },
  { name: 'home', label: 'Haus' },
  { name: 'tv', label: 'TV / Medien' },
  { name: 'fan', label: 'Lüfter' },
  { name: 'play', label: 'Szene' },
  { name: 'moon', label: 'Nacht' },
];

export function WidgetIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: WidgetIconName;
  className?: string;
}) {
  switch (name) {
    case 'lightbulb':
      return <Lightbulb className={className} />;
    case 'lamp':
      return <LampFloor className={className} />;
    case 'power':
      return <Power className={className} />;
    case 'plug':
      return <Plug className={className} />;
    case 'thermometer':
      return <Thermometer className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'blinds':
      return <Blinds className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'door':
      return <DoorOpen className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'cloud':
      return <CloudSun className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'activity':
      return <Activity className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'fan':
      return <Fan className={className} />;
    case 'play':
      return <Play className={className} />;
    case 'moon':
      return <Moon className={className} />;
    default:
      return <Lightbulb className={className} />;
  }
}
