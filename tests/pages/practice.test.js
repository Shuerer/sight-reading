const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const practiceWxmlPath = path.resolve(
  __dirname,
  '../../miniprogram/pages/practice/practice.wxml'
);

test('practice renders answer options from generic note arrays', () => {
  const practiceWxml = fs.readFileSync(practiceWxmlPath, 'utf8');

  assert.match(practiceWxml, /item\.notes/);
  assert.doesNotMatch(practiceWxml, /questionType|singleOptions|doubleOptions/);
});