// Acto I de cada origen: lo que pasa justo después del prólogo, hasta las puertas del Acto II.
import type { OriginId } from '../../data/creation';
import type { Bible } from '../../engine/bibleTypes';
import { CENIZA_ACTO1 } from './ceniza';
import { HJALDMARK_ACTO1 } from './hjaldmark';
import { KIRASAME_ACTO1 } from './kirasame';
import { MIRR_ACTO1 } from './mirr';
import { VAEL_ACTO1 } from './vael';
import { VELAS_ACTO1 } from './velas';

export const ACTO1: Record<OriginId, Bible> = {
  kirasame: KIRASAME_ACTO1, hjaldmark: HJALDMARK_ACTO1, ceniza: CENIZA_ACTO1, velas: VELAS_ACTO1, vael: VAEL_ACTO1, mirr: MIRR_ACTO1,
};
