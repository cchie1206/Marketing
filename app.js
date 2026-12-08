(function () {
  "use strict";

  const ALL_QUESTIONS = Array.isArray(window.EXAM_QUESTIONS) ? window.EXAM_QUESTIONS : [];
  const STORAGE_KEY = "utcc_mkt_exam_v1";
  const THAI_LETTERS = ["ก", "ข", "ค", "ง", "จ"];

  const CHAPTER_META = [
    { id: "ch7", label: "บทที่ 7 : กลยุทธ์ผลิตภัณฑ์" },
    { id: "ch8", label: "บทที่ 8 : ผลิตภัณฑ์ บริการ & ตราสินค้า" },
    { id: "ch9", label: "บทที่ 9 : กลยุทธ์ด้านราคา" },
    { id: "ch10", label: "บทที่ 10 : ช่องทางการจัดจำหน่าย" },
    { id: "ch11", label: "บทที่ 11 : การส่งเสริมการตลาด" },
    { id: "ch12", label: "บทที่ 12 : การปฏิบัติและควบคุม" },
    { id: "integrated", label: "ส่วนที่ 7 : บูรณาการข้ามบท" }
  ];

  const state = {
    mode: "practice", // 'practice' | 'exam'
    theme: "dark",
    chapterFilter: "all",
    onlyFlagged: false,
    onlyWrong: false,
    shuffled: false,
    shuffleSeedOrder: [],
    currentQId: ALL_QUESTIONS.length ? ALL_QUESTIONS[0].id : 1,
    answers: {}, // { [id]: number }
    flagged: {}, // { [id]: true }
    submitted: false,
    elapsedSeconds: 0,
    timerRunning: true
  };

  // DOM References
  const el = {
    btnModePractice: document.getElementById("btnModePractice"),
    btnModeExam: document.getElementById("btnModeExam"),
    timerBox: document.getElementById("timerBox"),
    timerDisplay: document.getElementById("timerDisplay"),
    btnTimerToggle: document.getElementById("btnTimerToggle"),
    btnTheme: document.getElementById("btnTheme"),
    btnMapMobile: document.getElementById("btnMapMobile"),
    mobileProgress: document.getElementById("mobileProgress"),
    sidebarPanel: document.getElementById("sidebarPanel"),
    btnCloseSidebar: document.getElementById("btnCloseSidebar"),
    statsLine: document.getElementById("statsLine"),
    progressFill: document.getElementById("progressFill"),
    chapterFilter: document.getElementById("chapterFilter"),
    btnOnlyFlagged: document.getElementById("btnOnlyFlagged"),
    flagCount: document.getElementById("flagCount"),
    btnOnlyWrong: document.getElementById("btnOnlyWrong"),
    btnShuffle: document.getElementById("btnShuffle"),
    questionGrid: document.getElementById("questionGrid"),
    btnSubmitExam: document.getElementById("btnSubmitExam"),
    btnResetExam: document.getElementById("btnResetExam"),
    resultsPanel: document.getElementById("resultsPanel"),
    resultSubtitle: document.getElementById("resultSubtitle"),
    scoreBig: document.getElementById("scoreBig"),
    scorePct: document.getElementById("scorePct"),
    scoreGrade: document.getElementById("scoreGrade"),
    statCorrect: document.getElementById("statCorrect"),
    statWrong: document.getElementById("statWrong"),
    statUnanswered: document.getElementById("statUnanswered"),
    statTime: document.getElementById("statTime"),
    breakdownBars: document.getElementById("breakdownBars"),
    btnReviewAll: document.getElementById("btnReviewAll"),
    btnReviewWrong: document.getElementById("btnReviewWrong"),
    btnPrint: document.getElementById("btnPrint"),
    questionCard: document.getElementById("questionCard"),
    qNumber: document.getElementById("qNumber"),
    qChapter: document.getElementById("qChapter"),
    qDifficulty: document.getElementById("qDifficulty"),
    btnFlag: document.getElementById("btnFlag"),
    qTopic: document.getElementById("qTopic"),
    qScenario: document.getElementById("qScenario"),
    qPrompt: document.getElementById("qPrompt"),
    choicesList: document.getElementById("choicesList"),
    btnRevealOne: document.getElementById("btnRevealOne"),
    explanationBox: document.getElementById("explanationBox"),
    explanationHeader: document.getElementById("explanationHeader"),
    explanationBody: document.getElementById("explanationBody"),
    btnPrev: document.getElementById("btnPrev"),
    btnNext: document.getElementById("btnNext"),
    navCenterInfo: document.getElementById("navCenterInfo"),
    submitModal: document.getElementById("submitModal"),
    modalSummary: document.getElementById("modalSummary"),
    btnCancelSubmit: document.getElementById("btnCancelSubmit"),
    btnConfirmSubmit: document.getElementById("btnConfirmSubmit")
  };

  let timerHandle = null;
  let tempRevealId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved === "object") {
        if (saved.mode === "exam" || saved.mode === "practice") state.mode = saved.mode;
        if (saved.theme === "light" || saved.theme === "dark") state.theme = saved.theme;
        if (saved.chapterFilter) state.chapterFilter = saved.chapterFilter;
        if (typeof saved.currentQId === "number") state.currentQId = saved.currentQId;
        if (saved.answers && typeof saved.answers === "object") state.answers = saved.answers;
        if (saved.flagged && typeof saved.flagged === "object") state.flagged = saved.flagged;
        if (typeof saved.submitted === "boolean") state.submitted = saved.submitted;
        if (typeof saved.elapsedSeconds === "number") state.elapsedSeconds = saved.elapsedSeconds;
      }
    } catch (_) {
      // Ignore storage errors
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mode: state.mode,
          theme: state.theme,
          chapterFilter: state.chapterFilter,
          currentQId: state.currentQId,
          answers: state.answers,
          flagged: state.flagged,
          submitted: state.submitted,
          elapsedSeconds: state.elapsedSeconds
        })
      );
    } catch (_) {
      // Ignore storage errors
    }
  }

  function formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function renderParagraphs(container, text) {
    container.innerHTML = "";
    const lines = String(text || "").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const p = document.createElement("p");
      p.textContent = trimmed;
      container.appendChild(p);
    }
  }

  function stripChoicePrefix(choiceText) {
    return String(choiceText || "").replace(/^[กขคงจ]\.\s*/, "");
  }

  function getFilteredQuestions() {
    let list = ALL_QUESTIONS.slice();
    if (state.shuffled && state.shuffleSeedOrder.length === ALL_QUESTIONS.length) {
      const orderMap = new Map(state.shuffleSeedOrder.map((id, idx) => [id, idx]));
      list.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
    }
    if (state.chapterFilter !== "all") {
      list = list.filter((q) => q.chapter === state.chapterFilter);
    }
    if (state.onlyFlagged) {
      list = list.filter((q) => !!state.flagged[q.id]);
    }
    if (state.onlyWrong && state.submitted) {
      list = list.filter((q) => state.answers[q.id] !== undefined && state.answers[q.id] !== q.answer);
    }
    return list;
  }

  function ensureValidCurrent(filtered) {
    if (!filtered.length) return null;
    const found = filtered.find((q) => q.id === state.currentQId);
    if (found) return found;
    state.currentQId = filtered[0].id;
    return filtered[0];
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    el.btnTheme.textContent = state.theme === "dark" ? "☀️ สว่าง" : "🌙 มืด";
  }

  function applyModeUI() {
    el.btnModePractice.classList.toggle("active", state.mode === "practice");
    el.btnModeExam.classList.toggle("active", state.mode === "exam");
    el.btnRevealOne.classList.toggle("hidden", state.mode !== "exam" || state.submitted);
  }

  function updateStats() {
    const total = ALL_QUESTIONS.length;
    const answeredCount = Object.keys(state.answers).length;
    const flagTotal = Object.keys(state.flagged).length;

    el.statsLine.textContent = `ตอบแล้ว ${answeredCount} / ${total} ข้อ`;
    el.mobileProgress.textContent = `${answeredCount}/${total}`;
    el.flagCount.textContent = String(flagTotal);
    el.progressFill.style.width = `${total ? Math.round((answeredCount / total) * 100) : 0}%`;

    el.btnOnlyWrong.classList.toggle("hidden", !state.submitted);
    el.btnOnlyFlagged.classList.toggle("active", state.onlyFlagged);
    el.btnOnlyWrong.classList.toggle("active", state.onlyWrong);
    el.btnShuffle.classList.toggle("active", state.shuffled);
    el.chapterFilter.value = state.chapterFilter;
  }

  function renderGrid(filtered) {
    el.questionGrid.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (const q of filtered) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "q-dot";
      btn.textContent = String(q.id);
      btn.title = `ข้อที่ ${q.id}: ${q.topic}`;

      const userAns = state.answers[q.id];
      const isRevealed = state.submitted || (state.mode === "practice" && userAns !== undefined);

      if (isRevealed && userAns !== undefined) {
        btn.classList.add(userAns === q.answer ? "correct" : "wrong");
      } else if (userAns !== undefined) {
        btn.classList.add("answered");
      }

      if (state.flagged[q.id]) {
        btn.classList.add("flagged");
      }
      if (q.id === state.currentQId) {
        btn.classList.add("current");
      }

      btn.addEventListener("click", () => {
        tempRevealId = null;
        state.currentQId = q.id;
        saveState();
        renderAll();
        el.sidebarPanel.classList.remove("open");
      });

      frag.appendChild(btn);
    }
    el.questionGrid.appendChild(frag);
  }

  function renderQuestion(filtered) {
    const q = ensureValidCurrent(filtered);
    if (!q) {
      el.qNumber.textContent = "ไม่พบข้อสอบตามตัวกรอง";
      el.qChapter.textContent = "ตัวกรองว่าง";
      el.qDifficulty.textContent = "-";
      el.qTopic.textContent = "ไม่มีข้อสอบที่ตรงกับเงื่อนไขตัวกรองปัจจุบัน กรุณายกเลิกตัวกรอง 'ปักธง' หรือ 'เฉพาะข้อผิด'";
      el.qScenario.innerHTML = "<p>ลองเลือกแสดง 'ทั้งหมด' หรือปิดตัวกรองย่อยด้านซ้ายมือ</p>";
      el.qPrompt.textContent = "";
      el.choicesList.innerHTML = "";
      el.explanationBox.classList.add("hidden");
      el.navCenterInfo.textContent = "0 / 0";
      el.btnPrev.disabled = true;
      el.btnNext.disabled = true;
      return;
    }

    const idxInList = filtered.findIndex((item) => item.id === q.id);
    const userAns = state.answers[q.id];
    const showFeedback =
      state.submitted ||
      (state.mode === "practice" && userAns !== undefined) ||
      tempRevealId === q.id;

    el.qNumber.textContent = `ข้อที่ ${q.id} / ${ALL_QUESTIONS.length}`;
    el.qChapter.textContent = q.chapterLabel;
    el.qDifficulty.textContent = `ระดับความยาก: ${q.difficulty}`;
    el.qTopic.textContent = `ประเด็นทดสอบ: ${q.topic}`;

    el.btnFlag.classList.toggle("flagged", !!state.flagged[q.id]);
    el.btnFlag.setAttribute("aria-pressed", state.flagged[q.id] ? "true" : "false");
    el.btnFlag.textContent = state.flagged[q.id] ? "🚩 ปักธงแล้ว" : "🚩 ปักธงทบทวน";

    renderParagraphs(el.qScenario, q.scenario);
    el.qPrompt.textContent = q.question;

    el.choicesList.innerHTML = "";
    q.choices.forEach((choiceText, cIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", userAns === cIdx ? "true" : "false");

      if (showFeedback) {
        if (cIdx === q.answer) {
          btn.classList.add("is-correct");
        } else if (userAns === cIdx && cIdx !== q.answer) {
          btn.classList.add("is-wrong");
        }
        if (state.submitted || (state.mode === "practice" && userAns !== undefined)) {
          btn.disabled = true;
        }
      } else if (userAns === cIdx) {
        btn.classList.add("selected");
      }

      const letterSpan = document.createElement("span");
      letterSpan.className = "choice-letter";
      letterSpan.textContent = THAI_LETTERS[cIdx];

      const textSpan = document.createElement("span");
      textSpan.className = "choice-text";
      textSpan.textContent = stripChoicePrefix(choiceText);

      btn.appendChild(letterSpan);
      btn.appendChild(textSpan);

      btn.addEventListener("click", () => selectAnswer(q.id, cIdx));
      el.choicesList.appendChild(btn);
    });

    if (showFeedback) {
      el.explanationBox.classList.remove("hidden", "correct", "wrong");
      const isRight = userAns === q.answer;
      if (userAns === undefined) {
        el.explanationBox.classList.add("wrong");
        el.explanationHeader.textContent = `เฉลย: ข้อ ${THAI_LETTERS[q.answer]} (ยังไม่ได้เลือกคำตอบ)`;
      } else if (isRight) {
        el.explanationBox.classList.add("correct");
        el.explanationHeader.textContent = `✓ ถูกต้อง! คำตอบคือข้อ ${THAI_LETTERS[q.answer]}`;
      } else {
        el.explanationBox.classList.add("wrong");
        el.explanationHeader.textContent = `✕ ยังไม่ถูก (คุณเลือก ${THAI_LETTERS[userAns]} · คำตอบที่ถูกคือข้อ ${THAI_LETTERS[q.answer]})`;
      }
      renderParagraphs(el.explanationBody, q.explanation);
    } else {
      el.explanationBox.classList.add("hidden");
    }

    el.navCenterInfo.textContent = `ลำดับที่ ${idxInList + 1} จาก ${filtered.length} ข้อที่แสดง`;
    el.btnPrev.disabled = idxInList <= 0;
    el.btnNext.disabled = idxInList >= filtered.length - 1;
  }

  function renderResults() {
    if (!state.submitted) {
      el.resultsPanel.classList.add("hidden");
      return;
    }

    el.resultsPanel.classList.remove("hidden");

    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    for (const q of ALL_QUESTIONS) {
      const a = state.answers[q.id];
      if (a === undefined) {
        unanswered++;
      } else if (a === q.answer) {
        correct++;
      } else {
        wrong++;
      }
    }

    const total = ALL_QUESTIONS.length;
    const pct = total ? ((correct / total) * 100).toFixed(1) : "0.0";
    const pctNum = Number(pct);

    let gradeText = "ต้องทบทวนเชิงลึกเพิ่มเติม";
    if (pctNum >= 85) gradeText = "ระดับเชี่ยวชาญกลยุทธ์ (Mastery)";
    else if (pctNum >= 75) gradeText = "ระดับดีมาก (Distinction)";
    else if (pctNum >= 65) gradeText = "ระดับผ่านเกณฑ์มาตรฐาน (Pass)";
    else if (pctNum >= 50) gradeText = "ระดับพอใช้ (ควรทบทวนจุดอ่อน)";

    el.scoreBig.textContent = `${correct} / ${total}`;
    el.scorePct.textContent = `${pct}%`;
    el.scoreGrade.textContent = gradeText;
    el.statCorrect.textContent = `${correct} ข้อ`;
    el.statWrong.textContent = `${wrong} ข้อ`;
    el.statUnanswered.textContent = `${unanswered} ข้อ`;
    el.statTime.textContent = formatTime(state.elapsedSeconds);
    el.resultSubtitle.textContent =
      wrong === 0 && unanswered === 0
        ? "ยอดเยี่ยมมาก! คุณตอบถูกต้องครบทั้ง 90 ข้อ"
        : "ตรวจสอบคะแนนรายบทด้านล่างเพื่อทบทวนเฉพาะจุดที่ยังพลาด";

    el.breakdownBars.innerHTML = "";
    for (const ch of CHAPTER_META) {
      const chItems = ALL_QUESTIONS.filter((q) => q.chapter === ch.id);
      const chCorrect = chItems.filter((q) => state.answers[q.id] === q.answer).length;
      const chPct = chItems.length ? Math.round((chCorrect / chItems.length) * 100) : 0;

      const wrap = document.createElement("div");
      wrap.className = "breakdown-item";

      const head = document.createElement("div");
      head.className = "breakdown-head";

      const nameSpan = document.createElement("span");
      nameSpan.textContent = ch.label;

      const scoreSpan = document.createElement("span");
      scoreSpan.textContent = `${chCorrect} / ${chItems.length} ข้อ (${chPct}%)`;

      head.appendChild(nameSpan);
      head.appendChild(scoreSpan);

      const track = document.createElement("div");
      track.className = "bar-track";

      const fill = document.createElement("div");
      fill.className = "bar-fill";
      fill.style.width = `${chPct}%`;

      track.appendChild(fill);
      wrap.appendChild(head);
      wrap.appendChild(track);
      el.breakdownBars.appendChild(wrap);
    }
  }

  function renderAll() {
    applyTheme();
    applyModeUI();
    updateStats();
    const filtered = getFilteredQuestions();
    renderGrid(filtered);
    renderQuestion(filtered);
    renderResults();
  }

  function selectAnswer(qId, choiceIdx) {
    if (state.submitted) return;
    if (state.mode === "practice" && state.answers[qId] !== undefined) return;
    state.answers[qId] = choiceIdx;
    saveState();
    renderAll();
  }

  function navigateStep(delta) {
    const filtered = getFilteredQuestions();
    const idx = filtered.findIndex((q) => q.id === state.currentQId);
    if (idx === -1) return;
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < filtered.length) {
      tempRevealId = null;
      state.currentQId = filtered[nextIdx].id;
      saveState();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function toggleFlagCurrent() {
    const filtered = getFilteredQuestions();
    const q = ensureValidCurrent(filtered);
    if (!q) return;
    if (state.flagged[q.id]) {
      delete state.flagged[q.id];
    } else {
      state.flagged[q.id] = true;
    }
    saveState();
    renderAll();
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function startTimer() {
    if (timerHandle) clearInterval(timerHandle);
    el.timerDisplay.textContent = formatTime(state.elapsedSeconds);
    timerHandle = setInterval(() => {
      if (state.timerRunning && !state.submitted) {
        state.elapsedSeconds += 1;
        el.timerDisplay.textContent = formatTime(state.elapsedSeconds);
        if (state.elapsedSeconds % 10 === 0) saveState();
      }
    }, 1000);
  }

  function openSubmitModal() {
    const total = ALL_QUESTIONS.length;
    const answered = Object.keys(state.answers).length;
    const flagged = Object.keys(state.flagged).length;
    const remaining = total - answered;
    el.modalSummary.textContent = `คุณตอบไปแล้ว ${answered} จาก ${total} ข้อ (คงเหลือ ${remaining} ข้อ, ปักธงทบทวน ${flagged} ข้อ) ต้องการส่งข้อสอบเพื่อคำนวณผลคะแนนและเปิดเฉลยทั้งหมดหรือไม่?`;
    el.submitModal.classList.remove("hidden");
  }

  function confirmSubmit() {
    state.submitted = true;
    state.timerRunning = false;
    el.submitModal.classList.add("hidden");
    el.sidebarPanel.classList.remove("open");
    saveState();
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetAll() {
    if (!window.confirm("ต้องการล้างคำตอบ เวลา และธงทบทวนทั้งหมดเพื่อเริ่มทำใหม่ใช่หรือไม่?")) {
      return;
    }
    state.answers = {};
    state.flagged = {};
    state.submitted = false;
    state.onlyFlagged = false;
    state.onlyWrong = false;
    state.elapsedSeconds = 0;
    state.timerRunning = true;
    state.currentQId = ALL_QUESTIONS.length ? ALL_QUESTIONS[0].id : 1;
    tempRevealId = null;
    el.timerBox.classList.remove("paused");
    el.btnTimerToggle.textContent = "⏸";
    saveState();
    renderAll();
  }

  function bindEvents() {
    el.btnModePractice.addEventListener("click", () => {
      state.mode = "practice";
      tempRevealId = null;
      saveState();
      renderAll();
    });

    el.btnModeExam.addEventListener("click", () => {
      state.mode = "exam";
      tempRevealId = null;
      saveState();
      renderAll();
    });

    el.btnTheme.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyTheme();
    });

    el.btnTimerToggle.addEventListener("click", () => {
      state.timerRunning = !state.timerRunning;
      el.timerBox.classList.toggle("paused", !state.timerRunning);
      el.btnTimerToggle.textContent = state.timerRunning ? "⏸" : "▶";
    });

    el.btnMapMobile.addEventListener("click", () => el.sidebarPanel.classList.add("open"));
    el.btnCloseSidebar.addEventListener("click", () => el.sidebarPanel.classList.remove("open"));

    el.chapterFilter.addEventListener("change", (e) => {
      state.chapterFilter = e.target.value;
      tempRevealId = null;
      saveState();
      renderAll();
    });

    el.btnOnlyFlagged.addEventListener("click", () => {
      state.onlyFlagged = !state.onlyFlagged;
      if (state.onlyFlagged) state.onlyWrong = false;
      renderAll();
    });

    el.btnOnlyWrong.addEventListener("click", () => {
      state.onlyWrong = !state.onlyWrong;
      if (state.onlyWrong) state.onlyFlagged = false;
      renderAll();
    });

    el.btnShuffle.addEventListener("click", () => {
      state.shuffled = !state.shuffled;
      if (state.shuffled) {
        state.shuffleSeedOrder = shuffleArray(ALL_QUESTIONS.map((q) => q.id));
      }
      renderAll();
    });

    el.btnFlag.addEventListener("click", toggleFlagCurrent);
    el.btnPrev.addEventListener("click", () => navigateStep(-1));
    el.btnNext.addEventListener("click", () => navigateStep(1));

    el.btnRevealOne.addEventListener("click", () => {
      tempRevealId = state.currentQId;
      renderAll();
    });

    el.btnSubmitExam.addEventListener("click", openSubmitModal);
    el.btnCancelSubmit.addEventListener("click", () => el.submitModal.classList.add("hidden"));
    el.btnConfirmSubmit.addEventListener("click", confirmSubmit);
    el.btnResetExam.addEventListener("click", resetAll);

    el.btnReviewAll.addEventListener("click", () => {
      state.onlyFlagged = false;
      state.onlyWrong = false;
      state.chapterFilter = "all";
      const filtered = getFilteredQuestions();
      if (filtered.length) state.currentQId = filtered[0].id;
      renderAll();
      el.questionCard.scrollIntoView({ behavior: "smooth" });
    });

    el.btnReviewWrong.addEventListener("click", () => {
      state.onlyWrong = true;
      state.onlyFlagged = false;
      state.chapterFilter = "all";
      const filtered = getFilteredQuestions();
      if (filtered.length) state.currentQId = filtered[0].id;
      renderAll();
      el.questionCard.scrollIntoView({ behavior: "smooth" });
    });

    el.btnPrint.addEventListener("click", () => window.print());

    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
      if (!el.submitModal.classList.contains("hidden")) {
        if (e.key === "Escape") el.submitModal.classList.add("hidden");
        return;
      }
      if (e.key === "ArrowLeft") navigateStep(-1);
      else if (e.key === "ArrowRight") navigateStep(1);
      else if (e.key === "f" || e.key === "F") toggleFlagCurrent();
      else if (["1", "2", "3", "4", "5"].includes(e.key)) {
        const filtered = getFilteredQuestions();
        const q = ensureValidCurrent(filtered);
        if (q) selectAnswer(q.id, Number(e.key) - 1);
      }
    });
  }

  loadState();
  bindEvents();
  renderAll();
  startTimer();
})();
