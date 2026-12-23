import { useEffect, useMemo, useRef, useState } from 'react';
import { activos, conteo } from '../../lib/ramos/conteo';
import { trozos, analizar } from '../../lib/ramos/distancia';
import { colorRosa } from '../../lib/ramos/colores';
import { tonoVerde } from '../../lib/ramos/disposicion';
import { compartir } from '../../lib/ramos/compartir';
import { historialReceta, subirFoto, quitarFoto, urlsFotos } from '../../lib/ramos/datosRamos';
import { RamoDibujo, useDisposicion } from './Dibujo';
import { Numero, Marca, Muestra, MezclaRosas, ReglaArmado } from './Piezas';
import { useAtrasCierra } from '../../lib/atrasCierra';

const vibrar = ms => { try { navigator.vibrate?.(ms); } catch { /* nada */ } };
const fFecha = t => (t ? new Date(t).toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');

/** La ficha completa de una receta. */
export default function Ficha({ ramo, hermanos, modo, edita, soloLectura, onVolver, onIr, onArmar, onCorregir, onArchivar, onFotos }) {
  const disp = useDisposicion(ramo);
  const total = disp.pasos.length;
  const quieto = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [paso, setPaso] = useState(quieto ? total : 0);
  const [corre, setCorre] = useState(!quieto);
  const [foco, setFoco] = useState(null);
  const [aviso, setAviso] = useState('');
  const t = useRef(null);
  const c = conteo(ramo, modo);
  const i = hermanos.findIndex(h => h.id === ramo.id);

  useEffect(() => { setPaso(quieto ? total : 0); setCorre(!quieto); }, [ramo.id, total, quieto]);
  useEffect(() => {
    if (!corre) return undefined;
    if (paso >= total) { setCorre(false); return undefined; }
    t.current = setTimeout(() => setPaso(p => p + 1), paso === 0 ? 450 : 300);
    return () => clearTimeout(t.current);
  }, [corre, paso, total]);
  const ir = n => { setCorre(false); setPaso(Math.max(0, Math.min(total, n))); vibrar(8); };
  const enviar = async () => { const r = await compartir(ramo); if (r === 'copiado' || r === 'error') { setAviso(r === 'copiado' ? 'Copiada: pégala en WhatsApp' : 'No se pudo compartir'); setTimeout(() => setAviso(''), 2600); } };
  const frase = useMemo(() => {
    const p = disp.pasos[paso - 1];
    if (!p) return { t: 'Empieza con la primera rosa', s: 'Toca «Reproducir» o una pieza de la regla' };
    if (p.tipo === 'rosa') return { t: `Rosa ${p.n} de ${p.de}`, s: colorRosa(p.color).nombre };
    const v = disp.renglones[p.renglon];
    const a = analizar(v.distancia);
    return { t: `${v.nombre}${v.cantidad > 1 ? ` · ${p.k + 1} de ${v.cantidad}` : ''}`, s: `${p.ancla ? `después de la rosa ${p.ancla}` : v.posicion || 'al final'}${v.distancia && a.tipo !== 'saltos' ? ` · distancia ${v.distancia}` : ''}` };
  }, [paso, disp]);

  return (
    <article className="rm-ficha">
      <button type="button" className="rm-volver" onClick={onVolver}><i className="fa-solid fa-chevron-left" /> Todas las recetas</button>

      <header className="rm-ficha-cab">
        <div className="rm-ficha-tit">
          <Marca tam="xl">{ramo.codigo}</Marca>
          <div className="rm-ficha-meta">
            <strong>{ramo.variante ? `Receta ${ramo.variante}` : 'Receta única'}</strong>
            <div className="rm-etqs">
              {ramo.cliente && <span className="rm-etq">Cliente {ramo.cliente}</span>}
              {ramo.grado && <span className="rm-etq">Grado {ramo.grado}</span>}
              {ramo.pagina && <span className="rm-etq">Libreta p. {ramo.pagina}</span>}
              {ramo.confianza !== 'alta' && <span className="rm-etq rm-etq-aviso" title="Transcrita de la libreta con letra difícil: compárala con la foto de la página">Por verificar</span>}
              {ramo.archivado && <span className="rm-etq">Archivada</span>}
            </div>
          </div>
        </div>
        <div className="rm-ficha-acc">
          {hermanos.length > 1 && (
            <div className="rm-versiones" role="group" aria-label="Otras recetas de este código">
              <button type="button" disabled={i <= 0} onClick={() => onIr(hermanos[i - 1].id)} aria-label="Receta anterior"><i className="fa-solid fa-chevron-left" /></button>
              <span>{i + 1} de {hermanos.length}</span>
              <button type="button" disabled={i >= hermanos.length - 1} onClick={() => onIr(hermanos[i + 1].id)} aria-label="Receta siguiente"><i className="fa-solid fa-chevron-right" /></button>
            </div>
          )}
          <button type="button" className="btn-primary rm-btn-armar" onClick={onArmar} disabled={!total}><i className="fa-solid fa-play" /> Armar ahora</button>
          <button type="button" className="btn-secondary" onClick={enviar}><i className="fa-solid fa-arrow-up-right-from-square" /> Compartir</button>
          {edita && !soloLectura && <button type="button" className="btn-secondary" onClick={onCorregir}><i className="fa-solid fa-pen" /> Corregir</button>}
          {aviso && <span className="rm-ok" role="status">{aviso}</span>}
        </div>
        {ramo.nota && <p className="rm-nota-mano">{ramo.nota}</p>}
      </header>

      <section className="rm-ecuacion" aria-label="Cuántos tallos lleva">
        <div className="rm-cifra rm-cifra-rosa"><span>Rosas</span>{c.sinRosas ? <b className="vacia">—</b> : <Numero valor={c.rosas} className="rm-cifra-n" />}</div>
        <span className="rm-op" aria-hidden="true">+</span>
        <div className="rm-cifra rm-cifra-verde"><span>Verdes</span><Numero valor={c.verdes} className="rm-cifra-n" /></div>
        <span className="rm-op" aria-hidden="true">=</span>
        <div className="rm-cifra rm-cifra-total"><span>Total de tallos</span><Numero valor={c.total} className="rm-cifra-n" /></div>
        <div className="rm-ecuacion-pie">
          <MezclaRosas ramo={ramo} />
          <p>
            {modo === 'todo' ? <>De los verdes: <b>{c.follaje}</b> de follaje · <b>{c.relleno}</b> de flor de relleno.</>
              : <>Contando solo follaje. Además lleva <b>{c.relleno}</b> de flor de relleno (no suma).</>}
            {c.inferidos && <span className="rm-inf"> ~ Algún verde no traía cantidad: se dedujo de su distancia.</span>}
            {c.sinRosas && <span className="rm-inf"> La libreta no anota las rosas de esta receta.</span>}
          </p>
        </div>
      </section>

      <div className="rm-malla">
        <section className="rm-lienzo" aria-label="Armado paso a paso">
          <div className="rm-lienzo-dib">
            <RamoDibujo disp={disp} visibles={paso} resaltar={foco} etiqueta={`Dibujo del ramo ${ramo.codigo} visto desde arriba`} />
            <span className="rm-lienzo-cuenta" aria-hidden="true">{paso}/{total}</span>
          </div>
          <div className="rm-frase" aria-live="polite" key={frase.t + frase.s}><strong>{frase.t}</strong><span>{frase.s}</span></div>
          <input className="rm-barra" type="range" min="0" max={total} value={paso} onChange={e => ir(+e.target.value)} aria-label="Paso del armado" style={{ '--p': total ? paso / total : 0 }} />
          <div className="rm-lienzo-bot">
            <button type="button" className="rm-ico" onClick={() => ir(paso - 1)} disabled={paso <= 0} aria-label="Paso anterior"><i className="fa-solid fa-chevron-left" /></button>
            <button type="button" className="btn-primary" onClick={() => { if (paso >= total) setPaso(0); setCorre(x => !(x && paso < total)); }}>
              {corre ? <><i className="fa-solid fa-pause" /> Pausar</> : paso >= total ? <><i className="fa-solid fa-rotate-right" /> Ver otra vez</> : <><i className="fa-solid fa-play" /> Reproducir</>}
            </button>
            <button type="button" className="rm-ico" onClick={() => ir(paso + 1)} disabled={paso >= total} aria-label="Paso siguiente"><i className="fa-solid fa-chevron-right" /></button>
            <button type="button" className="btn-secondary" onClick={() => ir(total)} disabled={paso >= total}>Ver terminado</button>
          </div>
        </section>

        <div className="rm-lado">
          <section className="rm-bloque" aria-labelledby="rm-h-rosas">
            <h3 id="rm-h-rosas">Rosas</h3>
            {activos(ramo.rosas).length === 0 ? <p className="rm-vacio-linea">La libreta no anota las rosas de esta receta.{edita && !soloLectura ? ' Usa «Corregir» para agregarlas.' : ''}</p> : (
              <ul className="rm-rosas">
                {activos(ramo.rosas).map(r => { const k = colorRosa(r.color); return (
                  <li key={r.id}><Muestra codigo={r.color} grande /><b>{r.cantidad}</b><span>{k.nombre}{r.color && k.nombre.toLowerCase() !== String(r.color).toLowerCase() ? <small> · {r.color}</small> : null}</span></li>
                ); })}
              </ul>
            )}
          </section>
          <section className="rm-bloque" aria-labelledby="rm-h-verdes">
            <h3 id="rm-h-verdes">Verdes y cómo van</h3>
            {disp.renglones.length === 0 ? <p className="rm-vacio-linea">Sin verdes anotados.</p> : (
              <ul className="rm-verdes">
                {disp.renglones.map((v, k) => (
                  <li key={v.id} className={foco === k ? 'foco' : ''} onMouseEnter={() => setFoco(k)} onMouseLeave={() => setFoco(null)} style={{ '--i': k }}>
                    <span className="rm-verde-tono" style={{ background: tonoVerde(v, k) }} aria-hidden="true" />
                    <div className="rm-verde-n" aria-label={`${v.cantidad} tallos`}>{v.inferida ? '~' : ''}{v.cantidad}</div>
                    <div className="rm-verde-cuerpo">
                      <div className="rm-verde-nombre"><strong>{v.nombre}</strong>{v.sigla && <span className="rm-sigla">{v.sigla}</span>}<span className={`rm-tipo ${v.tipo}`}>{v.tipo === 'follaje' ? 'follaje' : 'flor'}</span>{v.color && <span className="rm-etq">{v.color}</span>}</div>
                      {v.distancia && <div className="rm-dist"><span>Distancia</span>{trozos(v.distancia).map((x, j) => <b key={j}>{x}</b>)}</div>}
                      {v.posicion && <div className="rm-dist"><span>Va</span> {v.posicion}</div>}
                      {v.nota && <p className="rm-nota-mano chica">{v.nota}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="rm-bloque rm-regla" aria-labelledby="rm-h-regla">
        <div className="rm-bloque-cab"><h3 id="rm-h-regla">Regla de armado</h3><span className="rm-ayuda">Las rosas en orden y dónde entra cada verde según la distancia de la libreta. Toca una pieza para verla en el dibujo.</span></div>
        <ReglaArmado disp={disp} paso={paso} onPaso={ir} foco={foco} onFoco={setFoco} />
      </section>

      <Fotos ramo={ramo} edita={edita && !soloLectura} onCambio={onFotos} />
      <Libreta ramo={ramo} />
      {!soloLectura && <Historial ramo={ramo} />}
      {edita && !soloLectura && (
        <p className="rm-archivar">
          {ramo.archivado
            ? <button type="button" className="btn-secondary" onClick={() => onArchivar(false)}><i className="fa-solid fa-rotate-left" /> Volver a mostrar esta receta</button>
            : <button type="button" className="rm-enlace" onClick={() => onArchivar(true)}><i className="fa-solid fa-box-archive" /> Archivar esta receta (no se borra: deja de salir en la lista)</button>}
        </p>
      )}
    </article>
  );
}

function Fotos({ ramo, edita, onCambio }) {
  const [urls, setUrls] = useState({});
  const [grande, setGrande] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const entrada = useRef(null);
  const rutas = (ramo.fotos || []).map(f => f.ruta);
  useEffect(() => {
    if (!rutas.length) return;
    let vivo = true;
    urlsFotos(rutas).then(u => vivo && setUrls(u)).catch(e => vivo && setError(e.message || 'No se pudieron abrir las fotos.'));
    return () => { vivo = false; };
  }, [rutas.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const subir = async e => {
    const archivos = [...e.target.files]; e.target.value = '';
    if (!archivos.length) return;
    setOcupado(true); setError('');
    try { const nuevas = []; for (const a of archivos) nuevas.push(await subirFoto(ramo.id, a)); onCambio?.(ramo.id, [...(ramo.fotos || []), ...nuevas]); }
    catch (er) { setError(er.message || 'No se pudo subir la foto.'); }
    setOcupado(false);
  };
  const quitar = async f => {
    if (!confirmarQuitar()) return;
    try { await quitarFoto(f.id); onCambio?.(ramo.id, ramo.fotos.filter(x => x.id !== f.id)); setGrande(null); } catch (er) { setError(er.message || 'No se pudo quitar.'); }
  };
  return (
    <section className="rm-bloque" aria-labelledby="rm-h-fotos">
      <div className="rm-bloque-cab"><h3 id="rm-h-fotos">Fotos del ramo</h3>
        {edita && <button type="button" className="btn-secondary rm-peq" onClick={() => entrada.current.click()} disabled={ocupado}>{ocupado ? 'Subiendo…' : <><i className="fa-solid fa-image" /> Tomar foto</>}</button>}
        <input ref={entrada} type="file" accept="image/*" capture="environment" multiple hidden onChange={subir} aria-label="Agregar fotos del ramo" />
      </div>
      {error && <p className="rm-error" role="alert">{error}</p>}
      {!rutas.length ? (
        edita ? <button type="button" className="rm-foto-vacia" onClick={() => entrada.current.click()}><i className="fa-solid fa-image" /><strong>Aún no hay fotos de este ramo</strong><span>Toma la primera: así todos ven cómo queda terminado.</span></button>
          : <p className="rm-vacio-linea">Aún no hay fotos de este ramo.</p>
      ) : (
        <ul className="rm-fotos">
          {ramo.fotos.map(f => (
            <li key={f.id}><button type="button" className="rm-foto" onClick={() => setGrande(f)}>{urls[f.ruta] ? <img src={urls[f.ruta]} alt={`Foto del ramo ${ramo.codigo}`} loading="lazy" /> : <span className="rm-foto-carga" />}</button></li>
          ))}
        </ul>
      )}
      {grande && <Visor url={urls[grande.ruta]} alt={`Foto del ramo ${ramo.codigo}`} onCerrar={() => setGrande(null)} pie={edita ? <button type="button" className="rm-enlace claro" onClick={() => quitar(grande)}>Quitar esta foto</button> : null} />}
    </section>
  );
}
const confirmarQuitar = () => window.confirm('¿Quitar esta foto de la receta? (El archivo se conserva en el respaldo.)');

function Libreta({ ramo }) {
  const [abierta, setAbierta] = useState(false);
  if (!ramo.pagina) return null;
  const src = `/ramos/libreta/p${String(ramo.pagina).padStart(2, '0')}.webp`;
  return (
    <section className="rm-bloque rm-libreta" aria-labelledby="rm-h-lib">
      <button type="button" className="rm-libreta-mini" onClick={() => setAbierta(true)} aria-label={`Abrir la página ${ramo.pagina} de la libreta`}>
        <img src={src} alt="" loading="lazy" />
      </button>
      <div>
        <h3 id="rm-h-lib">Página original de la libreta <span className="rm-etq">p. {ramo.pagina}</span></h3>
        <p className="rm-vacio-linea">Compárala con la letra de la libreta si algo no cuadra.{ramo.confianza !== 'alta' && ' Esta receta quedó marcada «por verificar».'}</p>
        <button type="button" className="btn-secondary rm-peq" onClick={() => setAbierta(true)}><i className="fa-solid fa-expand" /> Ver grande</button>
      </div>
      {abierta && <Visor url={src} alt={`Página ${ramo.pagina} de la libreta`} onCerrar={() => setAbierta(false)} zoom />}
    </section>
  );
}

function Historial({ ramo }) {
  const [abierto, setAbierto] = useState(false);
  const [filas, setFilas] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { setFilas(null); }, [ramo.id, ramo.actualizado]);
  useEffect(() => {
    if (!abierto || filas) return;
    historialReceta(ramo.id).then(setFilas).catch(e => { setError(e.message || 'No se pudo leer el historial.'); setFilas([]); });
  }, [abierto, filas, ramo.id]);
  const MOT = { crear: 'Se creó', corregir: 'Se corrigió', archivar: 'Se archivó', restaurar: 'Se volvió a mostrar' };
  return (
    <details className="rm-bloque rm-historial" onToggle={e => setAbierto(e.currentTarget.open)}>
      <summary><i className="fa-solid fa-clock-rotate-left" /> Historial de cambios <small>· cada guardado queda respaldado</small></summary>
      {!filas ? <p className="rm-vacio-linea">Cargando…</p> : error ? <p className="rm-error">{error}</p> : !filas.length ? <p className="rm-vacio-linea">Sin cambios desde que llegó de la libreta.</p> : (
        <ol className="rm-hist">
          {filas.map(h => { const k = conteo(h.datos || {}); return (
            <li key={h.id}><b>{MOT[h.motivo] || 'Cambio'}</b><span>{fFecha(h.creado_en)}</span><em>{k.rosas} + {k.verdes} = {k.total}</em></li>
          ); })}
        </ol>
      )}
    </details>
  );
}

export function Visor({ url, alt, onCerrar, zoom, pie }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  useEffect(() => {
    const k = e => e.key === 'Escape' && onCerrar();
    addEventListener('keydown', k); document.documentElement.classList.add('rm-bloqueo');
    return () => { removeEventListener('keydown', k); document.documentElement.classList.remove('rm-bloqueo'); };
  }, [onCerrar]);
  return (
    <div className="rm-visor" role="dialog" aria-modal="true" aria-label={alt} onClick={onCerrar}>
      <button type="button" className="rm-visor-x" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark" /></button>
      <div className={`rm-visor-img ${zoom ? 'zoom' : ''}`} onClick={e => e.stopPropagation()}>{url ? <img src={url} alt={alt} /> : <span className="rm-foto-carga" />}</div>
      {(zoom || pie) && <div className="rm-visor-pie" onClick={e => e.stopPropagation()}>{zoom && <span>Pellizca o desplázate para ver de cerca</span>}{pie}</div>}
    </div>
  );
}
