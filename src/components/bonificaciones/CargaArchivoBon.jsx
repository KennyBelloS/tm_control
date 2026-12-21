import { useRef, useState } from 'react';
import { validarArchivoExcel } from '../../lib/seguridad';
import { iniciarTarea } from '../../lib/actualizacionApp';
import { guardarDiaPersona, limpiarColumnas } from '../../lib/bonificaciones/datos';
import { clave } from '../../lib/bonificaciones/calculo';
import { avisar } from '../../lib/avisos';
import { fFecha, fmtN } from './util';

const CLAVE_CODIGOS = 'tm_bon_codigos_extra';
const codigosGuardados = () => { try { const c = JSON.parse(localStorage.getItem(CLAVE_CODIGOS)); return Array.isArray(c) && c.length ? c : null; } catch { return null; } };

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
  const [catalogo, setCatalogo] = useState(null);                 // Personas de la app (base principal): para poner nombre a los ID que no están en la temporada
  async function elegir(file, codigos) {
    setError(''); setVista(null);
    try {
      await validarArchivoExcel(file, { maxMB: 30 });
      setEstado('leyendo');
      const archivos = await import('../../lib/bonificaciones/archivos');
      const opciones = tipo === 'extras' ? { codigos: codigos || codigosGuardados() || archivos.CODIGOS_EXTRA_DEFECTO } : undefined;
      const r = archivos[cfg.lector](await file.arrayBuffer(), D.personas, t, opciones);
      r.archivoObj = file;
      if (r.noEncontrados.length && !catalogo) {
        try { const { listarPersonasModulo } = await import('../../lib/db'); const l = await listarPersonasModulo(); const m = new Map(); for (const p of l) { m.set(String(p.id), p.nombre); if (p.codigo_empleado) m.set(String(p.codigo_empleado), p.nombre); } setCatalogo(m); r.catalogo = m; }
        catch { /* sin conexión a Personas: se muestran solo los códigos */ }
      }
      if (tipo === 'extras' && !r.filas.length && r.porCodigo?.length) { setVista({ ...r, archivo: file.name }); setEstado(''); if (entrada.current) entrada.current.value = ''; return; }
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
          {tipo === 'extras' && vista.porCodigo?.length > 0 && (
            <div className="bon-codigos">
              <p><b>Códigos de incidencia del archivo.</b> Marca cuáles son <b>horas extra</b> (los demás, como permisos o incapacidades, no se suman). La elección se recuerda.</p>
              <div className="table-wrapper"><table className="bon-tabla" data-sin-tarjetas><thead><tr><th>Es hora extra</th><th>Código</th><th className="num">Filas</th><th className="num">Horas</th><th>Horario más común</th></tr></thead>
                <tbody>{vista.porCodigo.map(c => <tr key={c.codigo}><td><input type="checkbox" checked={c.extra} disabled={!!estado} onChange={() => {
                  const nuevos = vista.porCodigo.filter(x => (x.codigo === c.codigo ? !x.extra : x.extra)).map(x => x.codigo);
                  try { localStorage.setItem(CLAVE_CODIGOS, JSON.stringify(nuevos)); } catch { /* nada */ }
                  elegir(vista.archivoObj, nuevos);
                }} aria-label={`Código ${c.codigo} es hora extra`} /></td><td><b>{c.codigo}</b></td><td className="num">{fmtN(c.filas)}</td><td className="num">{fmtN(c.horas, 2)}</td><td>{c.horario}</td></tr>)}</tbody></table></div>
            </div>
          )}
          {vista.filas.length > 0 && (
            <details className="bon-nota"><summary><i className="fa-solid fa-users"></i> Ver a quién se le carga ({fmtN(new Set(vista.filas.map(f => f.colaborador_id)).size)} personas, encontradas por su código)</summary>
              <div className="table-wrapper" style={{ maxHeight: 340, overflow: 'auto' }}><table className="bon-tabla" data-sin-tarjetas><thead><tr><th>Fecha</th><th>Código</th><th>Nombre</th>{tipo === 'extras' || tipo === 'marcacion' ? <th className="num">Horas</th> : <th>Dato</th>}</tr></thead>
                <tbody>{[...vista.filas].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre)).slice(0, 400).map(f => <tr key={`${f.fecha}|${f.colaborador_id}`}><td>{fFecha(f.fecha, true)}</td><td>{f.colaborador_id}</td><td>{f.nombre}</td><td className="num">{f.horas != null ? fmtN(f.horas, 2) : f.asistencia || (f.calidad != null ? `${fmtN(f.calidad * 100, 1)} %` : f.marcacion ? 'Marcó' : '—')}</td></tr>)}</tbody></table></div>
            </details>
          )}
          {vista.noEncontrados.length > 0 && (
            <details className="bon-nota aviso"><summary><i className="fa-solid fa-triangle-exclamation"></i> {vista.noEncontrados.length} persona{vista.noEncontrados.length === 1 ? '' : 's'} del archivo no están en la base de la temporada (no se guardan). Ver quiénes</summary>
              <p>{vista.noEncontrados.slice(0, 80).map(x => { const n = x.nombre || (vista.catalogo || catalogo)?.get(x.id) || ''; return `${x.id ? `ID ${x.id}` : x.doc ? `Doc. ${x.doc}` : ''}${n ? ` ${n}` : x.id ? ' (no está en Personas)' : ''} (${x.veces})`; }).join(' · ')}{vista.noEncontrados.length > 80 ? ' …' : ''}</p>
              <p>Si deben cobrar, agrégalas en la pestaña Personas y vuelve a subir el archivo.</p></details>
          )}
          <p className="bon-nota"><i className="fa-solid fa-rotate"></i> Para esos días se reemplaza lo de {cfg.titulo.toLowerCase()} que ya estuviera (incluidas las correcciones a mano de esa columna). Lo demás no se toca.</p>
          <div className="bon-acciones">
            <button className="btn btn-primary" disabled={estado === 'guardando' || !vista.filas.length} onClick={guardar}>{estado === 'guardando' ? <><i className="fa-solid fa-spinner fa-spin"></i> Guardando…</> : <><i className="fa-solid fa-floppy-disk"></i> Guardar</>}</button>
            <button className="btn btn-secondary" disabled={estado === 'guardando'} onClick={() => setVista(null)}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}
