// Dungeon Master LOCAL (sin IA). Interpreta texto libre por intenciones y responde con el mismo protocolo
// que el DM de Claude. Es limitado a propósito: sirve para jugar sin conexión y como red de seguridad.
import { creatureById } from '../data/bestiary';
import { QUESTS, COMPANIONS } from '../data/quests';
import type { SkillId } from '../data/types';
import { locationById, NPCS } from '../data/valdoria';
import type { CampaignState, CheckResult } from '../state/types';
import type { DmResponse, Proposal } from './protocol';

interface Intent { re: RegExp; skill: SkillId; dc: number; tag?: string; label: string }
const INTENTS: Intent[] = [
  { re: /\b(rob|hurt|birl|carter|sustra|mang)/i, skill: 'juegoDeManos', dc: 16, tag: 'robo', label: 'robar' },
  { re: /\b(sigil|escond|ocult|colarme|cuelo|hurtadillas|infiltr)/i, skill: 'sigilo', dc: 13, label: 'moverte sin ser visto' },
  { re: /\b(mient|mentir|engañ|farol|finj)/i, skill: 'engano', dc: 13, tag: 'mentira', label: 'engañar' },
  { re: /\b(amenaz|intimid)/i, skill: 'intimidacion', dc: 13, label: 'intimidar' },
  { re: /\b(convenc|persuad|negoci|regate|pedir ayuda|suplic)/i, skill: 'persuasion', dc: 13, label: 'persuadir' },
  { re: /\b(investig|examin|registr|inspeccion|analiz)/i, skill: 'investigacion', dc: 13, label: 'investigar' },
  { re: /\b(observ|escuch|vigil|otear|busco|buscar|mir)/i, skill: 'percepcion', dc: 13, label: 'observar' },
  { re: /\b(trep|escal|salt|nad|empuj|forzar|romper)/i, skill: 'atletismo', dc: 13, label: 'un esfuerzo físico' },
  { re: /\b(rastre|seguir el rastro|huellas|cazar|forraje)/i, skill: 'supervivencia', dc: 13, label: 'rastrear' },
  { re: /\b(runa|inscrip|magia|hechiz|arcan|cristal)/i, skill: 'arcanos', dc: 16, label: 'comprender la magia' },
  { re: /\b(recuerd|histori|leyend|ruinas)/i, skill: 'historia', dc: 13, label: 'recordar' },
  { re: /\b(rez|ora|dios|templo|bendic)/i, skill: 'religion', dc: 10, label: 'invocar la fe' },
  { re: /\b(cur[oa]r?\b|vend|herid|medic)/i, skill: 'medicina', dc: 10, label: 'tratar heridas' },
  { re: /\b(calm|domar|animal|caballo|perro)/i, skill: 'tratoAnimales', dc: 13, label: 'tratar con el animal' },
  { re: /\b(cant|toc[oa]r|actu|bail)/i, skill: 'interpretacion', dc: 10, label: 'actuar' },
];

const presentNpcs = (s: CampaignState) => NPCS.filter(n => n.locationId === s.locationId && s.npcs[n.id]?.alive !== false);
function findNpc(s: CampaignState, text: string) {
  const t = text.toLowerCase();
  return presentNpcs(s).find(n => n.name.toLowerCase().split(/\s+/).some(w => w.length > 3 && t.includes(w)) || t.includes(n.role.toLowerCase().split(' ')[0]));
}

function suggestionsFor(s: CampaignState): string[] {
  const out: string[] = [];
  for (const n of presentNpcs(s).slice(0, 2)) out.push(`Hablar con ${n.name.split(' ')[0]}`);
  out.push('Observar los alrededores con atención');
  const comp = COMPANIONS.find(c => c.locationId === s.locationId && !s.companions[c.id]?.recruited);
  if (comp) out.push(`Acercarme a ${comp.name.split(' ')[0]}`);
  return out.slice(0, 4);
}

export function localDm(s: CampaignState, text: string): DmResponse {
  const loc = locationById(s.locationId)!;
  const npc = findNpc(s, text);
  const intent = INTENTS.find(i => i.re.test(text));

  if (/\b(atac|mat[oa]r?|golpe|pele|lucha|desenvain)/i.test(text)) {
    const target = npc ? null : loc.encounters.map(creatureById).find(c => c && c.category !== 'legendaria' && !c.phases);
    if (npc) return { narration: `Llevas la mano al arma. ${npc.name} retrocede y varios testigos te miran horrorizados. Atacar a alguien a plena luz tendría consecuencias graves en ${loc.name}; el DM local no resuelve agresiones contra personajes con nombre. Usa el DM de Claude para ese tipo de escenas, o elige otra acción.`, proposals: [{ type: 'attitude', npc: npc.id, delta: -15 }, { type: 'decision', summary: `Amenazaste con violencia a ${npc.name}`, tags: ['crueldad'] }], suggestions: suggestionsFor(s) };
    if (target) return { narration: `Rastreas la zona en busca de pelea. No tardas en encontrarla: ${target.name.toLowerCase()} ${target.description.toLowerCase()}`, proposals: [{ type: 'combat', enemies: [target.id], surprise: 'jugador' }], suggestions: [] };
    return { narration: `En ${loc.name} no hay nada contra lo que luchar ahora mismo. El mundo no fabrica enemigos para mantenerte ocupado.`, proposals: [], suggestions: suggestionsFor(s) };
  }

  if (npc && !intent) {
    const st = s.npcs[npc.id];
    const first = !st?.met;
    const att = st?.attitude ?? npc.startingAttitude;
    const tone = att >= 30 ? 'con evidente simpatía' : att >= 0 ? 'con cortesía prudente' : 'con frialdad';
    const proposals: Proposal[] = [{ type: 'npcMemory', npc: npc.id, note: `Habló con el protagonista: "${text.slice(0, 80)}"` }];
    if (first) proposals.push({ type: 'attitude', npc: npc.id, delta: 2 }, { type: 'journal', text: `Conociste a ${npc.name}, ${npc.role.toLowerCase()}. ${npc.publicDesc}`, kind: 'nota' });
    const quest = QUESTS.find(q => q.giver === npc.id && !s.quests[q.id] && !q.personal);
    let extra = '';
    if (quest) { proposals.push({ type: 'quest', quest: quest.id, stage: 'inicio' }); extra = ` Antes de que te vayas, añade: «${quest.summary}»`; }
    const mem = st?.memories?.length ? ` Parece recordar vuestra última conversación.` : '';
    return { speaker: npc.name, narration: `${npc.publicDesc} Te atiende ${tone}.${mem} «Lo que de verdad me importa es esto: ${npc.wants.charAt(0).toLowerCase() + npc.wants.slice(1)}»${extra}`, proposals, suggestions: [`Preguntar a ${npc.name.split(' ')[0]} por rumores`, 'Intentar convencerle de que me ayude', ...suggestionsFor(s).slice(0, 2)] };
  }

  if (intent) {
    let dc = intent.dc;
    const secret = loc.secrets.find(x => x.skill === intent.skill && !s.secretsFound.includes(x.id));
    if (secret && (intent.skill === 'investigacion' || intent.skill === 'percepcion' || intent.skill === 'historia' || intent.skill === 'supervivencia' || intent.skill === 'religion')) dc = secret.findDc;
    const opponent = npc && ['engano', 'persuasion', 'intimidacion', 'juegoDeManos'].includes(intent.skill) ? npc.id : undefined;
    return { narration: `Decides ${intent.label}. El resultado no está escrito: los dados decidirán.`, check: { skill: intent.skill, dc, reason: `${intent.label}${npc ? ' (' + npc.name + ')' : ''}`, opponent }, proposals: [], suggestions: [] };
  }

  return {
    narration: `${loc.description} ${loc.conflicts.length ? 'Se habla de: ' + loc.conflicts.join('; ').toLowerCase() + '.' : ''}`,
    proposals: [], suggestions: suggestionsFor(s),
  };
}

export function localDmFollow(s: CampaignState, playerAction: string, res: CheckResult): DmResponse {
  const loc = locationById(s.locationId)!;
  const skill = res.request.skill;
  const proposals: Proposal[] = [];
  const npc = findNpc(s, playerAction);
  let narration: string;
  if (res.success) {
    narration = res.critical === 'exito' ? 'Todo sale mejor de lo que esperabas.' : 'Lo consigues.';
    const secret = loc.secrets.find(x => x.skill === skill && !s.secretsFound.includes(x.id) && res.total >= x.findDc);
    if (secret) { proposals.push({ type: 'secret', secret: secret.id }); narration += ` ${secret.text}`; }
    if (skill === 'juegoDeManos') { proposals.push({ type: 'coins', amount: 300 + 200 * s.character.level }, { type: 'decision', summary: 'Robaste sin ser descubierto', tags: ['robo'] }); narration += ' Te alejas con una bolsa algo más pesada.'; }
    if (npc && (skill === 'persuasion' || skill === 'engano' || skill === 'intimidacion')) {
      proposals.push({ type: 'attitude', npc: npc.id, delta: skill === 'intimidacion' ? -5 : 5 }, { type: 'npcMemory', npc: npc.id, note: `El protagonista logró ${skill === 'engano' ? 'engañarle' : skill === 'intimidacion' ? 'intimidarle' : 'convencerle'}.` });
      narration += ` ${npc.name} cede. Te cuenta lo que sabe a medias: «${npc.wants}».`;
      if (skill === 'engano') proposals.push({ type: 'decision', summary: `Mentiste a ${npc.name}`, tags: ['mentira'] });
      if (skill === 'intimidacion') proposals.push({ type: 'decision', summary: `Intimidaste a ${npc.name}`, tags: ['crueldad'] });
    }
    proposals.push({ type: 'xp', amount: 10 * s.character.level, reason: 'acción superada' });
  } else {
    narration = res.critical === 'fracaso' ? 'Sale terriblemente mal.' : 'No lo consigues.';
    if (skill === 'juegoDeManos') { proposals.push({ type: 'reputation', faction: 'valdoria', delta: -5 }, { type: 'decision', summary: 'Te sorprendieron robando', tags: ['robo'] }); narration += ' Alguien grita «¡al ladrón!» y tienes que alejarte deprisa.'; if (npc) proposals.push({ type: 'attitude', npc: npc.id, delta: -20 }); }
    else if (skill === 'atletismo' || skill === 'acrobacias') { proposals.push({ type: 'damage', amount: 1 + s.character.level }); narration += ' Te llevas un golpe doloroso.'; }
    else if (npc) { proposals.push({ type: 'attitude', npc: npc.id, delta: -5 }, { type: 'npcMemory', npc: npc.id, note: 'El protagonista intentó manipularle sin éxito.' }); narration += ` ${npc.name} te mira con desconfianza.`; }
    else narration += ' Quizá con más tiempo, ayuda o un enfoque distinto.';
  }
  return { narration, proposals, suggestions: suggestionsFor(s) };
}
