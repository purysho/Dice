import {
  Anchor,
  Bell,
  Bike,
  Camera,
  Cat,
  Clock,
  CloudRain,
  Compass,
  Crown,
  Fish,
  Flower2,
  Ghost,
  Gift,
  Globe2,
  Guitar,
  House,
  KeyRound,
  Lightbulb,
  Magnet,
  Map as MapIcon,
  Microscope,
  Moon,
  Palette,
  Pizza,
  Plane,
  Rocket,
  Sprout,
  Sun,
  TreePine,
  Umbrella,
  type LucideIcon,
} from 'lucide-react';

export interface Sticker {
  id: string;
  label: string;
  Icon: LucideIcon;
}

export const STICKERS: Sticker[] = [
  { id: 'rocket', label: 'a rocket', Icon: Rocket },
  { id: 'key', label: 'a mysterious key', Icon: KeyRound },
  { id: 'crown', label: 'a crown', Icon: Crown },
  { id: 'umbrella', label: 'an umbrella', Icon: Umbrella },
  { id: 'gift', label: 'a surprise gift', Icon: Gift },
  { id: 'guitar', label: 'a guitar', Icon: Guitar },
  { id: 'cat', label: 'a cat', Icon: Cat },
  { id: 'ghost', label: 'a friendly ghost', Icon: Ghost },
  { id: 'house', label: 'a tiny house', Icon: House },
  { id: 'tree', label: 'a tall tree', Icon: TreePine },
  { id: 'sun', label: 'the sun', Icon: Sun },
  { id: 'moon', label: 'the moon', Icon: Moon },
  { id: 'cloud', label: 'a rain cloud', Icon: CloudRain },
  { id: 'anchor', label: 'an anchor', Icon: Anchor },
  { id: 'bell', label: 'a bell', Icon: Bell },
  { id: 'camera', label: 'a camera', Icon: Camera },
  { id: 'compass', label: 'a compass', Icon: Compass },
  { id: 'clock', label: 'a pocket watch', Icon: Clock },
  { id: 'globe', label: 'a globe', Icon: Globe2 },
  { id: 'map', label: 'a treasure map', Icon: MapIcon },
  { id: 'plane', label: 'a paper plane', Icon: Plane },
  { id: 'bike', label: 'a bicycle', Icon: Bike },
  { id: 'pizza', label: 'a slice of pizza', Icon: Pizza },
  { id: 'fish', label: 'a fish', Icon: Fish },
  { id: 'flower', label: 'a flower', Icon: Flower2 },
  { id: 'sprout', label: 'a seedling', Icon: Sprout },
  { id: 'microscope', label: 'a microscope', Icon: Microscope },
  { id: 'magnet', label: 'a magnet', Icon: Magnet },
  { id: 'bulb', label: 'a bright idea', Icon: Lightbulb },
  { id: 'palette', label: 'a paint palette', Icon: Palette },
];

const STICKER_INDEX = new Map<string, Sticker>(STICKERS.map((sticker): [string, Sticker] => [sticker.id, sticker]));

export function getSticker(value: string): Sticker | undefined {
  if (!value.startsWith('sticker:')) return undefined;
  return STICKER_INDEX.get(value.slice('sticker:'.length));
}
