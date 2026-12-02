/* Qué mascota le toca a quien tiene la sesión abierta (null si ninguna). Las reglas viven en lib/mascotas.js. */
import { useSesion } from '../lib/useSesion';
import { mascotaDe } from '../lib/mascotas';
export function useMascota() {
  const { sesion } = useSesion();
  return mascotaDe(sesion);
}
