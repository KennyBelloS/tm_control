#!/usr/bin/env node
/**
 * Prueba del motor de Bonificaciones (npm run probar-bonificaciones). Casos tomados del Excel BONIFICACION_MD_2026_POSCOSECHA
 * (mismos números, sin nombres): si un cambio en el cálculo rompe algo, aquí se nota antes de pagar mal.
 * En el desarrollo se comparó además fila por fila contra las 4.853 filas persona-día del Excel: coincidieron todas al centavo.
 */
import { liquidar, escalon, armarCorte } from '../src/lib/bonificaciones/calculo.js';
import { parametrosPorDefecto, validarParametros } from '../src/lib/bonificaciones/parametros.js';

const P = { ...parametrosPorDefecto(), evidencia_rendimiento: false };
let fallas = 0, n = 0;
const igual = (nombre, real, esperado, tol = 0.01) => { n++; if (Math.abs(real - esperado) > tol) { fallas++; console.log(`  ✗ ${nombre}: dio ${real}, se esperaba ${esperado}`); } };
const F = '2026-04-12', T = { inicio: F, fin: F };
function uno({ rol, estado = 'ANTIGUO', dp = {}, dia = {}, linea = null, lineaDia = null, params = P, persona = {} }) {
  const diaLinea = new Map(lineaDia ? [[`${F}|${linea}`, lineaDia]] : []);
  const r = liquidar({ params, temporada: T, hasta: F, personas: [{ colaborador_id: 1, nombre: 'X', estado, rol, linea, ...persona }], diaPersona: new Map([[`${F}|1`, { marcacion: true, ...dp }]]), dia: new Map([[F, dia]]), diaLinea });
  return r;
}
const dia = 19500 / 21;

// 1) Escalones
igual('antiguo 349 → 0', escalon(P.paquetes['1'], 349).valor, 0);
igual('antiguo 350 → 2275', escalon(P.paquetes['1'], 350).valor, 2275);
igual('antiguo 1020 → 20000', escalon(P.paquetes['1'], 1020).valor, 20000);
igual('antiguo 1700 → fuera de rango', escalon(P.paquetes['1'], 1700).fuera ? 1 : 0, 1);
igual('nuevo 392 → 7800', escalon(P.paquetes['11'], 392).valor, 7800);
igual('equipo 39 % → 0', escalon(P.paquetes['2'], 0.39).valor, 0);
igual('equipo 94 % → 4550', escalon(P.paquetes['2'], 0.94).valor, 4550);
igual('líderes 118 % → 9750', escalon(P.paquetes['7'], 1.18).valor, 9750);
igual('general 355 → 3900', escalon(P.paquetes['9'], 355).valor, 3900);

// 2) Filas reales del Excel
igual('clasificador nuevo 392, calidad 95,8 %', uno({ rol: 'CLASIFICADOR', estado: 'NUEVO', dp: { rend: 392, calidad: 0.9583 } }).filas[0].total, 9657.142857);
igual('clasificador antiguo 477', uno({ rol: 'CLASIFICADOR', dp: { rend: 477, calidad: 0.9583 } }).filas[0].total, 4132.142857);
igual('material vegetal nuevo, general 355', uno({ rol: 'MATERIAL VEGETAL', estado: 'NUEVO', dia: { rend_general: 355 } }).filas[0].total, 5757.142857);
igual('empaque 118 % (paquete 6)', uno({ rol: 'EMPAQUE', dia: { empaque_meta: 100, empaque_cajas: 118 } }).filas[0].total, 6732.142857);
igual('meta global +32.547 tallos → 3.384,89', uno({ rol: 'BONCHADOR', dp: { rend: 0 }, dia: { meta_global: 123975, dato_global: 156522 } }).filas[0].metaGlobal, 3384.888);

// 3) Reglas
igual('ausencia → 0', uno({ rol: 'BONCHADOR', dp: { rend: 600, asistencia: 'AUS' } }).filas[0].total, 0);
igual('sin marcación → 0 (si se exige marcación)', uno({ rol: 'BONCHADOR', dp: { rend: 600, marcacion: false }, params: { ...P, exigir_marcacion: true } }).filas[0].total, 0);
igual('sin ningún dato → se asume que vino (por defecto)', uno({ rol: 'BONCHADOR', dp: { marcacion: false } }).filas[0].presentismo, dia);
igual('calidad 69 % → sin calidad', uno({ rol: 'BONCHADOR', dp: { rend: 0, calidad: 0.69 } }).filas[0].calidad, 0);
igual('calidad 70 % → con calidad', uno({ rol: 'BONCHADOR', dp: { rend: 0, calidad: 0.7 } }).filas[0].calidad, dia);
igual('línea 49,8 % redondea a 50 % → 3250', uno({ rol: 'PATINADOR', linea: 1, lineaDia: { meta: 73010, dato: 36369 } }).filas[0].rend, 3250);
igual('formadores con meta propia', uno({ rol: 'FORMADORES', linea: 1, lineaDia: { meta: 10000, dato: 3000, meta_formadores: 38850, dato_formadores: 41939 } }).filas[0].rend, 13000);
igual('restricción 10 %', uno({ rol: 'BONCHADOR', dp: { rend: 350 }, persona: { restriccion: true }, params: { ...P, restriccion_descuento: 0.1 } }).filas[0].total, (2 * dia + 2275) * 0.9);
igual('retirado no se paga', uno({ rol: 'BONCHADOR', dp: { rend: 600 }, persona: { activo: false } }).resumen[0].pagable, 0);
const conAus = uno({ rol: 'BONCHADOR', dp: { asistencia: 'AUS' }, params: { ...P, tope_ausencias: 0 } }).resumen[0];
igual('tope de ausencias', conAus.motivoNoPago ? 1 : 0, 1);

// 4) Cortes: el segundo paga solo la diferencia
const c1 = armarCorte([{ id: 1, nombre: 'X', pagable: 1000, diasCobra: 2 }], []);
const c2 = armarCorte([{ id: 1, nombre: 'X', pagable: 1500, diasCobra: 3 }], [c1]);
igual('corte 1', c1.total, 1000); igual('corte 2 = diferencia', c2.total, 500);

// 6) Parejas (hoja PAREJAS DIA), rol automático (DIARIO), inactivos de Personas (ACTIVO4), asistencia y horas extras
{
  const T2 = { inicio: '2026-04-12', fin: '2026-04-14' }, d1 = '2026-04-12', d2 = '2026-04-13', d3 = '2026-04-14';
  const personas = [{ colaborador_id: 10, nombre: 'B1', rol: 'BONCHADOR', estado: 'ANTIGUO' }, { colaborador_id: 11, nombre: 'B2', rol: 'BONCHADOR', estado: 'ANTIGUO' },
    { colaborador_id: 20, nombre: 'C1', rol: 'BONCHADOR', estado: 'ANTIGUO' }, { colaborador_id: 30, nombre: 'Z', rol: 'PATINADOR', estado: 'ANTIGUO' }];
  const dp = new Map([[`${d1}|10`, { marcacion: true, horas: 2 }], [`${d1}|11`, { marcacion: true }], [`${d1}|20`, { marcacion: true, calidad: 0.6 }], [`${d1}|30`, { asistencia: 'AUS' }],
    [`${d2}|10`, { marcacion: true }], [`${d2}|11`, { marcacion: true }], [`${d2}|20`, { marcacion: true, pareja: 11 }], [`${d2}|30`, { marcacion: true, horas: 1.5 }],
    [`${d3}|20`, { marcacion: true, pareja: 0 }], [`${d3}|10`, { marcacion: true }]]);
  const app = { rend: new Map([[`${d1}|10`, 600], [`${d1}|11`, 400], [`${d2}|10`, 610], [`${d2}|11`, 700], [`${d3}|10`, 650]]), pares: new Map([[`${d1}|20`, 10], [`${d2}|20`, 10], [`${d3}|20`, 10]]),
    inactivos: new Map([[11, { desde: d3 }]]) };
  const R = liquidar({ params: P, temporada: T2, hasta: d3, personas, diaPersona: dp, app });
  const fila = (f, id) => R.filas.find(x => x.fecha === f && x.id === id);
  igual('pareja de Líneas: el clasificador cobra lo del bonchador', fila(d1, 20).rend, 7800);
  igual('rol automático: quien tiene bonchador ese día es CLASIFICADOR', fila(d1, 20).rol === 'CLASIFICADOR' ? 1 : 0, 1);
  igual('pareja cambiada a mano manda sobre la de Líneas', fila(d2, 20).pareja, 11);
  igual('… y cobra el rendimiento de su nueva pareja (700 → 9100)', fila(d2, 20).rend, 9100);
  igual('pareja 0 = ese día sin pareja: vuelve a ser bonchador', fila(d3, 20).rol === 'BONCHADOR' ? 1 : 0, 1);
  igual('inactiva en Personas desde el día 3: no aparece ese día', fila(d3, 11) ? 1 : 0, 0);
  igual('inactiva en Personas: queda retirada', R.resumen.find(s => s.id === 11).retiroOrigen === 'personas' ? 1 : 0, 1);
  igual('conteo por tipo: una ausencia', R.resumen.find(s => s.id === 30).porTipo.AUS, 1);
  igual('horas extras del día 1', R.porDia[0].horasExtras, 2);
  igual('horas extras de la temporada (persona)', R.resumen.find(s => s.id === 30).horasExtras, 1.5);
  igual('bajo el mínimo de calidad el día 1', R.porDia[0].bajoCalidad, 1);
  igual('parejas del día 2', R.porDia[1].parejas, 1);
  igual('se va el día 3', R.porDia[2].seVan.includes(11) ? 1 : 0, 1);
}

// 5) Parámetros de fábrica válidos
igual('parámetros de fábrica sin errores', validarParametros(parametrosPorDefecto()).length, 0);

console.log(fallas ? `Bonificaciones: ${fallas} de ${n} pruebas fallaron` : `✓ Bonificaciones: ${n} pruebas bien (escalones, filas reales del Excel, reglas de asistencia/calidad/meta global, cortes, parejas, rol automático, inactivos, asistencia y horas extras).`);
process.exit(fallas ? 1 : 0);
