const assert = require('node:assert/strict');
const test = require('node:test');
const { allQuestions } = require('../../miniprogram/core/question-bank');
const {
  STAFF_LAYOUT, STAFF_LINE_STEPS, CLEF_VISUAL, LEDGER_LINE_HALF_WIDTH,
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
  const question = allQuestions.find((entry) => entry.chapterId === 'treble-double');
  const scene = buildStaffScene(question);
  assert.notEqual(scene.notes[0].x, scene.notes[1].x);
  assert.equal(new Set(scene.ledgerLines.map((line) => `${line.x1}:${line.y}`)).size, scene.ledgerLines.length);
});
