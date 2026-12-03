/* Puesto de consulta (pública): la persona escanea el QR general, escribe su nombre y ve su TIC. Sin sesión: el acceso lo da el token del enlace,
   que la base verifica (vigencia y revocación). La información se borra de la pantalla sola tras 2 minutos sin tocar nada. */
import { useEffect, useMemo, useRef, useState } from 'react';
import logo from '../assets/logo-icon.png';
import TicPublico from '../components/TicPublico';
import { buscarEnConsulta, tokenDePagina, tokenValido } from '../lib/credencialQr';

const nombreBonito = n => String(n || '').toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const fmt = d => new Date(d).toLocaleString('es-CO', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });

export default function Consulta() {
  const token = useMemo(() => tokenDePagina('tm_cons_pub'), []);
  const [estado, setEstado] = useState(tokenValido(token) ? 'cargando' : 'invalida'), [info, setInfo] = useState(null);
  const [nombre, setNombre] = useState(''), [codigo, setCodigo] = useState(''), [aviso, setAviso] = useState(''), [buscando, setBuscando] = useState(false);
  const [opciones, setOpciones] = useState(null), [res, setRes] = useState(null);
  const reloj = useRef(null);
  useEffect(() => {
    document.title = 'Consulta tu información · Torremolinos'; const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex,nofollow'; document.head.appendChild(meta);
    try { history.replaceState(null, '', '/consulta'); } catch { /* sin historial */ }
    return () => meta.remove();
  }, []);
  useEffect(() => {
    if (!tokenValido(token)) return;
    buscarEnConsulta(token).then(r => { if (!r || !r.valida) { setEstado('invalida'); return; } setInfo(r); setEstado('ok'); }).catch(() => setEstado('sinred'));
  }, [token]);
  const programarBorrado = () => { clearTimeout(reloj.current); reloj.current = setTimeout(() => { setRes(null); setNombre(''); setCodigo(''); setOpciones(null); }, 120000); };
  useEffect(() => () => clearTimeout(reloj.current), []);
  const consultar = async (persona = null) => {
    setAviso(''); setBuscando(true);
    try {
      const r = await buscarEnConsulta(token, { nombre: nombre.trim(), codigo: codigo.trim() || null, persona });
      if (!r) { setEstado('invalida'); }
      else if (r.limite) setAviso('Demasiados intentos seguidos. Espera un minuto y vuelve a intentar.');
      else if (r.error === 'nombre_corto') setAviso('Escribe tu nombre y al menos un apellido.');
      else if (r.requiere_codigo) setAviso('Escribe también tu código.');
      else if (r.sin_resultado) setAviso('No encontramos a nadie con ese nombre. Revisa cómo está escrito o pregunta a tu formadora.');
      else if (r.coincidencias) setOpciones(r.coincidencias);
      else if (r.tic) { setRes(r); setOpciones(null); programarBorrado(); }
    } catch { setAviso('No pudimos conectar. Revisa tu internet e inténtalo de nuevo.'); }
    setBuscando(false);
  };
  const volver = () => { setRes(null); setNombre(''); setCodigo(''); setOpciones(null); setAviso(''); clearTimeout(reloj.current); };
  return (
    <main className="cr-pagina" onPointerDown={() => res && programarBorrado()}>
      <div className="cr-aire" aria-hidden="true" />
      {estado === 'cargando' && <div className="cr-msg" role="status"><img src={logo} alt="" /><p>Verificando…</p></div>}
      {estado === 'invalida' && <div className="cr-msg" role="alert"><img src={logo} alt="" /><h1>Código no válido</h1><p>Este QR ya venció o fue retirado. Pide a tu formadora que te muestre uno vigente.</p></div>}
      {estado === 'sinred' && <div className="cr-msg" role="alert"><img src={logo} alt="" /><h1>Sin conexión</h1><p>Revisa tu internet e inténtalo de nuevo.</p><button type="button" className="btn-primary" onClick={() => location.reload()}>Reintentar</button></div>}
      {estado === 'ok' && !res && (
        <form className="cn-tarjeta" onSubmit={e => { e.preventDefault(); consultar(); }}>
          <img className="cn-logo" src={logo} alt="" />
          <h1>Consulta tu información</h1>
          <p>Escribe tu nombre y apellido como aparece en la finca y verás tu tablero: rendimiento, devoluciones, presentismo y tu equipo.</p>
          <label>Nombre y apellido<input type="text" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={60} autoComplete="off" autoCapitalize="words" placeholder="Ej.: Alba González" required /></label>
          {info?.exige_codigo && <label>Tu código<input type="text" inputMode="numeric" value={codigo} onChange={e => setCodigo(e.target.value)} maxLength={12} autoComplete="off" placeholder="Ej.: 23" required /></label>}
          {aviso && <div className="cn-aviso" role="alert">{aviso}</div>}
          {opciones && <div className="cn-opciones" role="group" aria-label="¿Eres tú?"><b>¿Cuál eres tú?</b>{opciones.map(o => <button type="button" key={o.id} onClick={() => consultar(o.id)}>{nombreBonito(o.nombre)}</button>)}{!info?.exige_codigo && <small>Si ninguna es tuya, agrega tu segundo apellido arriba.</small>}</div>}
          <button type="submit" className="btn-primary cn-ver" disabled={buscando || nombre.trim().length < 4}>{buscando ? 'Buscando…' : 'Ver mi información'}</button>
          <small className="cn-pie">QR vigente hasta el {fmt(info?.expira_en)}.</small>
        </form>
      )}
      {estado === 'ok' && res && (
        <article className="cr-tarjeta" aria-label={`Información de ${nombreBonito(res.nombre)}`}>
          <div className="cr-ranura" aria-hidden="true" />
          <header className="cr-cinta"><img src={logo} alt="" /><div><b>Torremolinos</b><span>Mi tablero</span></div></header>
          <section className="cr-retrato">
            <div className="cr-foto" aria-hidden="true"><span>{iniciales(res.nombre)}</span></div>
            <h1>{nombreBonito(res.nombre)}</h1>
            <div className="cr-ids"><span><small>Código</small>{res.codigo || '—'}</span></div>
          </section>
          <TicPublico d={res.tic} />
          <footer className="cr-sello"><div className="cr-val"><b>Datos al corte de la emisión</b><span>{fmt(res.emitida_en)}</span><small>Por tu privacidad, esta pantalla se borra sola a los 2 minutos.</small></div></footer>
          <button type="button" className="btn-secondary cn-otra" onClick={volver}>Cerrar y consultar otra persona</button>
          <div className="cr-holo" aria-hidden="true" />
        </article>
      )}
      <p className="cr-pie">Falcon Farms Torremolinos</p>
    </main>
  );
}
