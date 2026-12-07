import { ATTRIBUTES, originById, skillById, tonoById, type SkillId } from '../data/creation';
import { trainingName } from '../engine/character';
import { useState } from 'react';
import { exportFile, saveGame, setApp, useApp } from '../state/store';
import { Portrait } from './Portrait';

/** Ofrece el JSON para descargar: capacidad «downloads» del artefacto; si no existe, enlace local. */
async function download(filename: string, text: string): Promise<string> {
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

/** Ficha del personaje. Por ahora es el final del recorrido: el prólogo es la siguiente pieza. */
export function Sheet() {
  const { game, save } = useApp();
  const [dlMsg, setDlMsg] = useState('');
  if (!game) return null;
  const c = game.character; const o = originById(c.origin)!; const t = tonoById(c.tono)!;
  return (
    <div className="sheet">
      <header className="sheet-head">
        <button className="link" onClick={() => setApp({ view: 'titulo' })}>Menú</button>
        <span className="spacer" />
        <span className={`save-state ${save.state}`} role="status">{dlMsg || (save.state === 'saving' ? 'Guardando…' : save.message ?? '')}</span>
        <button className="small ghost" onClick={() => saveGame('manual')}>Guardar</button>
        <button className="small ghost" onClick={async () => { const f = exportFile(); if (f) setDlMsg(await download(f.name, f.text)); }}>Exportar JSON</button>
      </header>

      <div className="sheet-grid">
        <section className="sheet-id">
          <Portrait a={c.appearance} tono={c.tono} size={230} title={`Retrato de ${c.name}`} />
          <h1 className="sheet-name">{c.name}</h1>
          <p className="sheet-sub">{c.age} años · {o.name}</p>
          <p className="sheet-tono" style={{ ['--tc' as string]: t.color }}><span className="tono-dot" />Tono {t.name}</p>
          <p className="ideal-quote">«{c.ideal}»</p>
        </section>

        <section className="paper sheet-stats">
          <h2>Ficha</h2>
          <dl className="derived big">
            <div><dt>Vida</dt><dd>{c.hp}/{c.maxHp}</dd></div>
            <div><dt>Aliento</dt><dd>{c.breath}/{c.maxBreath}</dd></div>
            <div><dt>Defensa</dt><dd>{c.defenseBase}</dd></div>
            <div><dt>Preparativos</dt><dd>{c.preparations}</dd></div>
          </dl>
          <h3>Atributos</h3>
          <ul className="attr-list">{ATTRIBUTES.map(a => <li key={a.id}><span>{a.name}</span><b>{c.attributes[a.id]}</b></li>)}</ul>
          <h3>Entrenamientos</h3>
          <ul className="train-list">{(Object.entries(c.skills) as [SkillId, 2 | 4 | 6][]).map(([s, v]) =>
            <li key={s}><span>{skillById(s)!.name}</span><span className="muted small">{trainingName(v)} +{v}</span></li>)}</ul>
          <h3>Movimientos</h3>
          <ul>{c.movements.map(m => <li key={m.id}><b>{m.name}</b>: {m.text}</li>)}</ul>
        </section>

        <section className="paper sheet-story">
          <h2>Tu historia</h2>
          <h3>Sabes</h3>
          <ul>{game.knowledge.map(k => <li key={k.id}>{k.text}</li>)}</ul>
          <h3>Tu gente</h3>
          <ul className="bonds">{game.bonds.map(b => (
            <li key={b.npc}><span><b>{b.npc}</b>, {b.role}</span>
              <span className={`bond ${b.value >= 0 ? 'pos' : 'neg'}`} aria-label={`Vínculo ${b.value}`}><i style={{ transform: `scaleX(${Math.abs(b.value) / 100})` }} /></span></li>))}</ul>
          <h3>Llevas</h3>
          <ul>{game.inventory.map(i => <li key={i}>{i}</li>)}</ul>
          <h3>Herida del pasado</h3>
          <p><b>{c.pastWound.name}.</b> {c.pastWound.text}</p>
          <h3>Tu hilo</h3>
          <p>{o.thread}</p>
        </section>
      </div>

      <div className="next-piece paper">
        <h2>«{o.title}»</h2>
        <p>Tu personaje está creado y guardado. El prólogo jugable de Kirasame es la siguiente pieza que vamos a construir: la aldea de Tsuyuno, el Rito, las marcas en los faroles y la noche del Hueco.</p>
      </div>
    </div>
  );
}
