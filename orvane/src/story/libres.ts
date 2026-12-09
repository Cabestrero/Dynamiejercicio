// Prólogos y Acto I con narrador libre, por origen.
import type { OriginId } from '../data/creation';
import type { Bible } from '../engine/bibleTypes';
import type { CampaignState } from '../state/types';
import { CENIZA_LIBRE } from './ceniza-libre';
import { HJALDMARK_LIBRE } from './hjaldmark-libre';
import { KIRASAME_LIBRE } from './kirasame-libre';
import { MIRR_LIBRE } from './mirr-libre';
import { VAEL_LIBRE } from './vael-libre';
import { VELAS_LIBRE } from './velas-libre';
import { ACTO1 } from './acto1';
import { MUNDO } from './mundo';

const PROLOGOS: Record<OriginId, Bible> = {
  kirasame: KIRASAME_LIBRE, hjaldmark: HJALDMARK_LIBRE, ceniza: CENIZA_LIBRE, velas: VELAS_LIBRE, vael: VAEL_LIBRE, mirr: MIRR_LIBRE,
};
/** Acto 0 = prólogo; 1 = Acto I. */
export const bibleFor = (id: OriginId, act = 0): Bible | null => (act === 1 ? ACTO1[id] : PROLOGOS[id]) ?? null;
export const actOf = (s: CampaignState) => (s.chapter.id.startsWith('acto1') ? 1 : 0);
/** La biblia de lo que se está jugando ahora. */
export const bibleOf = (s: CampaignState): Bible | null => (s.chapter.id === 'mundo' ? MUNDO : bibleFor(s.character.origin, actOf(s)));
