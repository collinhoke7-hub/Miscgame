// Roster of odd jobs.

import { ClipCatch, BubbleWrap, PerfectStamp, PhoneFrenzy } from './games-a.js';
import { PlantPatrol, MemoryFax } from './games-b.js';

export const GAMES = [
  {
    id: 'clip', name: 'CLIP CATCH', icon: 'clip', accent: '#FFD23F', cursor: 'ew-resize',
    prompt: 'Catch enough paperclips in your mug!',
    how: 'Move mouse / drag finger / ← →',
    help: 'Catch falling paperclips in the mug. Dodge nothing — just be quick!',
    cls: ClipCatch
  },
  {
    id: 'bubble', name: 'BUBBLE WRAP', icon: 'bubble', accent: '#FF9E7A', cursor: 'pointer',
    prompt: 'Pop every last bubble. No survivors.',
    how: 'Click or tap every bubble',
    help: 'Pop every bubble on the sheet before the clock runs out.',
    cls: BubbleWrap
  },
  {
    id: 'stamp', name: 'PERFECT STAMP', icon: 'stamp', accent: '#FFE066', cursor: 'pointer',
    prompt: 'Stamp only when the marker is in the green zone.',
    how: 'Click / tap / Space to stamp',
    help: 'Tap or press Space when the moving marker crosses the green zone.',
    cls: PerfectStamp
  },
  {
    id: 'phone', name: 'PHONE FRENZY', icon: 'phone', accent: '#CDBFFF', cursor: 'pointer',
    prompt: 'Answer every ringing phone. Let it ring and you lose time!',
    how: 'Tap or click the ringing phone',
    help: 'Tap each ringing phone before it stops ringing. Ignore the quiet ones.',
    cls: PhoneFrenzy
  },
  {
    id: 'plant', name: 'PLANT PATROL', icon: 'plant', accent: '#8FE3C0', cursor: 'pointer',
    prompt: 'Hold to water the plant. Release when the water hits the green.',
    how: 'Hold click / touch / Space — then release',
    help: 'Hold to fill the tube. Let go while the water level is inside the green band.',
    cls: PlantPatrol
  },
  {
    id: 'memory', name: 'MEMORY FAX', icon: 'memory', accent: '#9DB4FF', cursor: 'pointer',
    prompt: 'Watch the fax, then tap the icons in the same order.',
    how: 'Tap icons in order / keys 1–4',
    help: 'Memorize the flashing icons, then press the matching buttons in order.',
    cls: MemoryFax
  }
];

export const SYMBOL_ACCENTS = { clip: '#FFD23F', mug: '#FF7A59', phone: '#22C7A9', star: '#FF8FAB' };
export const SYMBOL_LABELS = { clip: 'CLIP', mug: 'MUG', phone: 'PHONE', star: 'STAR' };
