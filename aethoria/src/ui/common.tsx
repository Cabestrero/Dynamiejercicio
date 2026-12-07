import type { ReactNode } from 'react';
import { formatCoins, splitCoins } from '../engine/economy';
import { statusName, STATUSES } from '../data/classes';
import type { ActiveStatus } from '../state/types';

export function Bar({ kind, value, max, label }: { kind: 'hp' | 'st' | 'mp' | 'xp'; value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  // La «estela» clara se queda atrás un instante: deja ver cuánto se perdió o ganó.
  return <div className={`bar ${kind}`} role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
    <i className="ghost" style={{ transform: `scaleX(${pct / 100})` }} /><i className="fill" style={{ transform: `scaleX(${pct / 100})` }} /><span>{label}: {value}/{max}</span></div>;
}

export function Coins({ copper }: { copper: number }) {
  const c = splitCoins(copper);
  return (
    <span className="price" title={formatCoins(copper)}>
      {c.platino > 0 && <><span style={{ color: '#cfe3f0' }}>●</span> {c.platino} pt </>}
      <span style={{ color: '#e2c27d' }}>●</span> {c.oro} o <span style={{ color: '#d8d8d8' }}>●</span> {c.plata} p <span style={{ color: '#c87b3f' }}>●</span> {c.cobre} c
    </span>
  );
}

export function Statuses({ list }: { list: ActiveStatus[] }) {
  if (!list.length) return <span className="tiny muted">Sin estados alterados</span>;
  return <div className="chips">{list.map((s, i) => { const d = STATUSES.find(x => x.id === s.id); return <span key={i} className={`chip ${d?.harmful ? 'bad' : 'good'}`} title={d?.description}>{statusName(s.id)}{s.turns < 99 ? ` (${s.turns})` : ''}</span>; })}</div>;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <><div className="section-title">{title}</div>{children}</>;
}

export const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
