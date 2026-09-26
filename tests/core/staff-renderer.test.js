const assert = require('node:assert/strict');
const test = require('node:test');
const { allQuestions } = require('../../miniprogram/core/question-bank');
const {
  STAFF_LAYOUT, STAFF_LINE_STEPS, CLEF_VISUAL, LEDGER_LINE_HALF_WIDTH, NOTE_RENDER,
  stepToY, getLedgerLineSteps, buildStaffScene, renderStaffSvg
} = require('../../miniprogram/core/staff-renderer');

test('uses the documented staff layout and shared step coordinates', () => {
  assert.deepEqual(STAFF_LAYOUT, {
    viewBoxWidth: 700, viewBoxHeight: 400, staffLeftX: 110,
    staffRightX: 640, topLineY: 120, staffGap: 40, stepGap: 20
  });
  assert.equal(STAFF_LAYOUT.stepGap, STAFF_LAYOUT.staffGap / 2);
  assert.deepEqual(STAFF_LINE_STEPS, [8, 6, 4, 2, 0]);
  for (const [step, y] of [[12, 40], [10, 80], [8, 120], [6, 160], [4, 200], [2, 240], [0, 280], [-2, 320], [-4, 360]]) {
    assert.equal(stepToY(step), y);
  }
});

test('draws all intervening ledger lines, including for notes in outer spaces', () => {
  for (const [step, lines] of [[-4, [-2, -4]], [-3, [-2]], [-2, [-2]], [-1, []], [0, []], [8, []], [9, []], [10, [10]], [11, [10]], [12, [10, 12]]]) {
    assert.deepEqual(getLedgerLineSteps(step), lines);
  }
});

test('rendered tilted noteheads fill each staff space and stay centered on line notes', () => {
  for (const clef of ['treble', 'bass']) {
    for (let staffStep = -4; staffStep <= 12; staffStep += 1) {
      const svg = renderStaffSvg({ clef, notes: [{ staffStep }] });
      const ellipse = svg.match(/<ellipse cx="([^"]+)" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)" transform="rotate\(([^ ]+)/);
      assert.ok(ellipse);
      const [, , cy, rx, ry, rotation] = ellipse.map(Number);
      const angle = rotation * Math.PI / 180;
      const halfHeight = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
      assert.ok(Math.abs(halfHeight * 2 - STAFF_LAYOUT.staffGap) < 1e-9);
      assert.equal(cy, stepToY(staffStep));
      if (Math.abs(staffStep % 2) === 1) {
        assert.ok(Math.abs(cy - halfHeight - stepToY(staffStep + 1)) < 1e-9);
        assert.ok(Math.abs(cy + halfHeight - stepToY(staffStep - 1)) < 1e-9);
      }
      assert.ok(cy - halfHeight >= 0);
      assert.ok(cy + halfHeight <= STAFF_LAYOUT.viewBoxHeight);
    }
  }
});

test('renders every bank note from its own step and keeps each clef fixed', () => {
  const clefs = new Map();
  for (const question of allQuestions) {
    const original = JSON.stringify(question);
    const scene = buildStaffScene(question);
    assert.deepEqual(scene.staffLines.map((line) => line.y), STAFF_LINE_STEPS.map(stepToY));
    assert.equal(scene.notes.length, question.notes.length);
    scene.notes.forEach((note, index) => {
      assert.equal(note.y, stepToY(question.notes[index].staffStep));
    });
    for (const line of scene.ledgerLines) {
      assert.equal(line.y, stepToY(line.step));
      assert.equal(line.x2 - line.x1, LEDGER_LINE_HALF_WIDTH * 2);
    }
    if (clefs.has(question.clef)) assert.deepEqual(scene.clef, clefs.get(question.clef));
    clefs.set(question.clef, scene.clef);
    assert.equal(JSON.stringify(question), original);
    const svg = renderStaffSvg(question);
    assert.match(svg, /viewBox="0 0 700 400"/);
    assert.doesNotMatch(svg, /NaN|undefined|<text/);
  }
  assert.equal(clefs.get('treble').y, stepToY(CLEF_VISUAL.treble.anchorStep));
  assert.equal(clefs.get('bass').y, stepToY(CLEF_VISUAL.bass.bodyTopStep));
  assert.deepEqual(clefs.get('bass').dots.map((dot) => dot.y), [stepToY(7), stepToY(5)]);
});

test('stacked seconds remain distinguishable and ledger lines are deduplicated', () => {
  const angle = NOTE_RENDER.rotation * Math.PI / 180;
  const visibleWidth = Math.hypot(NOTE_RENDER.headWidth * Math.cos(angle), NOTE_RENDER.headHeight * Math.sin(angle));
  for (const question of allQuestions.filter((entry) => entry.notes.length === 2)) {
    const scene = buildStaffScene(question);
    if (question.notes[1].staffStep - question.notes[0].staffStep === 1) {
      assert.ok(Math.abs(scene.notes[1].x - scene.notes[0].x) >= visibleWidth);
    }
    assert.equal(new Set(scene.ledgerLines.map((line) => `${line.x1}:${line.y}`)).size, scene.ledgerLines.length);
    assert.ok(LEDGER_LINE_HALF_WIDTH * 2 > visibleWidth);
  }
});
