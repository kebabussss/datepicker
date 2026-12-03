// Kolo štěstí: a wheel of the matches not on the calendar yet, for when you can't decide. The maths is in ../wheel.js.
import { activePlanFor, matchesOf } from '../ideas.js';
import { append, h, heart, view } from './core.js';
import { reducedMotion, showMatch } from './ideas.js';
import { animateDialog } from './schedule.js';
import { todayKey } from './plans.js';
import { labelSize, sliceAt, sliceLabel, slicePath, sliceTone, spinTarget } from '../wheel.js';

const SPIN_MS = 4200; // a wheel is spun now and then, and the slowing down is the fun of it
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const RADIUS = 96;
const SVG = 'http://www.w3.org/2000/svg';

/** Matches that are not on the calendar yet: the ones worth leaving to chance. */
export const wheelIdeas = () => matchesOf(view.couple).filter((i) => !activePlanFor(view.couple, i.id, todayKey()));

function svgEl(tag, attrs, text) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text) el.textContent = text;
  return el;
}

export function wheelIcon() {
  const svg = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'wheel-icon' });
  svg.append(svgEl('circle', { cx: 12, cy: 12, r: 9 }), svgEl('path', { d: 'M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4' }));
  return svg;
}

/** The face: a disc that turns (a wedge and a label per idea, the first from the top, clockwise) and a still hub. */
function wheelFace(ideas) {
  const svg = svgEl('svg', { viewBox: '-100 -100 200 200', 'aria-hidden': 'true' });
  // it turns inside the svg, so its square box never pokes out of the dialog
  const disc = svgEl('g', { class: 'wheel__disc' });
  const slice = 360 / ideas.length;
  ideas.forEach((idea, i) => {
    const g = svgEl('g', { class: `wheel__slice tone-${sliceTone(i, ideas.length)}`, 'data-index': i });
    // the label runs from the hub out along the middle of its slice
    g.append(
      svgEl('path', { d: slicePath(i, ideas.length, RADIUS) }),
      svgEl('text', { x: RADIUS - 8, y: 0, transform: `rotate(${(i + 0.5) * slice - 90})`, 'font-size': labelSize(ideas.length) }, sliceLabel(idea.text, ideas.length)),
    );
    disc.append(g);
  });
  svg.append(disc, svgEl('circle', { class: 'wheel__hub', r: 14 }));
  return { svg, disc };
}

export function openWheel() {
  if (view.wheel || document.querySelector('dialog[open]')) return;
  const ideas = wheelIdeas();
  if (ideas.length < 2) return;
  const dialog = h('dialog', { class: 'match-dialog wheel-dialog', 'aria-labelledby': 'wheel-h' });
  const { svg, disc } = wheelFace(ideas);
  const result = h('p', { class: 'wheel__result', role: 'status' });
  const actions = h('div', { class: 'match-actions' });
  view.wheel = { dialog, disc, result, actions, ideas, angle: 0, spinning: null, picked: null };
  append(dialog, h(
    'div',
    { class: 'match-content' },
    h('p', { class: 'match-kicker' }, heart(), 'Kolo štěstí'),
    h('h2', { id: 'wheel-h', tabindex: -1 }, 'Nemůžete se rozhodnout?'),
    h('p', { class: 'muted' }, `Na kole jsou vaše shody, které ještě nejsou v kalendáři (${ideas.length}).`),
    h('div', { class: 'wheel' }, h('div', { class: 'wheel__face' }, svg), h('span', { class: 'wheel__pointer', 'aria-hidden': 'true' })),
    result,
    actions,
  ));
  drawActions();
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault(); // Esc closes with the animation
    closeWheel();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && !view.wheel?.spinning) closeWheel(); // a click on the backdrop
  });
  document.body.append(dialog);
  dialog.showModal();
  actions.querySelector('.btn.primary')?.focus();
  animateDialog(dialog, true);
}

/** One big button and a row of quiet ones, before and after a spin alike, so the dialog keeps its height. */
function drawActions() {
  const w = view.wheel;
  const picked = w.picked === null ? null : w.ideas[w.picked];
  const spinning = Boolean(w.spinning);
  w.actions.replaceChildren();
  append(w.actions, [
    picked
      ? h('button', { type: 'button', class: 'btn primary go', onclick: () => planPicked(picked) }, 'Naplánovat')
      : h('button', { type: 'button', class: 'btn primary', disabled: spinning, onclick: spin }, spinning ? 'Točí se…' : 'Roztočit'),
    h(
      'div',
      { class: 'wheel__links' },
      picked ? h('button', { type: 'button', class: 'link', onclick: spin }, 'Točit znovu') : null,
      h('button', { type: 'button', class: 'link muted-link', onclick: () => closeWheel() }, 'Zavřít'),
    ),
  ]);
}

const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

function spin() {
  const w = view.wheel;
  if (!w || w.spinning) return;
  const count = w.ideas.length;
  const index = Math.floor(random() * count);
  const reduce = reducedMotion();
  // with reduced motion it does not turn round and round: it shows the pick
  const target = spinTarget(w.angle, index, count, { turns: reduce ? 0 : 5, offset: random() * 2 - 1 });
  const from = `rotate(${w.angle}deg)`;
  w.picked = null;
  w.angle = target;
  w.result.replaceChildren();
  w.disc.classList.remove('has-pick');
  w.disc.querySelector('.is-picked')?.classList.remove('is-picked');
  w.disc.style.transform = `rotate(${target}deg)`; // where it rests once the animation ends
  w.spinning = reduce
    ? w.disc.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 200, easing: 'ease' })
    : w.disc.animate([{ transform: from }, { transform: `rotate(${target}deg)` }], { duration: SPIN_MS, easing: EASE_OUT });
  drawActions();
  const v = view;
  w.spinning.finished
    .then(() => {
      if (view !== v || v.wheel !== w) return;
      w.spinning = null;
      w.picked = sliceAt(target, count);
      w.disc.classList.add('has-pick');
      w.disc.querySelector(`[data-index="${w.picked}"]`)?.classList.add('is-picked');
      w.result.replaceChildren('Padlo: ', h('strong', null, w.ideas[w.picked].text));
      drawActions();
      w.actions.querySelector('.btn.primary')?.focus();
    })
    .catch(() => {}); // closed while it turned
}

/** The picked idea gets the match screen: the soonest time you can all make, ready to propose. */
function planPicked(idea) {
  closeWheel().then(() => {
    if (view && !activePlanFor(view.couple, idea.id, todayKey())) showMatch(idea);
  });
}

function closeWheel() {
  const v = view;
  const w = v?.wheel;
  if (!w || w.closing) return Promise.resolve();
  w.closing = true;
  w.spinning?.cancel();
  return animateDialog(w.dialog, false).then(() => {
    w.dialog.close();
    w.dialog.remove();
    if (v.wheel === w) v.wheel = null;
  });
}

/** Leaving the space while the wheel is open. */
export function dropWheel() {
  view?.wheel?.dialog.remove();
}
