/**
 * Teclado del patrón de pestañas WAI-ARIA (tablist).
 *
 * Traduce flechas izquierda/derecha (con ciclo), Inicio y Fin al índice de la
 * pestaña que debe recibir el foco; devuelve `null` para cualquier otra tecla
 * y así Tab, Enter y Espacio conservan su comportamiento nativo de botón.
 *
 * Cada página decide la activación: automática (selecciona al mover el foco,
 * paneles locales y baratos) o manual (solo mueve el foco y activa con Enter
 * o Espacio). Las pestañas usan `tabindex` itinerante: solo la seleccionada
 * participa en el orden de tabulación.
 *
 * Relacionados: loyalty-program-detail, order-detail, inventory, portal-home,
 * order-camera-dialog.
 */
export function tablistKeyTarget(key: string, index: number, count: number): number | null {
  if (count < 1) {
    return null;
  }
  switch (key) {
    case 'ArrowRight':
      return (index + 1) % count;
    case 'ArrowLeft':
      return (index - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
