// Inventario, Misiones y Compañeros: lo que llevas, lo que persigues y quién va contigo.
// Todo lo que se hace desde aquí pasa por el narrador (librePlay): el motor decide si ocurre.
import { useState } from 'react';
import { WEAPONS } from '../data/combat';
import { CLUES, STAGES, THREAT_GRACE, VIAS } from '../data/threat';
import { sendaById } from '../data/sendas';
import { locationById } from '../data/map';
import { appearanceFor } from '../engine/backstory';
import { CLUES_NEEDED, MAX_COMPANIONS, viaWhyNot } from '../engine/quests';
import { bibleOf } from '../story/libres';
import { buyOffer, libreDelve, libreLeaveDelve, librePlay, sellItem, setApp, useLibreStatus } from '../state/store';
import { canTrade, coins, money, sellValue, shopsAt, shopWhyNot } from '../engine/shop';
import { LOCATIONS, shortestPath } from '../data/map';
import { SERVICE_SHOPS } from '../data/shops';
import { dungeonAt } from '../data/dungeons';
import { GEAR_FX as FX, SLOT_NAME, describeGear, rarityById, rarityOf, type GearSlot } from '../data/rarity';
import { invocables } from '../engine/summons';
import { beastById } from '../data/beasts';
import type { CampaignState, Companion, Quest } from '../state/types';
import { Portrait } from './Portrait';
import { WeaponIcon } from './WeaponIcon';

/** ¿Se puede mandar algo al narrador ahora mismo? */
function useAct(s: CampaignState) {
  const { busy } = useLibreStatus();
  const l = s.libre;
  const blocked = !l || !!busy || !!l.fight || !!l.pending || !!l.ended;
  const act = (text: string) => { if (blocked) return; setApp({ view: 'historia' }); void librePlay(text); };
  return { blocked, act };
}

export const Rarity = ({ tier }: { tier: number }) => <span className="rarity" style={{ ['--rc' as string]: rarityOf(tier).color }}>{rarityOf(tier).name}</span>;

/** Mazmorra del lugar: bajar piso a piso hasta el guardián. */
export function DungeonBox({ s, blocked }: { s: CampaignState; blocked: boolean }) {
  const d = s.libre ? dungeonAt(s.libre.place) : undefined;
  const [msg, setMsg] = useState('');
  if (!d) return null;
  const done = s.cleared?.includes(d.id);
  const floor = s.delve?.id === d.id ? s.delve.floor : 0;
  const total = d.floors.length + 1;
  return <div className="dungeon">
    <h4>Mazmorra: {d.name}</h4>
    <p className="small muted">{d.text}</p>
    <p className="small">Botín: <Rarity tier={rarityById(d.loot.min).tier} /> a <Rarity tier={rarityById(d.loot.max).tier} />{d.seal ? <> · sello de {beastById(d.seal)?.name}</> : null}</p>
    {done ? <p className="small">Ya la vaciaste.</p> : <>
      <div className="floors" aria-label={`Piso ${floor} de ${total}`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < floor ? 'done' : i === floor ? 'now' : ''} />)}</div>
      <div className="row">
        <button className="small" disabled={blocked} onClick={async () => { setMsg(''); const e = await libreDelve(); if (e) setMsg(e); }}>{floor === 0 ? 'Entrar' : floor >= d.floors.length ? 'Enfrentar al guardián' : `Bajar al piso ${floor + 1}`}</button>
        {floor > 0 && <button className="small ghost" disabled={blocked} onClick={() => libreLeaveDelve()}>Salir</button>}
      </div>
    </>}
    {msg && <p className="error small" role="alert">{msg}</p>}
  </div>;
}

const hash = (t: string) => [...t].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

// ------------------------------------------------------------------ La Llamada (indicador)

export function ThreatGauge({ s, compact }: { s: CampaignState; compact?: boolean }) {
  const t = s.threat; if (!t) return null;
  const pct = Math.min(100, t.level);
  const stage = t.stage ? STAGES[t.stage - 1] : null;
  return (
    <div className={`gauge ${compact ? 'compact' : ''} ${t.resolved ? 'done' : ''}`} data-stage={t.resolved ? 0 : t.stage}
      role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="La Llamada del Pastor">
      <div className="gauge-track">
        <i style={{ transform: `scaleX(${pct / 100})` }} />
        {STAGES.map(x => <b key={x.id} style={{ left: `${x.at}%` }} className={t.stage >= STAGES.indexOf(x) + 1 ? 'hit' : ''} title={x.name} />)}
      </div>
      {!compact && <p className="gauge-label small">{t.resolved ? `Resuelta: ${VIAS.find(v => v.id === t.resolved)!.name}` : stage ? stage.name : 'Todo parece tranquilo'}</p>}
    </div>
  );
}

/** El chip de la barra superior: cuánto ha avanzado la Llamada, y un atajo a Misiones. */
export function ThreatChip({ s }: { s: CampaignState }) {
  const t = s.threat; if (!t || t.level < 4) return null;
  const stage = t.stage ? STAGES[t.stage - 1].name : 'Inquietud';
  return (
    <button className="threat-chip" data-stage={t.resolved ? 0 : t.stage} onClick={() => setApp({ view: 'misiones' })} title="La Llamada del Pastor: ver misiones">
      <span className="threat-eye" aria-hidden="true" />
      <span className="threat-name">{t.resolved ? 'Llamada resuelta' : stage}</span>
      <ThreatGauge s={s} compact />
    </button>
  );
}

/** En el panel derecho: lo siguiente que hacer en tu misión y en la Llamada. */
export function QuestTracker({ s }: { s: CampaignState }) {
  const active = (s.quests ?? []).filter(q => q.status === 'activa');
  if (!active.length) return null;
  const order = (q: Quest) => (q.kind === 'personal' ? 0 : q.kind === 'amenaza' ? 1 : 2);
  return (
    <section className="ctx tracker">
      <h4>Misiones</h4>
      <ul>{[...active].sort((a, b) => order(a) - order(b)).slice(0, 3).map(q => {
        const next = q.steps.find(x => !x.done);
        return <li key={q.id} className={`k-${q.kind}`}><b>{q.title}</b>{next && <span>{next.text}</span>}</li>;
      })}</ul>
      <button className="small ghost" onClick={() => setApp({ view: 'misiones' })}>Ver todas</button>
    </section>
  );
}

// ------------------------------------------------------------------ Inventario

const ICONS: [RegExp, string][] = [
  [/carta|mapa|libro|nota|pergamino|papel|diario|tratado|registro|cuaderno/i, 'M26,18 H66 L74,26 V82 H26Z M66,18 V26 H74 M34,40 H64 M34,50 H64 M34,60 H56'],
  [/frasco|poci|botell|agua|vino|t[ée]\b|ung[üu]ento|t[óo]nico|remedio|vial|cantimplora/i, 'M42,14 H58 V30 L70,48 V82 Q70,86 66,86 H34 Q30,86 30,82 V48 L42,30Z M38,58 H62'],
  [/moned|bolsa|oro|plata|cobre|dinero|pago|ryo/i, 'M50,30 A24,12 0 1,0 50.1,30 M26,30 V64 A24,12 0 0,0 74,64 V30 M26,47 A24,12 0 0,0 74,47'],
  [/llave/i, 'M34,50 A12,12 0 1,0 34.1,50 M46,50 H82 M70,50 V62 M78,50 V58'],
  [/cuerda|soga|hilo|cadena/i, 'M50,20 A30,30 0 1,1 49.9,20 M50,32 A18,18 0 1,1 49.9,32 M50,44 A6,6 0 1,1 49.9,44'],
  [/estelita|cristal|piedra|gema|fragmento|esquirla/i, 'M50,14 L74,40 L50,88 L26,40Z M26,40 H74 M40,40 L50,14 L60,40 L50,88'],
  [/hierba|planta|flor|venda|ra[íi]z|semilla|hoja|musgo/i, 'M50,88 V40 M50,58 Q30,54 28,34 Q46,36 50,52 M50,48 Q68,42 72,22 Q54,26 50,42'],
  [/pan|comida|carne|fruta|arroz|queso|raci[óo]n|pescado|manzana|galleta/i, 'M22,60 Q22,36 50,36 Q78,36 78,60 V70 H22Z M34,44 L38,52 M50,42 V52 M66,44 L62,52'],
  [/anzuelo|gancho|cuchillo|martillo|herramienta|pala|aguja|tijera|ganz[úu]a|pedernal|yesca/i, 'M30,82 L62,50 M58,24 L78,44 L66,56 L46,36Z'],
  [/capa|manto|ropa|tela|pañuelo|bufanda|guante|botas/i, 'M34,18 H66 L80,34 L70,40 V84 H30 V40 L20,34Z M42,18 Q50,30 58,18'],
  [/amuleto|colgante|anillo|medall|talism[áa]n|campan/i, 'M30,16 Q50,46 70,16 M50,44 A14,14 0 1,0 50.1,44 M50,52 V62'],
];
const iconFor = (item: string) => ICONS.find(([re]) => re.test(item))?.[1] ?? 'M24,38 Q24,26 36,26 H64 Q76,26 76,38 V80 H24Z M40,26 V18 H60 V26 M24,48 H76';

function ItemIcon({ item }: { item: string }) {
  return <svg viewBox="0 0 100 100" className="item-icon" aria-hidden="true"><path d={iconFor(item)} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function Inventory({ s }: { s: CampaignState }) {
  const c = s.character; const w = WEAPONS.find(x => x.id === c.weapon.family)!;
  const { blocked, act } = useAct(s);
  const [sel, setSel] = useState<string | null>(null);
  const items = s.inventory;
  return (
    <div className="menu-view inv">
      <section className="paper inv-weapon">
        <div className="weapon-art" data-material={c.weapon.material}><WeaponIcon family={c.weapon.family} size={96} /></div>
        <div>
          <h2>{c.gear?.arma?.name ?? w.name}{c.weapon.material === 'estelita' ? ' (estelita)' : ''}</h2>
          {c.gear?.arma && <Rarity tier={c.gear.arma.tier} />}
          <p className="small">{w.trait}</p>
          <dl className="stat-row">
            <div><dt>Daño</dt><dd>{w.damage}{FX.arma.dmg[c.gear?.arma?.tier ?? 0] ? ` +${FX.arma.dmg[c.gear!.arma!.tier]}` : ''}</dd></div>
            {FX.arma.hit[c.gear?.arma?.tier ?? 0] > 0 && <div><dt>Ataque</dt><dd>+{FX.arma.hit[c.gear!.arma!.tier]}</dd></div>}
            <div><dt>Maestría</dt><dd>{c.weapon.mastery}</dd></div>
            <div><dt>Defensa</dt><dd>{c.defenseBase}</dd></div>
            {c.weapon.family === 'arco' && <div><dt>Flechas</dt><dd>{c.arrows}</dd></div>}
            {c.weapon.cracks > 0 && <div><dt>Grietas</dt><dd>{c.weapon.cracks}</dd></div>}
          </dl>
          <p className="small muted">Maniobras: {w.maneuvers.join(', ')}.</p>
        </div>
      </section>
      <section className="paper">
        <div className="shop-head"><h2>Equipo</h2><Purse s={s} /></div>
        <ul className="gear-grid">{(['arma', 'foco', 'botiquin'] as GearSlot[]).map(slot => {
          const g = c.gear?.[slot];
          return <li key={slot} className={`gear ${g ? '' : 'empty'}`} style={{ ['--rc' as string]: g ? rarityOf(g.tier).color : undefined }}>
            <span className="gear-slot small">{SLOT_NAME[slot]}</span>
            {g ? <><b>{g.name}</b><Rarity tier={g.tier} /><span className="small">{describeGear(slot, g.tier)}</span></>
              : <span className="small muted">Vacío. Se gana en mazmorras, misiones y contra bestias alfa.</span>}
          </li>;
        })}</ul>
        <h3>Bestias invocables</h3>
        {invocables(c).length ? <ul className="gear-grid">{invocables(c).map(x => (
          <li key={x.id} className="gear" style={{ ['--rc' as string]: rarityOf(x.tier).color }}>
            <span className="gear-slot small">{x.id.startsWith('lazo') ? 'Lazo' : 'Sello'}</span>
            <b>{x.name}</b><Rarity tier={x.tier} />
            <span className="small">{x.cost} Aliento · {x.rounds} rondas · {x.dmg}</span>
          </li>))}</ul> : <p className="small muted">Ninguna todavía. Los sellos se ganan en mazmorras; un Lazo también se puede invocar.</p>}
      </section>
      <section className="paper">
        <h2>Llevas</h2>
        {items.length ? <ul className="item-grid">{items.map((it, i) => (
          <li key={`${it}-${i}`}>
            <button className={`item ${sel === it ? 'on' : ''}`} aria-pressed={sel === it} onClick={() => setSel(sel === it ? null : it)}>
              <ItemIcon item={it} /><span>{it}</span>
            </button>
          </li>))}</ul> : <p className="muted">No llevas nada. Lo que encuentres o te den aparecerá aquí.</p>}
        {sel && <div className="item-actions">
          <p><b>{sel}</b></p>
          <div className="row">
            <button className="small" disabled={blocked} onClick={() => act(`Uso ${sel.toLowerCase()}.`)}>Usar</button>
            <button className="small ghost" disabled={blocked} onClick={() => act(`Examino con atención ${sel.toLowerCase()}.`)}>Examinar</button>
            <button className="small ghost" disabled={blocked} onClick={() => act(`Ofrezco ${sel.toLowerCase()} a quien tengo delante.`)}>Ofrecer</button>
          </div>
          {blocked && <p className="small muted">{s.libre?.fight ? 'Estás en combate.' : 'Espera a que el narrador termine.'}</p>}
        </div>}
      </section>
      {c.wounds.length > 0 && <section className="paper"><h3>Heridas</h3><ul>{c.wounds.map(x => <li key={x.id}><b>{x.name}</b>: {x.text}</li>)}</ul></section>}
    </div>
  );
}

// ------------------------------------------------------------------ Misiones

function QuestCard({ q }: { q: Quest }) {
  const done = q.steps.filter(x => x.done).length;
  return (
    <article className={`quest k-${q.kind} st-${q.status}`}>
      <header>
        <span className="quest-kind">{q.kind === 'personal' ? 'Lo que te mueve' : q.kind === 'amenaza' ? 'El mundo' : q.giver ? `Encargo de ${q.giver}` : 'Encargo'}</span>
        <h3>{q.title}</h3>
        <span className="quest-count small">{done}/{q.steps.length}</span>
      </header>
      <ol className="steps">{q.steps.map((x, i) => {
        const now = !x.done && q.steps.findIndex(y => !y.done) === i && q.status === 'activa';
        return <li key={i} className={`${x.done ? 'done' : ''} ${now ? 'now' : ''} ${x.text.startsWith('La Llamada se cruza') ? 'cross' : ''}`}>{x.text}</li>;
      })}</ol>
      {q.result && <p className="small muted">{q.result}</p>}
    </article>
  );
}

export function Missions({ s }: { s: CampaignState }) {
  const t = s.threat; const qs = s.quests ?? [];
  const here = s.libre?.place ?? null;
  const personal = qs.find(q => q.id === 'personal');
  const llamada = qs.find(q => q.id === 'llamada');
  const errands = qs.filter(q => q.kind === 'encargo' && q.status === 'activa');
  const closed = qs.filter(q => q.status !== 'activa' && q.kind !== 'amenaza' && q.id !== 'personal');
  if (!t && !qs.length) {
    const threads = s.libre?.threads ?? [];
    return <div className="menu-view"><section className="paper"><h2>Misiones</h2>
      {threads.length ? <ul>{threads.map(x => <li key={x.id} className={x.open ? '' : 'done'}>{x.text}</li>)}</ul> : <p className="muted">En esta historia las misiones son los hilos que vayas abriendo.</p>}
    </section></div>;
  }
  const daysLeft = t?.awokeDay && s.libre ? THREAT_GRACE - (s.libre.day - t.awokeDay) : null;
  return (
    <div className="menu-view missions">
      {t && <section className="paper llamada" data-stage={t.resolved ? 0 : t.stage}>
        <div className="llamada-head">
          <h2>La Llamada del Pastor</h2>
          {daysLeft != null && !t.resolved && <p className="countdown"><b>{Math.max(0, daysLeft)}</b><span>días antes de la Niebla</span></p>}
        </div>
        <ThreatGauge s={s} />
        {t.stage > 0 && !t.resolved && <p className="small">{STAGES[t.stage - 1].text}</p>}
        {t.stage === 0 && !t.resolved && <p className="small muted">Nada todavía. Pero los perros del puerto llevan dos noches mirando al este.</p>}
        <h3>Pistas <span className="small muted">{t.clues.length}/{CLUES.length} · necesitas {CLUES_NEEDED}</span></h3>
        <ul className="clues">{CLUES.map(c => {
          const got = t.clues.includes(c.id);
          return <li key={c.id} className={got ? 'got' : ''}>
            <span className="clue-mark" aria-hidden="true" />
            <div><b>{got ? c.name : 'Sin descubrir'}</b>
              <span className="small">{got ? c.text : `Se busca en ${c.where.map(w => locationById(w)?.name ?? w).join(', ')}.`}</span></div>
          </li>;
        })}</ul>
        {t.clues.length > 0 && <>
          <h3>Formas de acabar con ella</h3>
          <ul className="vias">{VIAS.filter(v => v.id !== 'niebla').map(v => {
            const why = viaWhyNot(s, v.id, null);
            const ready = !why; const readyHere = ready && !viaWhyNot(s, v.id, here);
            return <li key={v.id} className={readyHere ? 'here' : ready ? 'ready' : ''}>
              <b>{v.name}</b>
              <span className="small">{v.senda.map(x => sendaById(x)!.name).join(' o ')} · {ready ? (readyHere ? 'Puedes intentarlo aquí.' : v.text) : why}</span>
            </li>;
          })}</ul>
        </>}
      </section>}
      <div className="quest-col">
        {personal && <QuestCard q={personal} />}
        {llamada && <QuestCard q={llamada} />}
        {errands.length > 0 && <h3 className="col-h">Encargos</h3>}
        {errands.map(q => <QuestCard key={q.id} q={q} />)}
        {!errands.length && <p className="small muted col-note">No tienes encargos. La gente pide ayuda a quien se la ofrece.</p>}
        {closed.length > 0 && <details className="closed"><summary>Cerradas ({closed.length})</summary>{closed.map(q => <QuestCard key={q.id} q={q} />)}</details>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Compañeros

const BEAST = 'M22,70 Q18,46 34,40 L30,22 L44,34 Q50,32 56,34 L70,22 L66,40 Q82,46 78,70 Q74,84 50,86 Q26,84 22,70Z';

function CompanionArt({ c }: { c: Companion }) {
  if (c.kind === 'bestia') {
    const hue = hash(c.name) % 360;
    return <svg viewBox="0 0 100 100" className="beast-art" style={{ ['--h' as string]: hue }} aria-hidden="true">
      <path d={BEAST} /><circle cx="40" cy="58" r="4" /><circle cx="60" cy="58" r="4" /><path d="M46,70 Q50,74 54,70" fill="none" strokeWidth="3" />
    </svg>;
  }
  return <Portrait a={appearanceFor(hash(c.name))} size={110} title={`Retrato de ${c.name}`} />;
}

export function Companions({ s }: { s: CampaignState }) {
  const { blocked, act } = useAct(s);
  const comps = s.companions ?? [];
  const b = s.libre ? bibleOf(s) : null;
  const feel = (c: Companion) => s.bonds.find(x => x.npc === c.name)?.value ?? (c.npc && s.libre?.npcs[c.npc]?.attitude) ?? null;
  const lazos = s.character.lazos;
  return (
    <div className="menu-view comps">
      <section className="paper">
        <h2>Contigo <span className="small muted">{comps.length}/{MAX_COMPANIONS}</span></h2>
        {comps.length ? <ul className="comp-grid">{comps.map(c => {
          const v = feel(c);
          return <li key={c.id} className={`comp k-${c.kind}`}>
            <div className="comp-art"><CompanionArt c={c} /></div>
            <div className="comp-body">
              <h3>{c.name}</h3>
              <p className="small">{c.role}</p>
              <p className="small muted">Lucha a tu lado · {c.dmg} · desde el día {c.since}</p>
              {typeof v === 'number' && <span className={`bond ${v >= 0 ? 'pos' : 'neg'}`} aria-label={`Aprecio ${v}`}><i style={{ transform: `scaleX(${Math.abs(v) / 100})` }} /></span>}
              <div className="row">
                <button className="small" disabled={blocked} onClick={() => act(`Hablo a solas con ${c.name}.`)}>Hablar</button>
                <button className="small ghost" disabled={blocked} onClick={() => act(`Le digo a ${c.name} que nuestros caminos se separan aquí.`)}>Despedir</button>
              </div>
            </div>
          </li>;
        })}</ul> : <p className="muted">Viajas solo. Quien confíe en ti (aprecio 25 o más) puede unirse si se lo pides; un Lazo también puede acompañarte.</p>}
      </section>
      {lazos.length > 0 && <section className="paper"><h3>Lazos</h3>
        <ul className="pc-list">{lazos.map(z => <li key={z.id} className={z.alive ? '' : 'done'}><b>{z.name}</b> · {z.creature}, nivel {z.level}{z.alive ? '' : ' (perdido)'}</li>)}</ul></section>}
      <section className="paper"><h3>Tu gente</h3>
        <ul className="people">{s.bonds.map(x => (
          <li key={x.npc} className={x.fallen ? 'fallen' : ''}>
            <span><b>{x.npc}</b> <span className="small muted">{x.role}</span>{x.about && <span className="small"> {x.about}</span>}</span>
            {x.fallen ? <span className="small muted">murió</span> : <span className={`bond ${x.value >= 0 ? 'pos' : 'neg'}`} aria-label={`Vínculo ${x.value}`}><i style={{ transform: `scaleX(${Math.abs(x.value) / 100})` }} /></span>}
          </li>))}</ul>
        {b && <p className="small muted">Para que alguien viaje contigo, pídeselo en la historia.</p>}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ Comercio

/** Tienda que abrir al entrar en Comercio desde el panel del lugar. */
let wantShop: string | null = null;
export const openShop = (id: string) => { wantShop = id; setApp({ view: 'comercio' }); };

export const Purse = ({ s }: { s: CampaignState }) => s.money == null ? null : <span className="purse" title="Tu dinero"><span className="coin" aria-hidden="true" />{coins(money(s))}</span>;

export function Commerce({ s }: { s: CampaignState }) {
  const { busy } = useLibreStatus();
  const shops = shopsAt(s);
  const [sel, setSel] = useState<string | null>(() => { const w = wantShop; wantShop = null; return w; });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const shop = shops.find(x => x.id === sel) ?? shops[0];
  const why = shopWhyNot(s) ?? (busy ? 'Espera a que termine el narrador.' : null);
  const here = s.libre ? locationById(s.libre.place) : undefined;
  const run = async (p: Promise<string | null>, ok: string) => { const e = await p; setMsg(e ? { ok: false, text: e } : { ok: true, text: ok }); };
  if (!shops.length) {
    const near = s.libre ? LOCATIONS.filter(l => l.services.includes('mercado')).map(l => ({ l, p: shortestPath(s.libre!.place, l.id) })).filter(x => x.p).sort((a, b) => a.p!.days - b.p!.days).slice(0, 3) : [];
    return <div className="menu-view"><section className="paper"><h2>Comercio <Purse s={s} /></h2>
      <p>En {here?.name ?? 'este lugar'} no hay tiendas.</p>
      {near.length > 0 && <p className="small">Mercados más cercanos: {near.map(x => `${x.l.name} (${x.p!.days ? `${x.p!.days} d` : 'al lado'})`).join(', ')}.</p>}
    </section></div>;
  }
  return (
    <div className="menu-view shop-view">
      <section className="paper">
        <div className="shop-head"><h2>Comercio en {here?.name}</h2><Purse s={s} /></div>
        {shops.length > 1 && <div className="shop-tabs" role="tablist">{shops.map(x => (
          <button key={x.id} role="tab" aria-selected={x.id === shop.id} className={x.id === shop.id ? 'on' : ''} data-kind={x.kind} onClick={() => { setSel(x.id); setMsg(null); }}>{x.name}</button>))}</div>}
        <div className="shop-sign" data-kind={shop.kind}><h3>{shop.name}</h3><p className="small">{shop.text}</p></div>
        <ul className="offers">{shop.offers.map(o => {
          const short = money(s) < o.price;
          return <li key={o.id} className={`offer k-${o.kind}`} style={o.tier != null ? { ['--rc' as string]: rarityOf(o.tier).color } : undefined}>
            <div className="offer-body">
              <b>{o.name}</b>{o.tier != null && <Rarity tier={o.tier} />}
              <span className="small">{o.text}</span>
            </div>
            <div className="offer-buy">
              <span className="price">{coins(o.price)}</span>
              <button className="small" disabled={!!why || !!o.disabled || short} title={o.disabled ?? (short ? 'No te llega el dinero.' : why ?? undefined)}
                onClick={() => run(buyOffer(shop.id, o.id), o.kind === 'service' ? `${o.name}: hecho.` : `Compraste ${o.name}.`)}>{o.kind === 'service' ? 'Pagar' : 'Comprar'}</button>
              {(o.disabled || short) && <span className="small muted">{o.disabled ?? 'No te llega.'}</span>}
            </div>
          </li>;
        })}</ul>
        {msg && <p className={msg.ok ? 'small ok-msg' : 'error small'} role="status">{msg.text}</p>}
        {why && <p className="small muted">{why}</p>}
      </section>
      {canTrade(s) && <section className="paper">
        <h3>Vender</h3>
        {s.inventory.length ? <ul className="sell-list">{s.inventory.map((it, i) => (
          <li key={`${it}-${i}`}><ItemIcon item={it} /><span>{it}</span><span className="price">{coins(sellValue(it))}</span>
            <button className="small ghost" disabled={!!why} onClick={() => run(sellItem(it), `Vendiste ${it}.`)}>Vender</button></li>))}</ul>
          : <p className="small muted">No llevas nada que vender.</p>}
        <p className="small muted">Los trofeos de bestias valen más cuanto más rara era la bestia. El equipo no se vende: lo llevas puesto.</p>
      </section>}
    </div>
  );
}

/** En el panel del lugar: las tiendas que hay aquí. */
export function ShopsHere({ s }: { s: CampaignState }) {
  const shops = shopsAt(s); if (!shops.length) return null;
  return <><h4>Tiendas</h4><ul className="ctx-list">{shops.map(x => (
    <li key={x.id}><span>{x.name}{!Object.keys(SERVICE_SHOPS).some(k => x.id === `${s.libre!.place}-${k}`) ? <span className="muted"> · especial</span> : null}</span>
      <button className="small ghost" onClick={() => openShop(x.id)}>Entrar</button></li>))}</ul></>;
}
