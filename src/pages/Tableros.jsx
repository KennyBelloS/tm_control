import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSesion } from '../lib/useSesion';
import { puedeVer } from '../lib/roles';
const TableroFormadores = lazy(() => import('../components/tableros/TableroFormadores'));   // v1.70.0 · tablero de formadores (solo se descarga al abrirlo)
import PageHeader from '../components/PageHeader';
import NotaClave from '../components/NotaClave';
const URL_TABLEROS = 'https://wondrous-mooncake-2cb81e.netlify.app';
const TIEMPO_SOSPECHA_MS = 8000;
function BarraNavegador({
  onCerrar,
  onRecargar
}) {
  return <div className="app-embed-barra">
      <span className="app-embed-punto app-embed-punto-r" onClick={onCerrar} style={onCerrar ? {
      cursor: 'pointer'
    } : undefined}></span>
      <span className="app-embed-punto app-embed-punto-a"></span>
      <span className="app-embed-punto app-embed-punto-v"></span>
      <span className="app-embed-url"><i className="fa-solid fa-lock"></i> wondrous-mooncake-2cb81e.netlify.app</span>
      <button className="app-embed-recargar" onClick={onRecargar} title="Recargar la vista previa">
        <i className="fa-solid fa-rotate-right"></i>
      </button>
      <span className="app-embed-live"><span className="app-embed-live-dot"></span>EN VIVO</span>
      {onCerrar && <button className="app-embed-salir" onClick={onCerrar} title="Salir de pantalla completa (Esc)">
          <i className="fa-solid fa-compress"></i> Salir
        </button>}
    </div>;
}
export default function Tableros() {
  // v1.70.0 · dos pestañas: el tablero integrado de siempre y el de formadores (lo ven los roles de Formación)
  const { sesion } = useSesion();
  const [params, setParams] = useSearchParams();
  const verFormadores = puedeVer(sesion?.rol, 'formacion');
  const vista = verFormadores && params.get('vista') === 'formadores' ? 'formadores' : 'integrado';
  const irVista = v => setParams(v === 'integrado' ? {} : { vista: v }, { replace: true });
  const [cargando, setCargando] = useState(true);
  const [sospecha, setSospecha] = useState(false);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);
  const [claveRecarga, setClaveRecarga] = useState(0);
  const timeoutRef = useRef(null);
  useEffect(() => {
    setCargando(true);
    setSospecha(false);
    timeoutRef.current = setTimeout(() => setSospecha(true), TIEMPO_SOSPECHA_MS);
    return () => clearTimeout(timeoutRef.current);
  }, [claveRecarga]);
  useEffect(() => {
    function onEsc(e) {
      if (e.key === 'Escape') setPantallaCompleta(false);
    }
    if (pantallaCompleta) {
      document.addEventListener('keydown', onEsc);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', onEsc);
      document.body.style.overflow = '';
    };
  }, [pantallaCompleta]);
  function alCargar() {
    setCargando(false);
  }
  function recargar() {
    setClaveRecarga(k => k + 1);
  }
  const contenidoEmbed = <div className="app-embed-body">
      {cargando && !sospecha && <div className="app-embed-loading">
          <div className="app-embed-spinner"></div>
          <span>Cargando Tableros…</span>
        </div>}
      <iframe key={claveRecarga} src={URL_TABLEROS} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals" referrerPolicy="no-referrer" loading="lazy" title="Tableros" className="app-embed-iframe" onLoad={alCargar} />
    </div>;
  return <>
      <PageHeader title="Tableros" subtitle="Tableros conectados de toda la operación, integrados dentro de Torremolinos Control." />
      <div className="page">
        {verFormadores && <div className="fuente-toggle tb-tabs" role="tablist" aria-label="Tableros" style={{ marginBottom: 14 }}>
          <button role="tab" aria-selected={vista === 'integrado'} className={vista === 'integrado' ? 'activo' : ''} onClick={() => irVista('integrado')}><i className="fa-solid fa-table-cells"></i> Tablero integrado</button>
          <button role="tab" aria-selected={vista === 'formadores'} className={vista === 'formadores' ? 'activo' : ''} onClick={() => irVista('formadores')}><i className="fa-solid fa-chalkboard-user"></i> Formadores</button>
        </div>}
        {vista === 'formadores' ? <Suspense fallback={<div className="tf-cargando"><p>Abriendo el tablero de formadores…</p></div>}><TableroFormadores /></Suspense> : <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Tablero Integrado</h2>
              <p>Herramienta conectada — disponible para todos los roles, sin salir de Torremolinos Control.</p>
            </div>
            <div style={{
            display: 'flex',
            gap: 10
          }}>
              <button className="btn-secondary" onClick={() => setPantallaCompleta(true)}>
                <i className="fa-solid fa-expand"></i> Pantalla completa
              </button>
              <a className="btn-primary" href={URL_TABLEROS} target="_blank" rel="noopener noreferrer">
                <i className="fa-solid fa-arrow-up-right-from-square"></i> Abrir en pestaña nueva
              </a>
            </div>
          </div>

          <NotaClave clave="tableros_clave" roles={['administrador', 'ingeniero', 'supervisor', 'formador']} titulo="Contraseña del tablero" quienes="Administrador, Ingeniero, Supervisor y Formador" />

          {sospecha && <div className="alert warn">
              <i className="fa-solid fa-triangle-exclamation"></i>
              Si la ves pegada en el logo de carga: algunos navegadores (Firefox con protección contra rastreo, o bloqueadores de anuncios) bloquean el almacenamiento de esta app cuando está embebida dentro de otra página, y por eso no termina de iniciar aquí — aunque funcione perfecto al abrirla directo.
              <button className="btn-secondary" style={{
            marginLeft: 'auto',
            flexShrink: 0
          }} onClick={recargar}>
                <i className="fa-solid fa-rotate-right"></i> Reintentar
              </button>
            </div>}

          <div className={pantallaCompleta ? 'app-embed-overlay' : 'app-embed-glow-wrap'}>
            <div className={`app-embed-frame ${pantallaCompleta ? 'app-embed-frame-overlay' : ''}`}>
              <BarraNavegador onCerrar={pantallaCompleta ? () => setPantallaCompleta(false) : undefined} onRecargar={recargar} />
              {contenidoEmbed}
            </div>
          </div>

          <div className="alert-inline">
            <i className="fa-solid fa-circle-info"></i>
            Esta vista muestra la app real en vivo (no es una copia) — cualquier cambio que hagas ahí se guarda en esa app, no en Torremolinos Control. Si no carga bien aquí por restricciones del navegador, usa "Abrir en pestaña nueva" — ahí siempre funciona sin restricciones.
          </div>
        </section>}
      </div>
    </>;
}
