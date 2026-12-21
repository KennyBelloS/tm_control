import { paginar } from './paginar';
import { planGuardado } from './personasPdf';
import { supabase } from './supabaseClient';
import { fusionarHoras } from './evolucionHoras';
import { agregarPorPersonaDia } from './agregados';
import { calcularRendimientoReal, calcularRendimientoBloque, agregarTurnoActualPorPersona, minutosEntreBloque, minutosDescansoAplicable } from './calculos';
import { codigoMasCorto } from './personasUtil';
import { permisoBorrado, claveParaBorrar } from './claveBorrado';
const SELECT_HISTORICO = 'id,fecha,colaborador_id,total_tallos,total_ramos,tiempo_trabajado_min,tiempo_no_productivo_min,semana,codigos,personas(nombre)';
const SELECT_ACTUAL = 'id,fecha,colaborador_id,hora_inicio,hora_fin,mesa,total_tallos,total_ramos,rend_tallos,rend_ramos,tiempo_trabajado_min,semana,personas(nombre)';
function aplanar(fila) {
  const {
    personas,
    ...resto
  } = fila;
  return {
    ...resto,
    colaborador: personas?.nombre ?? ''
  };
}
function conRendimientoReal(fila) {
  const {
    tiempoRealMin,
    tiempoRealHoras,
    rendimiento
  } = calcularRendimientoReal(fila.total_tallos, fila.tiempo_trabajado_min, fila.tiempo_no_productivo_min);
  return {
    ...fila,
    tiempo_real_min: tiempoRealMin,
    tiempo_real_horas: tiempoRealHoras,
    rendimiento
  };
}
export async function getConfig() {
  const {
    data,
    error
  } = await supabase.from('configuracion').select('*').eq('id', 1).single();
  if (error) throw error;
  return {
    metaHora: data.meta_hora,
    metaGlobalDia: data.meta_global_dia,
    horaInicioDefault: data.hora_inicio_default?.slice(0, 5) ?? '06:00',
    horaFinDefault: data.hora_fin_default?.slice(0, 5) ?? '23:00',
    descansosActivos: data.descansos_activos ?? true,
    descansos: Array.isArray(data.descansos) ? data.descansos : [{
      horaCorte: '12:00',
      minutos: 30
    }],
    descansosActivosHistorico: data.descansos_activos_historico ?? data.descansos_activos ?? true,
    descansosHistorico: Array.isArray(data.descansos_historico) ? data.descansos_historico : (Array.isArray(data.descansos) ? data.descansos : [{
      horaCorte: '12:00',
      minutos: 30
    }]),
    descansosActivosActual: data.descansos_activos_actual ?? data.descansos_activos ?? true,
    descansosActual: Array.isArray(data.descansos_actual) ? data.descansos_actual : (Array.isArray(data.descansos) ? data.descansos : [{
      horaCorte: '12:00',
      minutos: 30
    }]),
    almacenamientoLimiteMB: data.almacenamiento_limite_mb ?? 500,
    diaFinSemana: data.dia_fin_semana ?? 6
  };
}
export async function setConfig(cfg) {
  const payload = {
    meta_hora: cfg.metaHora,
    meta_global_dia: cfg.metaGlobalDia,
    hora_inicio_default: cfg.horaInicioDefault,
    hora_fin_default: cfg.horaFinDefault
  };
  if (cfg.descansosActivos !== undefined) payload.descansos_activos = cfg.descansosActivos;
  if (cfg.descansos !== undefined) payload.descansos = cfg.descansos;
  if (cfg.descansosActivosHistorico !== undefined) payload.descansos_activos_historico = cfg.descansosActivosHistorico;
  if (cfg.descansosHistorico !== undefined) payload.descansos_historico = cfg.descansosHistorico;
  if (cfg.descansosActivosActual !== undefined) payload.descansos_activos_actual = cfg.descansosActivosActual;
  if (cfg.descansosActual !== undefined) payload.descansos_actual = cfg.descansosActual;
  if (cfg.diaFinSemana !== undefined) payload.dia_fin_semana = cfg.diaFinSemana;
  const {
    error
  } = await supabase.from('configuracion').update(payload).eq('id', 1);
  if (error) {
    if (error.message?.includes('descansos') || error.code === '42703') {
      throw new Error('Falta agregar las columnas de descansos en Supabase. Corre supabase/migracion_descansos.sql en el SQL Editor y vuelve a intentar.');
    }
    throw error;
  }
}
export async function getMetaDia(fecha) {
  try {
    const {
      data,
      error
    } = await supabase.from('metas_diarias').select('meta_tallos').eq('fecha', fecha).maybeSingle();
    if (error) throw error;
    if (data) return {
      meta: data.meta_tallos,
      esPersonalizada: true,
      tablaLista: true
    };
  } catch (e) {
    console.warn('metas_diarias no disponible todavía:', e.message);
    const cfg = await getConfig();
    return {
      meta: cfg.metaGlobalDia,
      esPersonalizada: false,
      tablaLista: false
    };
  }
  const cfg = await getConfig();
  return {
    meta: cfg.metaGlobalDia,
    esPersonalizada: false,
    tablaLista: true
  };
}
export async function setMetaDia(fecha, metaTallos) {
  const {
    error
  } = await supabase.from('metas_diarias').upsert({
    fecha,
    meta_tallos: metaTallos
  }, {
    onConflict: 'fecha'
  });
  if (error) {
    if (error.message?.includes('metas_diarias') || error.code === 'PGRST205' || error.code === '42P01') {
      throw new Error('Falta crear la tabla "metas_diarias" en Supabase. Corre supabase/migracion_metas_diarias.sql en el SQL Editor y vuelve a intentar.');
    }
    throw error;
  }
}

/**
 * Suma la meta de tallos de cada día dentro de un rango (usada en Ranking
 * para "Meta del período" — día, semana o mes). Los días sin meta puntual
 * usan el valor por defecto de Configuración.
 */
export async function getMetaTotalPeriodo(fechaInicio, fechaFin) {
  const cfg = await getConfig();
  let metasPorFecha = new Map();
  try {
    const { data, error } = await supabase
      .from('metas_diarias')
      .select('fecha, meta_tallos')
      .gte('fecha', fechaInicio)
      .lte('fecha', fechaFin);
    if (error) throw error;
    metasPorFecha = new Map((data || []).map(m => [m.fecha, m.meta_tallos]));
  } catch {
    // tabla metas_diarias aún no existe — se usa el valor por defecto para todos los días
  }

  const inicio = new Date(fechaInicio + 'T00:00:00');
  const fin = new Date(fechaFin + 'T00:00:00');
  let total = 0;
  for (let d = new Date(inicio); d <= fin; d.setDate(d.getDate() + 1)) {
    const fechaISO = d.toISOString().slice(0, 10);
    total += metasPorFecha.get(fechaISO) ?? cfg.metaGlobalDia;
  }
  return total;
}

async function asegurarPersonas(registros) {
  const mapa = new Map();
  for (const r of registros) {
    if (!mapa.has(r.colaborador_id)) mapa.set(r.colaborador_id, r.colaborador || `ID ${r.colaborador_id}`);
  }
  const filas = [...mapa.entries()].map(([id, nombre]) => ({
    id,
    nombre
  }));
  if (filas.length === 0) return;
  const {
    error
  } = await supabase.from('personas').upsert(filas, {
    onConflict: 'id'
  });
  if (error) throw error;
}

/** Lista completa de personas para el módulo Personas (con código, rol, activo). */
/** Elimina del catálogo a una persona SIN historial. Si ya tiene registros en el Histórico, la base lo impide (23503) y se explica cómo conservarla (Desactivar). */
export async function eliminarPersonaModulo(id) {
  const { data, error } = await supabase.from('personas').delete().eq('id', id).select('id');
  if (error) {
    if (error.code === '23503') throw new Error('Esta persona ya tiene registros en el Histórico, por eso no se puede eliminar. Usa «Desactivar»: se conserva en el catálogo como inactiva, con todo su historial, y deja de salir en asignaciones nuevas.');
    throw error;
  }
  if (!data || data.length === 0) throw new Error('No se eliminó nada: tu usuario no tiene permiso para borrar personas.');
}

/**
 * Trae TODAS las filas de una consulta, de a 1.000 (el máximo que entrega Supabase por pedido).
 * Antes el catálogo de Personas se pedía de una sola vez y, al pasar de 1.000 personas (contando inactivas), las últimas por orden
 * alfabético no llegaban: no se encontraban al asignar clasificador y la subida de archivos creía que «no estaban».
 * Se ordena además por id para que el corte entre páginas sea estable.
 */
async function traerTodas(consulta) {
  const filas = [];
  for (let desde = 0; desde < 200000; desde += 1000) {
    const { data, error } = await consulta().range(desde, desde + 999);
    if (error) return { data: null, error };
    filas.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return { data: filas, error: null };
}
export async function listarPersonasModulo() {
  const leer = cols => traerTodas(() => supabase.from('personas').select(cols).order('nombre', { ascending: true }).order('id', { ascending: true }));
  let { data, error } = await leer('id, nombre, codigo_empleado, rol, activo, mesa, inactivo_desde, no_eliminar');
  if (error && /inactivo_desde|no_eliminar/i.test(error.message || '')) {        // aún no se corrió el SQL de inactivas: todo sigue igual, sin plazo de 7 meses
    ({ data, error } = await leer('id, nombre, codigo_empleado, rol, activo, mesa'));
  }
  if (error) {
    // Si todavía no se corrió el SQL (columna "mesa"), todo sigue funcionando sin ella.
    ({ data, error } = await leer('id, nombre, codigo_empleado, rol, activo'));
    if (error) throw error;
  }
  return data || [];
}

/**
 * Total de horas trabajadas (histórico completo) de cada persona — para
 * identificar a quién le conviene desactivar por poca actividad. Ojo:
 * desactivar NO borra sus registros del Histórico, así que los tallos que
 * ya procesó siguen contando en los totales semanales/mensuales de siempre.
 */
export async function getHorasTotalesPorPersona() {
  const { data, error } = await supabase
    .from('rendimiento_historico')
    .select('colaborador_id, tiempo_trabajado_min, tiempo_no_productivo_min');
  if (error) throw error;
  const mapa = new Map();
  for (const r of data || []) {
    const min = Math.max(0, (r.tiempo_trabajado_min || 0) - (r.tiempo_no_productivo_min || 0));
    mapa.set(r.colaborador_id, (mapa.get(r.colaborador_id) || 0) + min);
  }
  const resultado = new Map();
  for (const [id, min] of mapa) resultado.set(id, Math.round(min / 60 * 10) / 10);
  return resultado;
}

/**
 * Excel de Activos Boncheo (o cualquier otro listado). v1.53.4: de quien YA existe solo se toma su código de boncheo (la mesa):
 * no se le cambia nombre, rol ni si está activa/inactiva. Si la fila no trae código, a esa persona no se le toca nada.
 * Quien no existe se crea (activa) con lo que trae la fila, para que todo lo cargado se vea.
 */
export async function insertarPersonasDesdeExcel(personas) {
  if (!personas || personas.length === 0) return { insertados: 0, nuevas: 0, codigos: 0, iguales: 0 };
  const existentes = new Map();
  for (let i = 0; i < personas.length; i += 150) {
    const { data, error } = await supabase.from('personas').select('id, mesa').in('id', personas.slice(i, i + 150).map(p => p.id));
    if (error) throw error;
    for (const x of data || []) existentes.set(Number(x.id), x);
  }
  const nuevas = personas.filter(p => !existentes.has(Number(p.id)));
  const conCodigo = personas.filter(p => existentes.has(Number(p.id)) && p.mesa != null && Number(existentes.get(Number(p.id)).mesa) !== Number(p.mesa));
  for (let i = 0; i < conCodigo.length; i += 10) {
    const res = await Promise.all(conCodigo.slice(i, i + 10).map(p => supabase.from('personas').update({ mesa: p.mesa }).eq('id', p.id)));
    const fallo = res.find(r => r.error);
    if (fallo) { if (/mesa/i.test(fallo.error.message || '')) break; throw fallo.error; }   // aún sin columna «mesa»: no hay código que guardar
  }
  if (nuevas.length) {
    let r = await supabase.from('personas').upsert(nuevas.map(p => ({ ...p, activo: true })), { onConflict: 'id', ignoreDuplicates: true });
    if (r.error && /mesa/i.test(r.error.message || '')) r = await supabase.from('personas').upsert(nuevas.map(({ mesa, ...resto }) => ({ ...resto, activo: true })), { onConflict: 'id', ignoreDuplicates: true });
    if (r.error) throw r.error;
  }
  return { insertados: nuevas.length + conCodigo.length, nuevas: nuevas.length, codigos: conCodigo.length, iguales: personas.length - nuevas.length - conCodigo.length };
}

/**
 * Une a la misma persona: la que está «sin código» (origen) pasa a la que tiene su Emp.Cod (destino). Lo hace la base (función unir_personas):
 * mueve asignaciones, parejas de clasificador, credenciales… y borra la fila sin código. Si el SQL no se ha corrido, avisa con un error claro.
 */
/**
 * v1.57.0 · Elimina de la base a personas de OTRAS áreas (no manufactura/empaque). Administrador + clave.
 * La base solo elimina a quien no tiene NINGÚN registro; las que tienen historial se dejan (y se dejan inactivas) para no perder históricos.
 * → { eliminadas: [id], conDatos: [id] }
 */
export async function eliminarPersonasOtrasAreas(ids, n = ids.length) {
  const clave = await claveParaBorrar(`Eliminar ${n} persona${n === 1 ? '' : 's'} de otras áreas`, 'Se eliminan de la base las personas que no son de manufactura ni empaque y no tienen registros.');
  const eliminadas = [], conDatos = [];
  for (let i = 0; i < ids.length; i += 200) {                                  // por partes: con miles de personas no se pasa del tiempo de la base
    const { data, error } = await supabase.rpc('borrar_personas_con_clave', { p_ids: ids.slice(i, i + 200).map(Number), p_clave: clave, p_motivo: 'otra_area' });
    if (error) {
      if (/borrar_personas_con_clave|PGRST202|42883|schema cache/i.test(`${error.code || ''} ${error.message || ''}`)) throw new Error('Falta correr en la base PRINCIPAL el SQL v1.57.0 («clave en todo lo que se elimina»).');
      throw new Error(eliminadas.length ? `${error.message} (alcanzaron a eliminarse ${eliminadas.length}).` : error.message);
    }
    if (data?.error) throw new Error(data.error);
    eliminadas.push(...(data?.eliminadas || []).map(Number)); conDatos.push(...(data?.con_datos || []).map(Number));
  }
  return { eliminadas, conDatos };
}
export async function unirPersonas(origenId, destinoId) {
  const { data, error } = await supabase.rpc('unir_personas', { p_origen: Number(origenId), p_destino: Number(destinoId) });
  if (error) {
    if (/unir_personas|PGRST202|42883|could not find/i.test(`${error.code || ''} ${error.message || ''}`)) { const e = new Error('Falta correr el SQL «Unir personas» (migracion_unir_personas.sql) en la base principal.'); e.sinSql = true; throw e; }
    throw error;
  }
  return data || {};
}

/**
 * Agrega al catálogo personas ACTIVAS de la nómina que no estaban (id = ID de nómina = Emp.Cod).
 * v1.53.3: antes, si ya había una fila con ese id (p. ej. una ficha antigua oculta porque su Emp.Cod no coincidía con su id) se saltaba
 * sin avisar y la persona nunca aparecía. Ahora: la que no existe se crea; la que existe pero estaba oculta se repara (Emp.Cod = id y
 * el nombre de la nómina); la que ya existe y se ve no se toca. Nada falla en silencio: lo que no se pudo guardar vuelve con su motivo.
 * No se reactiva a nadie: una inactiva sigue inactiva (activar es siempre a mano).
 */
export async function agregarPersonasNomina(lista) {
  const limpiar = n => String(n || '').replace(/\{\}/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const filas = [...new Map((lista || []).map(f => [Number(f.id), { id: Number(f.id), nombre: limpiar(f.nombre), activo: f.activo !== false }])).values()]
    .filter(f => Number.isInteger(f.id) && f.id > 0 && f.nombre);
  const existentes = new Map();
  for (let i = 0; i < filas.length; i += 150) {
    const { data, error } = await supabase.from('personas').select('id, nombre, codigo_empleado, activo').in('id', filas.slice(i, i + 150).map(f => f.id));
    if (error) throw error;
    for (const r of data || []) existentes.set(Number(r.id), r);
  }
  const nuevas = filas.filter(f => !existentes.has(f.id));
  const ocultas = filas.filter(f => { const r = existentes.get(f.id); return r && String(r.codigo_empleado ?? '') !== String(f.id); });
  let agregadas = 0, reparadas = 0; const fallidas = [];
  // Las del histórico (RETIRADO) entran INACTIVAS y marcadas «no eliminar»: vienen del libro y deben seguir viéndose.
  const hoy = new Date().toISOString().slice(0, 10);
  let conRetencion = true;
  const fila = f => ({ id: f.id, nombre: f.nombre, codigo_empleado: String(f.id), rol: null, activo: f.activo, ...(!f.activo && conRetencion ? { inactivo_desde: hoy, no_eliminar: true } : {}) });
  const insertar = async lote => {
    let { data, error } = await supabase.from('personas').upsert(lote.map(fila), { onConflict: 'id', ignoreDuplicates: true }).select('id');
    if (error && conRetencion && /inactivo_desde|no_eliminar/i.test(error.message || '')) {   // aún no se corrió el SQL de inactivas
      conRetencion = false;
      ({ data, error } = await supabase.from('personas').upsert(lote.map(fila), { onConflict: 'id', ignoreDuplicates: true }).select('id'));
    }
    if (error) throw error;
    return data?.length ?? 0;
  };
  for (let i = 0; i < nuevas.length; i += 500) {
    const lote = nuevas.slice(i, i + 500);
    try { agregadas += await insertar(lote); }
    catch (e) {                                                              // un dato raro no tumba a todas: se prueba una por una
      for (const f of lote) { try { agregadas += await insertar([f]); } catch (e2) { fallidas.push({ ...f, motivo: e2.message || e.message }); } }
    }
  }
  for (const f of ocultas) {
    const { error } = await supabase.from('personas').update({ codigo_empleado: String(f.id), nombre: f.nombre }).eq('id', f.id);
    if (error) fallidas.push({ ...f, motivo: error.message }); else reparadas++;
  }
  const inactivas = filas.filter(f => f.activo && existentes.get(f.id)?.activo === false).map(f => f.id);
  return { agregadas, agregadasActivas: nuevas.filter(f => f.activo).length, reparadas, fallidas, inactivas, yaEstaban: filas.length - nuevas.length - ocultas.length };
}

/** v1.53.3: pone a cada persona el nombre que trae la nómina (mismo ID/Emp.Cod). No toca estado, rol ni mesa. */
export async function renombrarPersonas(lista) {
  let hechas = 0; const fallidas = [];
  for (const f of lista || []) {
    const nombre = String(f.nombre || '').replace(/\{\}/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!nombre) continue;
    const { error } = await supabase.from('personas').update({ nombre }).eq('id', Number(f.id));
    if (error) fallidas.push({ ...f, motivo: error.message }); else hechas++;
  }
  return { hechas, fallidas };
}

/**
 * v1.53.3: recupera una ficha antigua que estaba oculta (su Emp.Cod no coincide con su id). Si su Emp.Cod es un número y no existe
 * nadie con ese id, se crea la persona con ese Emp.Cod como id (así queda como todas las demás); si no, se arregla la propia ficha.
 */
export async function recuperarFichaOculta(p) {
  const cod = Number(p.codigo_empleado);
  if (Number.isInteger(cod) && cod > 0 && cod !== Number(p.id)) {
    const { data, error } = await supabase.from('personas').select('id').eq('id', cod).maybeSingle();
    if (error) throw error;
    if (!data) {
      const { error: e2 } = await supabase.from('personas').insert({ id: cod, nombre: p.nombre, codigo_empleado: String(cod), rol: p.rol ?? null, activo: p.activo !== false, ...(p.mesa != null ? { mesa: p.mesa } : {}) });
      if (e2) throw e2;
      return { creada: cod };
    }
    return { yaExiste: cod };
  }
  const { error } = await supabase.from('personas').update({ codigo_empleado: String(p.id) }).eq('id', p.id);
  if (error) throw error;
  return { reparada: p.id };
}

/**
 * Personas leídas de un PDF: las que YA existen solo cambian su mesa (no se les toca nombre, rol ni si están activas);
 * las que no existen se crean con su Emp.Cod, nombre y mesa. Devuelve cuántas de cada una.
 */
export async function guardarMesasPersonas(personas) {
  const existentes = new Map();
  for (let i = 0; i < personas.length; i += 150) {
    const ids = personas.slice(i, i + 150).map(p => p.id);
    const { data, error } = await supabase.from('personas').select('id, mesa').in('id', ids);
    if (error) throw error;
    for (const r of data || []) existentes.set(r.id, r.mesa);
  }
  const { nuevas, actualizar, iguales } = planGuardado(personas, [...existentes.keys()], existentes);
  for (let i = 0; i < actualizar.length; i += 10) {                       // de a 10 a la vez, para no saturar la conexión
    const res = await Promise.all(actualizar.slice(i, i + 10).map(p => supabase.from('personas').update({ mesa: p.mesa }).eq('id', p.id)));
    const fallo = res.find(r => r.error); if (fallo) throw fallo.error;
  }
  if (nuevas.length) {
    const { error } = await supabase.from('personas').upsert(nuevas.map(p => ({ id: p.id, nombre: p.nombre, codigo_empleado: String(p.id), mesa: p.mesa, rol: p.rol || null, activo: true })), { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw error;
  }
  return { actualizadas: actualizar.length, nuevas: nuevas.length, iguales: iguales.length };
}

/** Agrega una persona a mano. "id" es su Emp.Cod (el código con el que la identifica el boncheo). */
export async function agregarPersonaManual({ id, nombre, mesa, rol, sinCodigo = false }) {
  const fila = { id, nombre, codigo_empleado: sinCodigo ? null : String(id), mesa: mesa || null, rol: rol || null, activo: true };
  let r = await supabase.from('personas').insert(fila);
  if (r.error && /mesa/i.test(r.error.message || '')) {
    const { mesa: _m, ...sinMesa } = fila;
    r = await supabase.from('personas').insert(sinMesa);
  }
  if (r.error) {
    if (r.error.code === '23505') throw new Error(sinCodigo ? `Ya existe una persona con ese nombre.` : `Ya existe una persona con el Emp.Cod ${id}.`);
    throw r.error;
  }
}

/** Edita nombre, mesa o rol. El Emp.Cod (id) no se cambia: es lo que la une con sus rendimientos. */
export async function actualizarPersonaModulo(id, cambios) {
  const permitido = {};
  if (cambios.nombre !== undefined) permitido.nombre = cambios.nombre;
  if (cambios.rol !== undefined) permitido.rol = cambios.rol || null;
  if (cambios.mesa !== undefined) permitido.mesa = cambios.mesa === '' || cambios.mesa == null ? null : Number(cambios.mesa);
  const { error } = await supabase.from('personas').update(permitido).eq('id', id);
  if (error) {
    if (/mesa/i.test(error.message || '')) throw new Error('Falta correr en Supabase el SQL que agrega la columna "mesa".');
    throw error;
  }
}

/** Activa/desactiva una persona (no se borra, para no romper el histórico ya guardado). */
export async function cambiarActivoPersona(id, activo) {
  await actualizarActivos([id], activo);
}
const hoyBD = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const sinColumnaInactivas = e => /inactivo_desde|no_eliminar/i.test(e?.message || '');
/** Activa o desactiva varias personas. Al desactivar guarda desde cuándo (arranca el plazo de 7 meses); al activar lo borra. */
export async function actualizarActivos(ids, activo) {
  for (let i = 0; i < ids.length; i += 100) {
    const lote = ids.slice(i, i + 100);
    let { error } = await supabase.from('personas').update(activo ? { activo: true, inactivo_desde: null } : { activo: false, inactivo_desde: hoyBD() }).in('id', lote);
    if (error && sinColumnaInactivas(error)) ({ error } = await supabase.from('personas').update({ activo }).in('id', lote));
    if (error) throw error;
  }
}
/** Cancela (true) o devuelve (false) la eliminación programada de una persona inactiva. */
export async function marcarNoEliminar(ids, valor) {
  const { error } = await supabase.from('personas').update({ no_eliminar: valor }).in('id', ids);
  if (error) { if (sinColumnaInactivas(error)) throw new Error('Falta correr en Supabase el SQL de personas inactivas (supabase/migracion_personas_inactivas.sql).'); throw error; }
}
/** Elimina del catálogo a las inactivas que ya cumplieron el plazo y que alguien confirmó. Las que tienen Histórico NO se pueden borrar sin borrar su historial: se devuelven aparte y se conservan. */
export async function eliminarInactivasVencidas(ids) {
  const eliminadas = [], conHistorial = [];
  if (ids.length) await permisoBorrado(`Eliminar ${ids.length} persona${ids.length === 1 ? '' : 's'} inactiva${ids.length === 1 ? '' : 's'}`, 'Se eliminan de la base las inactivas vencidas que no tienen historial.');
  for (const id of ids) {
    const { data, error } = await supabase.from('personas').delete().eq('id', id).select('id');
    if (error) { if (error.code === '23503') { conHistorial.push(id); continue; } throw error; }
    if (data?.length) eliminadas.push(id); else throw new Error('No se eliminó nada: tu usuario no tiene permiso para borrar personas.');
  }
  return { eliminadas, conHistorial };
}
export async function insertarHistorico(registrosPorBloque) {
  const cfg = await getConfig();
  const descansos = cfg.descansosActivosHistorico ? cfg.descansosHistorico : [];
  const fechasEnCarga = [...new Set(registrosPorBloque.map(r => r.fecha))];
  const descansosPorFecha = await getDescansosDiariosRango(fechasEnCarga, 'historico');
  const agregados = agregarPorPersonaDia(registrosPorBloque, descansos, descansosPorFecha);
  if (agregados.length === 0) return {
    insertados: 0
  };
  await asegurarPersonas(agregados);
  const filas = agregados.map(({
    colaborador,
    ...resto
  }) => resto);
  const {
    error,
    count
  } = await supabase.from('rendimiento_historico').upsert(filas, {
    onConflict: 'fecha,colaborador_id',
    count: 'exact'
  });
  if (error) throw error;

  // Guarda los bloques de hora originales (para poder recalcular el tiempo
  // trabajado en vivo si más adelante cambia la configuración de descansos).
  try {
    const fechasAfectadas = [...new Set(agregados.map(a => a.fecha))];
    const idsAfectados = [...new Set(agregados.map(a => a.colaborador_id))];
    const { error: eBorrar } = await supabase.from('historico_bloques').delete().in('fecha', fechasAfectadas).in('colaborador_id', idsAfectados);
    if (eBorrar) throw eBorrar;          // v1.56.1: si no se pudieron reemplazar los bloques, no se duplican (los anteriores siguen y quedan en la papelera)
    const bloques = registrosPorBloque
      .filter(r => r.hora_inicio && r.hora_fin)
      .map(r => ({ fecha: r.fecha, colaborador_id: r.colaborador_id, hora_inicio: r.hora_inicio, hora_fin: r.hora_fin }));
    if (bloques.length > 0) {
      await supabase.from('historico_bloques').insert(bloques);
    }
  } catch {
    // si la tabla historico_bloques aún no existe (falta la migración), no rompe la carga del Excel
  }

  // v1.56.1: YA NO se borran bloques viejos automáticamente (el histórico se conserva completo).

  return {
    insertados: count ?? filas.length
  };
}

/**
 * Fecha del registro más reciente guardado en el Histórico (no
 * necesariamente "ayer" — por ejemplo, si el domingo no se trabaja, el
 * último registro puede ser del sábado). Se usa para que la pestaña de
 * Rendimientos abra mostrando el día pendiente de revisar, no un día
 * vacío.
 */
export async function getUltimaFechaHistorico() {
  const { data, error } = await supabase
    .from('rendimiento_historico')
    .select('fecha')
    .order('fecha', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.fecha || null;
}

/**
 * Cuántos días distintos hay guardados en el Histórico en total (sin
 * filtro) — para que se vea con claridad que nada se está perdiendo,
 * aunque la vista por defecto solo muestre el último día.
 */
export async function getResumenHistoricoCompleto() {
  const { data, error } = await supabase.from('rendimiento_historico').select('fecha');
  if (error) throw error;
  const fechas = [...new Set((data || []).map(r => r.fecha))];
  return {
    totalDias: fechas.length,
    totalRegistros: (data || []).length,
    primeraFecha: fechas.sort()[0] || null,
    ultimaFecha: fechas.sort().reverse()[0] || null
  };
}

/**
 * Descuento de tiempo (almuerzo) para UN día específico, si existe. Si ese
 * día no tiene su propia fila, devuelve null y hay que usar la config
 * general (cfg.descansosActivosHistorico/Actual). "tipo" es 'historico' o 'actual'.
 */
export async function getDescansosDia(fecha, tipo) {
  try {
    const { data, error } = await supabase
      .from('descansos_diarios')
      .select('activos, descansos')
      .eq('fecha', fecha)
      .eq('tipo', tipo)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return { activos: data.activos, descansos: data.descansos || [] };
  } catch {
    return null; // si la tabla todavía no existe, se usa la config general sin romper nada
  }
}

/** Descuentos por día de un RANGO de fechas, ya como mapa "fecha_tipo" -> {activos, descansos}. */
export async function getDescansosDiariosRango(fechas, tipo) {
  if (!fechas || fechas.length === 0) return new Map();
  try {
    const { data, error } = await supabase
      .from('descansos_diarios')
      .select('fecha, activos, descansos')
      .eq('tipo', tipo)
      .in('fecha', fechas);
    if (error) throw error;
    return new Map((data || []).map(d => [d.fecha, { activos: d.activos, descansos: d.descansos || [] }]));
  } catch {
    return new Map();
  }
}

/** Guarda (o reemplaza) el descuento de un día puntual — solo afecta esa fecha. */
export async function setDescansosDia(fecha, tipo, activos, descansos) {
  const { error } = await supabase.from('descansos_diarios').upsert({
    fecha,
    tipo,
    activos,
    descansos
  }, { onConflict: 'fecha,tipo' });
  if (error) throw error;
}

/** Quita el descuento puntual de un día — vuelve a usar la config general. */
export async function quitarDescansosDia(fecha, tipo) {
  const { error } = await supabase.from('descansos_diarios').delete().eq('fecha', fecha).eq('tipo', tipo);
  if (error) throw error;
}

/**
 * Trae el horario real (hora de entrada más temprana y hora de salida más
 * tardía) que se registró para una persona en un día específico — para que
 * al editar el tiempo trabajado, el formulario ya venga con el horario que
 * de verdad se cargó ese día, no un horario genérico fijo.
 */
export async function getRangoHorarioHistorico(fecha, colaboradorId) {
  try {
    const { data, error } = await supabase
      .from('historico_bloques')
      .select('hora_inicio, hora_fin')
      .eq('fecha', fecha)
      .eq('colaborador_id', colaboradorId);
    if (error) throw error;
    if (!data || data.length === 0) return null;
    const horaInicio = data.map(b => b.hora_inicio).sort()[0];
    const horaFin = data.map(b => b.hora_fin).sort()[data.length - 1];
    return { horaInicio: horaInicio.slice(0, 5), horaFin: horaFin.slice(0, 5) };
  } catch {
    return null;
  }
}

export async function getHistorico({
  fecha,
  desde,
  hasta,
  colaboradorId
} = {}) {
  // v1.56.5: se lee POR PÁGINAS (Supabase corta en 1.000 filas; antes el Histórico se quedaba con los 1.000 registros más recientes)
  const armar = () => {
    let query = supabase.from('rendimiento_historico').select(SELECT_HISTORICO).order('fecha', { ascending: false }).order('id', { ascending: true });
    if (fecha) query = query.eq('fecha', fecha);
    if (desde) query = query.gte('fecha', desde);
    if (hasta) query = query.lte('fecha', hasta);
    if (colaboradorId != null) query = query.eq('colaborador_id', colaboradorId);       // solo una persona (Tablero integrado del colaborador)
    return query;
  };
  const data = await paginar(armar);
  const filas = (data || []).map(aplanar).map(conRendimientoReal);
  if (filas.length === 0) return filas;

  // Recalcula el tiempo trabajado EN VIVO con la config de descansos actual,
  // usando los bloques de hora originales guardados al subir el Excel. Si un
  // día/persona no tiene bloques guardados (ej. se editó manualmente antes de
  // esta función existir), se deja el valor que ya estaba guardado.
  try {
    const fechas = [...new Set(filas.map(f => f.fecha))];
    // por páginas y por tandas de fechas (la lista de fechas puede ser larga)
    const bloquesData = [];
    for (let i = 0; i < fechas.length; i += 60) {
      const tanda = fechas.slice(i, i + 60);
      bloquesData.push(...await paginar(() => {
        let c = supabase.from('historico_bloques').select('fecha,colaborador_id,hora_inicio,hora_fin').in('fecha', tanda).order('fecha').order('colaborador_id').order('hora_inicio');
        if (colaboradorId != null) c = c.eq('colaborador_id', colaboradorId);
        return c;
      }));
    }

    if (bloquesData && bloquesData.length > 0) {
      const cfg = await getConfig();
      const descansos = cfg.descansosActivosHistorico ? cfg.descansosHistorico : [];
      const descansosPorFecha = await getDescansosDiariosRango(fechas, 'historico');
      const mapaBloques = new Map();
      for (const b of bloquesData) {
        const key = `${b.fecha}_${b.colaborador_id}`;
        if (!mapaBloques.has(key)) mapaBloques.set(key, []);
        mapaBloques.get(key).push(b);
      }
      for (const f of filas) {
        const key = `${f.fecha}_${f.colaborador_id}`;
        const bloques = mapaBloques.get(key);
        if (!bloques || bloques.length === 0) continue;
        const descansosDelDia = descansosPorFecha.has(f.fecha)
          ? (descansosPorFecha.get(f.fecha).activos ? descansosPorFecha.get(f.fecha).descansos : [])
          : descansos;
        let minutos = 0;
        for (const b of bloques) {
          const brutos = minutosEntreBloque(b.hora_inicio, b.hora_fin);
          const descuento = minutosDescansoAplicable(b.hora_inicio, b.hora_fin, descansosDelDia);
          minutos += Math.max(0, brutos - descuento);
        }
        f.tiempo_trabajado_min = minutos;
        const { tiempoRealMin, tiempoRealHoras, rendimiento } = calcularRendimientoReal(f.total_tallos, minutos, f.tiempo_no_productivo_min);
        f.tiempo_real_min = tiempoRealMin;
        f.tiempo_real_horas = tiempoRealHoras;
        f.rendimiento = rendimiento;
      }
    }
  } catch {
    // si historico_bloques todavía no existe (falta la migración), se usan los valores ya guardados sin romper nada
  }

  return filas;
}
/** v1.56.3 · Los botones grandes de eliminar (Histórico, Snapshot, vaciar, depurar) piden la CLAVE; la base la revisa,
 *  anota quién lo hizo y guarda todo en la papelera (se puede recuperar desde Auditoría). */
export async function borrarConClave(accion, clave, detalle = {}) {
  const { data, error } = await supabase.rpc('borrar_con_clave', { p_accion: accion, p_clave: clave, p_detalle: detalle });
  if (error) {
    if (/borrar_con_clave|schema cache|Could not find/i.test(error.message || '')) throw new Error('Falta correr en Supabase (base PRINCIPAL) el SQL de protección v1.56.3 para poder eliminar con clave.');
    throw error;
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
export async function borrarTablaHistorico(clave) { return borrarConClave('historico', clave); }
export async function actualizarRegistroHistorico(id, cambios) {
  const permitido = (({
    fecha,
    tiempo_trabajado_min,
    tiempo_no_productivo_min,
    total_tallos,
    total_ramos
  }) => ({
    fecha,
    tiempo_trabajado_min,
    tiempo_no_productivo_min,
    total_tallos,
    total_ramos
  }))(cambios);
  Object.keys(permitido).forEach(k => permitido[k] === undefined && delete permitido[k]);

  // Si se está editando manualmente el tiempo trabajado, reemplazamos el
  // bloque de hora de esa persona/día por el que acaba de escribir (si dio
  // hora inicio y fin) — así, si más adelante cambia la configuración de
  // descansos, este registro también se sigue recalculando solo. Si no dio
  // horas (edición antigua sin horario), simplemente se borran los bloques
  // para que el valor manual quede firme.
  if (permitido.tiempo_trabajado_min !== undefined) {
    try {
      const { data: filaActual } = await supabase.from('rendimiento_historico').select('fecha,colaborador_id').eq('id', id).single();
      if (filaActual) {
        await supabase.from('historico_bloques').delete().eq('fecha', filaActual.fecha).eq('colaborador_id', filaActual.colaborador_id);
        if (cambios.hora_inicio && cambios.hora_fin) {
          await supabase.from('historico_bloques').insert({
            fecha: filaActual.fecha,
            colaborador_id: filaActual.colaborador_id,
            hora_inicio: cambios.hora_inicio,
            hora_fin: cambios.hora_fin,
          });
        }
      }
    } catch { /* si historico_bloques no existe todavía, no rompe la edición */ }
  }

  const {
    error
  } = await supabase.from('rendimiento_historico').update(permitido).eq('id', id);
  if (error) throw error;
}
/** Pasa registros del Histórico de una persona a otra (una persona que cambió de código en el Excel y quedó como «otra persona»).
 *  - fecha: si se da, solo se mueve el registro de ese día; si no, todos los de la persona.
 *  - unir: si la persona destino ya tiene registro ese mismo día, suma tallos y tiempos en vez de frenar.
 *  Mueve también los bloques de hora (para que el rendimiento se siga calculando bien). No usa SQL nuevo: solo las reglas de edición del Histórico. */
export async function reasignarHistorico({ origenId, destinoId, fecha = null, unir = false }) {
  origenId = Number(origenId); destinoId = Number(destinoId);
  if (!origenId || !destinoId || origenId === destinoId) throw new Error('Elige una persona distinta a la actual.');
  let q = supabase.from('rendimiento_historico').select('id,fecha,total_tallos,total_ramos,tiempo_trabajado_min,tiempo_no_productivo_min').eq('colaborador_id', origenId);
  if (fecha) q = q.eq('fecha', fecha);
  const { data: filas, error: e1 } = await q;
  if (e1) throw e1;
  if (!filas?.length) return { movidos: 0, unidos: 0 };
  const fechas = filas.map(f => f.fecha);
  const { data: existentes, error: e2 } = await supabase.from('rendimiento_historico').select('id,fecha,total_tallos,total_ramos,tiempo_trabajado_min,tiempo_no_productivo_min').eq('colaborador_id', destinoId).in('fecha', fechas);
  if (e2) throw e2;
  const choque = new Map((existentes || []).map(x => [x.fecha, x]));
  if (choque.size && !unir) { const err = new Error('Esa persona ya tiene registro en: ' + [...choque.keys()].sort().join(', ') + '. Marca «sumar si ya tiene registro ese día» o elige solo un día.'); err.conflictos = [...choque.keys()]; throw err; }
  let movidos = 0, unidos = 0;
  const sumar = (a, b) => (a == null && b == null ? null : (Number(a) || 0) + (Number(b) || 0));
  for (const f of filas) {
    const dest = choque.get(f.fecha);
    if (dest) {
      const { error } = await supabase.from('rendimiento_historico').update({ total_tallos: sumar(dest.total_tallos, f.total_tallos), total_ramos: sumar(dest.total_ramos, f.total_ramos), tiempo_trabajado_min: sumar(dest.tiempo_trabajado_min, f.tiempo_trabajado_min), tiempo_no_productivo_min: sumar(dest.tiempo_no_productivo_min, f.tiempo_no_productivo_min) }).eq('id', dest.id);
      if (error) throw error;
      const { error: ed } = await supabase.from('rendimiento_historico').delete().eq('id', f.id);
      if (ed) throw ed;
      unidos++;
    } else {
      const { error } = await supabase.from('rendimiento_historico').update({ colaborador_id: destinoId }).eq('id', f.id);
      if (error) throw error;
      movidos++;
    }
  }
  try {   // los bloques de hora acompañan a la persona (si la tabla no existe todavía, no rompe)
    let qb = supabase.from('historico_bloques').update({ colaborador_id: destinoId }).eq('colaborador_id', origenId);
    qb = fecha ? qb.eq('fecha', fecha) : qb.in('fecha', fechas);
    await qb;
  } catch { /* sin bloques */ }
  return { movidos, unidos };
}
export async function eliminarRegistroHistorico(id) {
  const {
    error
  } = await supabase.from('rendimiento_historico').delete().eq('id', id);
  if (error) throw error;
}
export async function reemplazarActual(registros) {
  await asegurarPersonas(registros);
  const filas = registros.filter(r => r.hora_inicio && r.hora_fin).map(({
    colaborador,
    ...resto
  }) => resto);
  const {
    error: errDel
  } = await supabase.from('rendimiento_actual').delete().neq('id', 0);
  if (errDel) throw errDel;
  if (filas.length === 0) return {
    insertados: 0
  };
  const {
    error,
    count
  } = await supabase.from('rendimiento_actual').insert(filas, {
    count: 'exact'
  });
  if (error) throw error;
  const horasGuardadas = await guardarHorasTurno(filas);   // las horas quedan guardadas aparte
  return {
    insertados: count ?? filas.length,
    horasGuardadas
  };
}
/** Las horas del Turno Actual se guardan aparte para poder evaluar la evolución del día (se borran solas a las 10 a. m. del día siguiente). Si la tabla aún no existe, no se rompe nada. */
export async function guardarHorasTurno(filas) {
  try {
    if (!filas.length) return true;
    const regs = filas.map(r => ({ fecha: r.fecha, colaborador_id: r.colaborador_id, hora_inicio: r.hora_inicio, hora_fin: r.hora_fin, total_tallos: r.total_tallos ?? 0, tiempo_trabajado_min: r.tiempo_trabajado_min ?? null, rend_tallos: r.rend_tallos ?? 0, guardado_en: new Date().toISOString() }));
    const { error } = await supabase.from('turno_actual_horas').upsert(regs, { onConflict: 'fecha,colaborador_id,hora_inicio' });
    return !error;
  } catch { return false; /* sin la tabla (falta el SQL 34) se sigue con lo que hay en rendimiento_actual */ }
}
/** ¿Existe la tabla donde se guardan las horas del día? (si no, falta correr el SQL del turno). */
export async function tablaHorasTurnoLista() {
  try { const { error } = await supabase.from('turno_actual_horas').select('fecha', { head: true, count: 'exact' }).limit(1); return !error; } catch { return false; }
}
const COLS_HORA = 'fecha,colaborador_id,hora_inicio,hora_fin,total_tallos,tiempo_trabajado_min,rend_tallos';
const delDiaReciente = filas => { const dia = filas.reduce((m, r) => (String(r.fecha) > m ? String(r.fecha) : m), ''); return filas.filter(r => String(r.fecha) === dia); };
/** Las horas del turno de HOY de una persona (del reporte actual y de las guardadas), solo del día más reciente. Alimenta «Hoy, hora a hora» del TIC. */
export async function getHorasPersonaHoy(colaboradorId) {
  const [a, g] = await Promise.all([
    supabase.from('rendimiento_actual').select(COLS_HORA).eq('colaborador_id', colaboradorId),
    supabase.from('turno_actual_horas').select(COLS_HORA).eq('colaborador_id', colaboradorId).then(r => r, () => ({ data: [], error: true }))
  ]);
  if (a.error) throw a.error;
  return delDiaReciente(fusionarHoras(a.data || [], g.error ? [] : g.data || []));
}
/** Las horas de hoy de TODAS las personas (con su nombre): para ver quién va bajando. */
export async function getHorasTodosHoy() {
  const [a, g] = await Promise.all([
    supabase.from('rendimiento_actual').select(`${COLS_HORA},personas(nombre)`),
    supabase.from('turno_actual_horas').select(`${COLS_HORA},personas(nombre)`).limit(20000).then(r => r, () => ({ data: [], error: true }))
  ]);
  if (a.error) throw a.error;
  return delDiaReciente(fusionarHoras(a.data || [], g.error ? [] : g.data || []));
}
export async function getHorasTurno() {
  try { const { data, error } = await supabase.from('turno_actual_horas').select('fecha,colaborador_id,hora_inicio,hora_fin,total_tallos,tiempo_trabajado_min,rend_tallos,personas(nombre)').limit(20000); return error ? [] : data || []; } catch { return []; }
}
/** A las 10 a. m. el Turno Actual del día anterior se borra (solo el Turno Actual). Devuelve cuántos registros borró. */
export async function limpiarTurnoActual() {
  try { const { data, error } = await supabase.rpc('limpiar_turno_actual'); return error ? 0 : Number(data) || 0; } catch { return 0; }
}
export async function getActual({
  fecha
} = {}) {
  let query = supabase.from('rendimiento_actual').select(SELECT_ACTUAL).order('hora_inicio');
  if (fecha) query = query.eq('fecha', fecha);
  const {
    data,
    error
  } = await query;
  if (error) throw error;
  const cfg = await getConfig();
  const descansos = cfg.descansosActivosActual ? cfg.descansosActual : [];
  const fechasEnActual = [...new Set((data || []).map(r => r.fecha))];
  const descansosPorFecha = await getDescansosDiariosRango(fechasEnActual, 'actual');
  return (data || []).map(aplanar).map(r => {
    const descansosDelDia = descansosPorFecha.has(r.fecha)
      ? (descansosPorFecha.get(r.fecha).activos ? descansosPorFecha.get(r.fecha).descansos : [])
      : descansos;
    const bloque = calcularRendimientoBloque(r.total_tallos, r.hora_inicio, r.hora_fin, descansosDelDia);
    return {
      ...r,
      tiempo_trabajado_min: bloque.minutos,
      tiempo_real_horas: bloque.horas,
      rendimiento: bloque.rendimiento
    };
  });
}
export async function borrarTablaActual(clave) { return borrarConClave('actual', clave); }
export async function actualizarRegistroActual(id, cambios) {
  const permitido = (({
    fecha,
    hora_inicio,
    hora_fin,
    tiempo_trabajado_min,
    total_tallos,
    total_ramos,
    mesa
  }) => ({
    fecha,
    hora_inicio,
    hora_fin,
    tiempo_trabajado_min,
    total_tallos,
    total_ramos,
    mesa
  }))(cambios);
  Object.keys(permitido).forEach(k => permitido[k] === undefined && delete permitido[k]);
  const {
    error
  } = await supabase.from('rendimiento_actual').update(permitido).eq('id', id);
  if (error) throw error;
}
export async function eliminarRegistroActual(id) {
  const {
    error
  } = await supabase.from('rendimiento_actual').delete().eq('id', id);
  if (error) throw error;
}
export async function eliminarPersonaDeActual(colaboradorId) {
  const {
    error
  } = await supabase.from('rendimiento_actual').delete().eq('colaborador_id', colaboradorId);
  if (error) throw error;
}

/** Personas en sus días de FORMACIÓN: no cuentan en el Ranking ni en las alertas de bajo rendimiento (módulo Formación). Si la tabla no existe, no se quita a nadie. */
async function sinFormacion(filas, fecha) {
  try { const { quitarEnFormacion } = await import('./formacion'); return await quitarEnFormacion(filas, { fecha }); } catch { return filas; }
}
export async function getRankingDia(fecha) {
  const filas = await sinFormacion(await getHistorico({
    fecha
  }), fecha);
  const lista = filas.map(r => ({
    colaborador_id: r.colaborador_id,
    colaborador: r.colaborador,
    totalTallos: r.total_tallos || 0,
    totalRamos: r.total_ramos || 0,
    tiempoMin: r.tiempo_trabajado_min || 0,
    promedioRend: r.rendimiento || 0,
    bloques: 1
  })).sort((a, b) => b.promedioRend - a.promedioRend);
  const rendimientoPromedioGeneral = lista.length > 0 ? Math.round(lista.reduce((s, p) => s + p.promedioRend, 0) / lista.length) : 0;
  return {
    lista,
    rendimientoPromedioGeneral
  };
}
export async function getTendenciaHistorico() {
  const hoy = new Date();
  const desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const fechaInicio = desde.toISOString().slice(0, 10);
  const {
    data,
    error
  } = await supabase.from('rendimiento_historico').select('fecha,total_tallos').gte('fecha', fechaInicio).order('fecha', {
    ascending: true
  });
  if (error) throw error;
  const mapa = new Map();
  for (const r of data || []) {
    mapa.set(r.fecha, (mapa.get(r.fecha) || 0) + (r.total_tallos || 0));
  }
  const fechas = [...mapa.keys()].sort();
  return {
    categorias: fechas.map(f => new Date(f + 'T00:00:00').toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short'
    })),
    valores: fechas.map(f => mapa.get(f))
  };
}
export async function getRankingRango(fechaInicio, fechaFin) {
  const {
    data,
    error
  } = await supabase.from('rendimiento_historico').select(SELECT_HISTORICO).gte('fecha', fechaInicio).lte('fecha', fechaFin);
  if (error) throw error;
  const filas = await sinFormacion((data || []).map(aplanar).map(conRendimientoReal), r => r.fecha);
  const mapa = new Map();
  for (const r of filas) {
    if (!r.tiempo_trabajado_min) continue;
    const key = r.colaborador_id;
    if (!mapa.has(key)) mapa.set(key, {
      colaborador_id: key,
      colaborador: r.colaborador,
      totalTallos: 0,
      totalRamos: 0,
      sumaRend: 0,
      dias: 0
    });
    const acc = mapa.get(key);
    acc.totalTallos += r.total_tallos || 0;
    acc.totalRamos += r.total_ramos || 0;
    acc.sumaRend += r.rendimiento || 0;
    acc.dias += 1;
  }
  const lista = [...mapa.values()].map(a => ({
    ...a,
    promedioRend: a.dias > 0 ? Math.round(a.sumaRend / a.dias) : 0,
    bloques: a.dias
  })).sort((a, b) => b.promedioRend - a.promedioRend);
  const rendimientoPromedioGeneral = lista.length > 0 ? Math.round(lista.reduce((s, p) => s + p.promedioRend, 0) / lista.length) : 0;
  return {
    lista,
    rendimientoPromedioGeneral,
    diasConDatos: new Set(filas.map(f => f.fecha)).size
  };
}
export async function getRankingHoraAHora(fecha) {
  const filas = await getActual({
    fecha
  });
  const cfg = await getConfig();
  const descansos = cfg.descansosActivosActual ? cfg.descansosActual : [];
  const descansosPorFecha = await getDescansosDiariosRango([fecha], 'actual');
  const agregado = await sinFormacion(agregarTurnoActualPorPersona(filas, descansos, descansosPorFecha), fecha || filas[0]?.fecha || new Date().toISOString().slice(0, 10));
  const lista = agregado.map(a => ({
    colaborador_id: a.colaborador_id,
    colaborador: a.colaborador,
    totalTallos: a.total_tallos,
    totalRamos: a.total_ramos,
    promedioRend: a.rendimiento,
    bloques: 1
  })).sort((a, b) => b.promedioRend - a.promedioRend);
  const rendimientoPromedioGeneral = lista.length > 0 ? Math.round(lista.reduce((s, p) => s + p.promedioRend, 0) / lista.length) : 0;
  return {
    lista,
    rendimientoPromedioGeneral
  };
}
export async function getAlertasBajoRendimiento({
  dias = 5,
  minimoDiasSeguidos = 3
} = {}) {
  const hoy = new Date();
  const fechas = [];
  for (let i = 1; i <= dias; i++) {
    const d = new Date(hoy);
    d.setDate(d.getDate() - i);
    fechas.push(d.toISOString().slice(0, 10));
  }
  const fechaInicio = fechas[fechas.length - 1];
  const fechaFin = fechas[0];
  const {
    data,
    error
  } = await supabase.from('rendimiento_historico').select(SELECT_HISTORICO).gte('fecha', fechaInicio).lte('fecha', fechaFin).order('fecha', {
    ascending: true
  });
  if (error) throw error;
  const filas = await sinFormacion((data || []).map(aplanar).map(conRendimientoReal).filter(r => r.tiempo_trabajado_min), r => r.fecha);
  const metaCfg = await getConfig();
  const porPersona = new Map();
  for (const r of filas) {
    if (!porPersona.has(r.colaborador_id)) porPersona.set(r.colaborador_id, {
      colaborador: r.colaborador,
      dias: []
    });
    const pct = metaCfg.metaHora > 0 ? Math.round(r.rendimiento / metaCfg.metaHora * 10000) / 100 : 0;
    porPersona.get(r.colaborador_id).dias.push({
      fecha: r.fecha,
      rendimiento: r.rendimiento,
      pct,
      bajo: pct < 90
    });
  }
  const alertas = [];
  for (const [colaboradorId, info] of porPersona) {
    let racha = 0;
    for (let i = info.dias.length - 1; i >= 0; i--) {
      if (info.dias[i].bajo) racha++;else break;
    }
    if (racha >= minimoDiasSeguidos) {
      const ultimos = info.dias.slice(-racha);
      const promedioRend = Math.round(ultimos.reduce((s, d) => s + d.rendimiento, 0) / ultimos.length);
      alertas.push({
        colaborador_id: colaboradorId,
        colaborador: info.colaborador,
        diasSeguidos: racha,
        promedioRend,
        ultimaFecha: info.dias[info.dias.length - 1].fecha
      });
    }
  }
  return alertas.sort((a, b) => b.diasSeguidos - a.diasSeguidos);
}
export async function getAlmacenamientoUsadoMB() {
  const {
    data,
    error
  } = await supabase.rpc('almacenamiento_usado_mb');
  if (error) throw error;
  return Number(data) || 0;
}

/**
 * Borra los bloques de hora del Histórico más viejos que `diasRetencion`
 * días. El tiempo trabajado ya calculado se queda guardado tal cual en
 * rendimiento_historico (no se pierde nada visible) — solo se libera el
 * detalle por bloque, que ya no hace falta recalcular para días tan
 * antiguos. Esto evita que la tabla historico_bloques crezca sin control.
 */
export async function limpiarBloquesAntiguos() {
  // v1.56.1: el histórico (incluidos sus bloques de hora) es permanente; esta función ya no borra nada.
  return 0;
}
export async function getHistoricoCompleto() {
  return getHistorico({});
}
export async function getActualCompleto() {
  return getActual({});
}
export async function getPersonasCompleto() {
  const {
    data,
    error
  } = await traerTodas(() => supabase.from('personas').select('id, nombre').order('id'));
  if (error) throw error;
  return data || [];
}
export async function getMetasDiariasCompleto() {
  try {
    const {
      data,
      error
    } = await supabase.from('metas_diarias').select('fecha, meta_tallos').order('fecha', {
      ascending: false
    });
    if (error) throw error;
    return data || [];
  } catch {
    return [];
  }
}


/**
 * Código (mesa) de cada persona, para cuando todavía no está guardado en el catálogo de Personas.
 * Se toma del Turno Actual (lo más reciente) y, si no está, del último histórico. Devuelve Map(id → código más corto).
 */
export async function getCodigosPorPersona() {
  const mapa = new Map();
  const [hist, act] = await Promise.all([
    supabase.from('rendimiento_historico').select('colaborador_id, codigos, fecha').not('codigos', 'is', null).order('fecha', { ascending: false }).limit(4000),
    supabase.from('rendimiento_actual').select('colaborador_id, mesa').not('mesa', 'is', null).limit(2000)
  ]);
  for (const r of hist.data || []) {
    if (mapa.has(r.colaborador_id)) continue;
    const c = codigoMasCorto(r.codigos);
    if (c) mapa.set(r.colaborador_id, c);
  }
  for (const r of act.data || []) mapa.set(r.colaborador_id, String(r.mesa));
  return mapa;
}

/**
 * Último día con registros de cada persona en las últimas `dias` jornadas (Histórico + Turno Actual).
 * Se usa al revisar quién pasaría a inactiva: si alguien trabajó hace poco, la app lo avisa y propone dejarlo activo.
 * → Map(colaborador_id → 'AAAA-MM-DD')
 */
export async function getUltimoRegistroReciente(dias = 21) {
  const d = new Date(); d.setDate(d.getDate() - dias);
  const desde = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const mapa = new Map();
  const PAG = 1000;
  for (let i = 0; i < 50; i++) {                                     // por páginas: la base entrega como mucho 1000 filas por consulta
    const { data, error } = await supabase.from('rendimiento_historico').select('colaborador_id, fecha').gte('fecha', desde)
      .order('fecha', { ascending: false }).range(i * PAG, i * PAG + PAG - 1);
    if (error) throw error;
    for (const r of data || []) if (!mapa.has(r.colaborador_id) || mapa.get(r.colaborador_id) < r.fecha) mapa.set(r.colaborador_id, r.fecha);
    if (!data || data.length < PAG) break;
  }
  try {                                                              // quien está en el Turno Actual trabajó hoy
    const { data } = await supabase.from('rendimiento_actual').select('colaborador_id');
    const hoy = new Date(); const h = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    for (const r of data || []) mapa.set(r.colaborador_id, h);
  } catch { /* sin Turno Actual: solo el Histórico */ }
  return mapa;
}

/** v1.56.5 · Cuántas filas tiene una tabla, contadas en la base (sin traerlas). */
export async function contarFilas(tabla) {
  const { count, error } = await supabase.from(tabla).select('*', { count: 'exact', head: true });
  if (error) throw error;
  return count || 0;
}
