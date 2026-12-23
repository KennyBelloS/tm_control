import { lazy, Suspense } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import GuiaVideo from '../components/GuiaVideo';
import { BloqueCargando } from '../components/Estados';
import { useSesion } from '../lib/useSesion';
import { useTemporada } from '../lib/temporada';
import { puedeVer } from '../lib/roles';
import '../styles/formacion.css';

const RecetasRamos = lazy(() => import('./Ramos').then(m => ({ default: m.RecetasRamos })));
const EscuelaForm = lazy(() => import('../components/formacion/academia/EscuelaForm'));
const RutaForm = lazy(() => import('../components/formacion/RutaForm'));
const MaterialForm = lazy(() => import('../components/formacion/MaterialForm'));
const GuiaLectura = lazy(() => import('../components/formacion/academia/GuiaLectura'));

export const TABS_BASICA = [['ramos', 'Recetas de ramos', 'fa-seedling'], ['aprende', 'Dojos', 'fa-graduation-cap'], ['guia', 'Guía de lectura', 'fa-book-open'], ['ruta', 'Ruta de formación', 'fa-route'], ['material', 'Material', 'fa-image']];

/**
 * FORMACIÓN · APRENDIZAJE (fuera de temporada). Temas sencillos para aprender y repasar cuando no hay temporada de bonificaciones:
 * Recetas de ramos (la libreta de armado), Dojos (lecciones cortas con retos), Ruta de formación y Material.
 * Se apaga sola cuando se activa la temporada (entonces todo esto vive dentro de la Formación de temporada) y vuelve al cerrarla.
 */
export default function FormacionBasica() {
  const { sesion } = useSesion();
  const { temporada } = useTemporada();
  const [params, setParams] = useSearchParams();
  const tab = TABS_BASICA.some(t => t[0] === params.get('vista')) ? params.get('vista') : 'ramos';
  const irA = k => setParams(() => new URLSearchParams({ vista: k }), { replace: true });
  const ctx = { sesion, sinBitacora: true, recargar: () => {} };   // fuera de temporada no hay personas en formación: los Dojos quedan como práctica libre

  if (temporada) {
    if (puedeVer(sesion?.rol, 'formacion')) return <Navigate to={`/formacion?vista=${tab}`} replace />;
    return (
      <><PageHeader title="Formación" subtitle="En temporada" />
        <div className="page"><div className="fo-vacio-temporada"><i className="fa-solid fa-graduation-cap" /><b>Hay una temporada activa</b>
          <span>En temporada esto vive dentro de la Formación de temporada. Tu usuario no tiene ese módulo: pídele acceso al Administrador.</span></div></div></>
    );
  }
  return (
    <>
      <PageHeader title="Formación" subtitle="Aprendizaje · recetas, dojos y material">
        <GuiaVideo modulo="formacion" temporadaId="aprendizaje" auto={false} />
      </PageHeader>
      <div className="page fo-pagina">
        <nav className="fuente-toggle fo-tabs" role="tablist" aria-label="Formación">
          {TABS_BASICA.map(([k, t, i]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'activo' : ''} onClick={() => irA(k)}><i className={`fa-solid ${i}`}></i> {t}</button>)}
        </nav>
        <Suspense fallback={<BloqueCargando alto={360} etiqueta="Abriendo…" />}>
          {tab === 'ramos' && <RecetasRamos incrustado />}
          {tab === 'aprende' && <EscuelaForm lista={[]} ctx={ctx} />}
          {tab === 'guia' && <GuiaLectura />}
          {tab === 'ruta' && <RutaForm />}
          {tab === 'material' && <MaterialForm irA={irA} />}
        </Suspense>
        <p className="fo-pie">Esta Formación es la de todo el año. Cuando se activa la temporada se apaga y todo esto (con el seguimiento de las personas en formación) queda dentro de la Formación de temporada. <Link to="/ayuda">¿Cómo se usa?</Link></p>
      </div>
    </>
  );
}
