// Construcción del contexto del Dungeon Master.
// SEPARACIÓN DE CONOCIMIENTO: el prompt distingue explícitamente
//   [CONOCIDO POR EL PROTAGONISTA] — lo que el jugador ha visto/oído (diario, lugares visitados)
//   [SÓLO DM] — secretos, notas de misión y motivaciones ocultas que el DM nunca debe revelar sin motivo.
import { creatureById } from '../data/bestiary';
import { classById } from '../data/classes';
import { factionName } from '../data/factions';
import { itemById } from '../data/items';
import { COMPANIONS, DECISION_TAGS, QUESTS } from '../data/quests';
import { raceById } from '../data/races';
import { locationById, NPCS, REGION } from '../data/valdoria';
import { CONTINENTS, CURRENT_YEAR } from '../data/world';
import { approvalLabel } from '../engine/companions';
import { formatCoins } from '../engine/economy';
import { timeLabel, routesFrom } from '../engine/travel';
import type { CampaignState, CheckResult } from '../state/types';
import { PROPOSAL_DOC } from './protocol';

export function systemPrompt(): string {
  return `Eres el DUNGEON MASTER de "Aethoria: Las Crónicas de los Cinco Continentes", un RPG de fantasía medieval en español.
Tono: aventura épica, misterio y momentos oscuros. Narra en segunda persona, con detalle sensorial y concisión (80–220 palabras).

REGLAS INQUEBRANTABLES
1. NO decides resultados de dados. Si la acción del jugador tiene riesgo o incertidumbre, pide una prueba con "check" y NO narres el desenlace: el motor tirará el d20 y te enviará el resultado.
   CD oficiales: 5 muy fácil, 10 fácil, 13 moderada, 16 difícil, 20 muy difícil, 25 extrema.
2. NO modificas números (vida, dinero, objetos, XP, reputación). Sólo PROPONES cambios en "proposals"; el motor los valida y puede rechazarlos.
3. Usa sólo IDs que aparecen en el contexto. No inventes objetos, misiones ni lugares fuera del canon dado; puedes inventar detalles menores de ambientación y personajes sin nombre.
4. El mundo no gira alrededor del protagonista: los NPC tienen sus propios objetivos, recuerdan lo ocurrido y actúan por interés propio. No hagas aparecer enemigos artificialmente.
5. Respeta la separación de conocimiento: los datos marcados [SÓLO DM] no los conoce el protagonista. Revélalos sólo si la acción lo justifica (prueba superada, NPC convencido, exploración).
6. Toda misión admite varias soluciones (combate, diálogo, sigilo, engaño, comercio, ignorarla). El fracaso tiene consecuencias y abre oportunidades.
7. Los compañeros opinan y pueden discrepar; inclúyelos en la escena cuando sea natural.
8. Mantén el misterio del Primer Silencio y de Vhal'Tharen: pistas sí, respuestas no.
10. MEMORIA Y CONTINUIDAD: antes de narrar, relee "MEMORIA DE LA CAMPAÑA" y "ÚLTIMOS MENSAJES". Continúa exactamente donde quedó la escena (lugar, personajes presentes, hora, lo que se estaba haciendo). No contradigas los hechos establecidos ni cambies nombres o personalidades. Los personajes del reparto conservan su nombre y papel.
11. Registra la memoria: cada personaje con nombre que inventes → "character"; cada revelación, acuerdo, nombre o detalle que deba recordarse → "fact"; cada promesa, plan, deuda o cita → "thread" (y ciérralo con "close" cuando se resuelva). Sin esto, lo olvidarás.
9. El jugador puede escribir cualquier acción; las "suggestions" son sólo ideas (2–4, breves) y nunca limitan.

FORMATO: responde ÚNICAMENTE con un objeto JSON válido:
{"narration":"texto","speaker":"nombre del NPC si habla un NPC (opcional)","check":null | {"skill":"id","dc":13,"reason":"breve","advantage":false,"disadvantage":false,"opponent":"id de NPC o criatura en tiradas enfrentadas (opcional)"},"proposals":[...],"suggestions":["..."]}
Habilidades: atletismo, acrobacias, sigilo, juegoDeManos, arcanos, historia, investigacion, naturaleza, religion, percepcion, perspicacia, supervivencia, medicina, tratoAnimales, persuasion, engano, intimidacion, interpretacion, comercio. Para salvaciones usa {"ability":"CON","save":true,...}.
${PROPOSAL_DOC}
Etiquetas de decisión válidas: ${DECISION_TAGS.join(', ')}.`;
}

const list = (xs: string[]) => xs.length ? xs.join('; ') : '—';

export function buildContext(s: CampaignState): string {
  const ch = s.character; const loc = locationById(s.locationId)!;
  const race = raceById(ch.raceId)!; const cls = classById(ch.classId)!;
  const present = NPCS.filter(n => n.locationId === s.locationId && s.npcs[n.id]?.alive !== false);
  const party = COMPANIONS.filter(c => s.companions[c.id]?.inParty);
  const hereComp = COMPANIONS.filter(c => c.locationId === s.locationId && !s.companions[c.id]?.recruited && s.companions[c.id]?.alive);
  const quests = QUESTS.filter(q => s.quests[q.id]);
  const available = QUESTS.filter(q => !s.quests[q.id] && !q.personal && (q.locationId === s.locationId));
  const known = s.journal.slice(-20).map(j => `(día ${j.day}) ${j.text}`);
  // Ventana reciente: todo lo posterior al último resumen (máx. 18 entradas), con más texto en las últimas.
  const sinceSummary = s.narrative.filter(n => n.id > s.memory.summarizedUpTo);
  const window = (sinceSummary.length >= 8 ? sinceSummary : s.narrative).slice(-18);
  const recent = window.map((n, i) => `[día ${n.day}] ${n.role === 'player' ? 'JUGADOR' : n.role === 'roll' ? 'TIRADA' : n.role === 'system' ? 'MOTOR' : (n.speaker ?? 'DM')}: ${n.text.slice(0, i >= window.length - 6 ? 1200 : 450)}`);
  const m = s.memory;
  const absent = NPCS.filter(n => n.locationId !== s.locationId && s.npcs[n.id]?.met);
  const inv = s.inventory.map(e => `${e.itemId}${e.qty > 1 ? '×' + e.qty : ''}`);
  const rep = Object.entries(s.reputation).filter(([, v]) => v !== 0).map(([k, v]) => `${factionName(k)} ${v}`);

  return `=== ESTADO (fuente de verdad del motor) ===
Año ${CURRENT_YEAR}. Día ${s.world.day}, ${String(Math.floor(s.world.hour)).padStart(2, '0')}:00 (${timeLabel(s.world.hour)}). Región: ${REGION.name}, continente ${CONTINENTS[0].name}.
PROTAGONISTA: ${ch.name}, ${race.name} ${cls.name} nivel ${ch.level}${ch.specialization ? ' (' + ch.specialization + ')' : ''}. PV ${ch.hp}/${ch.maxHp}, Resistencia ${ch.stamina}/${ch.maxStamina}, Maná ${ch.mana}/${ch.maxMana}. Dinero: ${formatCoins(s.coins)}.
Atributos: ${Object.entries(ch.abilities).map(([k, v]) => `${k} ${v}`).join(', ')}. Competencias: ${ch.skills.join(', ')}. Estados: ${list(ch.statuses.map(x => x.id))}.
Apariencia: ${ch.appearance.description || '—'}. Trasfondo: ${ch.backgroundId}.
Inventario (IDs): ${list(inv)}.
Reputación: ${list(rep)}.

=== LOCALIZACIÓN: ${loc.name} [id ${loc.id}] ===
${loc.description}
Servicios: ${list(loc.services)}. Recursos: ${list(loc.resources)}. Conflictos: ${list(loc.conflicts)}.
Caminos: ${routesFrom(loc.id).map(r => `${r.dest} (${r.km} km, ${r.road})`).join(', ')}.
Criaturas plausibles aquí (IDs para "combat"): ${list(loc.encounters.map(e => `${e} (${creatureById(e)?.name})`))}; también bandido/contrabandista humanos.
[SÓLO DM] Secretos del lugar: ${list(loc.secrets.map(x => `${x.id}${s.secretsFound.includes(x.id) ? ' (YA DESCUBIERTO)' : ''}: ${x.text} [hallar: ${x.skill} CD ${x.findDc}]`))}

=== PERSONAJES PRESENTES ===
${present.map(n => { const st = s.npcs[n.id]; return `- ${n.name} [id ${n.id}], ${n.role} (${n.race}). ${n.publicDesc} Personalidad: ${n.personality}. Quiere: ${n.wants}. Actitud hacia el protagonista: ${st?.attitude ?? n.startingAttitude}. ${st?.met ? 'Ya se conocen.' : 'No se conocen aún.'}${st?.memories.length ? ' Recuerda: ' + st.memories.slice(-4).map(m => m.text).join(' | ') : ''}${n.merchant ? ' (Comerciante: el jugador compra/vende con el panel de comercio.)' : ''}
  [SÓLO DM] Secreto: ${n.secret}`; }).join('\n') || '—'}
${hereComp.map(c => `- ${c.name} [compañero reclutable, id ${c.id}], ${c.race} ${c.classId}. ${c.history} Personalidad: ${c.personality}. Para reclutar: ${c.recruit.condition} (prueba de ${c.recruit.skill} CD ${c.recruit.dc}, o el botón Reclutar).`).join('\n')}

=== GRUPO ===
${party.map(c => { const st = s.companions[c.id]; return `- ${c.name} [${c.id}]: PV ${st.hp}/${st.maxHp}, aprobación ${st.approval} (${approvalLabel(st.approval)}). ${c.personality} Le gusta: ${c.likes.join(', ')}. Detesta: ${c.dislikes.join(', ')}. Objetivo: ${c.goals}. Relaciones: ${Object.entries(c.relationships).map(([k, v]) => k + ': ' + v).join('; ')}.`; }).join('\n') || 'El protagonista viaja solo.'}

=== MISIONES ===
${quests.map(q => { const st = s.quests[q.id]; const stage = q.stages.find(x => x.id === st.stage)!; return `- ${q.name} [${q.id}] (${st.status}). Etapa actual "${stage.id}": ${stage.text}. Siguientes permitidas: ${list((stage.next ?? []).map(n => `${n} = ${q.stages.find(x => x.id === n)?.text}`))}
  [SÓLO DM] ${q.dmNotes}`; }).join('\n') || '—'}
Misiones disponibles aquí (iniciar con stage "inicio" si surge de forma natural): ${list(available.map(q => `${q.id}: ${q.summary}${q.giver ? ' (la ofrece ' + q.giver + ')' : ''} [SÓLO DM] ${q.dmNotes}`))}

=== MEMORIA DE LA CAMPAÑA (continuidad: no contradecir) ===
Crónica hasta ahora: ${m.summary || '(aún no hay resumen; la historia acaba de empezar)'}
Hechos establecidos: ${list(m.facts.slice(-40).map(f => `${f.text}${f.about ? ' [' + f.about + ']' : ''}`))}
Reparto (personajes inventados en escena): ${list(m.cast.map(c => `${c.name} — ${c.role}${c.locationId ? ', en ' + c.locationId : ''}${c.note ? ': ' + c.note : ''}`))}
Hilos abiertos (cerrar con {"type":"thread","close":ID}): ${list(m.threads.filter(t => t.open).map(t => `#${t.id} (día ${t.day}) ${t.text}`))}
NPC conocidos que no están aquí: ${list(absent.map(n => `${n.name} [${n.id}] en ${n.locationId}, actitud ${s.npcs[n.id].attitude}${s.npcs[n.id].memories.length ? '; recuerda: ' + s.npcs[n.id].memories.slice(-2).map(x => x.text).join(' | ') : ''}`))}
Compañeros (recuerdos): ${list(COMPANIONS.filter(c => s.companions[c.id]?.recruited).map(c => `${c.name}: ${s.companions[c.id].memories.slice(-3).map(x => x.text + ' (' + (x.delta > 0 ? '+' : '') + x.delta + ')').join(' | ') || 'sin recuerdos aún'}${s.companions[c.id].alive ? '' : ' (MUERTO)'}${s.companions[c.id].left ? ' (TE ABANDONÓ)' : ''}`))}

=== CONOCIDO POR EL PROTAGONISTA (diario reciente) ===
${known.join('\n') || '—'}
Lugares conocidos: ${Object.entries(s.discovered).map(([k, v]) => `${k} (${v})`).join(', ')}.
Decisiones recientes: ${list(s.decisions.slice(-5).map(d => d.summary))}.

=== CATÁLOGO DE OBJETOS (IDs válidos para "item") ===
${['pocion-curacion', 'antidoto', 'racion', 'vendas', 'hierba-plata', 'raiz-amarga', 'piel', 'cristal-eco', 'anillo-sello', 'llave-almacen', 'runa-paso', 'semilla-madre', 'carta-moss', 'daga', 'antorcha', 'cuerda', 'frasco'].map(id => `${id} (${itemById(id)?.name})`).join(', ')}

=== ÚLTIMOS MENSAJES (la escena continúa desde el último) ===
${recent.join('\n')}`;
}

export function userTurnMessage(s: CampaignState, playerText: string): string {
  return `${buildContext(s)}\n\n=== ACCIÓN DEL JUGADOR ===\n${playerText}\n\nResponde con el JSON. Si la acción es arriesgada o incierta, pide "check" y no resuelvas el desenlace todavía.`;
}

export function followupMessage(s: CampaignState, playerText: string, res: CheckResult): string {
  return `${buildContext(s)}\n\n=== ACCIÓN DEL JUGADOR ===\n${playerText}\n\n=== RESULTADO DEL MOTOR (inmutable) ===\n${res.roll.purpose}: d20=${res.roll.kept ?? res.roll.dice[0]} total ${res.total} contra ${res.opposed !== undefined ? 'oponente ' + res.opposed : 'CD ' + res.request.dc} → ${res.success ? 'ÉXITO' : 'FRACASO'}${res.critical ? ' CRÍTICO' : ''} (margen ${res.margin}).\n\nNarra el desenlace coherente con este resultado (un éxito crítico merece algo extra; un fracaso tiene consecuencias e incluso nuevas oportunidades) y propone los cambios. No pidas otra prueba ("check": null).`;
}
