import { useEffect, useId, useState } from 'react';
import { COLORES_LISTA, colorRosa } from '../../lib/ramos/colores';
import { conteo } from '../../lib/ramos/conteo';
import { uuid } from '../../lib/ramos/datosRamos';
import { useAtrasCierra } from '../../lib/atrasCierra';

/** Corregir o crear una receta. «Quitar» desactiva la línea (no la borra). Guarda en la base de Bonificaciones con su respaldo. */
export default function Editor({ ramo, nueva, catalogo, onCerrar, onGuardar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const [d, setD] = useState(() => structuredClone(ramo));
  const [err, setErr] = useState('');
  const [guardando, setGuardando] = useState(false);
  const lid = useId();
  useEffect(() => {
    const k = e => e.key === 'Escape' && !guardando && onCerrar();
    addEventListener('keydown', k); document.documentElement.classList.add('rm-bloqueo');
    return () => { removeEventListener('keydown', k); document.documentElement.classList.remove('rm-bloqueo'); };
  }, [onCerrar, guardando]);

  const set = (k, v) => setD(x => ({ ...x, [k]: v }));
  const setLinea = (lista, i, p) => setD(x => ({ ...x, [lista]: x[lista].map((l, j) => (j === i ? { ...l, ...p } : l)) }));
  const quitar = (lista, i) => setD(x => ({ ...x, [lista]: x[lista].map((l, j) => (j === i ? { ...l, activo: false } : l)) }));
  const nuevaRosa = () => setD(x => ({ ...x, rosas: [...x.rosas, { id: uuid(), activo: true, orden: x.rosas.length, color: '', cantidad: 12 }] }));
  const nuevoVerde = () => setD(x => ({ ...x, verdes: [...x.verdes, { id: uuid(), activo: true, orden: x.verdes.length, nombre: '', tipo: 'flor', cantidad: 1, color: '', distancia: '', posicion: '', nota: '' }] }));
  const nombreVerde = (i, nombre) => {
    const c = catalogo.find(x => x.nombre.toLowerCase() === nombre.trim().toLowerCase());
    setLinea('verdes', i, c ? { nombre: c.nombre, tipo: c.tipo, verde_id: c.id } : { nombre, verde_id: undefined });
  };
  const guardar = async e => {
    e.preventDefault();
    if (!d.codigo.trim()) return setErr('Escribe el código del ramo (por ejemplo B513).');
    if (d.verdes.some(v => v.activo !== false && !String(v.nombre).trim())) return setErr('Hay un verde sin nombre. Escríbelo o quítalo.');
    setErr(''); setGuardando(true);
    try {
      await onGuardar({ ...d, codigo: d.codigo.trim().toUpperCase(), variante: d.variante?.trim() || null, cliente: d.cliente?.trim() || null, grado: d.grado?.trim() || null, nota: d.nota?.trim() || null,
        verdes: d.verdes.map(v => (v.activo === false ? v : { ...v, nombre: String(v.nombre).trim(), inferida: v.inferida && v.cantidad === ramo.verdes.find(o => o.id === v.id)?.cantidad })) });
    } catch (er) { setErr(er.message || 'No se pudo guardar.'); setGuardando(false); }
  };

  const rosasV = d.rosas.filter(r => r.activo !== false), verdesV = d.verdes.filter(v => v.activo !== false);
  const c = conteo({ rosas: rosasV, verdes: verdesV });
  return (
    <div className="rm-hoja-fondo" onClick={() => !guardando && onCerrar()}>
      <form className="rm-hoja" role="dialog" aria-modal="true" aria-labelledby={lid} onSubmit={guardar} onClick={e => e.stopPropagation()}>
        <header className="rm-hoja-cab">
          <h2 id={lid}>{nueva ? 'Receta nueva' : `Corregir ${ramo.codigo}`}</h2>
          <div className="rm-hoja-suma" aria-live="polite"><b>{c.rosas}</b> rosas + <b>{c.verdes}</b> verdes = <b>{c.total}</b></div>
          <button type="button" className="rm-ico" onClick={onCerrar} disabled={guardando} aria-label="Cerrar sin guardar"><i className="fa-solid fa-xmark" /></button>
        </header>
        <div className="rm-hoja-cuerpo">
          <div className="rm-campos">
            <Campo etiqueta="Código"><input value={d.codigo} onChange={e => set('codigo', e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="B513" required /></Campo>
            <Campo etiqueta="Receta nº"><input value={d.variante || ''} onChange={e => set('variante', e.target.value)} autoComplete="off" placeholder="1, 2, 3…" /></Campo>
            <Campo etiqueta="Cliente"><input value={d.cliente || ''} onChange={e => set('cliente', e.target.value)} autoComplete="off" placeholder="C004, TAWA…" /></Campo>
            <Campo etiqueta="Grado"><input value={d.grado || ''} onChange={e => set('grado', e.target.value)} autoComplete="off" placeholder="55" /></Campo>
            <Campo etiqueta="Nota" ancho><textarea rows="2" value={d.nota || ''} onChange={e => set('nota', e.target.value)} placeholder="Lo que quieras recordar de esta receta" /></Campo>
          </div>

          <h3>Rosas</h3>
          {rosasV.length === 0 && <p className="rm-vacio-linea">Ninguna todavía.</p>}
          {d.rosas.map((r, i) => (r.activo === false ? null : (
            <div className="rm-linea" key={r.id}>
              <Campo etiqueta="Cantidad"><input type="number" inputMode="numeric" min="0" value={r.cantidad} onChange={e => setLinea('rosas', i, { cantidad: +e.target.value })} /></Campo>
              <Campo etiqueta="Color"><input list="rm-colores" value={r.color || ''} onChange={e => setLinea('rosas', i, { color: e.target.value })} autoComplete="off" placeholder="YW, RD, WH…" /></Campo>
              <span className="rm-muestra g" style={{ background: colorRosa(r.color).hex, borderColor: colorRosa(r.color).borde }} title={colorRosa(r.color).nombre} aria-hidden="true" />
              <button type="button" className="rm-quitar" onClick={() => quitar('rosas', i)} aria-label="Quitar estas rosas">Quitar</button>
            </div>
          )))}
          <button type="button" className="btn-secondary rm-peq" onClick={nuevaRosa}><i className="fa-solid fa-plus" /> Agregar rosas</button>

          <h3>Verdes</h3>
          {verdesV.length === 0 && <p className="rm-vacio-linea">Ninguno todavía.</p>}
          {d.verdes.map((v, i) => (v.activo === false ? null : (
            <fieldset className="rm-linea rm-linea-verde" key={v.id}>
              <legend className="rm-sr">Verde {i + 1}</legend>
              <Campo etiqueta="Cantidad"><input type="number" inputMode="numeric" min="0" value={v.cantidad} onChange={e => setLinea('verdes', i, { cantidad: +e.target.value })} /></Campo>
              <Campo etiqueta="Nombre"><input list="rm-verdes-nombres" value={v.nombre} onChange={e => nombreVerde(i, e.target.value)} autoComplete="off" placeholder="Helecho, Spark…" /></Campo>
              <Campo etiqueta="Tipo"><select value={v.tipo} onChange={e => setLinea('verdes', i, { tipo: e.target.value })}><option value="follaje">Follaje</option><option value="flor">Flor de relleno</option></select></Campo>
              <Campo etiqueta="Color"><input value={v.color || ''} onChange={e => setLinea('verdes', i, { color: e.target.value })} autoComplete="off" placeholder="YW, BL…" /></Campo>
              <Campo etiqueta="Distancia"><input value={v.distancia || ''} onChange={e => setLinea('verdes', i, { distancia: e.target.value })} autoComplete="off" placeholder="2-1-1-1  ó  1y2" /></Campo>
              <Campo etiqueta="Dónde va"><input value={v.posicion || ''} onChange={e => setLinea('verdes', i, { posicion: e.target.value })} autoComplete="off" placeholder="encima, cama, esparcido…" /></Campo>
              <button type="button" className="rm-quitar" onClick={() => quitar('verdes', i)} aria-label={`Quitar ${v.nombre || 'este verde'}`}>Quitar</button>
            </fieldset>
          )))}
          <button type="button" className="btn-secondary rm-peq" onClick={nuevoVerde}><i className="fa-solid fa-plus" /> Agregar verde</button>

          <label className="rm-revisado"><input type="checkbox" checked={d.confianza === 'alta'} onChange={e => set('confianza', e.target.checked ? 'alta' : 'media')} />
            <span><b>Ya la revisé contra la libreta</b><small>Quita la marca «por verificar».</small></span></label>
          {err && <p className="rm-error" role="alert">{err}</p>}
        </div>
        <footer className="rm-hoja-pie">
          <button type="button" className="btn-secondary" onClick={onCerrar} disabled={guardando}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar cambios'}</button>
        </footer>
        <datalist id="rm-verdes-nombres">{catalogo.map(x => <option key={x.id} value={x.nombre} />)}</datalist>
        <datalist id="rm-colores">{COLORES_LISTA.map(x => <option key={x} value={x} />)}</datalist>
      </form>
    </div>
  );
}

function Campo({ etiqueta, ancho, children }) {
  return <label className={`rm-campo ${ancho ? 'ancho' : ''}`}><span>{etiqueta}</span>{children}</label>;
}
