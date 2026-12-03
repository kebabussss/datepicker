// The welcome card: someone who joins a pair or a group sets their usual week first, in one or two taps.
import { formatTime } from '../planner.js';
import { COUPLE, DOUBLE, GROUP, kindOf } from '../spaces.js';
import { everyone, h, heart, joinNames, others, storage, view } from './core.js';
import { me } from './pages.js';
import { CURFEWS, SETUPS, goToWeekly, reducedMotion, saveSetup } from './ideas.js';

const KICKER = { [COUPLE]: 'Vítej v páru', [GROUP]: 'Vítej ve skupině' };
const doneKey = () => `welcomed:${view.code}:${view.meId}`;

/**
 * For whoever joined (the one who started the space gets the question at the first match instead), until their week
 * is set or they say "Teď ne". A double date is left out: everyone's week comes from their own couple.
 */
function shown() {
  const c = view.couple;
  return Boolean(
    view.meId && view.schedule && !view.schedule.weeklySet && kindOf(c) !== DOUBLE && c.members[0]?.id !== view.meId && !storage.get(doneKey()),
  );
}

export function welcomeCard() {
  if (!shown()) return null;
  const state = (view.welcome ??= { setup: null, curfew: null });
  const ready = others().filter((m) => view.couple.schedules[m.id]?.weeklySet).map((m) => m.name);
  const card = h(
    'section',
    { class: 'card welcome stack', id: 'welcome', 'aria-labelledby': 'welcome-h' },
    h('p', { class: 'welcome__kicker' }, heart(), KICKER[kindOf(view.couple)]),
    h('h2', { id: 'welcome-h' }, `Ahoj ${me().name}, kdy obvykle můžeš?`),
    h(
      'p',
      { class: 'muted' },
      ready.length
        ? `${joinNames(ready)} už ${ready.length > 1 ? 'mají' : 'má'} týden vyplněný. Vyber, jak to máš ty, a kalendář hned ukáže, kdy můžete ${everyone()}.`
        : `Vyber, jak to obvykle máš, a kalendář ukáže, kdy můžete ${everyone()}.`,
    ),
    h(
      'div',
      { class: 'match-setup__chips', role: 'radiogroup', 'aria-label': 'Kdy obvykle můžeš' },
      SETUPS.map((o) =>
        h('button', {
          type: 'button',
          class: 'setup-chip',
          role: 'radio',
          'aria-checked': String(state.setup === o.id),
          onclick: () => pick({ setup: o.id }),
        }, h('strong', null, o.label), h('span', null, o.hint)),
      ),
      h('button', { type: 'button', class: 'setup-chip is-quiet', onclick: goToWeekly }, h('strong', null, 'Nastavit přesně'), h('span', null, 'časy po dnech')),
    ),
    h(
      'div',
      { class: 'match-setup__curfew', role: 'group', 'aria-label': 'Večerka' },
      h('span', { class: 'muted small' }, 'Doma musím být do'),
      CURFEWS.map((c) =>
        h('button', {
          type: 'button',
          class: 'curfew-chip',
          'aria-pressed': String(state.curfew === c),
          onclick: () => pick({ curfew: c }),
        }, c === null ? 'Bez večerky' : formatTime(c)),
      ),
    ),
    h(
      'div',
      { class: 'actions' },
      h('button', { type: 'button', class: 'btn primary go', disabled: !state.setup, onclick: save }, 'Uložit'),
      h('button', { type: 'button', class: 'link muted-link', onclick: () => close() }, 'Teď ne'),
    ),
    h('p', { class: 'small muted' }, 'Přesné časy po dnech změníš kdykoli v Kalendáři.'),
  );
  return card;
}

/** A tap on a chip: redraw the card in place, keeping focus on the tapped chip. */
function pick(change) {
  Object.assign(view.welcome, change);
  const old = document.getElementById('welcome');
  if (!old) return;
  const index = [...old.querySelectorAll('button')].indexOf(document.activeElement);
  const fresh = welcomeCard();
  old.replaceWith(fresh);
  if (index >= 0) fresh.querySelectorAll('button')[index]?.focus();
}

function save() {
  const { setup, curfew } = view.welcome;
  const option = SETUPS.find((o) => o.id === setup);
  if (!option) return;
  const together = others().some((m) => view.couple.schedules[m.id]?.weeklySet);
  // said once the server has it, in place of the usual "Změny uloženy"
  view.savedNote = together ? `Uloženo. V kalendáři teď vidíte, kdy můžete ${everyone()}.` : 'Uloženo. Kalendář to ukáže, až ostatní vyplní svůj týden.';
  saveSetup(option, curfew);
  close();
}

/** The card folds away (saved, or "Teď ne") and does not come back on this device. */
function close() {
  storage.set(doneKey(), '1');
  view.welcome = null;
  const card = document.getElementById('welcome');
  if (!card) return;
  const reduce = reducedMotion();
  const easing = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const fade = card.animate(
    reduce ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.98)' }],
    { duration: reduce ? 150 : 180, easing, fill: 'forwards' },
  );
  fade.finished.catch(() => {}).then(() => {
    if (!card.isConnected) return; // the page was drawn again meanwhile, without it
    // the cards below move up into its place instead of jumping there
    const shift = card.offsetHeight + (parseFloat(getComputedStyle(card.parentElement.parentElement).rowGap) || 0);
    const below = [];
    for (let el = card.nextElementSibling; el; el = el.nextElementSibling) below.push(el);
    card.remove();
    if (reduce) return;
    for (const el of below) el.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], { duration: 280, easing });
  });
}
