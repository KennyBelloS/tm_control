/* Fábrica de criaturas: según la mascota que le toca a la persona (lib/mascotas.js). */
import { Mariposa } from './mariposa';
import { Arana } from './arana';
import { Mantis } from './mantis';
export function crear(m) {
  if (!m) return null;
  if (m.mascota === 'arana') return { crit: new Arana(), tipo: 'arana' };
  if (m.mascota === 'mantis') return { crit: new Mantis(), tipo: 'mantis' };
  return { crit: new Mariposa(m.variante), tipo: 'mariposa' };
}
