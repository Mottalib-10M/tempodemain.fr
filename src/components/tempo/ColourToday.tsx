/**
 * Couleur Tempo d'aujourd'hui et de demain, jours restants de la saison. Premier rendu = jour du
 * build (propriété), puis l'heure de Paris du navigateur après hydratation (RECETTE §17.5).
 */
import { useEffect, useState } from 'react';
import { addDays, colour, remaining, seasonStart, redPossible, lastPublished, used, vueCouleurs, TEMPO, type Jour } from '../../lib/engine/tempo';
import { parisNow } from '../../lib/today';
import { NOM_JOUR, cardStyle, jourLong, dateLongue, type L } from './ui';
import { formatNumber } from '../../lib/format';

const TX = {
  fr: { today: 'Aujourd’hui', tomorrow: 'Demain', hours: 'de 6\u00a0h à 6\u00a0h le lendemain', pending: 'Pas encore publiée', pendingWhy: 'RTE la publie chaque jour vers 10\u00a0h\u00a030', late: 'Publiée par RTE à 10\u00a0h\u00a030 ; notre relevé suit dans l’heure', none: 'Non relevée', now: 'En ce moment, jusqu’à 6\u00a0h', from6: 'À partir de 6\u00a0h', until6: 'tarif de la veille, jusqu’à 6\u00a0h, heure de Paris', cost: 'Combien me coûte cette journée\u00a0?', paris: 'Heure de Paris', left: 'Restent dans la saison', red: 'rouges', white: 'blancs', blue: 'bleus', until: 'jusqu’au 31 août', nextRed: 'Premier jour rouge possible', nextRedAgain: 'Prochain jour rouge possible', redOver: 'Plus aucun jour rouge possible cette saison', fetched: 'Relevé RTE du', reload: 'Actualiser la page', stale: 'Page ouverte depuis un moment\u00a0? La couleur de demain a peut-être été relevée depuis\u00a0:' },
  en: { today: 'Today', tomorrow: 'Tomorrow', hours: '06:00 to 06:00 the next day', pending: 'Not published yet', pendingWhy: 'RTE publishes it every day around 10:30', late: 'Published by RTE at 10:30; our reading follows within the hour', none: 'Not recorded', now: 'Right now, until 06:00', from6: 'From 06:00', until6: 'yesterday’s rate, until 06:00 Paris time', cost: 'What does this day cost me?', paris: 'Paris time', left: 'Left this season', red: 'red', white: 'white', blue: 'blue', until: 'until 31 August', nextRed: 'Earliest possible red day', nextRedAgain: 'Next possible red day', redOver: 'No red day left possible this season', fetched: 'RTE reading of', reload: 'Reload the page', stale: 'Page open for a while? Tomorrow’s colour may have been read since:' },
};

function Card({ d, c, title, sub, lang, note, guide, clock }: { d: string; c: Jour; title: string; sub: string; lang: L; note?: string; guide?: string; clock?: string }) {
  return (
    <div className="rounded-xl border-2 px-3 py-2 sm:px-4 sm:py-3" style={cardStyle(c)} data-couleur={c ?? 'inconnue'}>
      <p className="text-xs font-medium opacity-90 sm:text-sm"><span className="font-semibold">{title}</span><span className="max-sm:block"><span className="sm:inline hidden"> · </span>{jourLong(d, lang)}</span></p>
      {/* Couleur en grand ; le message d'attente, plus long, reste sur une ligne pour ne pas repousser le comparateur sous la ligne de flottaison. */}
      <p className={`mt-0.5 font-bold leading-tight ${c ? 'text-xl sm:text-3xl' : 'text-lg sm:text-xl'}`}>{c ? NOM_JOUR[lang][c] : sub}</p>
      {/* L'heure de Paris (ordinateur) et le lien du guide tiennent sur la ligne des heures : une ligne de plus repousserait le comparateur sous le premier écran. */}
      <p className="mt-0.5 text-xs"><span className="opacity-90">{note ?? (c ? TX[lang].hours : TX[lang].pendingWhy)}{clock && <span className="max-sm:hidden"> · {clock}</span>}{guide ? ' · ' : ''}</span>{guide && <a href={guide} className="underline">{TX[lang].cost}</a>}</p>
    </div>
  );
}

/** `guides` : pages « jour blanc » et « jour rouge », liées depuis la carte quand elle prend cette couleur. */
export default function ColourToday({ lang = 'fr', buildDate, buildHour, guides = {} }: { lang?: L; buildDate: string; buildHour: number; guides?: { W?: string; R?: string } }) {
  const t = TX[lang];
  const [now, setNow] = useState<{ date: string; hour: number; minute?: number }>({ date: buildDate, hour: buildHour });
  // Chaque minute, et tout de suite au retour sur l'onglet (veille, onglet caché, retour arrière).
  useEffect(() => {
    const tick = () => setNow(parisNow()); tick();
    const id = setInterval(tick, 60000);
    const vis = () => { if (document.visibilityState === 'visible') tick(); };
    document.addEventListener('visibilitychange', vis); window.addEventListener('pageshow', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pageshow', tick); };
  }, []);
  const today = now.date;
  // Avant 6 h, le tarif appliqué est celui de la veille : « en ce moment » et « à partir de 6 h » sont deux cartes distinctes.
  const v = vueCouleurs(today, now.hour);
  const c1 = colour(v.enCours), c2 = colour(v.suivant), cDemain = colour(v.demainCivil);
  const y = seasonStart(today), r = remaining(y);
  const last = lastPublished(y) ?? today;
  let next: string | null = null;
  for (let d = addDays(last, 1); d <= `${y + 1}-03-31`; d = addDays(d, 1)) if (redPossible(d)) { next = d; break; }
  const n = (x: number) => formatNumber(x, 0, lang);
  const sep = lang === 'fr' ? '\u00a0: ' : ': ';
  const lien = (c: Jour) => (c === 'W' || c === 'R' ? guides[c] : undefined);
  // Sans relevé, aucune couleur n'est attribuée : « pas encore publiée » avant 11 h, « notre relevé suit » jusqu'à 13 h, puis « non relevée ».
  const attente = now.hour < 11 ? t.pending : now.hour < 13 ? t.late : t.none;
  const heure = now.minute === undefined ? '' : lang === 'fr' ? `${now.hour}\u00a0h\u00a0${String(now.minute).padStart(2, '0')}` : `${String(now.hour).padStart(2, '0')}:${String(now.minute).padStart(2, '0')}`;
  return (
    <div data-chrome className="not-prose">
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <Card d={v.enCours} c={c1} title={v.nuit ? t.now : t.today} sub={t.none} lang={lang} note={v.nuit && c1 ? t.until6 : undefined} guide={lien(c1)} clock={heure ? `${t.paris}${sep}${heure}` : undefined} />
        <Card d={v.suivant} c={c2} title={v.nuit ? t.from6 : t.tomorrow} sub={v.nuit ? t.none : attente} lang={lang} guide={lien(c2)} />
      </div>
      {v.nuit && <p className="mt-2 text-sm text-navy-700"><strong>{t.tomorrow}</strong>, {jourLong(v.demainCivil, lang)}{sep}{cDemain ? NOM_JOUR[lang][cDemain] : `${t.pending} (${t.pendingWhy})`}</p>}
      {!v.nuit && !c2 && now.hour >= 11 && <p className="mt-2 text-sm text-navy-800">{t.stale} <button type="button" onClick={() => location.reload()} className="font-medium underline">{t.reload}</button></p>}
      <p className="mt-2 text-sm text-navy-700">
        <strong>{t.left}</strong> ({t.until} {y + 1}){sep}<span className="font-semibold text-red-800">{n(r.R)} {t.red}</span> · <span className="font-semibold text-navy-900">{n(r.W)} {t.white}</span> · <span className="font-semibold text-blue-800">{n(r.B)} {t.blue}</span>
        {' · '}{r.R > 0 ? (next ? <>{used(y).R > 0 ? t.nextRedAgain : t.nextRed}{sep}{dateLongue(next, lang)}</> : null) : t.redOver}
        <span className="text-xs text-navy-500"> · {t.fetched} {dateLongue(TEMPO.fetchedAt.slice(0, 10), lang)}{heure && <span className="sm:hidden"> · {t.paris}{sep}{heure}</span>}</span>
      </p>
    </div>
  );
}
