import assert from 'node:assert/strict';
import test from 'node:test';
import { contrastRatio, foregroundOn, getPalette, layout, radius, space } from '../src/lib/design-tokens.ts';

for (const product of ['studio', 'academy']) {
  for (const dark of [false, true]) {
    test(`${product} ${dark ? 'dark' : 'light'}: readable shared controls and surfaces`, () => {
      const c = getPalette(product, dark);
      for (const [bg, fg] of [
        [c.accent, foregroundOn(c.accent)],
        [c.indigo, foregroundOn(c.indigo)],
        [c.surface, c.text],
        [c.bg, c.muted],
        [c.primary, c.onPrimary],
        [c.expenseSoft, c.expense],
      ]) assert.ok(contrastRatio(bg, fg) >= 4.5, `${bg}/${fg}`);
    });
  }
}
test('shared dimensions and distinct product palettes', () => {
  assert.ok(layout.controlHeight >= layout.touchTarget && layout.touchTarget >= 44);
  assert.ok(space.lg > space.md && radius.lg > radius.md);
  assert.notEqual(getPalette('studio', false).accent, getPalette('academy', false).accent);
  assert.notEqual(getPalette('studio', true).accent, getPalette('academy', true).accent);
});
