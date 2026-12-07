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
    return (
      <div key={c.uid} className={`unit ${c.side === 'enemigo' ? 'enemy' : ''} ${c.uid === cur.uid ? 'turn' : ''} ${tgt?.uid === c.uid && c.side === 'enemigo' ? 'sel' : ''} ${down ? 'down' : ''}`}
        onClick={() => !down && setTarget(c.uid)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') setTarget(c.uid); }} aria-label={`${c.name}, ${c.hp} de ${c.maxHp} PV`}>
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
