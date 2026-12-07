// Registro de prólogos por origen. Los que aún no están escritos muestran una nota honesta.
import { ORIGINS, type OriginId } from '../data/creation';
import type { Story } from '../engine/storyTypes';
import { KIRASAME } from './kirasame';

const pending = (id: OriginId): Story => {
  const o = ORIGINS.find(x => x.id === id)!;
  return {
    id, title: o.title, start: 'pendiente',
    nodes: {
      pendiente: {
        id: 'pendiente', scene: 1, title: o.title, end: true,
        text: [
          `El prólogo «${o.title}» todavía se está escribiendo. Tu personaje está guardado y te esperará aquí.`,
          `Escenas previstas: ${o.prologue.join(' · ')}.`,
          'El primer prólogo jugable es el de Kirasame, «El farol apagado».',
        ],
      },
    },
  };
};

const STORIES: Partial<Record<OriginId, Story>> = { kirasame: KIRASAME };
export const storyFor = (id: OriginId): Story => STORIES[id] ?? pending(id);
export const hasStory = (id: OriginId) => !!STORIES[id];
