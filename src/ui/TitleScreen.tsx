import { useEffect, useRef, useState } from 'react';
import { importCampaign } from '../state/persistence';
import { getState, setGame, useApp } from '../state/store';
import type { SlotInfo } from '../state/persistence';
import { SceneArt } from './art';

export function TitleScreen({ onNew }: { onNew: () => void }) {
  const store = useApp(s => s.saveStore);
  const [slots, setSlots] = useState<SlotInfo[]>([]);
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (store) store.list().then(setSlots).catch(e => setErr(String(e.message ?? e))); }, [store]);
  const load = async (slot: string) => { try { const s = await getState().saveStore!.load(slot); if (s) setGame(s); } catch (e) { setErr((e as Error).message); } };
  return (
    <div className="title-screen">
      <div style={{ position: 'fixed', inset: 0, opacity: .35, zIndex: -1 }}><SceneArt biome="ruinas" hour={22} seed={3} /></div>
      <div className="parch title-card">
        <h1>AETHORIA</h1>
        <div className="sub">Las Crónicas de los Cinco Continentes</div>
        <p>Un mundo de fantasía que no gira a tu alrededor. Reinos fragmentados, gremios, dragones que recuerdan y ruinas de un pueblo que desapareció en una sola noche. Tus decisiones dejan huella.</p>
        <div className="row" style={{ justifyContent: 'center', margin: '16px 0' }}>
          <button onClick={onNew}>Nueva partida</button>
          <button className="dark" onClick={() => fileRef.current?.click()}>Importar partida (JSON)</button>
          <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { setGame(importCampaign(await f.text())); } catch (er) { setErr((er as Error).message); } }} />
        </div>
        {slots.length > 0 && <><h3>Continuar</h3><ul className="list">{slots.map(s => <li key={s.slot} className="row"><span style={{ flex: 1, textAlign: 'left' }}><b>{s.name}</b> · nivel {s.level} · día {s.day} <span className="tiny">({s.slot === 'auto' ? 'autoguardado' : s.slot})</span></span><button className="small" onClick={() => void load(s.slot)}>Cargar</button></li>)}</ul></>}
        <p className="tiny" style={{ marginTop: 12 }}>Guardado: {store ? store.label : 'detectando almacenamiento…'}</p>
        {err && <p className="small" style={{ color: '#9b2c22' }}>{err}</p>}
      </div>
    </div>
  );
}
