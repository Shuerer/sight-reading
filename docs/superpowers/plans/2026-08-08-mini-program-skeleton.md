# Mini Program Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first native WeChat mini program skeleton for the current fast sight-reading MVP.

**Architecture:** Keep UI pages thin and place practice rules in small CommonJS modules under `miniprogram/core`. The skeleton has no backend dependency and no uploaded-sheet flow. Questions use `notes[]` and `options[].notes[]`; chapters use `noteCount` rather than single/double-specific business branches.

**Tech Stack:** Native WeChat mini program files, CommonJS JavaScript, Node.js built-in test runner.

---

### Task 1: Project Rules And Test Harness

**Files:**
- Modify: `AGENTS.md`
- Create: `package.json`
- Create: `tests/core/rules.test.js`

- [ ] Update project constraints so the current MVP says built-in practice only.
- [ ] Add a Node test script with `node --test`.
- [ ] Add failing tests for star level, question-count options, and mistake ordering.
- [ ] Run `npm test` and confirm it fails because `miniprogram/core/rules.js` is missing.

### Task 2: Core Rule Modules

**Files:**
- Create: `miniprogram/core/chapters.js`
- Create: `miniprogram/core/routes.js`
- Create: `miniprogram/core/rules.js`

- [ ] Define the five frozen chapters, their `noteCount`, and their unique question counts.
- [ ] Define named page routes for home, chapters, setup, practice, summary, mistakes, and mistake summary.
- [ ] Implement star calculation, dynamic question-count options, and mistake ordering.
- [ ] Run `npm test` and confirm all tests pass.

### Task 3: Native Mini Program Skeleton

**Files:**
- Create: `miniprogram/app.js`
- Create: `miniprogram/app.json`
- Create: `miniprogram/app.wxss`
- Create page folders under `miniprogram/pages`.

- [ ] Register all pages in `app.json`.
- [ ] Build home as a four-window layout: `快速识谱`, `错题本`, `乐理手札`, `纳音开发中，敬请期待`.
- [ ] Build chapters, setup, practice, summary, mistakes, and mistake summary placeholder pages.
- [ ] Keep upload recognition, backend calls, account sync, three-note/four-note question banks, and future visual pages out of this skeleton.

### Task 4: Verification

**Files:**
- Check: `miniprogram/app.json`
- Check: `miniprogram/pages/**`
- Check: `tests/core/rules.test.js`

- [ ] Run `npm test`.
- [ ] Parse `miniprogram/app.json` as JSON.
- [ ] Confirm all page files listed in `app.json` exist.
