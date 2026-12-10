/** Date « mis à jour le » d'une page (MASTERFACTORY IV.8.2) : une page alimentée par un relevé quotidien
 *  prend le jour de ce relevé, les autres le dernier changement éditorial (LAST_UPDATED, tiré de git). */
import { LAST_UPDATED } from '../data/site-config';
import tempo from '../data/tempo.json';
import ejp from '../data/ejp.json';

const jourParis = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(iso)) : LAST_UPDATED;
const plusRecent = (d: string) => (d > LAST_UPDATED ? d : LAST_UPDATED);

const RTE = ['couleur-tempo-demain', 'tempo-colour-tomorrow', 'jours-tempo-restants', 'tempo-days-left', 'historique-tempo', 'tempo-history'];
const EDF = ['ejp-demain', 'ejp-tomorrow'];

export function pageDate(path: string): string {
  const seg = path.split('/').filter(Boolean);
  const slug = seg[seg.length - 1] ?? '';
  if (seg.length === 1 || RTE.includes(slug)) return plusRecent(jourParis(tempo.fetched_at));
  if (EDF.includes(slug)) return plusRecent(jourParis(ejp.fetched_at));
  return LAST_UPDATED;
}
