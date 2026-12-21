import { useEffect } from 'react';
import { useSesion } from './useSesion';
import { debeRespaldoAutomatico } from './respaldoBD';
import { ultimoEventoDe, ejecutarBackupMensual } from './respaldoBDDatos';
import { iniciarTarea } from './actualizacionApp';
import { avisar } from './avisos';
import { refrescarNotificaciones } from './useNotificaciones';

const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/**
 * COPIA AUTOMÁTICA COMPLETA CADA 5 DÍAS, EN SILENCIO (v1.56.1). Cuando un ADMINISTRADOR abre la app y ya pasaron 5 días desde la última copia automática copia automática, la genera sola
 * en segundo plano y la guarda en el almacenamiento privado "respaldos" (no ocupa espacio de la base de datos). Ninguna copia se borra nunca.
 * No avisa nada cuando sale bien (la copia queda en Auditoría); solo si falla muestra un aviso de error con el estilo de la app.
 * (El servidor también la hace desde la tarea diaria; este es el respaldo por si esa tarea no está configurada.)
 */
export function useRespaldoAutomatico() {
  const { sesion } = useSesion();
  const esAdmin = sesion?.rol === 'administrador';
  useEffect(() => {
    if (!esAdmin) return undefined;
    const hoy = hoyISO();
    const t = setTimeout(async () => {
      try {
        const bloqueo = Number(localStorage.getItem('tm_bkp_auto_lock') || 0);
        if (Date.now() - bloqueo < 30 * 60 * 1000) return;                       // otra pestaña ya lo está haciendo
        const ultimo = await ultimoEventoDe(['backup_mensual']);
        if (!debeRespaldoAutomatico({ hoy, ultimoAutomatico: ultimo?.fecha ? String(ultimo.fecha).slice(0, 10) : null })) return;
        localStorage.setItem('tm_bkp_auto_lock', String(Date.now()));
        const liberar = iniciarTarea();
        try {
          await ejecutarBackupMensual({ hoy });
          refrescarNotificaciones();
        } finally { liberar(); localStorage.removeItem('tm_bkp_auto_lock'); }
      } catch (e) {
        const clave = `tm_bkp_auto_error_${hoy}`;
        try { if (!localStorage.getItem(clave)) { localStorage.setItem(clave, '1'); avisar(`${e.message || 'Error desconocido'}. Revisa Auditoría → Copia de seguridad.`, 'error', { tematico: true, titulo: 'La copia automática no floreció', ruta: '/auditoria', etiqueta: 'Ir a Auditoría' }); } } catch { /* sin almacenamiento */ }
      }
    }, 20000);
    return () => clearTimeout(t);
  }, [esAdmin]);
}
