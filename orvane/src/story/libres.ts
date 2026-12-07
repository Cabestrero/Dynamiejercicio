// Prólogos con narrador libre, por origen.
import type { OriginId } from '../data/creation';
import type { Bible } from '../engine/bibleTypes';
import { CENIZA_LIBRE } from './ceniza-libre';
import { HJALDMARK_LIBRE } from './hjaldmark-libre';
import { KIRASAME_LIBRE } from './kirasame-libre';
import { MIRR_LIBRE } from './mirr-libre';
import { VAEL_LIBRE } from './vael-libre';
import { VELAS_LIBRE } from './velas-libre';

const BIBLES: Record<OriginId, Bible> = {
  kirasame: KIRASAME_LIBRE, hjaldmark: HJALDMARK_LIBRE, ceniza: CENIZA_LIBRE, velas: VELAS_LIBRE, vael: VAEL_LIBRE, mirr: MIRR_LIBRE,
};
export const bibleFor = (id: OriginId): Bible | null => BIBLES[id] ?? null;
