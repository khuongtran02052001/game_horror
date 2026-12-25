import type { Film } from './films.ts';

/** The scare-free chapter cut physically ends before the encounter: seeking or
 * a delayed timeupdate can never reveal a forbidden frame. */
export function filmSource(film: Film, scares: boolean, reduced: boolean): string | null {
  if (reduced || !/^(prologue|chapter-[0-5]|ending-(accept|leave|liberate))$/.test(film.id)) return null;
  return '/films/' + film.id + (!scares && film.id === 'chapter-2' ? '-gentle' : '') + '.webm';
}
