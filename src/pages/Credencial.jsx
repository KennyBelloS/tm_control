/* Credencial digital (pública): lo que se ve al ESCANEAR un QR. Sin sesión: el acceso lo da el token del enlace, que la base verifica (vigencia,
   revocación y qué datos están autorizados). Se compone como una credencial de identidad —cinta, retrato, nombre, cargo, equipo, rendimiento y sello
   de vigencia con cuenta regresiva real—; al vencer, la tarjeta se apaga sola. */
import { useEffect, useMemo, useState } from 'react';
import logo from '../assets/logo-icon.png';
import TicPublico from '../components/TicPublico';
import { leerCredencial, tokenDePagina, tokenValido } from '../lib/credencialQr';

const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const nombreBonito = n => String(n || '').toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
const fmt = d => new Date(d).toLocaleString('es-CO', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });
const nf = n => Math.round(Number(n) || 0).toLocaleString('es-CO');
function cuenta(ms) { if (ms <= 0) return '00:00:00'; const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); const p = x => String(x).padStart(2, '0'); return d ? `${d} d ${p(h)} h` : `${p(h)}:${p(m)}:${p(s % 60)}`; }

export default function Credencial() {
  const token = useMemo(() => tokenDePagina('tm_cred_pub'), []);
  const [estado, setEstado] = useState(tokenValido(token) ? 'cargando' : 'invalida'), [c, setC] = useState(null), [desfase, setDesfase] = useState(0), [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    document.title = 'Credencial · Torremolinos'; const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex,nofollow'; document.head.appendChild(meta);
    try { history.replaceState(null, '', '/credencial'); } catch { /* sin historial */ }                   // el token ya está en memoria: se quita de la barra de direcciones
    return () => meta.remove();
  }, []);
  useEffect(() => {
    if (!tokenValido(token)) return;
    leerCredencial(token).then(r => { if (!r) { setEstado('invalida'); return; } setC(r); setDesfase(new Date(r.ahora) - Date.now()); setEstado('ok'); }).catch(() => setEstado('sinred'));
  }, [token]);
  useEffect(() => { const t = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(t); }, []);
  const restante = c ? new Date(c.expira_en) - (ahora + desfase) : 0, total = c ? new Date(c.expira_en) - new Date(c.emitida_en) : 1;
  const vencida = estado === 'ok' && restante <= 0;
  const pct = c ? Math.max(0, Math.min(1, restante / total)) : 0;
  return (
    <main className="cr-pagina">
      <div className="cr-aire" aria-hidden="true" />
      {estado === 'cargando' && <div className="cr-msg" role="status"><img src={logo} alt="" /><p>Verificando credencial…</p></div>}
      {estado === 'invalida' && <div className="cr-msg" role="alert"><img src={logo} alt="" /><h1>Credencial no válida</h1><p>Este código no existe, ya venció o fue revocado. Pide uno nuevo a quien te lo compartió.</p></div>}
      {estado === 'sinred' && <div className="cr-msg" role="alert"><img src={logo} alt="" /><h1>Sin conexión</h1><p>No pudimos verificar la credencial. Revisa tu internet e inténtalo de nuevo.</p><button type="button" className="btn-primary" onClick={() => location.reload()}>Reintentar</button></div>}
      {estado === 'ok' && c && (
        <article className={`cr-tarjeta ${vencida ? 'vencida' : ''}`} aria-label={`Credencial de ${nombreBonito(c.nombre)}`}>
          <div className="cr-ranura" aria-hidden="true" />
          <header className="cr-cinta"><img src={logo} alt="" /><div><b>Torremolinos</b><span>Credencial digital</span></div><em className={c.activo ? 'on' : ''}>{c.activo ? 'Activo' : 'Inactivo'}</em></header>
          <section className="cr-retrato">
            <div className="cr-foto" aria-hidden="true"><span>{iniciales(c.nombre)}</span></div>
            <h1>{nombreBonito(c.nombre)}</h1>
            <div className="cr-ids"><span><small>Cargo</small>{c.cargo}</span><span><small>Código</small>{c.codigo || '—'}</span></div>
          </section>
          {!c.tic && (c.linea || c.formadora) && <section className="cr-equipo"><h2>Equipo</h2><dl>{c.linea && <div><dt>Línea</dt><dd>{c.linea}</dd></div>}{c.formadora && <div><dt>Formadora</dt><dd>{c.formadora}</dd></div>}</dl></section>}
          {!c.tic && c.rendimiento && <section className="cr-rend" aria-label="Rendimiento de los últimos 30 días">
            <h2>Últimos 30 días</h2>
            {c.rendimiento.dias > 0 ? <>
              <div className="cr-rend-n"><b>{nf(c.rendimiento.promedio_hora)}</b><span>tallos / hora</span>{c.rendimiento.meta_hora > 0 && <i className={c.rendimiento.promedio_hora >= c.rendimiento.meta_hora ? 'up' : 'down'}>{c.rendimiento.promedio_hora >= c.rendimiento.meta_hora ? '▲' : '▼'} meta {nf(c.rendimiento.meta_hora)}</i>}</div>
              {c.rendimiento.meta_hora > 0 && <div className="cr-barra"><i style={{ width: `${Math.min(100, c.rendimiento.promedio_hora / c.rendimiento.meta_hora * 100)}%` }} /></div>}
              <dl className="cr-mini"><div><dt>Días</dt><dd>{c.rendimiento.dias}</dd></div><div><dt>Tallos</dt><dd>{nf(c.rendimiento.tallos)}</dd></div><div><dt>Mejor día</dt><dd>{nf(c.rendimiento.mejor_dia)}</dd></div></dl>
            </> : <p className="cr-vacio">Sin registros en los últimos 30 días.</p>}
          </section>}
          {c.tic && <TicPublico d={c.tic} />}
          <footer className="cr-sello">
            <div className="cr-anillo" style={{ '--p': pct }} role="timer" aria-live="off" aria-label={vencida ? 'Credencial vencida' : `Vence en ${cuenta(restante)}`}><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" className="pista" /><circle cx="22" cy="22" r="19" className="arco" pathLength="100" strokeDasharray={`${pct * 100} 100`} /></svg><i className={`fa-solid ${vencida ? 'fa-lock' : 'fa-shield-halved'}`} /></div>
            <div className="cr-val"><b>{vencida ? 'Credencial vencida' : 'Credencial vigente'}</b><span>{vencida ? `Venció el ${fmt(c.expira_en)}` : `Vence en ${cuenta(restante)}`}</span><small>Emitida por {c.emitida_por || '—'} · {fmt(c.emitida_en)}</small></div>
          </footer>
          {vencida && <div className="cr-velo" role="alert"><b>Vencida</b><span>Pide una credencial nueva.</span></div>}
          <div className="cr-holo" aria-hidden="true" />
        </article>
      )}
      <p className="cr-pie">{estado === 'ok' ? `Verificada en línea · ${new Date(ahora + desfase).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })} · ` : ''}Falcon Farms Torremolinos</p>
    </main>
  );
}
