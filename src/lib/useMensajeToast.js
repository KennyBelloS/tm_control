import { useEffect } from 'react';
import { avisar } from './avisos';
/** Las confirmaciones de las pantallas (setMensaje) salen como aviso flotante animado con la rosa, en vez de una franja grande en la página.
 *  Acepta { tipo, texto } o un texto suelto. Los errores se siguen viendo en la página (quedan hasta que se corrijan). */
export function useMensajeToast(mensaje) {
  useEffect(() => {
    if (!mensaje) return;
    const texto = typeof mensaje === 'string' ? mensaje : mensaje.texto, ok = typeof mensaje === 'string' || mensaje.tipo === 'ok';
    if (texto && ok) avisar(texto, 'ok');
  }, [mensaje]);
}
