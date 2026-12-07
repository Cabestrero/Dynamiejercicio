import { useRef, useState } from 'react';
import { originById } from '../data/creation';
import { deleteSlot, importFile, loadGame, setApp, useApp } from '../state/store';

/** El Anillo roto sobre la noche: la imagen del mundo. */
function Ring() {
  return (
    <svg viewBox="0 0 600 260" className="ring" aria-hidden="true">
      <defs>
        <linearGradient id="ringg" x1="0" x2="1"><stop offset="0" stopColor="#8fe0d2" stopOpacity=".25" /><stop offset=".55" stopColor="#e9fbf7" /><stop offset="1" stopColor="#8fe0d2" stopOpacity=".5" /></linearGradient>
      </defs>
      {/* El Anillo: elipse inclinada con un tramo que falta arriba a la derecha (dasharray: trazo, hueco, resto) */}
      <g transform="rotate(-7 300 130)">
        <ellipse cx="300" cy="130" rx="260" ry="64" fill="none" stroke="url(#ringg)" strokeWidth="7" pathLength={100} strokeDasharray="83 8 100" />
        <ellipse cx="300" cy="136" rx="260" ry="64" fill="none" stroke="#e9fbf7" strokeOpacity=".22" strokeWidth="1.2" pathLength={100} strokeDasharray="83 8 100" />
        {/* Fragmentos desprendidos del hueco */}
        <path d="M478,84 l9,3 l-3,6 l-8,-2z" fill="#d8f5ef" opacity=".85" />
        <path d="M498,100 l6,2 l-2,5 l-6,-2z" fill="#d8f5ef" opacity=".6" />
        <path d="M486,112 L490,176" stroke="#8fe0d2" strokeOpacity=".45" strokeWidth="1.4" />
        <circle cx="490" cy="179" r="2.6" fill="#e9fbf7" />
      </g>
      {/* De vez en cuando cae un fragmento */}
      <g className="falling"><path d="M0,0 L-3,-26" stroke="#bff3ea" strokeOpacity=".55" strokeWidth="1.2" /><circle r="2" fill="#e9fbf7" /></g>
    </svg>
  );
}

export function Title() {
  const { slots, store } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState('');
  const onFile = async (f?: File) => {
    if (!f) return;
    try { importFile(await f.text()); } catch (e) { setErr((e as Error).message); }
  };
  return (
    <div className="title">
      <div className="title-sky" aria-hidden="true" />
      <div className="title-fog" aria-hidden="true" />
      <Ring />
      <h1 className="title-word">Orvane</h1>
      <p className="title-sub">La Era del Anillo Roto</p>
      <p className="title-quote">Hace mil años matamos a nuestros dioses. Sus restos siguen colgando del cielo.</p>
      <div className="title-actions">
        <button className="primary" onClick={() => setApp({ view: 'creacion' })}>Nueva partida</button>
        <button className="ghost" onClick={() => fileRef.current?.click()}>Importar partida (JSON)</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => onFile(e.target.files?.[0])} />
      </div>
      {err && <p className="error" role="alert">{err}</p>}
      {slots.length > 0 && <div className="slots">
        <h2>Partidas guardadas</h2>
        <ul>{slots.map(s => (
          <li key={s.slot}>
            <span><b>{s.name}</b> · {originById(s.origin)?.name ?? s.origin}<span className="muted small"> · {s.slot === 'auto' ? 'autoguardado' : s.slot} · {new Date(s.savedAt).toLocaleString('es')}</span></span>
            <span className="row"><button className="small" onClick={() => loadGame(s.slot)}>Cargar</button>
              <button className="small ghost" onClick={() => { if (confirm(`¿Borrar la partida de ${s.name}? No se puede deshacer.`)) deleteSlot(s.slot); }}>Borrar</button></span>
          </li>))}</ul>
      </div>}
      <p className="store-note small muted">{store ? `Guardado en: ${store.label}${store.persistent ? '' : ' — exporta tu partida para no perderla'}` : 'Buscando dónde guardar…'}</p>
    </div>
  );
}
