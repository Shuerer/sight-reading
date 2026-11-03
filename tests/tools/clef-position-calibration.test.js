const assert = require('node:assert/strict');
const test = require('node:test');

const { createHtml } = require('../../tools/build-clef-position-calibration');

test('clef calibration removes legacy bass dots and binds bass dragging', () => {
  const html = createHtml();

  assert.match(html, /bindDrag\('treble-stage'\);/);
  assert.match(html, /bindDrag\('bass-stage'\);/);
  assert.doesNotMatch(html, /id="bass-upper-dot"/);
  assert.doesNotMatch(html, /id="bass-lower-dot"/);
});
