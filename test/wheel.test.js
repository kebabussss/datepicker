import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sliceAt, sliceLabel, slicePath, sliceTone, spinTarget } from '../public/wheel.js';

test('the wheel stops with the chosen slice under the pointer, after whole turns forward', () => {
  for (const count of [2, 3, 4, 7, 12]) {
    for (let index = 0; index < count; index++) {
      for (const current of [0, 37, 1234.5, -90]) {
        for (const offset of [-1, 0, 1]) {
          const target = spinTarget(current, index, count, { turns: 5, offset });
          assert.equal(sliceAt(target, count), index, `${count} slices, slice ${index}, from ${current}, offset ${offset}`);
          assert.ok(target - current >= 5 * 360 && target - current < 6 * 360, 'always forward, five turns and a bit');
        }
      }
    }
  }
  // with no turns (reduced motion) it still lands on the slice
  assert.equal(sliceAt(spinTarget(100, 2, 5, { turns: 0 }), 5), 2);
});

test('slice 0 starts at the top and the slices go clockwise', () => {
  assert.equal(sliceAt(0, 4), 0); // not turned: the pointer sits at the start of the first slice
  assert.equal(sliceAt(-1, 4), 0); // turned back a little: still the first
  assert.equal(sliceAt(-91, 4), 1); // turned back past a quarter: the second slice comes under the pointer
  assert.equal(sliceAt(1, 4), 3); // turned forward a little: the last slice
  assert.equal(slicePath(0, 4, 96), 'M0 0L0 -96A96 96 0 0 1 96 0Z');
});

test('neighbouring slices never share a colour, the last and the first included', () => {
  for (let count = 2; count <= 20; count++) {
    const tones = Array.from({ length: count }, (_, i) => sliceTone(i, count));
    for (let i = 0; i < count; i++) assert.notEqual(tones[i], tones[(i + 1) % count], `${count} slices: ${tones}`);
  }
});

test('labels are cut to fit, and fewer slices fit fewer letters', () => {
  assert.equal(sliceLabel('Kino', 4), 'Kino');
  assert.equal(sliceLabel('Večerní procházka a zmrzlina', 4), 'Večerní proch…');
  assert.equal(sliceLabel('Večerní procházka a zmrzlina', 4).length, 14);
  assert.equal(sliceLabel('Uvařit spolu něco', 4), 'Uvařit spolu…', 'no space before the ellipsis');
  assert.equal(sliceLabel('Večerní procházka a zmrzlina', 12).length, 20);
});
