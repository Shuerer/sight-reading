const { getChapterById } = require('../../core/chapters');
const { getQuestionsByChapterId, getQuestionById } = require('../../core/question-bank');
const { isCorrectAnswer } = require('../../core/question-model');
const { getSpeedThresholds } = require('../../core/practice-rating');
const { routes } = require('../../core/routes');
const { renderStaffSvg } = require('../../core/staff-renderer');
const { getMistakes, saveWrongAnswer, removeMistake } = require('../../core/mistake-store');
const { clearPracticeResult, savePracticeResult } = require('../../core/practice-result');
const { withPracticeSharing } = require('../../core/page-sharing');

function getStaffImage(question) {
  const svg = renderStaffSvg(question);
  const bytes = Uint8Array.from(svg, (character) => character.charCodeAt(0));
  return `data:image/svg+xml;base64,${wx.arrayBufferToBase64(bytes.buffer)}`;
}

function getAnswerOptions(question) {
  const options = [...question.options];
  for (let index = options.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [options[index], options[randomIndex]] = [options[randomIndex], options[index]];
  }
  return options;
}

Page(withPracticeSharing({
  data: {
    chapter: null,
    isMistakePractice: false,
    questionCount: 0,
    speedThresholds: null,
    questions: [],
    currentIndex: 1,
    currentQuestion: null,
    staffImage: '',
    answerOptions: [],
    correctCount: 0,
    wrongCount: 0,
    clearedCount: 0,
    elapsedSeconds: '0.0'
  },

  onLoad(query) {
    const isMistakePractice = query.mode === 'mistakes';
    const chapter = isMistakePractice ? null : getChapterById(query.chapterId);
    const requestedCount = Number(query.count);
    const questions = isMistakePractice
      ? getMistakes().map((record) => {
        const question = getQuestionById(record.questionId);
        if (!question) throw new Error(`Unknown stored question: ${record.questionId}`);
        return question;
      })
      : getQuestionsByChapterId(query.chapterId);

    if (!isMistakePractice && !chapter) {
      throw new Error('Invalid chapterId');
    }
    if (!Number.isInteger(requestedCount) || requestedCount < 1) {
      throw new Error('Invalid question count');
    }
    if (isMistakePractice && !questions.length) throw new Error('No mistakes to practice');
    const questionCount = isMistakePractice ? Math.min(requestedCount, questions.length) : requestedCount;
    if (questionCount > questions.length) throw new Error('Invalid question count');

    if (!isMistakePractice) {
      for (let index = 0; index < questionCount; index += 1) {
        const randomIndex = index + Math.floor(Math.random() * (questions.length - index));
        [questions[index], questions[randomIndex]] = [questions[randomIndex], questions[index]];
      }
    }

    this.startedAt = Date.now();
    this.questionStartedAt = this.startedAt;
    this.answers = [];
    clearPracticeResult();

    this.setData({
      chapter,
      isMistakePractice,
      questionCount,
      speedThresholds: isMistakePractice ? null : getSpeedThresholds(questionCount),
      questions: questions.slice(0, questionCount),
      currentIndex: 1,
      currentQuestion: questions[0],
      staffImage: getStaffImage(questions[0]),
      answerOptions: getAnswerOptions(questions[0]),
      correctCount: 0,
      wrongCount: 0,
      clearedCount: 0,
      elapsedSeconds: '0.0'
    });
  },

  onShow() {
    this.stopTimer();
    if (this.answers.length === this.data.questionCount) return;
    this.updateTimer();
    this.timer = setInterval(() => this.updateTimer(), 100);
  },

  onHide() { this.stopTimer(); },
  onUnload() { this.stopTimer(); },

  updateTimer() {
    this.setData({ elapsedSeconds: ((Date.now() - this.startedAt) / 1000).toFixed(1) });
  },

  stopTimer() {
    clearInterval(this.timer);
    this.timer = null;
  },

  chooseAnswer(event) {
    const { questions, questionCount, currentIndex, currentQuestion, correctCount, wrongCount } = this.data;
    if (correctCount + wrongCount === questionCount) return;
    const { questionId, optionIndex } = event.currentTarget.dataset;
    if (questionId !== currentQuestion.id) return;

    const answeredAt = Date.now();
    const option = this.data.answerOptions[optionIndex];
    const correct = isCorrectAnswer(currentQuestion, option);
    const elapsedMs = answeredAt - this.questionStartedAt;
    this.answers.push({
      questionId: currentQuestion.id,
      number: currentIndex,
      staffImage: this.data.staffImage,
      selectedNotes: option.notes,
      correctNotes: currentQuestion.notes,
      correct,
      elapsedMs,
      seconds: (elapsedMs / 1000).toFixed(3)
    });
    this.questionStartedAt = answeredAt;
    const nextCorrectCount = correctCount + (correct ? 1 : 0);
    const nextWrongCount = wrongCount + (correct ? 0 : 1);
    let clearedCount = this.data.clearedCount;
    if (correct) {
      if (removeMistake(currentQuestion.id)) clearedCount += 1;
    } else {
      saveWrongAnswer(currentQuestion.id, Date.now());
    }

    this.setData({ correctCount: nextCorrectCount, wrongCount: nextWrongCount, clearedCount });

    if (currentIndex === questionCount) {
      this.stopTimer();
      savePracticeResult(this.answers);
      const accuracy = Math.round(nextCorrectCount / questionCount * 100);
      const time = (answeredAt - this.startedAt) / 1000;
      this.setData({ elapsedSeconds: time.toFixed(1) });
      const url = this.data.isMistakePractice
        ? `${routes.mistakeSummary}?right=${nextCorrectCount}&cleared=${clearedCount}&remaining=${getMistakes().length}&time=${time}`
        : `${routes.summary}?accuracy=${accuracy}&wrong=${nextWrongCount}&time=${time}&chapterId=${this.data.chapter.id}&count=${questionCount}`;
      wx.redirectTo({
        url
      });
      return;
    }

    const nextQuestion = questions[currentIndex];
    this.setData({
      currentIndex: currentIndex + 1,
      currentQuestion: nextQuestion,
      staffImage: getStaffImage(nextQuestion),
      answerOptions: getAnswerOptions(nextQuestion)
    });
  }
}));
