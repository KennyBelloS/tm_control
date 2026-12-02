/* Mascotas de la app — SOLO decoración. No cambia permisos, datos ni rutas.
   Para dar o quitar una mascota a una persona se edita únicamente esta lista:
   - por nombre de pila (el primer nombre del perfil) o por el usuario/correo (lo que va antes de la @)
   - por rol (todos los de ese rol). */
const NOMBRES = [
  { nombre: 'luisa',     mascota: 'mariposa', variante: 'luisa' },
  { nombre: 'alejandro', mascota: 'mantis',   variante: 'alejandro' },
  { nombre: 'kenny',     mascota: 'arana',    variante: 'kenny' },
];
// Prioridad cuando una persona cumple varias condiciones: primero su nombre (Luisa, Alejandro, Kenny), después su rol. Nunca dos personajes a la vez.
const ROLES = { formador: { mascota: 'mariposa', variante: 'formador' }, ingeniero: { mascota: 'mariposa', variante: 'ingeniero' } };

const limpio = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Devuelve { mascota: 'mariposa' | 'mantis' | 'arana', variante } o null si la persona no tiene mascota. */
export function mascotaDe(sesion) {
  if (!sesion) return null;
  const pila = limpio(sesion.nombre).split(/\s+/)[0] || '';
  const usuario = limpio(String(sesion.email || '').split('@')[0]);
  for (const r of NOMBRES) {
    if (pila === r.nombre || usuario === r.nombre || new RegExp(`^${r.nombre}[._-]`).test(usuario)) return { mascota: r.mascota, variante: r.variante };
  }
  return ROLES[limpio(sesion.rol)] || null;
}

/** ¿La persona pidió menos movimiento? Entonces las mascotas se quedan quietas (posadas). */
export function menosMovimiento() {
  try { return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}
