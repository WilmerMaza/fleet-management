/**
 * Iniciales para el avatar de `fleet-user-identity`.
 *
 * Toma la inicial del primer nombre y la del primer apellido (máximo dos
 * letras). Con dos o tres palabras se asume "nombre apellido [apellido]";
 * con cuatro o más, "nombre nombre apellido apellido", así que el primer
 * apellido es la penúltima palabra. Se ignoran partículas ("de", "del",
 * "la"…) para que "Juan de la Torre" dé "JT". Sin nombre utilizable
 * devuelve el marcador `?`.
 */
const NAME_PARTICLES: ReadonlySet<string> = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
const MIN_WORDS_WITH_TWO_GIVEN_NAMES = 4;
export const INITIALS_FALLBACK = '?';

function firstLetter(word: string): string {
  return [...word][0]?.toLocaleUpperCase('es') ?? '';
}

export function userInitials(fullName: string | null | undefined): string {
  const words = (fullName ?? '')
    .trim()
    .split(/\s+/)
    .filter((word) => word && !NAME_PARTICLES.has(word.toLocaleLowerCase('es')));

  if (!words.length) {
    return INITIALS_FALLBACK;
  }
  if (words.length === 1) {
    return firstLetter(words[0]);
  }
  const surname =
    words.length >= MIN_WORDS_WITH_TWO_GIVEN_NAMES ? words[words.length - 2] : words[1];
  return firstLetter(words[0]) + firstLetter(surname);
}
