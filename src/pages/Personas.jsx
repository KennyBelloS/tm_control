import { conTarea } from '../lib/actualizacionApp';
import { useMensajeToast } from '../lib/useMensajeToast';
import { useEffect, useMemo, useRef, useState } from 'react';
import PlanoMesas from '../components/PlanoMesas';
import PageHeader from '../components/PageHeader';
import { useSesion } from '../lib/useSesion';
import { puedeEditar, puedeVer } from '../lib/roles';
import { leerRolesPersonas, guardarRolPersona, ROLES_PERSONA, textoError as textoErrorEmp } from '../lib/empaque/datos';
import { listarPersonasModulo, agregarPersonasNomina, renombrarPersonas, recuperarFichaOculta, unirPersonas, insertarPersonasDesdeExcel, guardarMesasPersonas, agregarPersonaManual, actualizarPersonaModulo, cambiarActivoPersona, eliminarPersonaModulo, getHorasTotalesPorPersona, getUltimoRegistroReciente, actualizarActivos, marcarNoEliminar, eliminarInactivasVencidas, eliminarPersonasOtrasAreas } from '../lib/db';
import { parsearReportePersonas } from '../lib/excel';
import { parsearPersonasPdf } from '../lib/personasPdf';
import { extraerLineasPdf, validarArchivoPdf } from '../lib/pdfTexto';
import { esFilaMesaLegada, coincidePersona, esSinCodigo, idSinCodigo, planCompleto, estadoRetencion, MESES_RETENCION_INACTIVAS, AREAS_NOMINA, repetidasSinCodigo, cuadrarConNomina, codigosRepetidos, contienePalabras } from '../lib/personasUtil';
import { esLibroNomina, leerNomina } from '../lib/nominaActivos';
import { validarArchivoExcel, limpiarTexto } from '../lib/seguridad';
import { EstadoVacio, FilasEsqueleto } from '../components/Estados';
import { mesaTexto, mesaVisible } from '../lib/mesa';
import { listarFormaciones, periodoFormacion, fechasFormacion, hoyISO as hoyForm } from '../lib/formacion';

const UMBRAL_POCA_ACTIVIDAD_HORAS = 10;
const DIAS_RECIENTES = 21;                                   // 3 semanas: si alguien tiene registros en este plazo, se avisa antes de inactivarlo
const haceDias = iso => { const h = new Date(); h.setHours(12, 0, 0, 0); const d = Math.round((h - new Date(`${iso}T12:00:00`)) / 86400000); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };
const fechaCorta = iso => { const [y, m, d] = String(iso).split('-'); return `${d}/${m}/${y}`; };

export default function Personas() {
  const { sesion } = useSesion();
  const puedeModificar = puedeEditar(sesion);

  const verEmpaque = puedeVer(sesion?.rol, 'empaque');
  const [rolesEmp, setRolesEmp] = useState(() => new Map());          // rol de cada persona en Empaque (base de Bonificaciones); solo lo ven quienes tienen Empaque
  useEffect(() => { if (verEmpaque) leerRolesPersonas().then(setRolesEmp).catch(() => {}); }, [verEmpaque]);
  const cambiarRolEmp = async (p, rol) => {
    const antes = rolesEmp.get(Number(p.id));
    setRolesEmp(m => { const n = new Map(m); if (rol) n.set(Number(p.id), rol); else n.delete(Number(p.id)); return n; });
    try { await guardarRolPersona(Number(p.id), p.nombre, rol); setMensaje({ tipo: 'ok', texto: `${p.nombre}: rol de empaque ${rol ? ROLES_PERSONA.find(r => r[0] === rol)?.[1] : 'quitado'}` }); }
    catch (e) { setRolesEmp(m => { const n = new Map(m); if (antes) n.set(Number(p.id), antes); else n.delete(Number(p.id)); return n; }); setMensaje({ tipo: 'err', texto: textoErrorEmp(e) }); }
  };
  const [personas, setPersonas] = useState([]);
  // Estado «En formación» (módulo Formación): quien tiene una formación abierta, con el día en que va
  const [enFormacion, setEnFormacion] = useState(new Map());
  useEffect(() => { let vivo = true; listarFormaciones().then(r => { if (!vivo) return; const hoy = hoyForm(), m = new Map();
    for (const f of r.filas) if (f.estado === 'formacion') { const fe = fechasFormacion(f.fecha_inicio, Number(f.dias) || 10); m.set(Number(f.persona_id), { dia: Math.max(1, fe.filter(x => x <= hoy).length), n: fe.length, hasta: periodoFormacion(f).hasta }); } else if (f.estado === 'nacional' && f.fecha_ingreso) m.set(Number(f.persona_id), { nacional: true, desde: String(f.fecha_ingreso).slice(0, 10) });
    setEnFormacion(m); }).catch(() => {}); return () => { vivo = false; }; }, []);
  const [horasPorPersona, setHorasPorPersona] = useState(new Map());
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [buscarPor, setBuscarPor] = useState('todo');           // v1.57.4: 'todo' | 'nombre' | 'codigo' (mesa) | 'id' (Emp.Cod)
  const [filtroEstado, setFiltroEstado] = useState('activas');   // 'activas' | 'inactivas' | 'todas'
  const [soloPocaActividad, setSoloPocaActividad] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  useMensajeToast(mensaje);
  const [procesando, setProcesando] = useState(false);
  const fileRef = useRef(null);
  const [revision, setRevision] = useState(null);          // listado subido, esperando que se revise quién pasa a inactiva
  const [confirmaMuchas, setConfirmaMuchas] = useState(false);
  const [mantener, setMantener] = useState(() => new Set());   // personas que se dejan activas aunque el archivo diga lo contrario
  const [agregarNomina, setAgregarNomina] = useState(true);     // agregar al catálogo las ACTIVAS de la nómina que no están (manufactura/empaque)
  const [agregarHistorico, setAgregarHistorico] = useState(true); // v1.53.4: el histórico (RETIRADO) entra como INACTIVA
  const [limiteFilas, setLimiteFilas] = useState(300);           // v1.53.4: con el histórico pueden ser miles: se pintan de a 300
  const [cuadre, setCuadre] = useState(null);                   // v1.53.4: cuadre Excel ↔ app que hace la propia app al subir
  const [activarInact, setActivarInact] = useState(true);       // v1.53.3: activar a las que la nómina dice ACTIVO y en la app están inactivas (lo decide quien sube)
  const [ponerNombre, setPonerNombre] = useState(true);         // v1.53.3: poner el nombre de la nómina a quien tiene su ID con otro nombre
  const [revVencidas, setRevVencidas] = useState(false);

  const [mostrarFormManual, setMostrarFormManual] = useState(false);
  const [nuevoEmpCod, setNuevoEmpCod] = useState('');
  const [nuevaMesa, setNuevaMesa] = useState('');
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoRol, setNuevoRol] = useState('');

  const [editandoId, setEditandoId] = useState(null);
  const [borrador, setBorrador] = useState({});

  async function cargar() {
    setCargando(true);
    try {
      const [r, h] = await Promise.all([listarPersonasModulo(), getHorasTotalesPorPersona()]);
      setPersonas(r);
      setHorasPorPersona(h);
    } catch (e) {
      setMensaje({ tipo: 'err', texto: e.message });
    } finally {
      setCargando(false);
    }
  }
  useEffect(() => { cargar(); }, []);

  // Filas guardadas por una versión anterior con la mesa como id: se esconden (las corrige el SQL).
  const vigentes = useMemo(() => personas.filter(p => !esFilaMesaLegada(p)), [personas]);     // sin avisos: esas filas simplemente no se muestran

  const personasFiltradas = useMemo(() => {
    let base = vigentes;
    // v1.53.3: al BUSCAR se busca en todas (activas e inactivas): antes, si la persona estaba inactiva y el filtro en «Activas», no salía.
    if (busqueda.trim() && filtroEstado !== 'formacion') { /* todas */ }
    else if (filtroEstado === 'activas') base = base.filter(p => p.activo);
    else if (filtroEstado === 'inactivas') base = base.filter(p => !p.activo);
    else if (filtroEstado === 'formacion') base = base.filter(p => enFormacion.has(Number(p.id)));
    if (soloPocaActividad) base = base.filter(p => (horasPorPersona.get(p.id) || 0) < UMBRAL_POCA_ACTIVIDAD_HORAS);
    const q = busqueda.trim();
    if (q) base = base.filter(p => coincideBusqueda(p, q, buscarPor));
    return [...base].sort((a, b) => (horasPorPersona.get(a.id) || 0) - (horasPorPersona.get(b.id) || 0));
  }, [vigentes, busqueda, buscarPor, filtroEstado, soloPocaActividad, horasPorPersona, enFormacion]);
  useEffect(() => { setLimiteFilas(300); }, [busqueda, buscarPor, filtroEstado, soloPocaActividad]);
  // v1.57.4: códigos (mesa) repetidos entre activas → alerta arriba de la tabla
  const repetidos = useMemo(() => codigosRepetidos(vigentes), [vigentes]);
  // Respuesta exacta al buscar por código o por Emp.Cod: quién es (o que nadie lo tiene, o que está repetido)
  const respuestaExacta = useMemo(() => {
    const q = busqueda.trim();
    if (!q || (buscarPor !== 'codigo' && buscarPor !== 'id')) return null;
    if (!/^\d+$/.test(q)) return { tipo: 'mal', texto: buscarPor === 'codigo' ? 'El código (mesa) es un número: escribe solo números.' : 'El Emp.Cod / ID es un número: escribe solo números.' };
    const hall = vigentes.filter(p => coincideBusqueda(p, q, buscarPor));
    return { tipo: hall.length === 0 ? 'nadie' : hall.filter(p => p.activo).length > 1 ? 'repetido' : 'uno', q, hall };
  }, [vigentes, busqueda, buscarPor]);
  // v1.53.3: fichas antiguas OCULTAS (su Emp.Cod no coincide con su id) que coinciden con la búsqueda: se muestran para poder recuperarlas.
  const ocultasBusqueda = useMemo(() => {
    const q = busqueda.trim(); if (!q) return [];
    return personas.filter(p => esFilaMesaLegada(p) && (coincidePersona(p, q) || String(p.codigo_empleado || '').includes(q) || String(p.id).includes(q))).slice(0, 20);
  }, [personas, busqueda]);
  async function recuperar(p) {
    try {
      const r = await recuperarFichaOculta(p);
      setMensaje({ tipo: 'ok', texto: r.creada ? `${p.nombre} ya aparece en Personas con su Emp.Cod ${r.creada}.` : r.yaExiste ? `Ya existe una persona con Emp.Cod ${r.yaExiste}: búscala por ese número.` : `${p.nombre} ya aparece en Personas.` });
      await cargar();
    } catch (e) { setMensaje({ tipo: 'err', texto: `No se pudo recuperar: ${e.message}` }); }
  }

  async function manejarArchivos(fileList) {
    const files = [...(fileList || [])].slice(0, 4);
    if (!files.length) return;
    setProcesando(true);
    setMensaje(null);
    try {
      // Cada archivo se reconoce solo: PDF o Excel de Activos Boncheo (listado de activas) o el libro de nómina «ACTIVOS TM» (quién figura RETIRADO).
      const boncheo = []; let nomina = null;
      for (const file of files) {
        const esPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
        if (esPdf) {
          await validarArchivoPdf(file);
          const lista = parsearPersonasPdf(await extraerLineasPdf(await file.arrayBuffer())).personas;
          if (!lista.length) throw new Error(`No encontré personas en el PDF «${file.name}». Debe ser el reporte de Activos Boncheo (columnas Mesa, Nombre, Emp.Cod, Rol).`);
          boncheo.push({ lista, esPdf: true, archivo: file.name });
          continue;
        }
        await validarArchivoExcel(file, { maxMB: 40 });
        const buf = await file.arrayBuffer();
        if (esLibroNomina(new Uint8Array(buf))) {
          const n = await leerNomina(new Uint8Array(buf));
          nomina = nomina ? { ...n, filas: [...nomina.filas, ...n.filas], total: nomina.total + n.total, tipo: nomina.tipo === 'nomina' || n.tipo === 'nomina' ? 'nomina' : 'lista', hoja: `${nomina.hoja} + ${n.hoja}`, archivo: `${nomina.archivo} + ${file.name}` } : { ...n, archivo: file.name };
        } else boncheo.push({ lista: parsearReportePersonas(buf), esPdf: false, archivo: file.name });
      }
      // v1.48: el listado de Boncheo solo agrega personas y asocia códigos: NO inactiva a quien no aparece y NO reactiva a nadie (activar es siempre a mano). La nómina inactiva a quien figura RETIRADO. Antes de aplicar se revisa.
      const plan = planCompleto({ listas: boncheo.map(x => x.lista), nomina, actuales: vigentes, omitirSinCodigo: boncheo.length > 0 && boncheo.every(x => x.esPdf) });
      const nombres = files.map(f => f.name).join(' + ');
      if (plan.inactivar.length || plan.reactivar.length || plan.otroNombre.length || plan.agregar?.length || plan.inactivasEnApp?.length || plan.otroNombreNomina?.length || plan.agregarRetiradas?.length || (nomina && !boncheo.length) || (plan.nomina && !plan.nomina.usable)) {
        // ¿Quién de los que pasarían a inactivas trabajó en las últimas 3 semanas? Se avisa y se propone dejarlo activo.
        let recientes = new Map();
        if (plan.inactivar.length) { try { recientes = await getUltimoRegistroReciente(DIAS_RECIENTES); } catch { /* sin datos: se revisa a mano */ } }
        setMantener(new Set(plan.inactivar.filter(p => recientes.has(p.id)).map(p => p.id)));
        setConfirmaMuchas(false); setAgregarNomina(true); setAgregarHistorico(true); setActivarInact(true); setPonerNombre(true); setRevision({ boncheo, nomina, plan, archivo: nombres, recientes }); return;
      }
      await aplicarSubida(boncheo, plan);
    } catch (e) {
      setMensaje({ tipo: 'err', texto: `Error procesando el archivo: ${e.message}` });
    } finally {
      setProcesando(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  /** Guarda lo que trae cada listado de Boncheo (altas y cambios) y aplica quién pasa a inactiva y quién se reactiva. */
  async function aplicarSubida(boncheo, plan) {
    const partes = [];
    for (const { lista, esPdf, archivo } of boncheo) {
      if (esPdf) {
        const r = await conTarea(() => guardarMesasPersonas(lista));
        partes.push(`${archivo}: ${r.actualizadas} mesa${r.actualizadas === 1 ? '' : 's'} actualizada${r.actualizadas === 1 ? '' : 's'}${r.nuevas ? ` y ${r.nuevas} persona${r.nuevas === 1 ? '' : 's'} nueva${r.nuevas === 1 ? '' : 's'}` : ''}${r.iguales ? ` · ${r.iguales} ya estaban al día` : ''}`);
      } else {
        const r = await conTarea(() => insertarPersonasDesdeExcel(lista));
        partes.push(`${archivo}: ${r.nuevas} persona${r.nuevas === 1 ? '' : 's'} nueva${r.nuevas === 1 ? '' : 's'} y ${r.codigos} con su código de boncheo (mesa) actualizado${r.iguales ? ` · ${r.iguales} ya estaban al día` : ''}. A quien ya estaba no se le cambió nombre, rol ni estado`);
      }
    }
    const aAgregar = [...(plan.agregarSi ?? plan.agregar ?? []), ...(plan.agregarRetiradasSi ?? [])];
    if (aAgregar.length) {
      // Activas de la nómina que no estaban en el catálogo: se crean con su ID de nómina (= Emp.Cod). No se toca a nadie que ya exista.
      const r = await conTarea(() => agregarPersonasNomina(aAgregar));
      partes.push(`Nómina: ${r.agregadas} persona${r.agregadas === 1 ? '' : 's'} agregada${r.agregadas === 1 ? '' : 's'} al catálogo${plan.agregarRetiradasSi?.length ? ` (las del histórico RETIRADO entran como inactivas)` : ''}`);
      if (r.reparadas) partes.push(`${r.reparadas} tenía${r.reparadas === 1 ? '' : 'n'} una ficha antigua oculta: se reparó y ya aparece${r.reparadas === 1 ? '' : 'n'}`);
      if (r.inactivas?.length) partes.push(`${r.inactivas.length} ya estaba${r.inactivas.length === 1 ? '' : 'n'} en la app como inactiva${r.inactivas.length === 1 ? '' : 's'} (búscala${r.inactivas.length === 1 ? '' : 's'} en «Inactivas» para activarla${r.inactivas.length === 1 ? '' : 's'})`);
      if (r.fallidas?.length) partes.push(`No se pudieron guardar ${r.fallidas.length}: ${r.fallidas.slice(0, 5).map(f => `${f.nombre} (ID ${f.id}: ${f.motivo})`).join('; ')}`);
    }
    if (plan.renombrarSi?.length) {
      const r = await conTarea(() => renombrarPersonas(plan.renombrarSi));
      partes.push(`${r.hechas} persona${r.hechas === 1 ? '' : 's'} con su ID tenía${r.hechas === 1 ? '' : 'n'} otro nombre en la app: ahora tiene${r.hechas === 1 ? '' : 'n'} el de la nómina`);
      if (r.fallidas.length) partes.push(`No se pudo cambiar el nombre a ${r.fallidas.length}: ${r.fallidas.slice(0, 5).map(f => `ID ${f.id} (${f.motivo})`).join('; ')}`);
    }
    if (plan.activarSi?.length) {
      await conTarea(() => actualizarActivos(plan.activarSi.map(p => p.id), true));
      partes.push(`${plan.activarSi.length} persona${plan.activarSi.length === 1 ? '' : 's'} que estaba${plan.activarSi.length === 1 ? '' : 'n'} inactiva${plan.activarSi.length === 1 ? '' : 's'} y figura${plan.activarSi.length === 1 ? '' : 'n'} ACTIVO en nómina se activ${plan.activarSi.length === 1 ? 'ó' : 'aron'} (lo marcaste tú)`);
    }
    if (plan.reactivar.length) await conTarea(() => actualizarActivos(plan.reactivar.map(p => p.id), true));
    if (plan.inactivar.length) await conTarea(() => actualizarActivos(plan.inactivar.map(p => p.id), false));      // al final: si la nómina dice RETIRADO, manda la nómina
    // Quien estaba «sin código» y ahora aparece con su Emp.Cod (la misma persona dos veces) recibe el código: se unen en la ficha que lo tiene.
    let unidas = 0, faltaSql = false, porUnir = 0;
    try {
      const { unir } = repetidasSinCodigo((await listarPersonasModulo()).filter(p => !esFilaMesaLegada(p)));
      porUnir = unir.length;
      for (const u of unir) {
        try { await conTarea(() => unirPersonas(u.origen.id, u.destino.id)); unidas++; }
        catch (e) { if (e.sinSql) { faltaSql = true; break; } throw e; }
      }
    } catch (e) { if (!faltaSql) partes.push(`No se pudo asociar el código a algunas personas: ${e.message}`); }
    // v1.53.4: la app misma cuadra el libro contra Personas (sin consultas a mano): cada persona del Excel debe verse con el estado que dice el Excel.
    if (plan.nominaFilas?.length) {
      try {
        const ahora = (await listarPersonasModulo()).filter(p => !esFilaMesaLegada(p));
        setCuadre(cuadrarConNomina(plan.nominaFilas, ahora, plan.archivo));
      } catch { /* sin conexión: se ve al recargar */ }
    }
    let texto = partes.length ? `${partes.join('. ')}.` : 'Nómina revisada.';
    if (plan.inactivar.length) texto += ` ${plan.inactivar.length} pasaron a inactivas (se guardan ${MESES_RETENCION_INACTIVAS} meses).`;
    if (unidas) texto += ` ${unidas} persona${unidas === 1 ? '' : 's'} estaba${unidas === 1 ? '' : 'n'} sin código: se le${unidas === 1 ? '' : 's'} asoció su Emp.Cod y quedó una sola ficha.`;
    if (faltaSql && porUnir) texto += ` Hay ${porUnir} persona${porUnir === 1 ? '' : 's'} sin código que también aparece${porUnir === 1 ? '' : 'n'} con código, pero falta correr el SQL «Unir personas» (migracion_unir_personas.sql) en la base principal para asociarlo.`;
    setMensaje({ tipo: faltaSql && porUnir ? 'err' : 'ok', texto });
    await cargar();
  }
  async function confirmarRevision() {
    const r = revision; setProcesando(true);
    const inactivar = r.plan.inactivar.filter(p => !mantener.has(p.id));
    try { await aplicarSubida(r.boncheo, { ...r.plan, inactivar, agregarSi: agregarNomina ? r.plan.agregar : [],
      activarSi: activarInact ? r.plan.inactivasEnApp || [] : [], renombrarSi: ponerNombre ? r.plan.otroNombreNomina || [] : [], agregarRetiradasSi: agregarHistorico ? r.plan.agregarRetiradas || [] : [], nominaFilas: r.nomina?.filas || null, archivo: r.archivo }); setRevision(null); }
    catch (e) { setMensaje({ tipo: 'err', texto: `Error procesando el archivo: ${e.message}` }); }
    finally { setProcesando(false); }
  }
  const inactFinal = revision ? revision.plan.inactivar.filter(p => !mantener.has(p.id)).length : 0;
  const propFinal = revision && revision.plan.activasAntes ? inactFinal / revision.plan.activasAntes : 0;
  const retencionLista = useMemo(() => personas.some(p => 'inactivo_desde' in p), [personas]);
  const retenciones = useMemo(() => new Map(vigentes.filter(p => !p.activo).map(p => [p.id, estadoRetencion(p)])), [vigentes]);
  const vencidas = useMemo(() => vigentes.filter(p => retenciones.get(p.id)?.tipo === 'vencida'), [vigentes, retenciones]);
  async function conservar(ids, valor = true) {
    try { await marcarNoEliminar(ids, valor); setMensaje({ tipo: 'ok', texto: valor ? 'Listo: no se eliminará.' : 'Vuelve a contar el plazo de eliminación.' }); await cargar(); }
    catch (e) { setMensaje({ tipo: 'err', texto: e.message }); }
  }
  async function eliminarVencidas() {
    setProcesando(true);
    try {
      const r = await eliminarInactivasVencidas(vencidas.map(p => p.id));
      if (r.conHistorial.length) await marcarNoEliminar(r.conHistorial, true).catch(() => {});
      setMensaje({ tipo: 'ok', texto: `Se eliminaron ${r.eliminadas.length} persona${r.eliminadas.length === 1 ? '' : 's'}.${r.conHistorial.length ? ` ${r.conHistorial.length} tienen registros en el Histórico: no se pueden eliminar sin borrar ese historial, así que se conservaron.` : ''}` });
      setRevVencidas(false); await cargar();
    } catch (e) { setMensaje({ tipo: 'err', texto: e.message }); }
    finally { setProcesando(false); }
  }

  async function agregarManual() {
    const conCodigo = String(nuevoEmpCod).trim() !== '';
    const id = conCodigo ? Number(nuevoEmpCod) : idSinCodigo(nuevoNombre);
    if (!nuevoNombre.trim() || (conCodigo && (!Number.isInteger(id) || id <= 0))) {
      setMensaje({ tipo: 'err', texto: 'El nombre es obligatorio y, si pones Emp.Cod, debe ser un número. Sin Emp.Cod se guarda como persona indirecta o clasificadora.' });
      return;
    }
    setProcesando(true);
    setMensaje(null);
    try {
      await agregarPersonaManual({ id, nombre: limpiarTexto(nuevoNombre, 120), mesa: nuevaMesa ? Number(nuevaMesa) : null, rol: limpiarTexto(nuevoRol, 60) || (conCodigo ? '' : 'Indirecto'), sinCodigo: !conCodigo });
      setMensaje({ tipo: 'ok', texto: `${nuevoNombre} agregado(a) correctamente.` });
      setNuevoEmpCod(''); setNuevaMesa(''); setNuevoNombre(''); setNuevoRol('');
      setMostrarFormManual(false);
      await cargar();
    } catch (e) {
      setMensaje({ tipo: 'err', texto: e.message });
    } finally {
      setProcesando(false);
    }
  }

  function iniciarEdicion(p) {
    setEditandoId(p.id);
    setBorrador({ nombre: p.nombre, mesa: mesaVisible(p.mesa) ?? '', rol: p.rol || '' });
  }
  async function guardarEdicion(id) {
    try {
      await actualizarPersonaModulo(id, borrador);
      setEditandoId(null);
      await cargar();
    } catch (e) {
      setMensaje({ tipo: 'err', texto: e.message });
    }
  }
  async function toggleActivo(p) {
    try {
      await cambiarActivoPersona(p.id, !p.activo);
      await cargar();
    } catch (e) {
      setMensaje({ tipo: 'err', texto: e.message });
    }
  }

  async function eliminar(p) {
    const aviso = `¿Eliminar a ${p.nombre} (código ${mesaTexto(p.mesa)}) del catálogo?\n\nSe borran también sus asignaciones por línea. Si ya tiene registros en el Histórico no se podrá eliminar: en ese caso usa «Desactivar», que la deja como inactiva y conserva todo su historial.`;
    if (!confirm(aviso)) return;
    try {
      await eliminarPersonaModulo(p.id);
      setMensaje({ tipo: 'ok', texto: `${p.nombre} se eliminó del catálogo.` });
      await cargar();
    } catch (e) {
      setMensaje({ tipo: 'err', texto: e.message });
    }
  }

  return (
    <>
      <PageHeader title="Personas" subtitle="Catálogo de colaboradores — el Emp.Cod los une con el boncheo, la mesa es su código." />
      <div className="page">
        {/* Las filas antiguas (con la mesa como identificador) se esconden sin avisar: la app no pide correr nada en la base de datos. */}

        {puedeModificar && (
          <section className="step-panel">
            <h3><i className="fa-solid fa-file-arrow-up"></i> Cargar Activos (Excel o PDF)</h3>
            <p style={{ fontSize: 12.5, color: 'var(--gray)', marginBottom: 12 }}>
              Sube el reporte de "Activos Boncheo" en Excel o en PDF (columnas Mesa, Nombre, Emp.Cod, Rol) y, si quieres, <strong>junto con el libro de nómina «ACTIVOS TM» (.xlsm)</strong>, el completo (hoja BASE NOMINA) o el corto (una hoja con ID y NOMBRE): puedes elegir los dos archivos a la vez. De la nómina solo se leen ID, nombre, estado y área, y <strong>las activas que no estén en el catálogo se agregan</strong> (así se pueden asignar, también como clasificadoras). Cada persona se identifica por su <strong>Emp.Cod</strong> —el mismo
              código que usa el boncheo— y la <strong>mesa</strong> es su código visible. Con el <strong>PDF</strong> solo se guarda la mesa de quien ya existe; quien falta se crea. <strong>El listado solo agrega personas y asocia códigos</strong>: quien no aparece NO se inactiva (el listado trae solo a quienes tienen código de bonchador) y quien ya estaba inactiva NO vuelve a activarse: eso se hace siempre a mano, con el botón de su fila. Si alguien estaba «sin código» y en el listado aparece con su Emp.Cod, se le asocia el código y queda una sola ficha. Solo la nómina inactiva a quien figura RETIRADO (antes de aplicarlo te muestro quiénes son). Las inactivas se guardan {MESES_RETENCION_INACTIVAS} meses; después te pido confirmar si se eliminan.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <input ref={fileRef} type="file" multiple accept=".xlsx,.xls,.xlsm,.pdf,application/pdf" disabled={procesando} onChange={e => manejarArchivos(e.target.files)} />
              <button className="btn-secondary" onClick={() => setMostrarFormManual(m => !m)}>
                <i className="fa-solid fa-user-plus"></i> Agregar persona manualmente
              </button>
            </div>

            {mostrarFormManual && (
              <div className="form-row personas-form-manual">
                <div><label>Emp.Cod (vacío = indirecta o clasificadora)</label><input type="number" value={nuevoEmpCod} onChange={e => setNuevoEmpCod(e.target.value)} placeholder="ej. 94460" /></div>
                <div><label>Mesa (código)</label><input type="number" value={nuevaMesa} onChange={e => setNuevaMesa(e.target.value)} placeholder="ej. 4" /></div>
                <div><label>Nombre completo *</label><input type="text" value={nuevoNombre} onChange={e => setNuevoNombre(e.target.value)} /></div>
                <div><label>Rol</label><input type="text" value={nuevoRol} onChange={e => setNuevoRol(e.target.value)} placeholder="Bonchador" /></div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button className={`btn-primary ${procesando ? 'btn-cargando' : ''}`} disabled={procesando} onClick={agregarManual}><i className="fa-solid fa-check"></i> Guardar</button>
                </div>
              </div>
            )}

            {mensaje && mensaje.tipo !== 'ok' && <div className={`alert ${mensaje.tipo === 'ok' ? 'ok' : 'err'}`} style={{ marginTop: 14 }}>
              <i className={`fa-solid ${mensaje.tipo === 'ok' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}></i> {mensaje.texto}
            </div>}
          </section>
        )}
        {puedeModificar && revision && (
          <section className="step-panel pe-revision" aria-label="Revisar el listado antes de aplicarlo">
            <h3><i className="fa-solid fa-clipboard-check"></i> Revisa antes de aplicar · {revision.archivo}</h3>
            <p style={{ fontSize: 13, margin: '4px 0 10px' }}>
              {revision.boncheo.length > 0 && <>El listado de Boncheo trae {revision.boncheo.reduce((n, x) => n + x.lista.length, 0)} personas y se toma como el de las <b>activas</b>. </>}
              {revision.nomina && (revision.nomina.tipo === 'lista'
                ? <>El libro de activos trae {revision.nomina.total} personas (hoja «{revision.nomina.hoja}», solo ID y nombre): las que no están en el catálogo <b>se agregan</b>; no se retira a nadie. </>
                : <>La nómina trae {revision.nomina.total} filas (hoja «{revision.nomina.hoja}»); de las áreas {AREAS_NOMINA.join(' y ').toLowerCase()}, quien figura <b>RETIRADO</b> pasa a inactivo, quien figura <b>ACTIVO</b> y no estaba en el catálogo <b>se agrega</b> (a quien ya está inactivo no se le cambia nada: se activa a mano). </>)}
              Así quedaría:
            </p>
            {revision.plan.nomina && !revision.plan.nomina.usable && revision.plan.nomina.confiable
              ? <p className="pe-rev-nota" style={{ marginTop: 0 }}><i className="fa-solid fa-circle-info"></i> {revision.plan.nomina.evaluadas ? `Solo ${revision.plan.nomina.evaluadas} persona(s) del archivo ya estaban en el catálogo` : 'Ninguna persona del archivo estaba en el catálogo'}, así que no hay suficientes para comprobar los códigos: los ID del libro se toman como Emp.Cod. Por eso este archivo <b>solo agrega</b> personas; no inactiva ni reactiva a nadie.</p>
              : revision.plan.nomina && (revision.plan.nomina.usable
              ? <p className="pe-rev-nota" style={{ marginTop: 0 }}><i className="fa-solid fa-circle-check"></i> Nómina verificada: {revision.plan.nomina.iguales} de {revision.plan.nomina.evaluadas} personas del catálogo coinciden por código y nombre ({Math.round(revision.plan.nomina.coincidencia * 100)} %). Solo se tienen en cuenta las áreas <b>{AREAS_NOMINA.join(' y ')}</b>: {revision.plan.nomina.activasArea} personas activas en esas áreas{revision.plan.nomina.fueraDeArea ? `; ${revision.plan.nomina.fueraDeArea === 1 ? '1 persona del catálogo está' : `${revision.plan.nomina.fueraDeArea} personas del catálogo están`} en otra área de la nómina: después de guardar aparece${revision.plan.nomina.fueraDeArea === 1 ? '' : 'n'} en el cuadre para eliminarla${revision.plan.nomina.fueraDeArea === 1 ? '' : 's'} de la base` : ''}.{revision.plan.nomina.repetidas ? ` ${revision.plan.nomina.repetidas === 1 ? '1 fila era un contrato repetido' : `${revision.plan.nomina.repetidas} filas eran contratos repetidos`} de la misma persona: si alguna dice ACTIVO, la persona cuenta como activa.` : ''} Se leen también las filas y columnas ocultas. De la nómina solo se leen el ID, el nombre, el estado y el área.</p>
              : <p className="pe-rev-alerta"><span><b>No se usó la nómina:</b> los códigos no coinciden con los del catálogo ({revision.plan.nomina.iguales} de {revision.plan.nomina.evaluadas} se parecen en el nombre), así que no es seguro cruzarlas por código. El listado de Boncheo, si lo subiste, sí se aplica.</span></p>)}
            {(() => { const n = revision.plan.inactivar.length - revision.plan.inactivar.filter(p => mantener.has(p.id)).length; return (
            <div className="pe-rev-grid">
              <div><b>{n}</b><span>pasan a inactivas{mantener.size ? ` (${mantener.size} se dejan activas)` : ''}</span></div>
              <div><b>{revision.plan.reactivar.length}</b><span>vuelven a activas</span></div>
              <div><b>{revision.plan.nuevas.length + (agregarNomina ? revision.plan.agregar?.length || 0 : 0) + (agregarHistorico ? revision.plan.agregarRetiradas?.length || 0 : 0)}</b><span>personas nuevas</span></div>
              <div><b>{revision.plan.otroNombre.length}</b><span>con el mismo código y otro nombre</span></div>
            </div>); })()}
            {revision.plan.inactivar.length > 0 && <details open><summary>Pasarían a inactivas ({revision.plan.inactivar.length}) · marca «Dejar activa» a quien siga trabajando</summary>
              {revision.recientes?.size > 0 && revision.plan.inactivar.some(p => revision.recientes.has(p.id)) && <p className="pe-rev-alerta" style={{ margin: '6px 0' }}><span><b>Ojo:</b> {revision.plan.inactivar.filter(p => revision.recientes.has(p.id)).length} de estas personas tienen registros en las últimas 3 semanas, así que probablemente siguen trabajando. Ya quedaron marcadas para <b>dejarlas activas</b>; desmárcalas si de verdad se fueron.</span></p>}
              <ul className="pe-rev-lista">{revision.plan.inactivar.map(p => { const ult = revision.recientes?.get(p.id); return <li key={p.id}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
                  <input type="checkbox" checked={mantener.has(p.id)} onChange={e => setMantener(m => { const n = new Set(m); if (e.target.checked) n.add(p.id); else n.delete(p.id); return n; })} aria-label={`Dejar activa a ${p.nombre}`} />
                  <span><b style={{ fontWeight: 600 }}>{p.nombre}</b> <small>· {esSinCodigo(p) ? 'sin código' : `Emp.Cod ${p.id}`}{p.mesa ? ` · mesa ${mesaTexto(p.mesa)}` : ''} · {p.razon === 'retirado' ? 'RETIRADO en nómina' : p.razon === 'ambos' ? 'no está en el listado y RETIRADO en nómina' : 'no está en el listado'}{p.nota ? ` (${p.nota})` : ''}</small>
                    {ult ? <small style={{ display: 'block', color: 'var(--primary)', fontWeight: 600 }}><i className="fa-solid fa-clock-rotate-left"></i> Tiene registros: último el {fechaCorta(ult)} ({haceDias(ult)}) — no parece inactiva</small>
                      : <small style={{ display: 'block' }}>Sin registros en las últimas 3 semanas</small>}
                    <small style={{ display: 'block' }}>{mantener.has(p.id) ? <>☑ Se deja <b>activa</b> (desmarca para inactivarla)</> : <>Marca la casilla para <b>dejarla activa</b></>}</small></span>
                </label></li>; })}</ul></details>}
            {revision.plan.reactivar.length > 0 && <details><summary>Volverán a activas ({revision.plan.reactivar.length})</summary><ul className="pe-rev-lista">{revision.plan.reactivar.map(p => <li key={p.id}>{p.nombre} <small>· Emp.Cod {p.id} · {p.razon === 'nomina' ? 'ACTIVO en nómina' : 'reaparece en el listado'}</small></li>)}</ul></details>}
            {revision.plan.agregar?.length > 0 && <details open><summary>Se agregarán al catálogo · activas en nómina{revision.plan.nomina?.conArea ? ` (${AREAS_NOMINA.join(' / ').toLowerCase()})` : ''} que no estaban ({revision.plan.agregar.length})</summary>
              <label className="pe-rev-nota" style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={agregarNomina} onChange={e => setAgregarNomina(e.target.checked)} /> <span>Agregarlas (con su ID de nómina como Emp.Cod). Así se pueden asignar en Líneas, también como clasificadoras.</span></label>
              <ListaCorta items={revision.plan.agregar} render={f => <>{f.nombre} <small>· ID {f.id}{f.area ? ` · ${f.area.toLowerCase()}` : ''}</small></>} /></details>}
            {revision.plan.otroNombreNomina?.length > 0 && <details open><summary>Su ID ya está en la app pero con OTRO nombre: por eso no salen al buscarlas ({revision.plan.otroNombreNomina.length})</summary>
              <label className="pe-rev-nota" style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={ponerNombre} onChange={e => setPonerNombre(e.target.checked)} /> <span>Ponerles el nombre de la nómina (el ID/Emp.Cod es el mismo; no cambia su estado, rol ni mesa)</span></label>
              <ul className="pe-rev-lista">{revision.plan.otroNombreNomina.map(x => <li key={x.id}>ID {x.id}: <s>{x.antes}</s> → <b style={{ fontWeight: 600 }}>{x.nombre}</b>{x.activo === false ? <small> · inactiva en la app</small> : null}</li>)}</ul></details>}
            {revision.plan.inactivasEnApp?.length > 0 && <details open><summary>ACTIVO en nómina pero INACTIVAS en la app ({revision.plan.inactivasEnApp.length}) · por eso no salen en «Activas»</summary>
              <label className="pe-rev-nota" style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={activarInact} onChange={e => setActivarInact(e.target.checked)} /> <span>Activarlas (el libro dice que están ACTIVO). Desmarca si alguna no debe activarse.</span></label>
              <ul className="pe-rev-lista">{revision.plan.inactivasEnApp.map(x => <li key={x.id}>{x.nombre} <small>· ID {x.id}{x.area ? ` · ${String(x.area).toLowerCase()}` : ''}</small></li>)}</ul></details>}
            {revision.plan.agregarRetiradas?.length > 0 && <details open><summary>Histórico del libro: RETIRADAS / TRASLADO que no están en la app ({revision.plan.agregarRetiradas.length})</summary>
              <label className="pe-rev-nota" style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={agregarHistorico} onChange={e => setAgregarHistorico(e.target.checked)} /> <span>Agregarlas como <b>inactivas</b> (quedan en «Inactivas» y «Todas», y no se eliminan solas). Así todas las personas del libro se pueden buscar.</span></label>
              <ListaCorta items={revision.plan.agregarRetiradas} render={f => <>{f.nombre} <small>· ID {f.id} · {String(f.estado || '').toLowerCase()}{f.area ? ` · ${String(f.area).toLowerCase()}` : ''}</small></>} /></details>}
            {revision.plan.mantenidas?.length > 0 && <details><summary>Siguen activas aunque no vengan en el listado de Boncheo: ACTIVO en nómina ({revision.plan.mantenidas.length})</summary><ul className="pe-rev-lista">{revision.plan.mantenidas.map(p => <li key={p.id}>{p.nombre} <small>· {esSinCodigo(p) ? 'sin código' : `Emp.Cod ${p.id}`}{p.rol ? ` · ${p.rol}` : ''}</small></li>)}</ul><p className="pe-rev-nota">Clasificadoras, indirectas y demás personas de manufactura o empaque que no hacen boncheo: la nómina dice que siguen trabajando, así que no se inactivan.</p></details>}
            {revision.plan.otroNombre.length > 0 && <details open><summary>Mismo código, otro nombre ({revision.plan.otroNombre.length})</summary><ul className="pe-rev-lista">{revision.plan.otroNombre.map(x => <li key={x.id}>Emp.Cod {x.id}: <s>{x.antes}</s> → <b>{x.ahora}</b></li>)}</ul><p className="pe-rev-nota">Un código solo puede ser de una persona: si el código se reasignó, al aplicar el nombre se actualiza y el historial de ese código queda con la persona nueva. Si no es lo que quieres, cancela y corrige el listado.</p></details>}
            {propFinal > 0.4 && inactFinal > 10 && (
              <label className="pe-rev-alerta"><input type="checkbox" checked={confirmaMuchas} onChange={e => setConfirmaMuchas(e.target.checked)} /> <span><b>Ojo:</b> se inactivaría el {Math.round(propFinal * 100)} % de las activas. Confirmo que el listado es el completo y no uno parcial.</span></label>
            )}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
              <button className="btn-primary" disabled={procesando || (propFinal > 0.4 && inactFinal > 10 && !confirmaMuchas)} onClick={confirmarRevision}><i className="fa-solid fa-check"></i> Aplicar el listado</button>
              <button className="btn-secondary" disabled={procesando} onClick={() => setRevision(null)}>Cancelar (no se cambia nada)</button>
            </div>
          </section>
        )}
        {puedeModificar && vencidas.length > 0 && (
          <section className="alert warning pe-vencidas" role="alert">
            <div><i className="fa-solid fa-clock"></i> <b>{vencidas.length} persona{vencidas.length === 1 ? '' : 's'} inactiva{vencidas.length === 1 ? '' : 's'} cumplieron {MESES_RETENCION_INACTIVAS} meses.</b> No se borra nada solo: confirma si se eliminan o cancela para conservarlas.</div>
            {revVencidas && <ul className="pe-rev-lista">{vencidas.map(p => <li key={p.id}>{p.nombre} <small>· inactiva desde {String(p.inactivo_desde).slice(0, 10)}</small> <button type="button" className="btn-secondary pe-mini" onClick={() => conservar([p.id])}>Conservar</button></li>)}</ul>}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              {!revVencidas ? <button className="btn-secondary" onClick={() => setRevVencidas(true)}>Revisar la lista</button>
                : <button className="btn-primary" disabled={procesando} onClick={() => { if (window.confirm(`¿Eliminar definitivamente a ${vencidas.length} persona(s) del catálogo?\n\nLas que tengan registros en el Histórico no se pueden eliminar y se conservarán.`)) eliminarVencidas(); }}><i className="fa-solid fa-trash-can"></i> Confirmar eliminación ({vencidas.length})</button>}
              <button className="btn-secondary" disabled={procesando} onClick={() => conservar(vencidas.map(p => p.id))}>Cancelar: conservar todas</button>
            </div>
          </section>
        )}
        {!puedeModificar && mensaje && <div className="alert err">{mensaje.texto}</div>}

        <section className="cards">
          <div className="card"><div className="icon"><i className="fa-solid fa-users"></i></div>
            <div><span>Total Personas</span><h2>{vigentes.length}</h2><small>en el catálogo</small></div></div>
          <div className="card acento-azul"><div className="icon"><i className="fa-solid fa-user-check"></i></div>
            <div><span>Activas</span><h2>{vigentes.filter(p => p.activo).length}</h2><small>disponibles para asignar</small></div></div>
          <div className="card acento-rojo"><div className="icon"><i className="fa-solid fa-user-slash"></i></div>
            <div><span>Inactivas</span><h2>{vigentes.filter(p => !p.activo).length}</h2><small>desactivadas</small></div></div>
        </section>

        <PlanoMesas personas={vigentes.filter(p => p.activo)} />

        {cuadre && <CuadreNomina c={cuadre} esAdmin={sesion?.rol === 'administrador'} onCerrar={() => setCuadre(null)} onBuscar={t => { setBusqueda(String(t)); }} onEliminadas={async ids => { setCuadre(c => c && { ...c, otrasAreasEnApp: (c.otrasAreasEnApp || []).filter(x => !ids.includes(Number(x.id))) }); await cargar(); }} />}

        <section className="filters">
          <div className="search">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input type="text" inputMode={buscarPor === 'codigo' || buscarPor === 'id' ? 'numeric' : 'text'} placeholder={{ todo: 'Nombre (en cualquier orden), código (mesa), Emp.Cod o ID…', nombre: 'Nombre o apellido, en cualquier orden…', codigo: 'Código (mesa) exacto, p. ej. 45…', id: 'Emp.Cod / ID exacto…' }[buscarPor]} value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </div>
          <div className="pe-estado-filtro" role="group" aria-label="Buscar por">
            {[['todo', 'Todo'], ['nombre', 'Nombre'], ['codigo', 'Código (mesa)'], ['id', 'Emp.Cod / ID']].map(([k, t]) =>
              <button key={k} type="button" className={buscarPor === k ? 'on' : ''} aria-pressed={buscarPor === k} onClick={() => setBuscarPor(k)}>{t}</button>)}
          </div>
          <div className="pe-estado-filtro" role="group" aria-label="Mostrar personas">
            {[['activas', 'Activas', vigentes.filter(p => p.activo).length], ['inactivas', 'Inactivas', vigentes.filter(p => !p.activo).length], ...(enFormacion.size ? [['formacion', 'En formación', vigentes.filter(p => enFormacion.has(Number(p.id))).length]] : []), ['todas', 'Todas', vigentes.length]].map(([k, t, n]) =>
              <button key={k} type="button" className={filtroEstado === k ? 'on' : ''} aria-pressed={filtroEstado === k} onClick={() => setFiltroEstado(k)}>{t} <small>{n}</small></button>)}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--gray)' }} title="Menos de 10 horas trabajadas en todo el histórico">
            <input type="checkbox" checked={soloPocaActividad} onChange={e => setSoloPocaActividad(e.target.checked)} /> Poca actividad (&lt; {UMBRAL_POCA_ACTIVIDAD_HORAS} h)
          </label>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--gray)' }}>
            {cargando ? 'Cargando...' : `${personasFiltradas.length} de ${vigentes.length}`}
          </span>
        </section>

        {repetidos.repetidos.length > 0 && <details className="pe-repetidos" open={repetidos.repetidos.length <= 5}>
          <summary><i className="fa-solid fa-triangle-exclamation"></i> {repetidos.repetidos.length === 1 ? '1 código repetido' : `${repetidos.repetidos.length} códigos repetidos`} entre personas activas: corrige la mesa de una de ellas</summary>
          <ul>{repetidos.repetidos.map(r => <li key={`${r.tipo}${r.valor}`}>
            <button type="button" className="pe-cuadre-item" onClick={() => { setBuscarPor(r.tipo === 'mesa' ? 'codigo' : 'todo'); setBusqueda(String(r.valor)); }} title="Ver solo a estas personas en la tabla">
              <b>{r.tipo === 'mesa' ? `Código (mesa) ${r.valor}` : `Código de empleado ${r.valor}`}</b> → {r.personas.map(p => `${p.nombre} (Emp.Cod ${p.id})`).join(' · ')}
            </button></li>)}</ul>
        </details>}
        {repetidos.conInactivas.length > 0 && <details className="pe-repetidos pe-repetidos-info">
          <summary><i className="fa-solid fa-circle-info"></i> {repetidos.conInactivas.length} código{repetidos.conInactivas.length === 1 ? '' : 's'} de personas activas también lo tiene{repetidos.conInactivas.length === 1 ? '' : 'n'} alguien inactivo (normal si la mesa se reasignó)</summary>
          <ul>{repetidos.conInactivas.slice(0, 60).map(r => <li key={r.valor}><button type="button" className="pe-cuadre-item" onClick={() => { setBuscarPor('codigo'); setBusqueda(String(r.valor)); }}><b>Código {r.valor}</b> → activa: {r.activas.join(', ')} · inactiva: {r.inactivas.join(', ')}</button></li>)}
            {repetidos.conInactivas.length > 60 && <li className="pe-rev-nota">…y {repetidos.conInactivas.length - 60} más (búscalos por código).</li>}</ul>
        </details>}

        {respuestaExacta && <div className={`pe-respuesta pe-respuesta-${respuestaExacta.tipo}`}>
          {respuestaExacta.tipo === 'mal' && <><i className="fa-solid fa-circle-exclamation"></i> {respuestaExacta.texto}</>}
          {respuestaExacta.tipo === 'nadie' && <><i className="fa-solid fa-user-slash"></i> Nadie tiene {buscarPor === 'codigo' ? `el código (mesa) ${respuestaExacta.q}` : `el Emp.Cod / ID ${respuestaExacta.q}`} en Personas.</>}
          {respuestaExacta.tipo !== 'mal' && respuestaExacta.tipo !== 'nadie' && <>
            <i className={`fa-solid ${respuestaExacta.tipo === 'repetido' ? 'fa-triangle-exclamation' : 'fa-user-check'}`}></i>{' '}
            {respuestaExacta.tipo === 'repetido' ? <b>{buscarPor === 'codigo' ? `El código ${respuestaExacta.q}` : `El ID ${respuestaExacta.q}`} está REPETIDO entre activas: </b> : <b>{buscarPor === 'codigo' ? `Código ${respuestaExacta.q}` : `Emp.Cod ${respuestaExacta.q}`} → </b>}
            {respuestaExacta.hall.map((p, i) => <span key={p.id}>{i ? ' · ' : ''}<b>{p.nombre}</b> (Emp.Cod {p.id} · código {mesaTexto(p.mesa)} · {p.activo ? 'activa' : 'inactiva'}{p.rol ? ` · ${p.rol}` : ''})</span>)}
          </>}
        </div>}

        {busqueda.trim() && filtroEstado !== 'formacion' && <p className="pe-rev-nota" style={{ margin: '0 0 8px' }}><i className="fa-solid fa-magnifying-glass"></i> Buscando {{ todo: 'por nombre, código o ID', nombre: 'por nombre', codigo: 'por código (mesa) exacto', id: 'por Emp.Cod / ID exacto' }[buscarPor]} en <b>todas</b> (activas e inactivas): mira la columna Estado.</p>}
        {ocultasBusqueda.length > 0 && <div className="pe-rev-alerta" style={{ marginBottom: 10, display: 'block' }}>
          <b>Fichas antiguas ocultas que coinciden con «{busqueda.trim()}»</b> (se guardaron con la mesa como id y por eso no se mostraban):
          <ul className="pe-rev-lista" style={{ marginTop: 6 }}>{ocultasBusqueda.map(p => <li key={p.id} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span><b style={{ fontWeight: 600 }}>{p.nombre}</b> <small>· id {p.id} · Emp.Cod {p.codigo_empleado}{p.activo === false ? ' · inactiva' : ''}</small></span>
            {puedeModificar && <button type="button" className="btn-secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => recuperar(p)}><i className="fa-solid fa-rotate-left"></i> Recuperar</button>}
          </li>)}</ul></div>}
        <div className="alert-inline">
          <i className="fa-solid fa-circle-info"></i>
          Desactivar una persona <strong>no borra sus registros del Histórico</strong>: sus tallos siguen contando en los totales semanales y mensuales. Solo deja de aparecer para asignaciones nuevas. Las inactivas se guardan 7 meses (se ve cuánto falta en la columna Estado); después la app pide confirmar antes de eliminar, y puedes cancelarlo con el escudo. Desmarca «Solo activas» para verlas. «Eliminar» (papelera) es solo para quien nunca tuvo registros.
        </div>

        <section className="table-panel">
          <div className="table-scroll">
            <table className="tabla-personas">
              <thead><tr><th>Código (mesa)</th><th>Nombre</th><th>Emp.Cod</th><th>Rol</th>{verEmpaque && <th>Rol de empaque</th>}<th>Horas trabajadas</th><th>Estado</th>{puedeModificar && <th>Acciones</th>}</tr></thead>
              <tbody>
                {cargando && <FilasEsqueleto columnas={7} />}
                {!cargando && personasFiltradas.length === 0 && <tr><td colSpan={8}><EstadoVacio icono="fa-users" titulo="Sin personas para mostrar" texto="Ajusta la búsqueda o los filtros. Si todavía no hay catálogo, sube arriba el Excel de Activos (columnas Mesa, Nombre, Emp.Cod y Rol)." /></td></tr>}
                {personasFiltradas.slice(0, limiteFilas).map(p => {
                  const editando = editandoId === p.id;
                  const horas = horasPorPersona.get(p.id) || 0;
                  return (
                    <tr key={p.id}>
                      {editando
                        ? <td><input type="number" style={{ width: 80 }} value={borrador.mesa} onChange={e => setBorrador(b => ({ ...b, mesa: e.target.value }))} /></td>
                        : <td><strong>{mesaTexto(p.mesa)}</strong></td>}
                      {editando
                        ? <td><input type="text" value={borrador.nombre} onChange={e => setBorrador(b => ({ ...b, nombre: e.target.value }))} /></td>
                        : <td>{p.nombre}</td>}
                      <td>{esSinCodigo(p) ? <span className="status warning" title="No trae Emp.Cod: persona indirecta o clasificadora. Se puede asignar igual.">Sin código</span> : p.id}</td>
                      {editando
                        ? <td><input type="text" value={borrador.rol} onChange={e => setBorrador(b => ({ ...b, rol: e.target.value }))} /></td>
                        : <td>{p.rol || '—'}</td>}
                      {verEmpaque && <td><select value={rolesEmp.get(Number(p.id)) || ''} onChange={e => cambiarRolEmp(p, e.target.value)} aria-label={`Rol de empaque de ${p.nombre}`}><option value="">Sin rol</option>{ROLES_PERSONA.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></td>}
                      <td>{horas < UMBRAL_POCA_ACTIVIDAD_HORAS
                        ? <span className="badge-poco-tiempo"><i className="fa-solid fa-triangle-exclamation"></i> {horas} h</span>
                        : <span>{horas} h</span>}</td>
                      <td>{enFormacion.get(Number(p.id))?.nacional && p.activo ? <span className="status info pe-formacion" title={`Ingresó el ${enFormacion.get(Number(p.id)).desde.split('-').reverse().join('/')}; trabaja con flor nacional y todavía no cuenta en Formación`}><i className="fa-solid fa-seedling"></i> Flor nacional · desde {enFormacion.get(Number(p.id)).desde.slice(5).split('-').reverse().join('/')}</span> : enFormacion.has(Number(p.id)) && p.activo ? <span className="status warning pe-formacion" title={`En formación hasta el ${enFormacion.get(Number(p.id)).hasta}`}><i className="fa-solid fa-graduation-cap"></i> En formación · día {enFormacion.get(Number(p.id)).dia}/{enFormacion.get(Number(p.id)).n}</span> : <span className={`status ${p.activo ? 'success' : 'danger'}`}>{p.activo ? 'Activa' : 'Inactiva'}</span>}{(() => { const r = retenciones.get(p.id); if (!r) return null;
                        if (r.tipo === 'conservar') return <small className="pe-reten ok" title="Se canceló la eliminación"><i className="fa-solid fa-shield"></i> Se conserva</small>;
                        if (r.tipo === 'vencida') return <small className="pe-reten mal"><i className="fa-solid fa-clock"></i> Plazo cumplido</small>;
                        if (r.tipo === 'plazo') return <small className="pe-reten" title={`Se pide confirmar la eliminación el ${r.limite}`}><i className="fa-regular fa-clock"></i> {r.dias > 45 ? `${Math.round(r.dias / 30)} meses` : `${r.dias} días`} para eliminar</small>;
                        return null; })()}</td>
                      {puedeModificar && (
                        <td>
                          {editando ? (
                            <>
                              <button title="Guardar" onClick={() => guardarEdicion(p.id)}><i className="fa-solid fa-check"></i></button>
                              <button title="Cancelar" onClick={() => setEditandoId(null)}><i className="fa-solid fa-xmark"></i></button>
                            </>
                          ) : (
                            <>
                              <button title="Editar" onClick={() => iniciarEdicion(p)}><i className="fa-solid fa-pen"></i></button>
                              <button title={p.activo ? 'Desactivar' : 'Activar'} onClick={() => toggleActivo(p)}>
                                <i className={`fa-solid ${p.activo ? 'fa-user-slash' : 'fa-user-check'}`}></i>
                              </button>
                              {!p.activo && retencionLista && <button title={p.no_eliminar ? 'Volver a contar el plazo de eliminación' : 'Cancelar la eliminación: conservar siempre'} onClick={() => conservar([p.id], !p.no_eliminar)}><i className={`fa-solid ${p.no_eliminar ? 'fa-shield-halved' : 'fa-shield'}`}></i></button>}
                              <button className="pe-eliminar" title="Eliminar del catálogo (solo si no tiene historial)" aria-label={`Eliminar a ${p.nombre}`} onClick={() => eliminar(p)}><i className="fa-solid fa-trash-can"></i></button>
                            </>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {personasFiltradas.length > limiteFilas && <div style={{ textAlign: 'center', padding: 10 }}>
            <button type="button" className="btn-secondary" onClick={() => setLimiteFilas(n => n + 300)}>Mostrar {Math.min(300, personasFiltradas.length - limiteFilas)} más · se ven {limiteFilas} de {personasFiltradas.length}</button>
          </div>}
        </section>
      </div>
    </>
  );
}

/** Lista larga de la revisión: muestra 200 y un botón para ver el resto (el histórico puede traer miles). */
function ListaCorta({ items, render }) {
  const [n, setN] = useState(200);
  return <>
    <ul className="pe-rev-lista">{items.slice(0, n).map(f => <li key={f.id}>{render(f)}</li>)}</ul>
    {items.length > n && <button type="button" className="btn-secondary" style={{ padding: '4px 10px', fontSize: 12, marginTop: 6 }} onClick={() => setN(x => x + 500)}>Ver {Math.min(500, items.length - n)} más (faltan {items.length - n})</button>}
  </>;
}

/** v1.53.4: resultado del cuadre libro ↔ app, hecho por la app al subir. Verde si todo cuadra; si no, dice quién y por qué, con un toque para buscarla. */
/** v1.57.0: personas de OTRAS áreas (no manufactura/empaque) que ya están en la app → se pueden eliminar de la base, con clave.
    La base solo elimina a quien NO tiene ningún registro (rendimientos, devoluciones…): a quien tiene historial lo deja, para no perder históricos. */
function OtrasAreas({ items, esAdmin, onBuscar, onEliminadas }) {
  const [trabajando, setTrabajando] = useState(false);
  const [resultado, setResultado] = useState(null);
  if (!items?.length && !resultado) return null;
  const eliminar = async () => {
    setTrabajando(true);
    try {
      const r = await eliminarPersonasOtrasAreas(items.map(x => Number(x.id)), items.length);
      setResultado(r);
      if (r.eliminadas.length) await onEliminadas(r.eliminadas);
    } catch (e) { if (!e.cancelado) setResultado({ error: e.message }); }
    finally { setTrabajando(false); }
  };
  return <details open className="pe-otras-areas"><summary>En la app pero de OTRA área, no manufactura ni empaque ({items.length})</summary>
    <p className="pe-rev-nota" style={{ margin: '4px 0' }}>No hacen falta en la app. Al eliminarlas se libera espacio en la base. Solo se eliminan las que no tienen ningún registro; si alguna ya tiene historial, se deja para no perder históricos.</p>
    {esAdmin
      ? <button type="button" className="btn btn-danger" style={{ margin: '4px 0 8px' }} disabled={trabajando || !items.length} onClick={eliminar}><i className={`fa-solid ${trabajando ? 'fa-spinner fa-spin' : 'fa-lock'}`}></i> Eliminar de la base ({items.length})</button>
      : <p className="pe-rev-nota"><i className="fa-solid fa-lock"></i> Solo el Administrador puede eliminarlas (con la clave).</p>}
    {resultado?.error && <p className="pe-rev-nota" style={{ color: 'var(--peligro)' }}><i className="fa-solid fa-circle-exclamation"></i> {resultado.error}</p>}
    {resultado && !resultado.error && <p className="pe-rev-nota"><i className="fa-solid fa-circle-check"></i> Se eliminaron {resultado.eliminadas.length} de la base.{resultado.conDatos.length ? ` ${resultado.conDatos.length} tienen registros guardados y se dejaron (quedan inactivas).` : ''}</p>}
    <ListaCorta items={items} render={f => <button type="button" className="pe-cuadre-item" onClick={() => onBuscar(f.id)} title="Buscarla en la tabla">{f.nombre} <small>· ID {f.id} · {String(f.area || '').toLowerCase()} · {f.estado}</small></button>} />
  </details>;
}

/** v1.57.4 · Buscar por: todo (nombre, mesa, Emp.Cod, ID), solo nombre, código (mesa) EXACTO o Emp.Cod/ID EXACTO. */
function coincideBusqueda(p, q, por) {
  if (por === 'codigo') return /^\d+$/.test(q) && mesaVisible(p.mesa) === Number(q);
  if (por === 'id') return /^\d+$/.test(q) && (String(p.id) === q || String(p.codigo_empleado ?? '').trim() === q);
  if (por === 'nombre') return contienePalabras(p.nombre, q);
  return coincidePersona(p, q) || String(p.codigo_empleado || '').includes(q) || (/^\d{3,}$/.test(q) && String(p.id).includes(q));
}

function CuadreNomina({ c, esAdmin, onCerrar, onBuscar, onEliminadas }) {
  const bien = !c.faltanActivas.length && !c.inactivasEnApp.length && !c.activasRetiradas.length;
  const Lista = ({ titulo, items, nota }) => items.length > 0 && <details open={items.length <= 30}><summary>{titulo} ({items.length})</summary>
    {nota && <p className="pe-rev-nota" style={{ margin: '4px 0' }}>{nota}</p>}
    <ListaCorta items={items} render={f => <button type="button" className="pe-cuadre-item" onClick={() => onBuscar(f.id)} title="Buscarla en la tabla">{f.nombre} <small>· ID {f.id}{f.area ? ` · ${String(f.area).toLowerCase()}` : ''}{f.estado ? ` · ${String(f.estado).toLowerCase()}` : ''}</small></button>} /></details>;
  return <section className={`pe-revision pe-cuadre ${bien ? 'ok' : 'alerta'}`} aria-live="polite">
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <h3 style={{ margin: 0 }}><i className={`fa-solid ${bien ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}></i> Cuadre del libro con la app</h3>
      <small style={{ color: 'var(--gray)' }}>{c.archivo}</small>
      <button type="button" className="btn-secondary" style={{ marginLeft: 'auto', padding: '4px 10px', fontSize: 12 }} onClick={onCerrar}>Cerrar</button>
    </div>
    <div className="pe-rev-grid">
      <div><b>{c.activasBien} / {c.activasExcel}</b><span>ACTIVAS del libro que se ven activas en la app</span></div>
      <div><b>{c.historicoEnApp} / {c.historicoExcel}</b><span>del histórico (retiradas) que están en la app</span></div>
      <div><b>{c.faltanActivas.length}</b><span>activas del libro que no están</span></div>
      <div><b>{c.inactivasEnApp.length}</b><span>activas del libro inactivas en la app</span></div>
    </div>
    {bien && <p className="pe-rev-nota"><i className="fa-solid fa-circle-check"></i> Todo lo ACTIVO del libro está en Personas y activo. Toca cualquier nombre de abajo para buscarlo en la tabla.</p>}
    <Lista titulo="ACTIVAS en el libro que NO están en la app" items={c.faltanActivas} nota="Vuelve a subir el libro con «Agregarlas» marcado. Si siguen aquí, el mensaje de la carga dice el motivo." />
    <Lista titulo="ACTIVAS en el libro pero INACTIVAS en la app" items={c.inactivasEnApp} nota="Vuelve a subir el libro con «Activarlas» marcado, o actívalas con el botón de su fila." />
    <Lista titulo="Activas en la app pero RETIRADAS en el libro" items={c.activasRetiradas} nota="Se proponen inactivar al subir el libro." />
    <Lista titulo="Histórico del libro que no está en la app" items={c.faltanHistorico} nota="Para que estén, sube el libro con «Agregarlas como inactivas» marcado." />
    <OtrasAreas items={c.otrasAreasEnApp} esAdmin={esAdmin} onBuscar={onBuscar} onEliminadas={onEliminadas} />
  </section>;
}
