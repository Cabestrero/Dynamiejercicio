// Lectura de las marcas de la historia (sin dependencias, para que el contenido pueda usarlas).
import type { CampaignState } from '../state/types';
import type { Flag } from './storyTypes';

type S = CampaignState;
export const flag = (s: S, key: string): Flag | undefined => s.story?.flags[key];
export const num = (s: S, key: string): number => Number(s.story?.flags[key] ?? 0);
export const on = (s: S, key: string): boolean => !!s.story?.flags[key];
export const tookChoice = (s: S, node: string, choice: string) => !!s.story?.taken.includes(`${node}:${choice}`);
