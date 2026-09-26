const CLEF_PATHS = require('./clef-paths');

const STAFF_LAYOUT = {
  viewBoxWidth: 700,
  viewBoxHeight: 400,
  staffLeftX: 110,
  staffRightX: 640,
  topLineY: 120,
  staffGap: 40,
  stepGap: 20
};
const STAFF_LINE_STEPS = [8, 6, 4, 2, 0];
const LEDGER_LINE_HALF_WIDTH = 32;
const NOTE_HEAD_ROTATION = -15;
const NOTE_HEAD_ASPECT_RATIO = 34 / 24;
const noteHeadAngle = NOTE_HEAD_ROTATION * Math.PI / 180;
// A tilted ellipse must span exactly one staff space vertically.
const noteHeadHeight = STAFF_LAYOUT.staffGap / Math.hypot(
  NOTE_HEAD_ASPECT_RATIO * Math.sin(noteHeadAngle), Math.cos(noteHeadAngle)
);
const NOTE_RENDER = {
  headWidth: noteHeadHeight * NOTE_HEAD_ASPECT_RATIO,
  headHeight: noteHeadHeight,
  rotation: NOTE_HEAD_ROTATION,
  strokeWidth: 3
};
const CLEF_VISUAL = {
  treble: { glyph: '𝄞', anchorStep: 2, glyphAnchorX: 150, fontSize: 230 },
  bass: {
    glyph: '𝄢', bodyTopStep: 8, glyphAnchorX: 150, fontSize: 205,
    upperDot: { x: 238, step: 7 },
    lowerDot: { x: 238, step: 5 }
  }
};

function stepToY(staffStep) {
  return STAFF_LAYOUT.topLineY + (8 - staffStep) * STAFF_LAYOUT.stepGap;
}

function getLedgerLineSteps(staffStep) {
  const steps = [];
  for (let step = -2; step >= staffStep; step -= 2) steps.push(step);
  for (let step = 10; step <= staffStep; step += 2) steps.push(step);
  return steps;
}

function buildStaffScene(question) {
  const visual = CLEF_VISUAL[question.clef];
  const clef = {
    x: visual.glyphAnchorX,
    y: stepToY(question.clef === 'treble' ? visual.anchorStep : visual.bodyTopStep),
    scale: visual.fontSize / CLEF_PATHS.designHeight,
    path: CLEF_PATHS[question.clef],
    dots: question.clef === 'bass'
      ? [visual.upperDot, visual.lowerDot].map((dot) => ({ x: dot.x, y: stepToY(dot.step) }))
      : []
  };
  const centerX = (STAFF_LAYOUT.staffLeftX + STAFF_LAYOUT.staffRightX) / 2;
  const notes = [];
  const ledgerLines = new Map();

  question.notes.forEach((note, index) => {
    // Adjacent seconds sit on opposite sides; every note still uses its own staffStep.
    const previous = notes[index - 1];
    const displaced = previous && note.staffStep - question.notes[index - 1].staffStep === 1
      && previous.x === centerX;
    const x = centerX + (displaced ? NOTE_RENDER.headWidth : 0);
    notes.push({ x, y: stepToY(note.staffStep) });
    for (const step of getLedgerLineSteps(note.staffStep)) {
      ledgerLines.set(`${x}:${step}`, {
        step, y: stepToY(step), x1: x - LEDGER_LINE_HALF_WIDTH, x2: x + LEDGER_LINE_HALF_WIDTH
      });
    }
  });

  return {
    staffLines: STAFF_LINE_STEPS.map((step) => ({
      step, y: stepToY(step), x1: STAFF_LAYOUT.staffLeftX, x2: STAFF_LAYOUT.staffRightX
    })),
    notes,
    ledgerLines: [...ledgerLines.values()],
    clef
  };
}

function renderStaffSvg(question) {
  const scene = buildStaffScene(question);
  const lines = [...scene.staffLines, ...scene.ledgerLines].map((line) =>
    `<line x1="${line.x1}" x2="${line.x2}" y1="${line.y}" y2="${line.y}"/>`
  ).join('');
  const notes = scene.notes.map((note) =>
    `<ellipse cx="${note.x}" cy="${note.y}" rx="${NOTE_RENDER.headWidth / 2}" ry="${NOTE_RENDER.headHeight / 2}" transform="rotate(${NOTE_RENDER.rotation} ${note.x} ${note.y})"/>`
  ).join('');
  const { clef } = scene;
  const dots = clef.dots.map((dot) =>
    `<circle cx="${dot.x}" cy="${dot.y}" r="${STAFF_LAYOUT.staffGap * 0.15}"/>`
  ).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${STAFF_LAYOUT.viewBoxWidth}" height="${STAFF_LAYOUT.viewBoxHeight}" viewBox="0 0 ${STAFF_LAYOUT.viewBoxWidth} ${STAFF_LAYOUT.viewBoxHeight}">`
    + `<g stroke="#47636f" stroke-width="${NOTE_RENDER.strokeWidth}">${lines}</g>`
    + `<g fill="#3b2a22"><path d="${clef.path}" transform="translate(${clef.x} ${clef.y}) scale(${clef.scale})"/>${dots}${notes}</g></svg>`;
}

module.exports = {
  STAFF_LAYOUT, STAFF_LINE_STEPS, LEDGER_LINE_HALF_WIDTH, NOTE_RENDER, CLEF_VISUAL,
  stepToY, getLedgerLineSteps, buildStaffScene, renderStaffSvg
};
