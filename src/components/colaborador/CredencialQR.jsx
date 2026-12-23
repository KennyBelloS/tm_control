/* Generador de credenciales QR (TIC). Elegir personas → caducidad → qué datos se muestran → generar. Cada persona recibe su propia credencial
   (QR + enlace), con cuenta regresiva real; se pueden copiar, descargar/imprimir y revocar. Abajo, las credenciales que has emitido, con su estado. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { buscarPersonas } from '../../lib/buscarColaborador';
import { DURACIONES, crearCredenciales, crearConsulta, listarConsultas, revocarConsulta, estadoDe, listarCredenciales, revocarCredencial, recordarCredencial, credencialDeSesion, olvidarCredencial, enlaceSoloLocal } from '../../lib/credencialQr';
import { avisar } from '../../lib/avisos';
import { cargarTableroColaborador, contextoTIC } from '../../lib/colaborador';
import { PESOS_DEFECTO, TIPOS_PERIODO } from '../../lib/colaboradorCalculos';
import { instantaneaTIC } from '../../lib/credencialSnapshot';
import { fechaLocalISO } from '../../lib/efectos';
import { puedeVer } from '../../lib/roles';
import { useSesion } from '../../lib/useSesion';
import { useAtrasCierra } from '../../lib/atrasCierra';

const restante = ms => { if (ms <= 0) return 'vencida'; const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min ${String(s % 60).padStart(2, '0')} s`; };
const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const fecha = d => new Date(d).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

function QrSvg({ texto, tam = 168 }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { let vivo = true; import('qrcode').then(Q => Q.toString(texto, { type: 'svg', margin: 0, errorCorrectionLevel: 'Q', color: { dark: '#0F3D22', light: '#00000000' } })).then(s => { if (vivo) setSvg(s); }).catch(() => {}); return () => { vivo = false; }; }, [texto]);
  return <div className="qr-img" style={{ width: tam, height: tam }} role="img" aria-label="Código QR de la credencial" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Tarjeta({ c, ahora, onRevocar, revocada }) {
  const ms = new Date(c.expira_en) - ahora, vencida = ms <= 0 || revocada;
  const copiar = async () => { try { await navigator.clipboard.writeText(c.url); avisar('Enlace copiado', 'ok'); } catch { avisar('No se pudo copiar: selecciónalo manualmente.', 'warn'); } };
  const descargar = async () => {
    const Q = await import('qrcode'), url = await Q.toDataURL(c.url, { errorCorrectionLevel: 'Q', margin: 3, width: 720, color: { dark: '#0F3D22', light: '#FFFFFF' } });
    const a = document.createElement('a'); a.href = url; a.download = `credencial-${c.persona.nombre.split(' ')[0].toLowerCase()}.png`; a.click();
  };
  return (
    <article className={`qr-card ${vencida ? 'vencida' : ''}`}>
      <div className="qr-card-cab"><span className="qr-avatar">{iniciales(c.persona.nombre)}</span><div><b>{c.persona.nombre}</b><small>{c.persona.codigo ? `Código ${c.persona.codigo}` : 'Colaborador'}</small></div></div>
      <div className="qr-marco"><QrSvg texto={c.url} />{vencida && <div className="qr-velo"><b>{revocada ? 'Revocada' : 'Vencida'}</b></div>}</div>
      <p className={`qr-reloj ${ms < 600000 && !vencida ? 'pronto' : ''}`}><i className="fa-solid fa-hourglass-half"></i> {revocada ? 'Revocada' : restante(ms)}{!vencida && <small> · vence {fecha(c.expira_en)}</small>}</p>
      <div className="qr-acciones">
        <button type="button" className="btn-secondary" onClick={copiar} disabled={vencida}><i className="fa-solid fa-link"></i> Copiar enlace</button>
        <button type="button" className="btn-secondary" onClick={descargar} disabled={vencida}><i className="fa-solid fa-download"></i> Descargar QR</button>
        <a className="btn-secondary" href={c.url} target="_blank" rel="noopener noreferrer" aria-disabled={vencida} onClick={e => { if (vencida) e.preventDefault(); }}><i className="fa-solid fa-arrow-up-right-from-square"></i> Probar</a>
        <button type="button" className="btn-secondary qr-revocar" onClick={() => onRevocar(c.id)} disabled={vencida}><i className="fa-solid fa-ban"></i> Revocar</button>
      </div>
      {enlaceSoloLocal() && <p className="qr-local" role="alert"><i className="fa-solid fa-triangle-exclamation"></i> Este QR apunta a tu computador (<b>{location.host}</b>): <b>en un celular no abre</b>. Genéralo desde la app publicada (tu dirección de Vercel) o pon <code>VITE_URL_PUBLICA</code> en tu .env.</p>}
    </article>
  );
}

function PuestoConsulta({ personas, tablero, sinActivar, onSinActivar }) {
  const { sesion } = useSesion();
  const [dur, setDur] = useState('d1'), [exige, setExige] = useState(false), [prog, setProg] = useState(null), [hecho, setHecho] = useState(null), [error, setError] = useState(''), [lista, setLista] = useState(null), [ahora, setAhora] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(t); }, []);
  const cargar = () => listarConsultas().then(setLista).catch(e => { setLista({ error: e.message }); if (e.message === 'SIN_ACTIVAR') onSinActivar(); });
  useEffect(() => { cargar(); }, []);
  const generar = async () => {
    setError(''); setHecho(null);
    try {
      const tipo = tablero?.periodo?.tipo || 'mes', ref = tablero?.ref || fechaLocalISO(), activos = personas.filter(p => p.activo !== false);
      setProg({ n: 0, total: activos.length });
      const comp = await contextoTIC({ ref, tipo }), listos = []; let i = 0, hechos = 0;
      // un tablero por persona, sin repetir lo común (configuración, ranking, devoluciones): se arman 4 a la vez
      await Promise.all(Array.from({ length: 4 }, async () => { while (i < activos.length) { const p = activos[i++]; try { const t = await cargarTableroColaborador({ persona: p, ref, tipo, pesos: PESOS_DEFECTO, compartido: comp }); listos.push({ persona: p, datos: instantaneaTIC(t) }); } catch { /* esa persona se omite */ } setProg({ n: ++hechos, total: activos.length }); } }));
      if (!listos.length) throw new Error('No se pudo armar el tablero de nadie. Inténtalo de nuevo.');
      try {                                                    // Empaque: si hay datos del período, cada persona los lleva en su foto (rendimiento y calidad de empaque)
        if (puedeVer(sesion?.rol, 'empaque') && listos[0]?.datos?.periodo) {
          const { desde, hasta } = listos[0].datos.periodo, { cargarRango, resumenRango, fotoEmpaque } = await import('../../lib/empaque/rango'), { getConfig } = await import('../../lib/db');
          const R = await cargarRango(desde, hasta), res = resumenRango(R, activos, await getConfig().catch(() => null));
          for (const x of listos) { const f = fotoEmpaque(res.get(Number(x.persona.id)), desde, hasta, R.metas); if (f) x.datos = { ...x.datos, empaque: f }; }
        }
      } catch { /* sin datos de Empaque todavía: la foto sale igual, sin ese bloque */ }
      const r = await crearConsulta({ minutos: DURACIONES.find(d => d.id === dur).minutos, exigeCodigo: exige, periodo: { tipo, ref }, personas: listos });
      setHecho({ ...r, personas: listos.length }); cargar(); avisar('Puesto de consulta listo', 'ok');
    } catch (e) { if (e.message === 'SIN_ACTIVAR') { onSinActivar(); setError('Falta activar el puesto de consulta en la base de datos: ejecuta el SQL «Puesto de consulta (QR general)».'); } else setError(e.message); }
    setProg(null);
  };
  const revocar = async id => { try { if (await revocarConsulta(id)) { avisar('Puesto retirado: el QR ya no abre.', 'ok'); setHecho(h => (h?.id === id ? null : h)); cargar(); } } catch (e) { setError(e.message); } };
  const descargar = async () => { const Q = await import('qrcode'), url = await Q.toDataURL(hecho.url, { errorCorrectionLevel: 'Q', margin: 3, width: 900, color: { dark: '#0F3D22', light: '#FFFFFF' } }); const a = document.createElement('a'); a.href = url; a.download = 'qr-consulta-tic.png'; a.click(); };
  const copiar = async () => { try { await navigator.clipboard.writeText(hecho.url); avisar('Enlace copiado', 'ok'); } catch { avisar('No se pudo copiar.', 'warn'); } };
  return (
    <>
      <section className="qr-paso"><h3><i className="fa-solid fa-users"></i> QR general: cada quien escribe su nombre</h3>
        <p className="qr-nota">Pégalo en la finca. Quien lo escanea escribe su nombre y ve su propio TIC completo: índice, rendimiento, devoluciones, presentismo y equipo. Se arma una vez para todas las personas activas.</p></section>
      <section className="qr-paso"><h3 id="qr-pc2"><i>1</i> ¿Cuánto dura?</h3>
        <div className="qr-dur" role="radiogroup" aria-label="Caducidad">{DURACIONES.map(d => <button key={d.id} type="button" role="radio" aria-checked={dur === d.id} className={dur === d.id ? 'on' : ''} onClick={() => setDur(d.id)}>{d.etiqueta}</button>)}</div></section>
      <section className="qr-paso"><h3><i>2</i> ¿Cómo se identifican?</h3>
        <label className="qr-opt"><input type="checkbox" checked={exige} onChange={() => setExige(x => !x)} /><span><b>Pedir también el código</b><small>Más privado: nadie ve los datos de otra persona solo con saber su nombre. Si no, basta nombre y apellido.</small></span></label></section>
      {error && <div className="alert err"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}
      <button type="button" className="btn-primary qr-generar" disabled={!!prog || sinActivar || !personas.length} onClick={generar}>{prog ? `Armando tableros… ${prog.n} de ${prog.total}` : <><i className="fa-solid fa-qrcode"></i> Generar QR de consulta</>}</button>
      {prog && <div className="qr-prog" role="progressbar" aria-valuenow={prog.n} aria-valuemax={prog.total}><i style={{ width: `${prog.total ? prog.n / prog.total * 100 : 0}%` }} /></div>}
      {hecho && <section className="qr-hechas" aria-live="polite"><h3>Listo para pegar</h3>
        <article className="qr-card qr-card-grande"><div className="qr-card-cab"><span className="qr-avatar"><i className="fa-solid fa-id-card-clip"></i></span><div><b>Consulta tu información (TIC)</b><small>{hecho.personas} personas · vence {fecha(hecho.expira_en)}</small></div></div>
          <div className="qr-marco"><QrSvg texto={hecho.url} tam={240} /></div>{enlaceSoloLocal() && <p className="qr-local" role="alert"><i className="fa-solid fa-triangle-exclamation"></i> Este QR apunta a tu computador (<b>{location.host}</b>): <b>en un celular no abre</b>. Genéralo desde la app publicada (tu dirección de Vercel) o pon <code>VITE_URL_PUBLICA</code> en tu .env.</p>}
          <p className="qr-reloj"><i className="fa-solid fa-hourglass-half"></i> {restante(new Date(hecho.expira_en) - ahora)}</p>
          <div className="qr-acciones"><button type="button" className="btn-secondary" onClick={copiar}><i className="fa-solid fa-link"></i> Copiar enlace</button><button type="button" className="btn-secondary" onClick={descargar}><i className="fa-solid fa-download"></i> Descargar QR</button><button type="button" className="btn-secondary" onClick={() => window.print()}><i className="fa-solid fa-file-lines"></i> Imprimir</button><button type="button" className="btn-secondary qr-revocar" onClick={() => revocar(hecho.id)}><i className="fa-solid fa-ban"></i> Retirar</button></div></article>
        <p className="qr-nota"><i className="fa-solid fa-circle-info"></i> Los datos son los del momento de generarlo. Para refrescarlos, genera uno nuevo y retira el anterior.</p></section>}
      <section className="qr-lista"><h3>Puestos emitidos</h3>
        {!lista ? <small>Cargando…</small> : lista.error ? (lista.error === 'SIN_ACTIVAR' ? <div className="alert err"><i className="fa-solid fa-database"></i> Falta activar el puesto de consulta en la base de datos. Quien administra debe ejecutar una vez el SQL «Puesto de consulta (QR general)».</div> : <small>{lista.error}</small>) : lista.length === 0 ? <small>Aún no has emitido ninguno.</small> :
          <ul>{lista.map(c => { const e = estadoDe(c); return <li key={c.id}><div><b>{c.exige_codigo ? 'Con código' : 'Solo nombre'}</b><small>{fecha(c.creado_en)} · {c.vistas} {c.vistas === 1 ? 'consulta' : 'consultas'}{e === 'activa' ? ` · vence ${fecha(c.expira_en)}` : ''}</small></div><span className={`qr-estado ${e}`}>{e}</span>{e === 'activa' && <button type="button" className="qr-rev-mini" onClick={() => revocar(c.id)}>Retirar</button>}</li>; })}</ul>}
      </section>
    </>
  );
}

export default function CredencialQR({ personas, inicial, tablero, modoInicial = 'persona', onCerrar }) {
  useAtrasCierra(true, onCerrar);   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const [texto, setTexto] = useState(''), [sel, setSel] = useState(() => (inicial ? [inicial] : [])), [dur, setDur] = useState('h8');
  const alc = ['rendimiento', 'equipo'], [modo, setModo] = useState(modoInicial), [sinAct, setSinAct] = useState(false), auto = useRef(false);
  const [hechas, setHechas] = useState([]), [revocadas, setRevocadas] = useState([]), [trabajando, setTrabajando] = useState(false), [error, setError] = useState(''), [lista, setLista] = useState(null), [ahora, setAhora] = useState(Date.now());
  const panel = useRef(null);
  useEffect(() => { const t = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { panel.current?.focus(); const k = e => { if (e.key === 'Escape') onCerrar(); }; document.addEventListener('keydown', k); const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.removeEventListener('keydown', k); document.body.style.overflow = o; }; }, [onCerrar]);
  const cargarLista = () => listarCredenciales().then(setLista).catch(e => setLista({ error: e.message }));
  useEffect(() => { cargarLista(); }, []);
  const resultados = useMemo(() => (texto.trim() ? buscarPersonas(personas, texto.trim(), 7) : []), [personas, texto]);
  const alternar = p => setSel(s => (s.some(x => x.id === p.id) ? s.filter(x => x.id !== p.id) : s.length >= 12 ? s : [...s, p]));
  const generar = async () => {
    setTrabajando(true); setError('');
    try {
      // Todo lo del TIC: se toma el tablero que ya está cargado (sin repetirlo); solo a las demás personas se les arma el suyo, una vez.
      const tipo = tablero?.periodo?.tipo || 'mes', ref = tablero?.ref || fechaLocalISO();
      const datosDe = async p => instantaneaTIC(tablero && tablero.persona?.id === p.id ? tablero : await cargarTableroColaborador({ persona: p, ref, tipo, pesos: PESOS_DEFECTO }));
      const r = await crearCredenciales({ personas: sel, minutos: DURACIONES.find(d => d.id === dur).minutos, alcance: alc, datosDe }); r.forEach(recordarCredencial); setHechas(h => [...r, ...h]); setSel([]); cargarLista(); avisar(`${r.length === 1 ? 'Credencial creada' : r.length + ' credenciales creadas'}`, 'ok'); }
    catch (e) { setError(e.message); }
    setTrabajando(false);
  };
  // Persona ya elegida en el TIC: si en esta pestaña ya tiene su QR vigente se muestra el mismo; si no, se genera de una (8 h) con el tablero ya cargado.
  useEffect(() => {
    if (!inicial || auto.current || lista === null) return; auto.current = true;
    const previa = credencialDeSesion(inicial.id);
    if (previa) { setHechas([{ persona: previa.persona, token: previa.token, url: previa.url, expira_en: previa.expira_en, id: previa.id }]); setSel([]); return; }
    if (lista?.error || !tablero) return;
    generar();
  }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps
  const revocar = async id => { try { if (await revocarCredencial(id)) { hechas.filter(h => h.id === id).forEach(h => olvidarCredencial(h.persona.id)); setRevocadas(r => [...r, id]); cargarLista(); avisar('Credencial revocada: el enlace ya no abre.', 'ok'); } else avisar('No se pudo revocar (¿ya estaba revocada o no es tuya?).', 'warn'); } catch (e) { setError(e.message); } };
  const sinActivar = lista?.error === 'SIN_ACTIVAR';
  const vigentes = Array.isArray(lista) ? sel.filter(p => lista.some(c => c.persona_id === p.id && estadoDe(c) === 'activa' && !revocadas.includes(c.id))).map(p => p.id) : [];
  const nombreDe = id => personas.find(p => p.id === id)?.nombre || `Persona ${id}`;
  return (
    <div className="qr-fondo" onMouseDown={e => { if (e.target === e.currentTarget) onCerrar(); }}>
      <div className="qr-panel" role="dialog" aria-modal="true" aria-labelledby="qr-t" tabIndex={-1} ref={panel}>
        <header className="qr-cab"><div><span className="qr-ey">TIC · credencial digital</span><h2 id="qr-t">Emitir credencial con QR</h2></div><button type="button" className="qr-x" onClick={onCerrar} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button></header>
        <div className="qr-cuerpo">
          <div className="qr-modos" role="tablist" aria-label="Tipo de QR"><button type="button" role="tab" aria-selected={modo === 'persona'} className={modo === 'persona' ? 'on' : ''} onClick={() => setModo('persona')}><i className="fa-solid fa-user"></i> QR de una persona</button><button type="button" role="tab" aria-selected={modo === 'puesto'} className={modo === 'puesto' ? 'on' : ''} onClick={() => setModo('puesto')}><i className="fa-solid fa-users"></i> QR general (por nombre)</button></div>
          {modo === 'puesto' ? <PuestoConsulta personas={personas} tablero={tablero} sinActivar={sinAct || sinActivar} onSinActivar={() => setSinAct(true)} /> : <>
          {hechas.length > 0 && <section className="qr-hechas" aria-live="polite"><h3>Listas para escanear</h3><div className="qr-grid">{hechas.map(c => <Tarjeta key={c.id} c={c} ahora={ahora} revocada={revocadas.includes(c.id)} onRevocar={revocar} />)}</div><p className="qr-nota"><i className="fa-solid fa-circle-info"></i> El QR solo se puede ver aquí, ahora: por seguridad el sistema no guarda el enlace, solo su huella.</p></section>}
          <details className="qr-otra" open={hechas.length === 0}><summary>{hechas.length ? 'Generar otra, cambiar la duración o elegir a otra persona' : 'Opciones'}</summary>
          <section className="qr-paso" aria-labelledby="qr-p1"><h3 id="qr-p1"><i>1</i> ¿De quién?</h3>
            <div className="search"><i className="fa-solid fa-magnifying-glass"></i><input type="text" value={texto} maxLength={60} placeholder="Código o nombre…" onChange={e => setTexto(e.target.value)} aria-label="Buscar personas" /></div>
            {resultados.length > 0 && <ul className="qr-res">{resultados.map(p => <li key={p.id}><button type="button" onClick={() => { alternar(p); setTexto(''); }}><b>{p.nombre}</b><small>{p.codigo ? `Código ${p.codigo}` : ''}</small></button></li>)}</ul>}
            {inicial && sel.some(p => p.id === inicial.id) && <p className="qr-nota qr-ya"><i className="fa-solid fa-circle-check"></i> Ya tomamos a {inicial.nombre} del tablero: no hay que buscarla otra vez.</p>}
            <div className="qr-chips">{sel.length ? sel.map(p => <span key={p.id} className="qr-chip">{p.nombre}<button type="button" onClick={() => alternar(p)} aria-label={`Quitar a ${p.nombre}`}><i className="fa-solid fa-xmark"></i></button></span>) : <small>Elige una o varias personas (hasta 12).</small>}</div>
          </section>
          <section className="qr-paso" aria-labelledby="qr-p2"><h3 id="qr-p2"><i>2</i> ¿Cuánto dura?</h3>
            <div className="qr-dur" role="radiogroup" aria-label="Caducidad">{DURACIONES.map(d => <button key={d.id} type="button" role="radio" aria-checked={dur === d.id} className={dur === d.id ? 'on' : ''} onClick={() => setDur(d.id)}>{d.etiqueta}</button>)}</div>
            <p className="qr-nota"><i className="fa-solid fa-shield-halved"></i> Al vencer o revocarse, el enlace deja de abrir: lo comprueba la base de datos, no la pantalla.</p>
          </section>
          <section className="qr-paso" aria-labelledby="qr-p3"><h3 id="qr-p3"><i>3</i> ¿Qué se muestra?</h3>
            <div className="qr-todo"><b><i className="fa-solid fa-id-card-clip"></i> Todo lo del TIC</b><p>Quien escanee ve el tablero completo de la persona{tablero ? <> (período: {TIPOS_PERIODO[tablero.periodo.tipo] || 'Mes'}, hasta el {tablero.periodo.hasta.split('-').reverse().join('/')})</> : ''}:</p>
              <ul><li>Índice integral</li><li>Rendimiento y meta</li><li>Devoluciones y causas</li><li>Presentismo</li><li>Equipo y puesto</li><li>Lectura automática</li></ul>
              <small>Es una foto del momento de emitirla: no cambia aunque el tablero cambie después.</small></div>
          </section>
          {vigentes.length > 0 && <div className="alert warn qr-vigente"><i className="fa-solid fa-triangle-exclamation"></i> {vigentes.map(nombreDe).join(', ')} ya tiene una credencial vigente. Si generas otra, la anterior sigue abierta; revócala abajo si ya no la necesitas.</div>}
          {error && <div className="alert err"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}
          <button type="button" className="btn-primary qr-generar" disabled={!sel.length || trabajando || sinActivar} onClick={generar}>{trabajando ? 'Generando…' : <><i className="fa-solid fa-qrcode"></i> Generar {sel.length > 1 ? `${sel.length} credenciales` : 'credencial'}</>}</button>
          </details>
          <section className="qr-lista"><h3>Credenciales emitidas</h3>
            {!lista ? <small>Cargando…</small> : sinActivar ? <div className="alert err"><i className="fa-solid fa-database"></i> Falta activar las credenciales en la base de datos. Quien administra el sistema debe ejecutar una sola vez el SQL «Credencial QR (TIC)». Mientras tanto no se pueden emitir.</div> : lista.error ? <small>{lista.error}</small> : lista.length === 0 ? <small>Aún no has emitido ninguna.</small> :
              <ul>{lista.map(c => { const e = revocadas.includes(c.id) ? 'revocada' : estadoDe(c); return <li key={c.id}><div><b>{nombreDe(c.persona_id)}</b><small>{fecha(c.creado_en)} · {c.vistas} {c.vistas === 1 ? 'lectura' : 'lecturas'}{e === 'activa' ? ` · vence ${fecha(c.expira_en)}` : ''}</small></div><span className={`qr-estado ${e}`}>{e}</span>{e === 'activa' && <button type="button" className="qr-rev-mini" onClick={() => revocar(c.id)}>Revocar</button>}</li>; })}</ul>}
          </section>
          </>}
        </div>
      </div>
    </div>
  );
}
