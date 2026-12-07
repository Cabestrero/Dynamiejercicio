// Utilidades compartidas por las biblias del Acto I.
import type { LibreState } from '../../engine/libreTypes';
import type { CampaignState } from '../../state/types';

export const f = (l: LibreState, id: string) => !!l.flags[id];
export const happened = (l: LibreState, id: string) => l.events.includes(id);
/** Una marca del prólogo. */
export const pf = (s: CampaignState, id: string) => !!s.past?.[0]?.flags[id];
/** ¿Sobrevivió al prólogo este personaje? (Si no aparecía, se da por vivo.) */
export const vivo0 = (s: CampaignState, id: string) => s.past?.[0]?.npcs[id]?.alive !== false;
/** Cómo acabó el prólogo, en una línea, para el narrador. */
export const prev = (s: CampaignState) => {
  const p = s.past?.[0];
  return p ? `CÓMO ACABÓ EL PRÓLOGO («${p.title}»): ${p.outcome.title} ${p.outcome.lines.join(' ')}` : '';
};
export const TONE = 'Serio y humano, como Vinland Saga: la violencia pesa, las pérdidas duelen y nadie es solo malo. Pensar bien se premia, como en Dr. Stone: una deducción correcta o un plan ingenioso cambian lo que pasa. Nada de épica fácil.';
