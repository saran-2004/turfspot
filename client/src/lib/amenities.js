import {
  Armchair,
  Bath,
  Car,
  Cctv,
  Check,
  Coffee,
  Droplets,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Lightbulb,
  Lock,
  ShowerHead,
  Shirt,
  Store,
  Toilet,
  Utensils,
  Wifi,
} from 'lucide-react';

// Owners type amenities as free text ("Parking", "Drinking water"...).
// Pick an icon by keyword; anything unknown gets a check mark.
const RULES = [
  [/park/i, Car],
  [/flood|light/i, Lightbulb],
  [/wash ?room|toilet|restroom/i, Toilet],
  [/shower/i, ShowerHead],
  [/water/i, Droplets],
  [/caf|coffee|tea/i, Coffee],
  [/canteen|food|snack|restaurant/i, Utensils],
  [/coach|training|academy/i, GraduationCap],
  [/chang|dressing/i, Shirt],
  [/locker/i, Lock],
  [/wi-?fi|internet/i, Wifi],
  [/cctv|camera|security/i, Cctv],
  [/seat|stand|gallery|bench/i, Armchair],
  [/first aid|medical/i, HeartPulse],
  [/gym|fitness/i, Dumbbell],
  [/rent|shop|store|equipment/i, Store],
  [/bath/i, Bath],
];

export const amenityIcon = (name) => RULES.find(([re]) => re.test(name))?.[1] ?? Check;

// Evening slots are played under floodlights at venues that list them
export const hasFloodlights = (amenities = []) => amenities.some((a) => /flood/i.test(a));
