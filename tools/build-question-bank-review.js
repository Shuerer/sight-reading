const fs = require('node:fs');
const path = require('node:path');

const { getChapters } = require('../miniprogram/core/chapters');
const { getAnswerKey } = require('../miniprogram/core/question-model');
const {
  allQuestions,
  getQuestionsByChapterId
} = require('../miniprogram/core/question-bank');

const rootDir = path.resolve(__dirname, '..');
const outputDir = path.join(rootDir, 'output');
const outputPath = path.join(outputDir, 'question-bank-review.html');

const intervalNames = new Map([
  [1, '二度'],
  [2, '三度'],
  [3, '四度'],
  [4, '五度'],
  [5, '六度'],
  [7, '八度']
]);

const chapters = getChapters().map((chapter) => ({
  ...chapter,
  questionCount: getQuestionsByChapterId(chapter.id).length
}));

const reviewQuestions = allQuestions.map((question, index) => {
  const intervalStep = question.notes.length === 2
    ? question.notes[1].scaleIndex - question.notes[0].scaleIndex
    : 0;

  return {
    ...question,
    index: index + 1,
    answerKey: getAnswerKey(question.notes),
    intervalStep,
    intervalName: intervalNames.get(intervalStep) || '单音'
  };
});

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputPath, createHtml({ chapters, questions: reviewQuestions }), 'utf8');

console.log(outputPath);

function createHtml({ chapters, questions }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>无脑识谱题库审核</title>
  <style>
    :root {
      --bisque: #f8e2c2;
      --paper: #fff5df;
      --clay: #b66a4c;
      --espresso: #3b2a22;
      --muted: #7a6255;
      --glacier: #dceeed;
      --chambray: #47636f;
      --gold: #c9972f;
      --red: #b84d42;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: var(--bisque);
      color: var(--espresso);
      font-family: "Microsoft YaHei", "PingFang SC", Arial, sans-serif;
      letter-spacing: 0;
    }

    header {
      position: sticky;
      top: 0;
      z-index: 4;
      padding: 18px 24px;
      border-bottom: 1px solid rgba(59, 42, 34, 0.16);
      background: rgba(248, 226, 194, 0.96);
      backdrop-filter: blur(8px);
    }

    h1 {
      margin: 0;
      font-size: 24px;
      line-height: 1.2;
    }

    .subtitle {
      margin-top: 6px;
      color: var(--muted);
      font-size: 13px;
    }

    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
      margin-top: 16px;
    }

    .metric {
      padding: 10px 12px;
      border: 1px solid rgba(59, 42, 34, 0.14);
      border-radius: 8px;
      background: var(--paper);
    }

    .metric strong {
      display: block;
      margin-top: 4px;
      font-size: 20px;
    }

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 14px;
      align-items: center;
    }

    select,
    input {
      height: 36px;
      border: 1px solid rgba(59, 42, 34, 0.2);
      border-radius: 6px;
      background: #fffaf0;
      color: var(--espresso);
      padding: 0 10px;
      font: inherit;
    }

    input {
      min-width: 220px;
    }

    main {
      padding: 18px 24px 40px;
    }

    .status {
      margin-bottom: 14px;
      color: var(--muted);
      font-size: 14px;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
      gap: 14px;
    }

    .card {
      border: 1px solid rgba(59, 42, 34, 0.14);
      border-radius: 8px;
      background: var(--paper);
      overflow: hidden;
      box-shadow: 0 8px 18px rgba(63, 39, 25, 0.08);
    }

    .card-head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 14px;
      border-bottom: 1px solid rgba(59, 42, 34, 0.12);
      background: rgba(255, 255, 255, 0.32);
      font-size: 13px;
    }

    .card-id {
      font-weight: 700;
    }

    .tag {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--glacier);
      color: var(--chambray);
      font-size: 12px;
      white-space: nowrap;
    }

    .staff-wrap {
      padding: 14px 14px 8px;
    }

      svg {
      display: block;
      width: 100%;
      height: 160px;
      border-radius: 6px;
      background: #fffdf5;
    }

    .answer {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      padding: 0 14px 12px;
      font-size: 14px;
    }

    .answer strong {
      color: var(--clay);
    }

    .options {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      padding: 0 14px 14px;
    }

    .option {
      min-height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid rgba(59, 42, 34, 0.14);
      border-radius: 6px;
      background: #fffaf0;
      text-align: center;
      font-weight: 700;
      white-space: pre-line;
    }

    .option.correct {
      border-color: rgba(201, 151, 47, 0.72);
      background: #f7e3a4;
    }

    .hidden {
      display: none;
    }

    @media (max-width: 560px) {
      header,
      main {
        padding-left: 14px;
        padding-right: 14px;
      }

      .grid {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <header>
    <h1>无脑识谱题库审核</h1>
    <div class="subtitle">只用于人工审核题库；不进入小程序页面。</div>
    <section class="summary">
      <div class="metric">总题数<strong>${questions.length}</strong></div>
      ${chapters.map((chapter) => `<div class="metric">${escapeHtml(chapter.title)}<strong>${chapter.questionCount}</strong></div>`).join('')}
    </section>
    <section class="toolbar" aria-label="筛选">
      <select id="chapterFilter">
        <option value="">全部章节</option>
        ${chapters.map((chapter) => `<option value="${escapeHtml(chapter.id)}">${escapeHtml(chapter.title)}</option>`).join('')}
      </select>
      <select id="intervalFilter">
        <option value="">全部音程</option>
        <option value="0">单音</option>
        <option value="1">二度</option>
        <option value="2">三度</option>
        <option value="3">四度</option>
        <option value="4">五度</option>
        <option value="5">六度</option>
        <option value="7">八度</option>
      </select>
      <input id="searchBox" type="search" placeholder="搜题号、音高、答案，例如 si|si">
    </section>
  </header>
  <main>
    <div id="status" class="status"></div>
    <section id="grid" class="grid">
      ${questions.map((question) => createQuestionCard(question, chapters)).join('')}
    </section>
  </main>
  <script>
    const chapterFilter = document.getElementById('chapterFilter');
    const intervalFilter = document.getElementById('intervalFilter');
    const searchBox = document.getElementById('searchBox');
    const cards = Array.from(document.querySelectorAll('.card'));
    const status = document.getElementById('status');

    function applyFilters() {
      const chapterId = chapterFilter.value;
      const intervalStep = intervalFilter.value;
      const keyword = searchBox.value.trim().toLowerCase();
      let visibleCount = 0;

      for (const card of cards) {
        const matchesChapter = !chapterId || card.dataset.chapterId === chapterId;
        const matchesInterval = !intervalStep || card.dataset.intervalStep === intervalStep;
        const matchesKeyword = !keyword || card.dataset.search.includes(keyword);
        const visible = matchesChapter && matchesInterval && matchesKeyword;

        card.classList.toggle('hidden', !visible);

        if (visible) {
          visibleCount += 1;
        }
      }

      status.textContent = '当前显示 ' + visibleCount + ' / ' + cards.length + ' 题';
    }

    chapterFilter.addEventListener('change', applyFilters);
    intervalFilter.addEventListener('change', applyFilters);
    searchBox.addEventListener('input', applyFilters);
    const params = new URLSearchParams(window.location.search);
    chapterFilter.value = params.get('chapter') || '';
    intervalFilter.value = params.get('interval') || '';
    searchBox.value = params.get('q') || '';
    applyFilters();
  </script>
</body>
</html>`;
}

function createQuestionCard(question, chapters) {
  const chapter = chapters.find((item) => item.id === question.chapterId);
  const searchText = [
    question.id,
    chapter.title,
    question.intervalName,
    question.answerKey,
    ...question.notes.map((note) => note.pitch)
  ].join(' ').toLowerCase();

  return `<article
    class="card"
    data-chapter-id="${escapeHtml(question.chapterId)}"
    data-interval-step="${question.intervalStep}"
    data-search="${escapeHtml(searchText)}"
  >
    <div class="card-head">
      <span class="card-id">#${question.index} ${escapeHtml(question.id)}</span>
      <span class="tag">${escapeHtml(chapter.title)} · ${escapeHtml(question.intervalName)}</span>
    </div>
    <div class="staff-wrap">${createStaffSvg(question)}</div>
    <div class="answer">
      <span>音高：${escapeHtml(question.notes.map((note) => note.pitch).join(' + '))}</span>
      <span>答案：<strong>${escapeHtml(question.answerKey)}</strong></span>
    </div>
    <div class="options">
      ${question.options.map((option) => {
        const key = getAnswerKey(option.notes);
        const label = option.notes.map((note) => note.solfege).join('\n');
        const className = key === question.answerKey ? 'option correct' : 'option';

        return `<div class="${className}">${escapeHtml(label)}</div>`;
      }).join('')}
    </div>
  </article>`;
}

function createStaffSvg(question) {
  const lineGap = 16;
  const bottomLineY = 112;
  const noteGap = lineGap / 2;
  const noteX = 170;
  const clefBaselineY = question.notes[0].clef === 'bass' ? 31 : 63;
  const noteEls = question.notes.map((note, index) => {
    const x = noteX;
    const y = bottomLineY - (note.staffStep * noteGap);

    return createLedgerLines(note.staffStep, x, bottomLineY, lineGap)
      + `<ellipse cx="${x}" cy="${y}" rx="10" ry="7" transform="rotate(-18 ${x} ${y})" fill="#fffaf0" stroke="#3b2a22" stroke-width="1.7" paint-order="stroke fill"></ellipse>`
      + (question.notes.length === 1 ? `<text x="${x}" y="${y + 25}" text-anchor="middle" font-size="12" fill="#7a6255">${escapeHtml(note.pitch)}</text>` : '');
  }).join('');

  return `<svg viewBox="0 0 360 160" role="img" aria-label="${escapeHtml(question.notes.map((note) => note.pitch).join(' + '))}">
    ${[0, 1, 2, 3, 4].map((lineIndex) => {
      const y = bottomLineY - (lineIndex * lineGap);

      return `<line x1="34" y1="${y}" x2="326" y2="${y}" stroke="#8f6a45" stroke-width="1.4"></line>`;
    }).join('')}
    <text x="54" y="${clefBaselineY}" text-anchor="middle" font-size="42" fill="#7a3d1d">${question.notes[0].clef === 'bass' ? '𝄢' : '𝄞'}</text>
    ${noteEls}
  </svg>`;
}

function createLedgerLines(staffStep, x, bottomLineY, lineGap) {
  const lines = [];

  for (let step = -2; step < 0; step += 2) {
    if (staffStep <= step) {
      lines.push(createLedgerLine(x, bottomLineY - (step * lineGap / 2)));
    }
  }

  for (let step = 10; step <= 14; step += 2) {
    if (staffStep >= step) {
      lines.push(createLedgerLine(x, bottomLineY - (step * lineGap / 2)));
    }
  }

  return lines.join('');
}

function createLedgerLine(x, y) {
  return `<line x1="${x - 18}" y1="${y}" x2="${x + 18}" y2="${y}" stroke="#8f6a45" stroke-width="1.4"></line>`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
