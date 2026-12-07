import { useEffect, useRef, useState } from 'react';
import { creatureById } from '../data/bestiary';
import { itemById } from '../data/items';
import { spellById } from '../data/magic';
import { availableAbilities } from '../engine/character';
import { currentCombatant, effectiveDef, PC_UID, canMelee } from '../engine/combat';
import { dispatch, setApp } from '../state/store';
import type { CampaignState, Combatant } from '../state/types';
import { Bar, Statuses } from './common';

export function CombatView({ g }: { g: CampaignState }) {
  const cs = g.combat;
  const [target, setTarget] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  // Números flotantes de daño/curación: se calculan comparando la vida anterior de cada combatiente.
  const prevHp = useRef<Record<string, number>>({});
  const [floats, setFloats] = useState<{ key: number; uid: string; delta: number }[]>([]);
  const floatKey = useRef(0);
  useEffect(() => {
    if (!cs) { prevHp.current = {}; return; }
    const fresh: { key: number; uid: string; delta: number }[] = [];
    for (const c of cs.combatants) {
      const before = prevHp.current[c.uid];
      if (before !== undefined && before !== c.hp) fresh.push({ key: ++floatKey.current, uid: c.uid, delta: c.hp - before });
      prevHp.current[c.uid] = c.hp;
    }
    if (!fresh.length) return;
    setFloats(f => [...f, ...fresh]);
    window.setTimeout(() => setFloats(f => f.filter(x => !fresh.includes(x))), 1100);
  }, [cs]);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [cs?.log.length]);

  if (!cs) return (
    <div className="parch stack-page">
      <h2>Registro de combate</h2>
      {g.combatHistory.length ? <ul className="list">{[...g.combatHistory].reverse().map((c, i) => <li key={i}>Día {c.day}: {c.summary}</li>)}</ul> : <p>Aún no has combatido. Los combates surgen de tus decisiones, de los caminos peligrosos o de propuestas del DM validadas por el motor.</p>}
    </div>
  );

  const cur = currentCombatant(cs);
  const myTurn = !cs.over && cur.uid === PC_UID;
  const pc = cs.combatants.find(c => c.uid === PC_UID)!;
  const enemies = cs.combatants.filter(c => c.side === 'enemigo');
  const tgt = cs.combatants.find(c => c.uid === target && c.hp > 0 && !c.fled) ?? enemies.find(e => e.hp > 0 && !e.fled);
  const ch = g.character;
  const abilities = availableAbilities(ch);
  const spells = ch.spells.map(spellById).filter(s => s && s.combat);
  const usable = g.inventory.filter(e => itemById(e.itemId)?.use);
  const act = (a: Parameters<typeof dispatch>[0]) => dispatch(a);

  const unit = (c: Combatant) => {
    const down = c.hp <= 0 || c.fled;
    const cr = c.kind === 'creature' ? creatureById(c.refId) : undefined;
    const myFloats = floats.filter(f => f.uid === c.uid);
    const hit = myFloats.some(f => f.delta < 0);
    return (
      <div key={c.uid} className={`unit ${hit ? 'hit' : ''} ${c.side === 'enemigo' ? 'enemy' : ''} ${c.uid === cur.uid ? 'turn' : ''} ${tgt?.uid === c.uid && c.side === 'enemigo' ? 'sel' : ''} ${down ? 'down' : ''}`}
        onClick={() => !down && setTarget(c.uid)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') setTarget(c.uid); }} aria-label={`${c.name}, ${c.hp} de ${c.maxHp} PV`}>
        <Token c={c} />
        {myFloats.map(f => <span key={f.key} className={`float ${f.delta < 0 ? 'dmg' : 'heal'}`} aria-hidden="true">{f.delta > 0 ? '+' : ''}{f.delta}</span>)}
        <div style={{ flex: 1 }}>
          <div className="small"><b>{c.name}</b> <span className="tiny muted">DEF {effectiveDef(c)} · Ini {c.initiative}{c.cover ? ' · cubierto' : ''}{c.fled ? ' · huyó' : ''}</span></div>
          <Bar kind="hp" value={c.hp} max={c.maxHp} label="PV" />
          {c.statuses.length > 0 && <Statuses list={c.statuses} />}
          {cr && (cr.resist?.length || cr.vulnerable?.length || cr.immune?.length) ? <div className="tiny muted">{cr.vulnerable?.length ? `Vulnerable: ${cr.vulnerable.join(', ')}. ` : ''}{cr.resist?.length ? `Resiste: ${cr.resist.join(', ')}. ` : ''}{cr.immune?.length ? `Inmune: ${cr.immune.join(', ')}.` : ''}</div> : null}
        </div>
      </div>);
  };
  const zone = (side: 'aliado' | 'enemigo', z: 'vanguardia' | 'retaguardia') => (
    <div className="zone"><h4>{side === 'aliado' ? 'Aliados' : 'Enemigos'} · {z}</h4>{cs.combatants.filter(c => c.side === side && c.zone === z).map(unit)}</div>
  );
  const meleeOk = tgt ? canMelee(cs, pc, tgt) : false;

  return (
    <>
      <div className="parch stack-page">
        <div className="row"><h2 style={{ margin: 0 }}>Combate · Ronda {cs.round}</h2><span className="spacer" />
          <span className="small">{cs.over ? `Resultado: ${cs.over.toUpperCase()}` : myTurn ? 'Tu turno' : `Turno de ${cur.name}`}</span></div>
        <div className="battle" style={{ marginTop: 10 }}>
          <div>{zone('enemigo', 'retaguardia')}{zone('enemigo', 'vanguardia')}</div>
          <div>{zone('aliado', 'vanguardia')}{zone('aliado', 'retaguardia')}</div>
        </div>
        <p className="tiny muted">Cuerpo a cuerpo sólo desde vanguardia y contra la vanguardia enemiga (o la retaguardia si está desprotegida). Disparar desde vanguardia con enemigos encima da desventaja. En retaguardia puedes cubrirte (+2 DEF a distancia).</p>
      </div>

      {!cs.over ? <div className="panel">
        <div className="section-title" style={{ marginTop: 0 }}>Acciones {tgt ? `· objetivo: ${tgt.name}` : ''}</div>
        <div className="quick">
          <button className="danger" disabled={!myTurn || !tgt} onClick={() => tgt && act({ type: 'combat', action: { type: 'attack', target: tgt.uid } })}>Atacar{tgt && !meleeOk && (itemById(ch.equipment.weapon ?? '')?.weapon?.range ?? 'cuerpo') === 'cuerpo' ? ' (fuera de alcance)' : ''}</button>
          <button className="dark" disabled={!myTurn || cs.movedThisTurn} onClick={() => act({ type: 'combat', action: { type: 'move' } })}>{pc.statuses.some(s => s.id === 'derribado') ? 'Levantarse' : `Moverse a ${pc.zone === 'vanguardia' ? 'retaguardia' : 'vanguardia'}`}</button>
          <button className="dark" disabled={!myTurn} onClick={() => act({ type: 'combat', action: { type: 'defend' } })}>Defender (+2)</button>
          <button className="dark" disabled={!myTurn || pc.zone !== 'retaguardia'} onClick={() => act({ type: 'combat', action: { type: 'cover' } })}>Cubrirse</button>
          <button className="dark" disabled={!myTurn || !tgt} onClick={() => tgt && act({ type: 'combat', action: { type: 'parley', target: tgt.uid } })}>Parlamentar</button>
          <button className="dark" disabled={!myTurn} onClick={() => act({ type: 'combat', action: { type: 'flee' } })}>Huir</button>
        </div>
        {(abilities.length > 0 || ch.raceId === 'draconido') && <><div className="section-title">Habilidades (Resistencia {ch.stamina} · Maná {ch.mana})</div>
          <div className="quick">
            {abilities.map(a => <button key={a.id} className="small" title={a.description} disabled={!myTurn || (a.cost.stamina ?? 0) > ch.stamina || (a.cost.mana ?? 0) > ch.mana}
              onClick={() => act({ type: 'combat', action: { type: 'ability', abilityId: a.id, target: tgt?.uid } })}>{a.name} ({a.cost.stamina ? a.cost.stamina + ' res' : a.cost.mana + ' maná'})</button>)}
            {ch.raceId === 'draconido' && <button className="small" disabled={!myTurn || pc.usedOnce.includes('aliento') || ch.stamina < 3} onClick={() => act({ type: 'combat', action: { type: 'ability', abilityId: 'aliento-draco' } })}>Aliento dracónico (3 res)</button>}
          </div></>}
        {spells.length > 0 && <><div className="section-title">Hechizos</div>
          <div className="quick">{spells.map(sp => <button key={sp!.id} className="small" title={sp!.description} disabled={!myTurn || ch.mana < sp!.manaCost}
            onClick={() => act({ type: 'combat', action: { type: 'spell', spellId: sp!.id, target: sp!.effect.kind === 'heal' ? PC_UID : tgt?.uid } })}>{sp!.name} ({sp!.manaCost})</button>)}</div></>}
        {usable.length > 0 && <><div className="section-title">Objetos</div>
          <div className="quick">{usable.map(e => <button key={e.itemId} className="small dark" disabled={!myTurn} onClick={() => act({ type: 'combat', action: { type: 'item', itemId: e.itemId } })}>{itemById(e.itemId)!.name} ×{e.qty}</button>)}</div></>}
      </div> : <div className="panel"><p>El combate ha terminado: <b>{cs.over}</b>{cs.xpEarned ? ` · ${cs.xpEarned} XP` : ''}.</p>
        <button onClick={() => { dispatch({ type: 'combat-close' }); setApp({ view: 'juego' }); }}>Volver a la aventura</button></div>}

      <div className="clog" ref={logRef} aria-live="polite">{cs.log.map((l, i) => <div key={i}>{l}</div>)}</div>
    </>
  );
}

const CAT_COLOR: Record<string, string> = { bestia: '#6b8a3a', monstruo: '#7a5a2a', 'no-muerto': '#5a6a7a', magica: '#4a5aa0', legendaria: '#a0302a', humanoide: '#8a6a4a' };
const CAT_GLYPH: Record<string, string> = { bestia: 'M30 62 Q34 40 50 38 Q66 40 70 62 L62 56 L58 66 L50 58 L42 66 L38 56Z', monstruo: 'M32 66 L36 40 L44 50 L50 34 L56 50 L64 40 L68 66Z',
  'no-muerto': 'M36 40 Q50 24 64 40 L64 56 L58 56 L58 66 L42 66 L42 56 L36 56Z M43 44 a3 3 0 1 0 0.1 0 M57 44 a3 3 0 1 0 0.1 0', magica: 'M50 30 L56 46 L72 50 L56 54 L50 70 L44 54 L28 50 L44 46Z',
  legendaria: 'M26 60 Q40 30 50 44 Q60 30 74 60 Q62 50 50 66 Q38 50 26 60Z', humanoide: 'M50 32 a8 8 0 1 0 0.1 0 M36 68 Q38 48 50 48 Q62 48 64 68Z' };
function Token({ c }: { c: Combatant }) {
  const cr = c.kind === 'creature' || c.kind === 'summon' ? creatureById(c.refId) : undefined;
  const cat = cr?.category ?? 'humanoide';
  const ally = c.side === 'aliado';
  return <svg viewBox="0 0 100 100" width="40" height="40" className="token" aria-hidden="true">
    <circle cx="50" cy="50" r="46" fill={ally ? '#2f4f7a' : CAT_COLOR[cat]} stroke={ally ? '#e2c27d' : '#2a1d12'} strokeWidth="6" />
    {ally ? <text x="50" y="62" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="700" fontSize="36" fill="#f3e8cf">{c.name.charAt(0)}</text>
      : <path d={CAT_GLYPH[cat]} fill="#f3e8cf" fillRule="evenodd" />}
  </svg>;
}
