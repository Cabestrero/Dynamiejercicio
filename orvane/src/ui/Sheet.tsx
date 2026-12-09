import { ATTRIBUTES, originById, skillById, tonoById, type SkillId } from '../data/creation';
import { RANGE_NAME, infusionFor, weaponById, INFUSION_COST, WEAPONS } from '../data/combat';
import { UNLOCKS, unlockById, STARTING_WEAPON_NAME } from '../data/unlocks';
import { modText, trainingName } from '../engine/character';
import { bondSlots } from '../engine/technique';
import { has } from '../engine/progress';
import { currentNode } from '../engine/story';
import { setApp, useApp } from '../state/store';
import { MAX_ABOVE, RANKS, RANK_XP, SENDAS } from '../data/sendas';
import { FACTIONS } from '../data/factions';
import { locationById } from '../data/map';
import { sendaRank } from '../engine/character';
import { sendaCap, specialty } from '../engine/sendas';
import { standing, whyNotRank } from '../engine/open';
import type { CampaignState } from '../state/types';
import { TechniqueWorkshop } from './TechniqueWorkshop';
import { WeaponIcon } from './WeaponIcon';
import { OriginScene, SealMark } from './OriginScene';

/** Ofrece el JSON para descargar: capacidad «downloads» del artefacto; si no existe, enlace local. */
export async function download(filename: string, text: string): Promise<string> {
  if (window.claude?.use) {
    const dl = await window.claude.use('downloads').catch(() => null) as { save(o: { filename: string; data: string }): Promise<unknown> } | null;
    if (dl) { try { await dl.save({ filename, data: text }); return 'Archivo JSON ofrecido para descargar.'; } catch { return 'La descarga fue rechazada.'; } }
  }
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return 'Archivo JSON descargado.';
  } catch { return 'Este entorno no permite descargas.'; }
}

/** Bloque sellado: muestra qué es y cómo se desbloquea, nunca su contenido. */
function Sealed({ id, children }: { id: string; children?: React.ReactNode }) {
  const u = unlockById(id)!;
  return <div className="sealed-box"><SealMark /><div><b>{u.name}</b> · sellado<div className="small">{u.how}</div>{children}</div></div>;
}

export function Sheet() {
  const { game } = useApp();
  if (!game) return null;
  const c = game.character; const o = originById(c.origin)!; const t = tonoById(c.tono)!;
  const w = weaponById(c.weapon.family)!; const inf = infusionFor(c.tono, c.weapon.family);
  const weaponName = STARTING_WEAPON_NAME[c.origin]?.[c.weapon.family] ?? w.name;
  const rite = has(game, 'rito');
  const open = game.chapter.id === 'mundo';
  return (
    <div className="sheet">
      <header className="sheet-banner">
        <OriginScene origin={c.origin} ambient className="id-scene" />
        <div className="sheet-banner-text">
          <h1 className="sheet-name">{c.name}</h1>
          <p className="sheet-sub">{c.age} años · {o.name}{rite ? <> · <span className="sheet-tono" style={{ ['--tc' as string]: t.color }}><span className="tono-dot" />Tono {t.name}</span></> : ' · Tono por revelar en el Rito'}</p>
          <p className="ideal-quote">«{c.ideal}»</p>
        </div>
      </header>
      <div className="sheet-grid">

        <section className="paper sheet-stats">
          <h2>Ficha</h2>
          <dl className="derived big">
            <div><dt>Vida</dt><dd>{c.hp}/{c.maxHp}</dd></div>
            <div><dt>Aliento</dt><dd>{c.breath}/{c.maxBreath}</dd></div>
            <div><dt>Defensa</dt><dd>{c.defenseBase}</dd></div>
            <div><dt>Preparativos</dt><dd>{c.preparations}</dd></div>
          </dl>
          <h3>Atributos</h3>
          <ul className="attr-list">{ATTRIBUTES.map(a => <li key={a.id}><span>{a.name}</span><b>{c.attributes[a.id]} <span className="attr-mod">({modText(c.attributes[a.id])})</span></b></li>)}</ul>
          <h3>Entrenamientos</h3>
          <ul className="train-list">{(Object.entries(c.skills) as [SkillId, 2 | 4 | 6][]).map(([s, v]) =>
            <li key={s}><span>{skillById(s)!.name}</span><span className="muted small">{trainingName(v)} +{v}</span></li>)}</ul>
          <h3>Movimientos</h3>
          <ul>{c.movements.map(m => <li key={m.id}><b>{m.name}</b>: {m.text}</li>)}
            {!rite && <li className="sealed-li"><b>{t.movement.name}</b>: se aprende en el Rito de la Vela.</li>}</ul>
          <h3>Arma</h3>
          <div className="weapon-card">
            <WeaponIcon family={c.weapon.family} size={44} />
            <div><b>{weaponName}</b> · {w.damage} · {RANGE_NAME[w.range]}
              <div className="small">Maestría {c.weapon.mastery}/3 · maniobra: {w.maneuvers.slice(0, c.weapon.mastery).join(', ')}{c.weapon.cracks ? ` · ${c.weapon.cracks} grieta${c.weapon.cracks > 1 ? 's' : ''}` : ''}{c.weapon.family === 'arco' ? ` · ${c.arrows} flechas` : ''}</div>
              {has(game, 'infusion')
                ? <div className="small inf-line" style={{ ['--tc' as string]: t.color }}><b>Infusión: {inf.name}</b> ({INFUSION_COST.breve} Aliento por golpe). {inf.text}{c.weapon.material === 'comun' ? ' El acero común puede agrietarse cada vez que lo infundes.' : ''}</div>
                : <div className="small sealed-li">Infusión sellada.</div>}</div>
          </div>
        </section>

        <section className="paper sheet-story">
          <h2>Tu historia</h2>
          <h3>Sabes</h3>
          <ul>{game.knowledge.map(k => <li key={k.id}>{k.text}</li>)}</ul>
          <h3>Tu gente</h3>
          <ul className="bonds">{game.bonds.map(b => (
            <li key={b.npc} className={b.fallen ? 'fallen' : ''} title={b.about ?? originById(c.origin)!.bonds.find(x => x.npc === b.npc)?.about}><span><b>{b.npc}</b>, {b.role}</span>
              {b.fallen ? <span className="small muted">murió</span> : <span className={`bond ${b.value >= 0 ? 'pos' : 'neg'}`} aria-label={`Vínculo ${b.value}`}><i style={{ transform: `scaleX(${Math.abs(b.value) / 100})` }} /></span>}</li>))}</ul>
          <h3>Llevas</h3>
          <ul>{game.inventory.map(i => <li key={i}>{i}</li>)}</ul>
          <h3>Herida del pasado</h3>
          <p><b>{c.pastWound.name}.</b> {c.pastWound.text}</p>
          <h3>Tu hilo</h3>
          <p>{open ? game.hilo : o.thread}</p>
          {open && game.backstory && <details className="j-past"><summary>Tu trasfondo</summary>{game.backstory.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</details>}
        </section>
      </div>

      {c.sendas && <Sendas game={game} />}
      {open && <Factions game={game} />}

      <section className="paper progress">
        <h2>Lo que aún no sabes hacer</h2>
        <p className="small">No se empieza con todo. Cada poder y cada arma se abre en la historia, y queda registrado con su motivo.</p>
        <div className="progress-grid">
          <div>
            <h3>Poderes</h3>
            {(['rito', 'infusion', 'tecnicas', 'lazos', 'fusion'] as const).map(id => has(game, id)
              ? <div key={id} className="open-box"><b>{unlockById(id)!.name}</b> · desbloqueado</div>
              : <Sealed key={id} id={id} />)}
          </div>
          <div>
            <h3>Armas</h3>
            <ul className="weapon-progress">{WEAPONS.map(x => (
              <li key={x.id} className={has(game, `arma:${x.id}`) ? 'open' : 'sealed'}><WeaponIcon family={x.id} size={30} /><span>{x.name}</span>
                <span className="small muted">{has(game, `arma:${x.id}`) ? 'desbloqueada' : 'sellada'}</span></li>))}</ul>
            <p className="small muted">{UNLOCKS.find(u => u.kind === 'arma')!.how}</p>
            <h3>Lazos</h3>
            <p className="small">Podrás sostener <b>{bondSlots(c)}</b> Lazo{bondSlots(c) === 1 ? '' : 's'} (1 + el modificador de Temple).</p>
            <div className="lazo-slots">{Array.from({ length: bondSlots(c) }, (_, i) => { const l = c.lazos[i]; return (
              <span key={i} className={`lazo-slot ${l ? (l.alive ? 'alive' : 'lost') : ''}`} title={l ? `${l.name} (${l.creature})${l.alive ? '' : ' — perdido'}` : 'Hueco libre'}>{l ? l.name.charAt(0) : ''}</span>); })}</div>
          </div>
        </div>
      </section>

      {has(game, 'tecnicas') && <section className="paper workshop-wrap">
        <h2>Cuaderno de técnicas</h2>
        <TechniqueWorkshop c={c} />
      </section>}

      {open ? <div className="next-piece paper"><button className="primary" onClick={() => setApp({ view: 'historia' })}>Volver al mundo</button></div> : <div className="next-piece paper">
        <h2>«{o.title}»</h2>
        <p className="small muted">{o.place}</p>
        <ol className="prologue">{o.prologue.map(p => <li key={p}>{p}</li>)}</ol>
        <button className="primary" onClick={() => setApp({ view: 'historia' })}>{(game.story && currentNode(game)?.end) || game.libre?.ended ? `Ver el final ${game.past?.length ? 'del Acto I' : 'del prólogo'}` : game.storyMode ? `Continuar ${game.past?.length ? 'el Acto I' : 'el prólogo'}` : 'Empezar el prólogo'}</button>
      </div>}
    </div>
  );
}

/** Las sendas: en qué te vas convirtiendo, con su experiencia y su tope. */
function Sendas({ game }: { game: CampaignState }) {
  const c = game.character; const best = specialty(game);
  return (
    <section className="paper sendas-panel">
      <h2>Sendas{best ? <span className="tag">Especialidad: {SENDAS.find(x => x.id === best)!.name}</span> : null}</h2>
      <p className="small muted">Suben con lo que haces: cada prueba superada, cada combate, cada rato de práctica (el doble con alguien que enseñe). Solo {MAX_ABOVE.iniciado} sendas pueden pasar de Iniciado y solo {MAX_ABOVE.adepto} de Adepto: especializarte es elegir.</p>
      <ul className="senda-list">{SENDAS.map(x => {
        const xp = c.sendas?.[x.id] ?? 0; const r = sendaRank(c, x.id); const cap = sendaCap(game, x.id);
        const lo = RANK_XP[r], hi = RANK_XP[Math.min(5, r + 1)];
        const pct = r >= 5 ? 1 : (xp - lo) / (hi - lo);
        const capped = r >= cap && r < 5;
        return (
          <li key={x.id} style={{ ['--c' as string]: x.color }}>
            <div className="senda-head"><b>{x.name}</b><span className="small muted">{x.short}</span><span className="senda-rank">{RANKS[r]}</span></div>
            <div className="senda-bar" role="progressbar" aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={xp} aria-label={`${x.name}: ${xp} de ${hi}`}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, capped ? 1 : pct))})` }} className={capped ? 'capped' : ''} /></div>
            <div className="small muted">{r >= 5 ? 'Leyenda.' : capped ? 'Tope: otras sendas ya ocupan ese rango.' : `${xp}/${hi} · siguiente: ${x.perks[r].name}`}</div>
            {r > 0 && <ul className="perk-list small">{x.perks.slice(0, r).map(p => <li key={p.name}><b>{p.name}</b>: {p.text}</li>)}</ul>}
          </li>);
      })}</ul>
    </section>
  );
}

/** Facciones: reputación, rango y qué falta para el siguiente. */
function Factions({ game }: { game: CampaignState }) {
  const list = FACTIONS.filter(f => f.public || standing(game, f.id).rep !== 0 || standing(game, f.id).rank > 0);
  return (
    <section className="paper factions-panel">
      <h2>Facciones</h2>
      <p className="small muted">Se entra por méritos: reputación con ellos, una senda a la altura y estar donde están. Unirte a una enfría a sus rivales.</p>
      <ul className="faction-list">{list.map(f => {
        const st = standing(game, f.id); const why = st.rank < 3 ? whyNotRank(game, f.id) : null;
        return (
          <li key={f.id} className={st.rank ? 'member' : ''}>
            <div className="senda-head"><b>{f.name}</b>{st.rank > 0 && <span className="tag">{f.ranks[st.rank - 1].name}</span>}</div>
            <span className={`bond ${st.rep >= 0 ? 'pos' : 'neg'}`} aria-label={`Reputación ${st.rep}`}><i style={{ transform: `scaleX(${Math.abs(st.rep) / 100})` }} /></span>
            <div className="small muted">Reputación {st.rep}{st.rank < 3 ? ` · ${f.ranks[st.rank].name}: ${why ?? `puedes pedirlo en ${f.presence.map(x => locationById(x)?.name ?? x).join(', ')}`}` : ' · rango máximo'}</div>
            {st.rank > 0 && <div className="small">{f.ranks[st.rank - 1].gain}</div>}
          </li>);
      })}</ul>
    </section>
  );
}
