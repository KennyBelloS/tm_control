import { useRef, useState } from 'react';
import { leerAseguramiento } from '../../lib/indirectos/excelInd';
import { guardarIndirectos } from '../../lib/indirectos/datosInd';
import { listarPersonasModulo } from '../../lib/db';
import { clavePorNombre } from '../../lib/personasUtil';
import { validarArchivoExcel } from '../../lib/seguridad';
import { avisar } from '../../lib/avisos';
import { fCorta, nf } from './comunInd';

/** Subir el Excel «Aseguramiento_Indirectos_TM»: se lee, se muestra qué trae y, al confirmar, se guarda en la base de BONIFICACIONES. */
export default function SubirInd({ existentes, puedeSubir, sinTabla, alGuardar }) {
  const [leido, setLeido] = useState(null);
  const [estado, setEstado] = useState('');
  const [error, setError] = useState('');
  const ref = useRef(null);

  async function elegir(file) {
    if (!file) return;
    setError(''); setLeido(null); setEstado('Leyendo el Excel…');
    try {
      await validarArchivoExcel(file, { maxMB: 40 });
      const r = leerAseguramiento(new Uint8Array(await file.arrayBuffer()), file.name);
      // Código de cada persona: primero la lista OPERARIOS del Excel; si no está, Personas de la app (mismo nombre, sin importar el orden).
      const porLista = new Map(r.operarios.filter(o => o.codigo).map(o => [clavePorNombre(o.nombre), o.codigo]));
      let porApp = new Map();
      try { porApp = new Map((await listarPersonasModulo()).filter(p => Number(p.id) > 0).map(p => [clavePorNombre(p.nombre), Number(p.id)])); } catch { /* sin conexión a Personas: queda solo la lista del Excel */ }
      for (const a of r.auditorias) { const k = clavePorNombre(a.operario); a.colaborador_id = porLista.get(k) || porApp.get(k) || null; }
      const personas = [...new Set(r.auditorias.map(a => a.operario))];
      const conCodigo = new Set(r.auditorias.filter(a => a.colaborador_id).map(a => a.operario));
      setLeido({ ...r, archivo: file.name, nuevas: r.auditorias.filter(a => !existentes.has(a.id)).length, personas, sinCodigo: personas.filter(p => !conCodigo.has(p)) });
      setEstado('');
    } catch (e) { setError(e.message || 'No se pudo leer el archivo.'); setEstado(''); }
    finally { if (ref.current) ref.current.value = ''; }
  }

  async function guardar() {
    setError(''); setEstado('Guardando…');
    try {
      const r = await guardarIndirectos(leido, existentes, (h, t) => setEstado(`Guardando ${h} de ${t}…`));
      avisar(`Indirectos: ${r.nuevas} auditoría${r.nuevas === 1 ? '' : 's'} nueva${r.nuevas === 1 ? '' : 's'} y ${r.actualizadas} actualizada${r.actualizadas === 1 ? '' : 's'}.`);
      setLeido(null); setEstado(''); alGuardar?.();
    } catch (e) { setError(e.message); setEstado(''); }
  }

  if (!puedeSubir) return <div className="fo-bloque fo-vacio"><i className="fa-solid fa-lock"></i><h3>Solo puedes ver</h3><p>Subir el Excel de aseguramiento lo hacen el Administrador, el Ingeniero o el Digitador.</p></div>;
  return <div className="fo-resumen">
    <section className="fo-bloque">
      <div className="fo-cab"><h3><i className="fa-solid fa-file-arrow-up"></i> Subir el Excel de aseguramiento</h3>
        <p>El libro «Aseguramiento_Indirectos_TM» (.xlsx). Se lee la hoja <b>BD</b> (una fila por auditoría) y las listas <b>OPERARIOS</b> y <b>SUPERVISORES</b>. Se guarda en la base de <b>Bonificaciones</b>. Si subes el libro otra vez, las auditorías con el mismo ID se actualizan: no se duplica nada y no se borra nada.</p></div>
      {sinTabla && <div className="alert err" role="alert"><i className="fa-solid fa-circle-exclamation"></i> Antes de guardar hay que preparar la base: corre <b>supabase/indirectos_bonificaciones.sql</b> en la base de <b>BONIFICACIONES</b> (no en la principal).</div>}
      <label className="ind-subir">
        <input ref={ref} type="file" accept=".xlsx,.xlsm,.xls" onChange={e => elegir(e.target.files?.[0])} disabled={!!estado} />
        <span><i className="fa-solid fa-cloud-arrow-up"></i> {estado || 'Elegir el Excel'}</span>
      </label>
      {error && <div className="alert err" role="alert" style={{ marginTop: 10 }}><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}
    </section>
    {leido && <section className="fo-bloque">
      <div className="fo-cab"><h3><i className="fa-solid fa-eye"></i> Esto trae «{leido.archivo}»</h3><p>Revísalo y confirma.</p></div>
      <div className="fo-kpis ind-kpis">
        <div className="fo-kpi"><small>Auditorías</small><b>{nf(leido.auditorias.length)}</b><em>del {fCorta(leido.desde)} al {fCorta(leido.hasta)}</em></div>
        <div className="fo-kpi fo-t-bien"><small>Nuevas</small><b>{nf(leido.nuevas)}</b><em>{nf(leido.auditorias.length - leido.nuevas)} ya estaban (se actualizan)</em></div>
        <div className="fo-kpi"><small>Labores</small><b>{leido.labores.length}</b><em>{leido.labores.join(', ')}</em></div>
        <div className="fo-kpi"><small>Personas auditadas</small><b>{leido.personas.length}</b><em>{leido.sinCodigo.length ? `${leido.sinCodigo.length} sin código reconocido` : 'todas con su código'}</em></div>
        <div className="fo-kpi"><small>Lista OPERARIOS</small><b>{leido.operarios.length}</b><em>{leido.supervisores.length} supervisoras</em></div>
        <div className="fo-kpi"><small>Ítems del checklist</small><b>{leido.columnasItem}</b><em>se guardan solo los evaluados</em></div>
      </div>
      {leido.avisos.map((a, i) => <p key={i} className="pe-rev-nota"><i className="fa-solid fa-circle-info"></i> {a}</p>)}
      {leido.sinCodigo.length > 0 && <details className="ind-plegable" style={{ marginTop: 8 }}><summary>Personas sin código reconocido ({leido.sinCodigo.length})</summary>
        <p className="ind-nota">No están en la lista OPERARIOS del Excel con su ID ni en Personas con el mismo nombre. Se guardan igual, por su nombre.</p>
        <ul className="ind-nunca">{leido.sinCodigo.map(n => <li key={n}>{n}</li>)}</ul></details>}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
        <button className="btn-primary" disabled={!!estado} onClick={guardar}><i className="fa-solid fa-floppy-disk"></i> Guardar en la base de Bonificaciones</button>
        <button className="btn-secondary" disabled={!!estado} onClick={() => setLeido(null)}>Cancelar</button>
      </div>
    </section>}
  </div>;
}
