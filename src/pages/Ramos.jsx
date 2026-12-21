import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useTemporada } from '../lib/temporada';
import { puedeVer } from '../lib/roles';
import PageHeader from '../components/PageHeader';
import { BloqueCargando } from '../components/Estados';
import { useSesion } from '../lib/useSesion';
import { cargarRamos, guardarReceta, leerAjustes, guardarAjustes, leerRecientes, anotarReciente, puedeCorregir, SIGLAS, ramoVacio } from '../lib/ramos/datosRamos';
import { agrupar, buscar, topVerdes } from '../lib/ramos/buscar';
import { conteo, activos, familia } from '../lib/ramos/conteo';
import { colorRosa } from '../lib/ramos/colores';
import { RamoDibujo, RamoMini, useDisposicion } from '../components/ramos/Dibujo';
import { Marca, Numero } from '../components/ramos/Piezas';
import Ficha from '../components/ramos/Ficha';
import '../styles/ramos.css';

const Guia = lazy(() => import('../components/ramos/Guia'));
const Editor = lazy(() => import('../components/ramos/Editor'));

/**
 * Recetas de ramos · «Mesa de armado». La libreta de recetas de la finca dentro de la app:
 * busca un código (B513, A40X…) y ve cuántas rosas, cuántos verdes y el total, cómo va cada verde, el armado paso a paso,
 * las fotos y la página original de la libreta. Datos en la base de BONIFICACIONES (ram_*), por /api/bonificaciones.
 */
export default function Ramos() {
  const { temporada } = useTemporada();
  const { sesion } = useSesion();
  const [params] = useSearchParams();
  const destino = temporada && puedeVer(sesion?.rol, 'formacion') ? '/formacion' : '/aprendizaje';
  const q = new URLSearchParams(params); q.set('vista', 'ramos');
  return <Navigate to={`${destino}?${q.toString()}`} replace />;
}

/** El contenido de Recetas de ramos. incrustado = dentro de otro módulo (Formación): sin encabezado propio y con el botón «Nueva receta» arriba. */
export function RecetasRamos({ incrustado = false }) {
  const { sesion } = useSesion();
  const [params, setParams] = useSearchParams();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [q, setQ] = useState('');
  const [f, setF] = useState({});
  const [ajustes, setAj] = useState(leerAjustes);
  const [editor, setEditor] = useState(null);    // { ramo, nueva }
  const recetaId = params.get('receta');
  const armar = params.get('armar') === '1';
  const edita = puedeCorregir(sesion);
  const soloLectura = datos?.origen !== 'base';

  const cargar = useCallback(async () => {
    setError('');
    try { setDatos(await cargarRamos()); }
    catch (e) { setError(e.message || 'No se pudieron leer las recetas.'); setDatos({ ramos: [], catalogo: [], origen: 'error' }); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => { if (recetaId) { anotarReciente(recetaId); window.scrollTo({ top: 0 }); } }, [recetaId]);

  const ir = (id, extra = {}) => setParams(p => { const n = new URLSearchParams(p); if (id) n.set('receta', id); else n.delete('receta'); n.delete('armar'); Object.entries(extra).forEach(([k, v]) => n.set(k, v)); return n; }, { replace: !!incrustado && !id });
  const ramo = datos?.ramos.find(r => r.id === recetaId) || null;
  const hermanos = useMemo(() => (ramo ? (agrupar(datos.ramos.filter(r => r.codigo === ramo.codigo && (!r.archivado || r.id === ramo.id)).map(r => ({ r, punt: 0 })))[0]?.items || [ramo]) : []), [datos, ramo]);
  const cambiarModo = m => { const a = { ...ajustes, modoVerdes: m }; setAj(a); guardarAjustes(a); };

  const guardar = async (doc, motivo) => {
    const { doc: final, nuevos } = await guardarReceta(doc, datos.catalogo, motivo);
    setDatos(d => {
      const existe = d.ramos.some(r => r.id === final.id);
      const conFotos = { ...final, fotos: d.ramos.find(r => r.id === final.id)?.fotos || [] };
      return { ...d, ramos: existe ? d.ramos.map(r => (r.id === final.id ? conFotos : r)) : [...d.ramos, conFotos], catalogo: [...d.catalogo, ...nuevos] };
    });
    setEditor(null);
    setAviso(motivo === 'crear' ? 'Receta creada.' : motivo === 'archivar' ? 'Receta archivada: ya no sale en la lista (no se borró).' : motivo === 'restaurar' ? 'La receta vuelve a salir en la lista.' : 'Cambios guardados (queda el respaldo en el historial).');
    setTimeout(() => setAviso(''), 3200);
    return final;
  };
  const fotosCambiaron = (id, fotos) => setDatos(d => ({ ...d, ramos: d.ramos.map(r => (r.id === id ? { ...r, fotos } : r)) }));

  return (
    <div className={`rm-pagina ${incrustado ? 'rm-incrustado' : 'page'}`}>
      {!incrustado && <PageHeader title="Recetas de ramos" subtitle="Mesa de armado · la libreta de la finca">
        {edita && !soloLectura && <button type="button" className="btn-primary" onClick={() => setEditor({ ramo: ramoVacio(), nueva: true })}><i className="fa-solid fa-plus" /> Nueva receta</button>}
      </PageHeader>}
      {incrustado && edita && !soloLectura && !recetaId && <div className="rm-barra-acc"><button type="button" className="btn-primary" onClick={() => setEditor({ ramo: ramoVacio(), nueva: true })}><i className="fa-solid fa-plus" /> Nueva receta</button></div>}

      {datos?.aviso && <p className={`rm-banda ${datos.origen === 'copia' ? 'copia' : ''}`} role="status"><i className={`fa-solid ${datos.origen === 'copia' ? 'fa-wifi' : 'fa-circle-info'}`} /> {datos.aviso}</p>}
      {error && <p className="rm-banda error" role="alert"><i className="fa-solid fa-triangle-exclamation" /> {error} <button type="button" className="rm-enlace" onClick={cargar}>Reintentar</button></p>}
      {aviso && <p className="rm-toast" role="status"><i className="fa-solid fa-circle-check" /> {aviso}</p>}

      {!datos ? <BloqueCargando alto={320} etiqueta="Abriendo la libreta…" /> : ramo ? (
        <Ficha key={ramo.id} ramo={ramo} hermanos={hermanos} modo={ajustes.modoVerdes} edita={edita} soloLectura={soloLectura}
          onVolver={() => ir(null)} onIr={id => ir(id)} onArmar={() => ir(ramo.id, { armar: '1' })}
          onCorregir={() => setEditor({ ramo, nueva: false })}
          onArchivar={a => guardar({ ...ramo, archivado: a }, a ? 'archivar' : 'restaurar').then(() => { if (a) ir(null); })}
          onFotos={fotosCambiaron} />
      ) : recetaId ? (
        <div className="rm-vacio"><strong>No encontramos esa receta</strong><button type="button" className="rm-enlace" onClick={() => ir(null)}>Volver al buscador</button></div>
      ) : (
        <Inicio datos={datos} q={q} setQ={setQ} f={f} setF={setF} modo={ajustes.modoVerdes} onModo={cambiarModo} onAbrir={id => ir(id)} />
      )}

      <Suspense fallback={null}>
        {armar && ramo && <Guia ramo={ramo} modo={ajustes.modoVerdes} onCerrar={() => ir(ramo.id)} />}
        {editor && <Editor ramo={editor.ramo} nueva={editor.nueva} catalogo={datos.catalogo}
          onCerrar={() => setEditor(null)}
          onGuardar={async doc => { const g = await guardar(doc, editor.nueva ? 'crear' : 'corregir'); if (editor.nueva) ir(g.id); }} />}
      </Suspense>
    </div>
  );
}

function Inicio({ datos, q, setQ, f, setF, modo, onModo, onAbrir }) {
  const vivos = useMemo(() => datos.ramos.filter(r => !r.archivado), [datos.ramos]);
  const res = useMemo(() => buscar(datos.ramos, q, f), [datos.ramos, q, f]);
  const grupos = useMemo(() => agrupar(res), [res]);
  const top = useMemo(() => topVerdes(datos.ramos, 12), [datos.ramos]);
  const familias = useMemo(() => [...new Set(vivos.map(r => familia(r.codigo)))].sort(), [vivos]);
  const tipoDe = useMemo(() => new Map(datos.catalogo.map(c => [c.nombre, c.tipo])), [datos.catalogo]);
  const codigos = new Set(vivos.map(r => r.codigo)).size;
  const porVerificar = vivos.filter(r => r.confianza !== 'alta').length;
  const hayFiltro = q || f.familia || f.verde || f.revisar;
  const recientes = useMemo(() => leerRecientes().map(id => vivos.find(r => r.id === id)).filter(Boolean).slice(0, 6), [vivos]);
  // El ramo de la portada: el más completo de la libreta (más piezas y más verdes distintos)
  const portada = useMemo(() => [...vivos].sort((a, b) => (conteo(b).total + activos(b.verdes).length * 2) - (conteo(a).total + activos(a.verdes).length * 2))[0], [vivos]);

  return (
    <div className="rm-inicio">
      <section className="rm-hero">
        <div className="rm-hero-txt">
          <p className="rm-kicker"><span />Mesa de armado</p>
          <h2>¿Qué ramo vas a <em>armar</em>?</h2>
          <div className="rm-buscador" role="search">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <label htmlFor="rm-q" className="rm-sr">Buscar un ramo por código, verde, color o cliente</label>
            <input id="rm-q" type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCapitalize="characters" spellCheck={false}
              placeholder="B513, A40X, helecho, amarilla…" value={q} onChange={e => setQ(e.target.value)} />
            {q && <button type="button" onClick={() => setQ('')} aria-label="Borrar búsqueda"><i className="fa-solid fa-xmark" /></button>}
          </div>
          <dl className="rm-hero-cifras">
            <div><dt>recetas</dt><dd><Numero valor={vivos.length} /></dd></div>
            <div><dt>códigos</dt><dd><Numero valor={codigos} /></dd></div>
            <div><dt>verdes en la libreta</dt><dd><Numero valor={datos.catalogo.length} /></dd></div>
            <div className={porVerificar ? 'aviso' : ''}><dt>por verificar</dt><dd><Numero valor={porVerificar} /></dd></div>
          </dl>
        </div>
        {portada && <Portada ramo={portada} onAbrir={onAbrir} />}
      </section>

      <div className="rm-filtros" role="group" aria-label="Filtros">
        <div className="rm-seg" role="radiogroup" aria-label="Serie">
          <button type="button" role="radio" aria-checked={!f.familia} className={!f.familia ? 'on' : ''} onClick={() => setF({ ...f, familia: null })}>Todas</button>
          {familias.map(x => <button key={x} type="button" role="radio" aria-checked={f.familia === x} className={f.familia === x ? 'on' : ''} onClick={() => setF({ ...f, familia: f.familia === x ? null : x })}>Serie {x}</button>)}
        </div>
        <button type="button" className={`rm-chip aviso ${f.revisar ? 'on' : ''}`} aria-pressed={!!f.revisar} onClick={() => setF({ ...f, revisar: !f.revisar })}><i className="fa-solid fa-eye" /> Por verificar</button>
        <span className="rm-filtros-rot">Lleva</span>
        <div className="rm-chips-verdes">
          {top.map(([n, c]) => (
            <button key={n} type="button" className={`rm-chip ${f.verde === n ? 'on' : ''}`} aria-pressed={f.verde === n} onClick={() => setF({ ...f, verde: f.verde === n ? null : n })}>
              <span className={`rm-glifo ${tipoDe.get(n) === 'follaje' ? 'hoja' : 'flor'}`} aria-hidden="true" />{n}<small>{c}</small>
            </button>
          ))}
        </div>
      </div>

      {!hayFiltro && recientes.length > 0 && (
        <section className="rm-recientes" aria-label="Recetas que viste hace poco">
          <h3>Vistas hace poco</h3>
          <ul>{recientes.map(r => { const c = conteo(r, modo); return (
            <li key={r.id}><button type="button" className="rm-reciente" onClick={() => onAbrir(r.id)}><b>{r.codigo}</b><span>{r.variante ? `Receta ${r.variante}` : 'Receta única'}</span><em>{c.rosas} + {c.verdes} = {c.total}</em></button></li>
          ); })}</ul>
        </section>
      )}

      <div className="rm-resumen" aria-live="polite">
        <span>{grupos.length === 0 ? 'Nada encontrado' : `${res.length} ${res.length === 1 ? 'receta' : 'recetas'} en ${grupos.length} ${grupos.length === 1 ? 'código' : 'códigos'}`}</span>
        {hayFiltro && <button type="button" className="rm-enlace" onClick={() => { setQ(''); setF({}); }}>Quitar filtros</button>}
        <div className="rm-seg chico" role="radiogroup" aria-label="Qué cuenta como verde">
          <button type="button" role="radio" aria-checked={modo === 'todo'} className={modo === 'todo' ? 'on' : ''} onClick={() => onModo('todo')}>Verdes = todo lo que no es rosa</button>
          <button type="button" role="radio" aria-checked={modo === 'follaje'} className={modo === 'follaje' ? 'on' : ''} onClick={() => onModo('follaje')}>Solo follaje</button>
        </div>
      </div>

      {grupos.length === 0 ? (
        <div className="rm-vacio"><strong>Nada con «{q || 'esos filtros'}»</strong><span>Prueba solo con el código (B513) o quita un filtro.</span></div>
      ) : (
        <div className="rm-grupos">
          {grupos.map((g, gi) => (
            <section key={g.codigo} className="rm-grupo" style={{ '--i': Math.min(gi, 10) }}>
              <header className="rm-grupo-cab"><Marca>{g.codigo}</Marca><span>{g.items.length === 1 ? '1 receta' : `${g.items.length} recetas`}</span></header>
              <ul className="rm-tarjetas">{g.items.map(r => <li key={r.id}><Tarjeta r={r} modo={modo} onAbrir={onAbrir} /></li>)}</ul>
            </section>
          ))}
        </div>
      )}

      <Panorama ramos={vivos} catalogo={datos.catalogo} modo={modo} onAbrir={onAbrir} onVerde={n => { setF({ verde: n }); setQ(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </div>
  );
}

/** El ramo más completo de la libreta, armándose solo en la portada. */
function Portada({ ramo, onAbrir }) {
  const disp = useDisposicion(ramo);
  const c = conteo(ramo);
  return (
    <button type="button" className="rm-portada" onClick={() => onAbrir(ramo.id)} aria-label={`Abrir ${ramo.codigo}`}>
      <div className="rm-portada-dib"><RamoDibujo disp={disp} entrada etiqueta={`Ramo ${ramo.codigo} visto desde arriba`} /></div>
      <span className="rm-portada-pie"><Marca>{ramo.codigo}</Marca><span>{ramo.variante ? `Receta ${ramo.variante}` : 'Receta única'}</span><b>{c.rosas} + {c.verdes} = {c.total}</b></span>
    </button>
  );
}

function Tarjeta({ r, modo, onAbrir }) {
  const c = conteo(r, modo);
  const nombres = [...new Set(activos(r.verdes).map(v => v.nombre))];
  return (
    <button type="button" className="rm-tarjeta" onClick={() => onAbrir(r.id)}>
      <div className="rm-tarjeta-dib"><RamoMini ramo={r} /></div>
      <div className="rm-tarjeta-cuerpo">
        <div className="rm-tarjeta-tit">
          <strong>{r.variante ? `Receta ${r.variante}` : 'Receta única'}</strong>
          {r.confianza !== 'alta' && <span className="rm-etq rm-etq-aviso">Por verificar</span>}
        </div>
        <div className="rm-etqs chicas">
          {r.cliente && <span className="rm-etq">{r.cliente}</span>}
          {r.grado && <span className="rm-etq">Grado {r.grado}</span>}
          {r.pagina && <span className="rm-etq">p. {r.pagina}</span>}
          {r.fotos?.length > 0 && <span className="rm-etq"><i className="fa-solid fa-image" /> {r.fotos.length}</span>}
        </div>
        <div className="rm-tarjeta-colores" aria-hidden="true">{activos(r.rosas).map(x => { const k = colorRosa(x.color); return <span key={x.id} title={k.nombre}><i style={{ background: k.hex, borderColor: k.borde }} />{x.cantidad}</span>; })}</div>
        <p className="rm-tarjeta-verdes">{nombres.slice(0, 4).join(' · ')}{nombres.length > 4 ? ` +${nombres.length - 4}` : ''}</p>
        <div className="rm-tarjeta-cifras" aria-label={`${c.rosas} rosas, ${c.verdes} verdes, ${c.total} en total`}>
          <span><b>{c.sinRosas ? '—' : c.rosas}</b> rosas</span><i>+</i><span><b>{c.verdes}</b> verdes</span><i>=</i><span className="tt"><b>{c.total}</b></span>
        </div>
      </div>
    </button>
  );
}

/** Resumen de la libreta (plegado): qué verdes se usan más, tamaño de los ramos y lo que falta verificar. */
function Panorama({ ramos, catalogo, modo, onAbrir, onVerde }) {
  const [abierto, setAbierto] = useState(false);
  const usos = useMemo(() => {
    const m = new Map();
    for (const r of ramos) for (const v of activos(r.verdes)) { const x = m.get(v.nombre) || { nombre: v.nombre, tipo: v.tipo, recetas: new Set(), tallos: 0 }; x.recetas.add(r.id); x.tallos += Number(v.cantidad) || 0; m.set(v.nombre, x); }
    return [...m.values()].map(x => ({ ...x, recetas: x.recetas.size })).sort((a, b) => b.recetas - a.recetas || b.tallos - a.tallos);
  }, [ramos]);
  const tamanos = useMemo(() => {
    const t = ramos.map(r => conteo(r, modo).total);
    const cubos = [[0, 9, 'Hasta 9'], [10, 14, '10 a 14'], [15, 19, '15 a 19'], [20, 24, '20 a 24'], [25, 29, '25 a 29'], [30, 999, '30 o más']];
    return cubos.map(([a, z, l]) => ({ l, n: t.filter(x => x >= a && x <= z).length }));
  }, [ramos, modo]);
  const pend = ramos.filter(r => r.confianza !== 'alta').sort((a, b) => (a.confianza === 'baja' ? -1 : 1) - (b.confianza === 'baja' ? -1 : 1) || a.codigo.localeCompare(b.codigo, 'es', { numeric: true }));
  const maxU = Math.max(1, ...usos.map(u => u.recetas)), maxT = Math.max(1, ...tamanos.map(x => x.n));
  return (
    <details className="rm-panorama" onToggle={e => setAbierto(e.currentTarget.open)}>
      <summary><i className="fa-solid fa-chart-simple" /> Resumen de la libreta <small>· verdes más usados, tamaño de los ramos y lo que falta verificar</small></summary>
      {abierto && (
        <div className="rm-pan-malla">
          <section>
            <h4>Verdes que más se usan <small>(en cuántas recetas)</small></h4>
            <ol className="rm-barras">
              {usos.slice(0, 12).map(u => (
                <li key={u.nombre}><button type="button" onClick={() => onVerde(u.nombre)} title={`Ver las recetas que llevan ${u.nombre}`}>
                  <span className="rm-barras-n"><span className={`rm-glifo ${u.tipo === 'follaje' ? 'hoja' : 'flor'}`} aria-hidden="true" />{u.nombre}</span>
                  <span className="rm-barras-pista"><i style={{ transform: `scaleX(${u.recetas / maxU})` }} /></span>
                  <b>{u.recetas}</b>
                </button></li>
              ))}
            </ol>
          </section>
          <section>
            <h4>Tamaño de los ramos <small>(tallos en total)</small></h4>
            <div className="rm-histo" role="img" aria-label={tamanos.map(x => `${x.l}: ${x.n} recetas`).join('; ')}>
              {tamanos.map(x => <div key={x.l}><b>{x.n}</b><span className="rm-histo-col"><i style={{ transform: `scaleY(${x.n / maxT})` }} /></span><small>{x.l}</small></div>)}
            </div>
            <h4 className="rm-pan-sub">Leyenda de la libreta <small>(siglas de los verdes)</small></h4>
            <ul className="rm-siglas">{SIGLAS.filter(([n]) => catalogo.some(c => c.nombre === n)).map(([n, s]) => <li key={s}><b>{s}</b>{n}</li>)}</ul>
          </section>
          <section>
            <h4>Por verificar <small>({pend.length})</small></h4>
            {!pend.length ? <p className="rm-vacio-linea">Todas las recetas están revisadas contra la libreta.</p> : (
              <ul className="rm-pend">{pend.slice(0, 40).map(r => (
                <li key={r.id}><button type="button" onClick={() => onAbrir(r.id)}><b>{r.codigo}</b>{r.variante ? ` · ${r.variante}` : ''}<span className={`rm-conf ${r.confianza}`}>{r.confianza === 'baja' ? 'letra difícil' : 'revisar'}</span><small>p. {r.pagina ?? '—'}</small></button></li>
              ))}</ul>
            )}
          </section>
        </div>
      )}
    </details>
  );
}
