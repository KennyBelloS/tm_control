import { useEffect, useState } from 'react';
import { registroDeBorrados, recuperarDePapelera } from '../../lib/respaldoBDDatos';
import { avisar } from '../../lib/avisos';

/**
 * v1.56.3 · REGISTRO DE ELIMINACIONES: quién eliminó qué, cuándo y cuántas filas (de las dos bases).
 * Sale del registro de la base (botones con clave, borrados de Bonificaciones, claves equivocadas) y de la papelera
 * (cada fila borrada guarda quién la borró). Lo que está en la papelera se puede RECUPERAR con un botón.
 */
const ACCIONES = {
  historico: ['Eliminó la tabla Histórico', 'peligro'], actual: ['Eliminó la tabla Snapshot actual', 'peligro'], vaciar: ['Vació la base de datos', 'peligro'],
  depurar: ['Depuración semestral', 'peligro'], copia: ['Eliminó una copia de seguridad', 'peligro'], borrado: ['Borró filas', 'aviso'],
  eliminar: ['Eliminó en Bonificaciones', 'aviso'], temporada: ['Eliminó una temporada', 'peligro'], recuperar: ['Recuperó de la papelera', 'bien'],
  clave_errada: ['Clave equivocada', 'aviso'], permiso: ['Usó la clave para eliminar', 'aviso'], personas_otra_area: ['Eliminó personas de otras áreas', 'peligro']
};
const NOMBRES = { rendimiento_historico: 'Histórico (boncheo)', historico_bloques: 'Bloques del histórico', clasificacion_historico: 'Histórico de clasificación',
  clasificacion_hora: 'Clasificación por hora', rendimiento_actual: 'Snapshot actual', personas: 'Personas', devoluciones_dia: 'Devoluciones', asignaciones_diarias: 'Asignaciones' };
const hora = s => new Date(s).toLocaleString('es-CO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function RegistroBorrados() {
  const [filas, setFilas] = useState(null), [error, setError] = useState(''), [trabajando, setTrabajando] = useState(null);
  async function cargar() {
    setError('');
    try { setFilas(await registroDeBorrados(300)); } catch (e) { setError(e.message); setFilas([]); }
  }
  useEffect(() => { cargar(); }, []);
  async function recuperar(f) {
    if (!window.confirm(`¿Devolver a «${NOMBRES[f.tabla] || f.tabla}» las ${f.filas} filas borradas el ${hora(f.desde)}? No pisa nada de lo que ya existe.`)) return;
    setTrabajando(f.desde);
    try {
      const hasta = new Date(new Date(f.hasta).getTime() + 1000).toISOString();
      const n = await recuperarDePapelera(f.tabla, f.desde, hasta);
      avisar(`Se recuperaron ${n.toLocaleString('es-CO')} filas.`); await cargar();
    } catch (e) { avisar(e.message || 'No se pudo recuperar.', 'error'); } finally { setTrabajando(null); }
  }
  return (
    <section className="panel">
      <h2><i className="fa-solid fa-user-shield"></i> Registro de eliminaciones</h2>
      <p>Quién eliminó qué y cuándo, en las dos bases. Los botones de eliminar piden la <b>clave</b>; lo eliminado queda en la papelera y aquí mismo se puede <b>recuperar</b>.</p>
      {error && <div className="alert warn"><i className="fa-solid fa-triangle-exclamation"></i> {error}</div>}
      {filas === null ? <p className="muted">Cargando…</p> : filas.length === 0 && !error ? <p className="muted">Todavía no se ha eliminado nada.</p> : filas.length > 0 && (
        <div className="table-wrap">
          <table className="rb-tabla">
            <thead><tr><th>Cuándo</th><th>Quién</th><th>Qué</th><th>Dónde</th><th>Filas</th><th></th></tr></thead>
            <tbody>{filas.map((f, i) => {
              const [txt, tono] = ACCIONES[f.accion] || [f.accion, ''];
              return (
                <tr key={i}>
                  <td>{hora(f.en)}</td><td><b>{f.usuario_nombre}</b></td>
                  <td><span className={`rb-accion ${tono}`}>{txt}</span>{f.detalle?.copia ? <small> {f.detalle.copia}</small> : f.detalle?.que ? <small> {f.detalle.que}</small> : null}</td>
                  <td>{f.tabla ? (NOMBRES[f.tabla] || f.tabla) : '—'}</td>
                  <td>{f.filas != null ? Number(f.filas).toLocaleString('es-CO') : '—'}</td>
                  <td>{f.origen === 'papelera' && <button className="btn btn-secondary btn-sm" disabled={trabajando === f.desde} onClick={() => recuperar(f)}><i className="fa-solid fa-rotate-left"></i> Recuperar</button>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
