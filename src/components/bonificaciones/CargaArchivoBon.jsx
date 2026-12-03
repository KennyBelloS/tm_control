import { useRef, useState } from 'react';
import { validarArchivoExcel } from '../../lib/seguridad';
import { iniciarTarea } from '../../lib/actualizacionApp';
import { guardarDiaPersona, limpiarColumnas } from '../../lib/bonificaciones/datos';
import { clave } from '../../lib/bonificaciones/calculo';
import { avisar } from '../../lib/avisos';
import { fFecha, fmtN } from './util';

export const TIPOS_CARGA = {
  ausencias: { titulo: 'Ausencias', icono: 'fa-user-slash', columnas: ['asistencia'], ayuda: 'FECHA, CODIGO o NOMBRE, REPORTE (AUS, INC, LIC, PERMISO, NO, RETIRO)', lector: 'leerAusencias' },
  marcacion: { titulo: 'Marcación de horas', icono: 'fa-user-clock', columnas: ['marcacion', 'horas'], ayuda: 'date/FECHA, ced/DOCUMENTO o trab/NOMBRE y, si hay, hours/HORAS', lector: 'leerMarcacion' },
  calidad: { titulo: 'Calidad', icono: 'fa-clipboard-check', columnas: ['calidad'], ayuda: 'FECHA, CODIGO o NOMBRE y % de calidad', lector: 'leerCalidad' },
  extras: { titulo: 'Horas extras', icono: 'fa-stopwatch', columnas: ['horas'], ayuda: 'Marcación (date, ced, trab, hours) o reporte de incidencias (Nº de documento, Nombre de incidencia, Fecha inicio, Unidades)', lector: 'leerExtras' }
};

/** Sube un archivo de ausencias, marcación o calidad (puede traer varios días): muestra qué se va a guardar y recién al confirmar lo escribe. */
export default function CargaArchivoBon({ tipo, D, t, actualizar, deshabilitado, fechaPlantilla }) {
  const cfg = TIPOS_CARGA[tipo];
  const entrada = useRef(null);
  const [vista, setVista] = useState(null), [estado, setEstado] = useState(''), [error, setError] = useState('');
  async function elegir(file) {
    setError(''); setVista(null);
    try {
      await validarArchivoExcel(file, { maxMB: 30 });
      setEstado('leyendo');
      const archivos = await import('../../lib/bonificaciones/archivos');
      const r = archivos[cfg.lector](await file.arrayBuffer(), D.personas, t);
      if (!r.filas.length) throw new Error(`El archivo no trae filas de personas de la temporada entre el ${fFecha(t.inicio)} y el ${fFecha(t.fin)}${r.noEncontrados.length ? ` (${r.noEncontrados.length} nombres no están en la base de la temporada)` : ''}.`);
      setVista({ ...r, archivo: file.name });
    } catch (e) { setError(e.message || 'No se pudo leer el archivo.'); }
    setEstado('');
    if (entrada.current) entrada.current.value = '';
  }
  async function guardar() {
    setEstado('guardando'); setError('');
    const liberar = iniciarTarea();
    try {
      const columnas = vista.columnas || cfg.columnas;
      await limpiarColumnas(t.id, vista.fechas, columnas);
      await guardarDiaPersona(t.id, vista.filas, columnas);
      const fechas = new Set(vista.fechas);
      actualizar(prev => {
        const m = new Map(prev.diaPersona);
        for (const [k, v] of m) if (fechas.has(v.fecha)) { const n = { ...v }; for (const c of columnas) n[c] = null; m.set(k, n); }
        for (const f of vista.filas) { const k = clave(f.fecha, f.colaborador_id), v = m.get(k) || { fecha: f.fecha, colaborador_id: f.colaborador_id }; const n = { ...v }; for (const c of columnas) n[c] = f[c] ?? null; m.set(k, n); }
        return { ...prev, diaPersona: m };
      });
      avisar(`${cfg.titulo}: ${fmtN(vista.filas.length)} registros guardados (${vista.fechas.length} día${vista.fechas.length === 1 ? '' : 's'}).`);
      setVista(null);
    } catch (e) { setError(e.message || 'No se pudo guardar.'); }
    finally { liberar(); setEstado(''); }
  }
  return (
    <div className="bon-carga">
      <div className="bon-carga-cab">
        <i className={`fa-solid ${cfg.icono}`}></i>
        <div><strong>{cfg.titulo}</strong><small>{cfg.ayuda}</small></div>
        <input ref={entrada} type="file" accept=".xlsx,.xls,.xlsm" hidden onChange={e => e.target.files?.[0] && elegir(e.target.files[0])} />
        <button className="btn btn-secondary btn-sm bon-plantilla" type="button" title="Descarga un Excel con los títulos que reconoce la app (y la lista de personas de la temporada)" onClick={async () => (await import('../../lib/bonificaciones/archivos')).descargarPlantilla(tipo, D.personas, fechaPlantilla || '')}><i className="fa-solid fa-download"></i> Plantilla</button>
        <button className="btn btn-secondary btn-sm" disabled={deshabilitado || !!estado} onClick={() => entrada.current?.click()}>
          {estado === 'leyendo' ? <><i className="fa-solid fa-spinner fa-spin"></i> Leyendo…</> : <><i className="fa-solid fa-upload"></i> Subir Excel</>}
        </button>
      </div>
      {error && <p className="bon-error"><i className="fa-solid fa-circle-exclamation"></i> {error}</p>}
      {vista && (
        <div className="bon-vista">
          <p><b>{vista.archivo}</b> · hoja «{vista.hoja}»: <b>{fmtN(vista.filas.length)}</b> registros de <b>{vista.fechas.length}</b> día{vista.fechas.length === 1 ? '' : 's'} ({vista.fechas.map(f => fFecha(f, true).replace(/ \w+$/, '')).join(', ')}).</p>
          {vista.fuera > 0 && <p className="bon-nota"><i className="fa-solid fa-circle-info"></i> {fmtN(vista.fuera)} filas son de fechas fuera de la temporada y no se usan.</p>}
          {vista.noEncontrados.length > 0 && (
            <details className="bon-nota aviso"><summary><i className="fa-solid fa-triangle-exclamation"></i> {vista.noEncontrados.length} persona{vista.noEncontrados.length === 1 ? '' : 's'} del archivo no están en la base de la temporada (no se guardan). Ver quiénes</summary>
              <p>{vista.noEncontrados.slice(0, 60).map(x => `${x.nombre} (${x.veces})`).join(' · ')}{vista.noEncontrados.length > 60 ? ' …' : ''}</p>
              <p>Si deben cobrar, agrégalas en la pestaña Personas y vuelve a subir el archivo.</p></details>
          )}
          <p className="bon-nota"><i className="fa-solid fa-rotate"></i> Para esos días se reemplaza lo de {cfg.titulo.toLowerCase()} que ya estuviera (incluidas las correcciones a mano de esa columna). Lo demás no se toca.</p>
          <div className="bon-acciones">
            <button className="btn btn-primary" disabled={estado === 'guardando'} onClick={guardar}>{estado === 'guardando' ? <><i className="fa-solid fa-spinner fa-spin"></i> Guardando…</> : <><i className="fa-solid fa-floppy-disk"></i> Guardar</>}</button>
            <button className="btn btn-secondary" disabled={estado === 'guardando'} onClick={() => setVista(null)}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}
