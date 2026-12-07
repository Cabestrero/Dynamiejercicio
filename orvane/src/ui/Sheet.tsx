import { ATTRIBUTES, originById, skillById, tonoById, type SkillId } from '../data/creation';
import { trainingName } from '../engine/character';
import { RANGE_NAME, infusionFor, weaponById, INFUSION_COST } from '../data/combat';
import { bondSlots } from '../engine/technique';
import { TechniqueWorkshop } from './TechniqueWorkshop';
import { WeaponIcon } from './WeaponIcon';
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
  const w = weaponById(c.weapon.family)!; const inf = infusionFor(c.tono, c.weapon.family);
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
          <h3>Arma</h3>
          <div className="weapon-card">
            <WeaponIcon family={c.weapon.family} size={44} />
            <div><b>{w.name}</b> de {c.weapon.material === 'estelita' ? 'estelita' : 'acero común'} · {w.damage} · {RANGE_NAME[w.range]}
              <div className="small">Maestría {c.weapon.mastery}/3 · maniobra: {w.maneuvers.slice(0, c.weapon.mastery).join(', ')}{c.weapon.cracks ? ` · ${c.weapon.cracks} grieta${c.weapon.cracks > 1 ? 's' : ''}` : ''}{c.weapon.family === 'arco' ? ` · ${c.arrows} flechas` : ''}</div>
              <div className="small inf-line" style={{ ['--tc' as string]: t.color }}><b>Infusión: {inf.name}</b> ({INFUSION_COST.breve} Aliento por golpe). {inf.text}{c.weapon.material === 'comun' ? ' El acero común puede agrietarse cada vez que lo infundes.' : ''}</div></div>
          </div>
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
          <h3>Lazos</h3>
          <p className="small">Puedes sostener <b>{bondSlots(c)}</b> Lazo{bondSlots(c) === 1 ? '' : 's'} (tu Temple). {c.lazos.length === 0 ? 'Aún no tienes ninguno: un Lazo se forja en la historia, venciendo, ganándote o entendiendo a una criatura.' : ''}</p>
          <div className="lazo-slots" aria-hidden={c.lazos.length === 0}>{Array.from({ length: bondSlots(c) }, (_, i) => { const l = c.lazos[i]; return (
            <span key={i} className={`lazo-slot ${l ? (l.alive ? 'alive' : 'lost') : ''}`} title={l ? `${l.name} (${l.creature})${l.alive ? '' : ' — perdido'}` : 'Hueco libre'}>{l ? l.name.charAt(0) : ''}</span>); })}</div>
          <h3>Herida del pasado</h3>
          <p><b>{c.pastWound.name}.</b> {c.pastWound.text}</p>
          <h3>Tu hilo</h3>
          <p>{o.thread}</p>
        </section>
      </div>

      <section className="paper workshop-wrap">
        <h2>Cuaderno de técnicas</h2>
        <TechniqueWorkshop c={c} />
      </section>

      <div className="next-piece paper">
        <h2>«{o.title}»</h2>
        <p>Tu personaje está creado y guardado. El prólogo jugable de Kirasame es la siguiente pieza que vamos a construir: la aldea de Tsuyuno, el Rito, las marcas en los faroles y la noche del Hueco.</p>
      </div>
    </div>
  );
}
