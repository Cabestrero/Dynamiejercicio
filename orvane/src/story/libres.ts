// Prólogos con narrador libre, por origen.
import type { OriginId } from '../data/creation';
import type { Bible } from '../engine/bibleTypes';
import { KIRASAME_LIBRE } from './kirasame-libre';

const BIBLES: Partial<Record<OriginId, Bible>> = { kirasame: KIRASAME_LIBRE };
export const bibleFor = (id: OriginId): Bible | null => BIBLES[id] ?? null;
