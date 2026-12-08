(function () {
  "use strict";

  const STORAGE_KEY_V3 = "utcc_mkt_exam_v3";
  const STORAGE_KEY_V2 = "utcc_mkt_exam_v2";
  const LEGACY_STORAGE_KEY = "utcc_mkt_exam_v1";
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

  const EXAM_SETS = {
    set1: {
      id: "set1",
      shortTitle: "ชุดที่ 1",
      subtitle: "ชุดที่ 1 : ข้อสอบเน้นความจำ นิยาม และสูตรทฤษฎีแม่นยำ (90 ข้อ · 5 ตัวเลือก)",
      metaSuffix: "แม่นยำทุกสูตรและทฤษฎี",
      questions: Array.isArray(window.EXAM_QUESTIONS_SET3) ? window.EXAM_QUESTIONS_SET3 : []
    },
    set2: {
      id: "set2",
      shortTitle: "ชุดที่ 2",
      subtitle: "ชุดที่ 2 : แนวควิซประยุกต์กระชับ (กรณีสั้น 2–3 ประโยคและคำนวณ · 90 ข้อ)",
      metaSuffix: "กรณีสั้น 2–3 ประโยค",
      questions: Array.isArray(window.EXAM_QUESTIONS_SET4) ? window.EXAM_QUESTIONS_SET4 : []
    },
    set3: {
      id: "set3",
      shortTitle: "ชุดที่ 3",
      subtitle: "ชุดที่ 3 : แนวข้อสอบปลายภาคระดับมหาวิทยาลัย ชั้นปริญญาตรี (90 ข้อ · 5 ตัวเลือก)",
      metaSuffix: "ประยุกต์ระดับปริญญาตรี",
      questions: Array.isArray(window.EXAM_QUESTIONS_SET2) ? window.EXAM_QUESTIONS_SET2 : []
    },
    set4: {
      id: "set4",
      shortTitle: "ชุดที่ 4",
      subtitle: "ชุดที่ 4 : กลยุทธ์หลักและเหตุการณ์สมมติ (90 ข้อ · 5 ตัวเลือก)",
      metaSuffix: "วิเคราะห์เชิงลึก",
      questions: Array.isArray(window.EXAM_QUESTIONS) ? window.EXAM_QUESTIONS : []
    }
  };

  function createEmptySetState(questions) {
    return {
      mode: "practice",
      chapterFilter: "all",
      onlyFlagged: false,
      onlyWrong: false,
      shuffled: false,
      shuffleSeedOrder: [],
      currentQId: questions.length ? questions[0].id : 1,
      answers: {},
      flagged: {},
      submitted: false,
      elapsedSeconds: 0
    };
  }

  const appState = {
    activeSetId: "set1",
    theme: "dark",
    timerRunning: false,
    sets: {
      set1: createEmptySetState(EXAM_SETS.set1.questions),
      set2: createEmptySetState(EXAM_SETS.set2.questions),
      set3: createEmptySetState(EXAM_SETS.set3.questions),
      set4: createEmptySetState(EXAM_SETS.set4.questions)
    }
  };

  const el = {
    topbar: document.getElementById("topbar"),
    activeSetSubtitle: document.getElementById("activeSetSubtitle"),
    setTabs: Array.from(document.querySelectorAll(".set-tab")),
    metaSet1: document.getElementById("metaSet1"),
    metaSet2: document.getElementById("metaSet2"),
    metaSet3: document.getElementById("metaSet3"),
    metaSet4: document.getElementById("metaSet4"),
    sidebarSetTitle: document.getElementById("sidebarSetTitle"),
    btnModePractice: document.getElementById("btnModePractice"),
    btnModeExam: document.getElementById("btnModeExam"),
    timerBox: document.getElementById("timerBox"),
    timerDisplay: document.getElementById("timerDisplay"),
    btnTimerToggle: document.getElementById("btnTimerToggle"),
    btnTimerReset: document.getElementById("btnTimerReset"),
    btnTheme: document.getElementById("btnTheme"),
    btnMapMobile: document.getElementById("btnMapMobile"),
    btnMapInline: document.getElementById("btnMapInline"),
    mobileProgress: document.getElementById("mobileProgress"),
    inlineProgress: document.getElementById("inlineProgress"),
    sidebarPanel: document.getElementById("sidebarPanel"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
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
    resultSetBadge: document.getElementById("resultSetBadge"),
    resultHeading: document.getElementById("resultHeading"),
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
    scenarioBox: document.getElementById("scenarioBox"),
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

  function activeSet() {
    return EXAM_SETS[appState.activeSetId] || EXAM_SETS.set1;
  }

  function activeQuestions() {
    return activeSet().questions;
  }

  function state() {
    return appState.sets[appState.activeSetId];
  }

  function applySavedSetFields(target, saved) {
    if (!saved || typeof saved !== "object") return;
    if (saved.mode === "exam" || saved.mode === "practice") target.mode = saved.mode;
    if (typeof saved.chapterFilter === "string") target.chapterFilter = saved.chapterFilter;
    if (typeof saved.currentQId === "number") target.currentQId = saved.currentQId;
    if (saved.answers && typeof saved.answers === "object") target.answers = saved.answers;
    if (saved.flagged && typeof saved.flagged === "object") target.flagged = saved.flagged;
    if (typeof saved.submitted === "boolean") target.submitted = saved.submitted;
    if (typeof saved.elapsedSeconds === "number" && saved.elapsedSeconds >= 0) {
      target.elapsedSeconds = Math.floor(saved.elapsedSeconds);
    }
  }

  function loadState() {
    try {
      const rawV3 = localStorage.getItem(STORAGE_KEY_V3);
      if (rawV3) {
        const parsed = JSON.parse(rawV3);
        if (parsed && typeof parsed === "object") {
          if (parsed.activeSetId && EXAM_SETS[parsed.activeSetId]) {
            appState.activeSetId = parsed.activeSetId;
          }
          if (parsed.theme === "light" || parsed.theme === "dark") {
            appState.theme = parsed.theme;
          }
          if (parsed.sets && typeof parsed.sets === "object") {
            for (const setId of Object.keys(EXAM_SETS)) {
              applySavedSetFields(appState.sets[setId], parsed.sets[setId]);
            }
          }
        }
        return;
      }

      const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2);
        const v2ToV3Map = { set3: "set1", set4: "set2", set2: "set3", set1: "set4" };
        if (parsed && typeof parsed === "object") {
          const mappedActive = v2ToV3Map[parsed.activeSetId];
          if (mappedActive && EXAM_SETS[mappedActive]) {
            appState.activeSetId = mappedActive;
          }
          if (parsed.theme === "light" || parsed.theme === "dark") {
            appState.theme = parsed.theme;
          }
          if (parsed.sets && typeof parsed.sets === "object") {
            for (const [oldId, newId] of Object.entries(v2ToV3Map)) {
              applySavedSetFields(appState.sets[newId], parsed.sets[oldId]);
            }
          }
        }
        saveState();
        return;
      }

      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        if (legacy && typeof legacy === "object") {
          if (legacy.theme === "light" || legacy.theme === "dark") {
            appState.theme = legacy.theme;
          }
          applySavedSetFields(appState.sets.set4, legacy);
        }
      }
    } catch (_) {
      // Ignore storage read errors
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY_V3,
        JSON.stringify({
          activeSetId: appState.activeSetId,
          theme: appState.theme,
          sets: appState.sets
        })
      );
    } catch (_) {
      // Ignore storage write errors
    }
  }

  function formatTime(sec) {
    const safeSec = Math.max(0, Math.floor(sec));
    const hrs = Math.floor(safeSec / 3600);
    const mins = Math.floor((safeSec % 3600) / 60);
    const secs = safeSec % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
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

  function renderChapterOptions() {
    const questions = activeQuestions();
    const s = state();
    el.chapterFilter.innerHTML = "";

    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = `ทั้งหมด (${questions.length} ข้อ)`;
    el.chapterFilter.appendChild(allOpt);

    let hasSelected = s.chapterFilter === "all";
    for (const ch of CHAPTER_META) {
      const count = questions.filter((q) => q.chapter === ch.id).length;
      if (count === 0) continue;
      const opt = document.createElement("option");
      opt.value = ch.id;
      opt.textContent = `${ch.label} (${count} ข้อ)`;
      el.chapterFilter.appendChild(opt);
      if (s.chapterFilter === ch.id) hasSelected = true;
    }

    if (!hasSelected) s.chapterFilter = "all";
    el.chapterFilter.value = s.chapterFilter;
  }

  function getFilteredQuestions() {
    const questions = activeQuestions();
    const s = state();
    let list = questions.slice();

    if (s.shuffled && s.shuffleSeedOrder.length === questions.length) {
      const orderMap = new Map(s.shuffleSeedOrder.map((id, idx) => [id, idx]));
      list.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
    }
    if (s.chapterFilter !== "all") {
      list = list.filter((q) => q.chapter === s.chapterFilter);
    }
    if (s.onlyFlagged) {
      list = list.filter((q) => !!s.flagged[q.id]);
    }
    if (s.onlyWrong && s.submitted) {
      list = list.filter((q) => s.answers[q.id] !== undefined && s.answers[q.id] !== q.answer);
    }
    return list;
  }

  function ensureValidCurrent(filtered) {
    const s = state();
    if (!filtered.length) return null;
    const found = filtered.find((q) => q.id === s.currentQId);
    if (found) return found;
    s.currentQId = filtered[0].id;
    return filtered[0];
  }

  function syncTopbarHeight() {
    if (!el.topbar) return;
    document.documentElement.style.setProperty("--topbar-height", `${el.topbar.offsetHeight}px`);
  }

  function setSidebarOpen(isOpen) {
    el.sidebarPanel.classList.toggle("open", isOpen);
    if (el.sidebarBackdrop) el.sidebarBackdrop.classList.toggle("hidden", !isOpen);
    document.body.classList.toggle("drawer-open", isOpen);
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", appState.theme);
    el.btnTheme.textContent = appState.theme === "dark" ? "☀️ สว่าง" : "🌙 มืด";
  }

  function applySetHeaderUI() {
    const setInfo = activeSet();
    el.activeSetSubtitle.textContent = setInfo.subtitle;
    el.sidebarSetTitle.textContent = `แผนผังข้อสอบ (${setInfo.shortTitle})`;

    el.setTabs.forEach((tab) => {
      const id = tab.getAttribute("data-set");
      const isActive = id === appState.activeSetId;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    const updateSetBadge = (id, targetEl) => {
      const qs = EXAM_SETS[id].questions;
      const st = appState.sets[id];
      const answered = Object.keys(st.answers).length;
      if (st.submitted) {
        const correct = qs.filter((q) => st.answers[q.id] === q.answer).length;
        targetEl.textContent = `ส่งแล้ว ${correct}/${qs.length} คะแนน · ${EXAM_SETS[id].metaSuffix}`;
      } else {
        targetEl.textContent = `${answered}/${qs.length} ข้อ · ${EXAM_SETS[id].metaSuffix}`;
      }
    };

    updateSetBadge("set1", el.metaSet1);
    updateSetBadge("set2", el.metaSet2);
    updateSetBadge("set3", el.metaSet3);
    updateSetBadge("set4", el.metaSet4);
  }

  function updateTimerUI() {
    const s = state();
    const isRunning = appState.timerRunning && !s.submitted;
    el.timerDisplay.textContent = formatTime(s.elapsedSeconds);
    el.timerBox.classList.toggle("paused", !isRunning);
    el.timerBox.classList.remove("warning", "expired");

    if (s.submitted) {
      el.btnTimerToggle.textContent = "จบสอบ";
      el.btnTimerToggle.disabled = true;
    } else {
      el.btnTimerToggle.disabled = false;
      el.btnTimerToggle.textContent = isRunning ? "⏸ หยุด" : "▶ เริ่ม";
    }
  }

  function applyModeUI() {
    const s = state();
    el.btnModePractice.classList.toggle("active", s.mode === "practice");
    el.btnModeExam.classList.toggle("active", s.mode === "exam");
    el.btnRevealOne.classList.toggle("hidden", s.mode !== "exam" || s.submitted);
    updateTimerUI();
  }

  function updateStats() {
    const total = activeQuestions().length;
    const s = state();
    const answeredCount = Object.keys(s.answers).length;
    const flagTotal = Object.keys(s.flagged).length;

    el.statsLine.textContent = `ตอบแล้ว ${answeredCount} / ${total} ข้อ`;
    el.mobileProgress.textContent = `${answeredCount}/${total}`;
    if (el.inlineProgress) el.inlineProgress.textContent = `${answeredCount}/${total}`;
    el.flagCount.textContent = String(flagTotal);
    el.progressFill.style.width = `${total ? Math.round((answeredCount / total) * 100) : 0}%`;

    el.btnOnlyWrong.classList.toggle("hidden", !s.submitted);
    el.btnOnlyFlagged.classList.toggle("active", s.onlyFlagged);
    el.btnOnlyWrong.classList.toggle("active", s.onlyWrong);
    el.btnShuffle.classList.toggle("active", s.shuffled);
    el.btnSubmitExam.disabled = s.submitted;
    el.btnSubmitExam.textContent = s.submitted ? "ส่งข้อสอบชุดนี้แล้ว" : "ส่งข้อสอบและสรุปผลคะแนน";
  }

  function renderGrid(filtered) {
    const s = state();
    el.questionGrid.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (const q of filtered) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "q-dot";
      btn.textContent = String(q.id);
      btn.title = `ข้อที่ ${q.id}: ${q.topic}`;

      const userAns = s.answers[q.id];
      const isRevealed = s.submitted || (s.mode === "practice" && userAns !== undefined);

      if (isRevealed && userAns !== undefined) {
        btn.classList.add(userAns === q.answer ? "correct" : "wrong");
      } else if (userAns !== undefined) {
        btn.classList.add("answered");
      }

      if (s.flagged[q.id]) btn.classList.add("flagged");
      if (q.id === s.currentQId) btn.classList.add("current");

      btn.addEventListener("click", () => {
        tempRevealId = null;
        s.currentQId = q.id;
        saveState();
        renderAll();
        setSidebarOpen(false);
      });

      frag.appendChild(btn);
    }
    el.questionGrid.appendChild(frag);
  }

  function renderQuestion(filtered) {
    const questions = activeQuestions();
    const s = state();
    const q = ensureValidCurrent(filtered);
    if (!q) {
      el.qNumber.textContent = "ไม่พบข้อสอบตามตัวกรอง";
      el.qChapter.textContent = "ตัวกรองว่าง";
      el.qDifficulty.textContent = "-";
      el.qTopic.textContent = "ไม่มีข้อสอบที่ตรงกับเงื่อนไขตัวกรองปัจจุบัน กรุณายกเลิกตัวกรอง 'ปักธง' หรือ 'เฉพาะข้อผิด'";
      el.scenarioBox.classList.add("hidden");
      el.qScenario.innerHTML = "";
      el.qPrompt.textContent = "";
      el.choicesList.innerHTML = "";
      el.explanationBox.classList.add("hidden");
      el.navCenterInfo.textContent = "0 / 0";
      el.btnPrev.disabled = true;
      el.btnNext.disabled = true;
      return;
    }

    const idxInList = filtered.findIndex((item) => item.id === q.id);
    const userAns = s.answers[q.id];
    const showFeedback =
      s.submitted ||
      (s.mode === "practice" && userAns !== undefined) ||
      tempRevealId === q.id;

    el.qNumber.textContent = `${activeSet().shortTitle} · ข้อที่ ${q.id} / ${questions.length}`;
    el.qChapter.textContent = q.chapterLabel;
    el.qDifficulty.textContent = `ระดับ: ${q.difficulty}`;
    el.qTopic.textContent = `ประเด็นทดสอบ: ${q.topic}`;

    el.btnFlag.classList.toggle("flagged", !!s.flagged[q.id]);
    el.btnFlag.setAttribute("aria-pressed", s.flagged[q.id] ? "true" : "false");
    el.btnFlag.textContent = s.flagged[q.id] ? "🚩 ปักธงแล้ว" : "🚩 ปักธงทบทวน";

    const hasScenario = Boolean(q.scenario && q.scenario.trim());
    el.scenarioBox.classList.toggle("hidden", !hasScenario);
    if (hasScenario) {
      renderParagraphs(el.qScenario, q.scenario);
    } else {
      el.qScenario.innerHTML = "";
    }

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
        if (s.submitted || (s.mode === "practice" && userAns !== undefined)) {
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
    const s = state();
    const questions = activeQuestions();
    if (!s.submitted) {
      el.resultsPanel.classList.add("hidden");
      return;
    }

    el.resultsPanel.classList.remove("hidden");

    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    for (const q of questions) {
      const a = s.answers[q.id];
      if (a === undefined) {
        unanswered++;
      } else if (a === q.answer) {
        correct++;
      } else {
        wrong++;
      }
    }

    const total = questions.length;
    const pct = total ? ((correct / total) * 100).toFixed(1) : "0.0";
    const pctNum = Number(pct);

    let gradeText = "ต้องทบทวนเชิงลึกเพิ่มเติม";
    if (pctNum >= 85) gradeText = "ระดับเชี่ยวชาญกลยุทธ์ (Mastery)";
    else if (pctNum >= 75) gradeText = "ระดับดีมาก (Distinction)";
    else if (pctNum >= 65) gradeText = "ระดับผ่านเกณฑ์มาตรฐาน (Pass)";
    else if (pctNum >= 50) gradeText = "ระดับพอใช้ (ควรทบทวนจุดอ่อน)";

    el.resultSetBadge.textContent = `ผลการประเมินผลสัมฤทธิ์ · ${activeSet().shortTitle}`;
    el.resultHeading.textContent = `สรุปผลคะแนน ${activeSet().subtitle.split(" (")[0]}`;
    el.scoreBig.textContent = `${correct} / ${total}`;
    el.scorePct.textContent = `${pct}%`;
    el.scoreGrade.textContent = gradeText;
    el.statCorrect.textContent = `${correct} ข้อ`;
    el.statWrong.textContent = `${wrong} ข้อ`;
    el.statUnanswered.textContent = `${unanswered} ข้อ`;
    el.statTime.textContent = formatTime(s.elapsedSeconds);
    el.resultSubtitle.textContent =
      wrong === 0 && unanswered === 0
        ? `ยอดเยี่ยมมาก! คุณตอบถูกต้องครบทั้ง ${total} ข้อ`
        : "ตรวจสอบคะแนนรายบทด้านล่างเพื่อทบทวนเฉพาะจุดที่ยังพลาด";

    el.btnReviewWrong.classList.toggle("hidden", wrong === 0);

    el.breakdownBars.innerHTML = "";
    for (const ch of CHAPTER_META) {
      const chItems = questions.filter((q) => q.chapter === ch.id);
      if (chItems.length === 0) continue;
      const chCorrect = chItems.filter((q) => s.answers[q.id] === q.answer).length;
      const chPct = Math.round((chCorrect / chItems.length) * 100);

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
    applySetHeaderUI();
    renderChapterOptions();
    applyModeUI();
    updateStats();
    const filtered = getFilteredQuestions();
    renderGrid(filtered);
    renderQuestion(filtered);
    renderResults();
    syncTopbarHeight();
  }

  function selectAnswer(qId, choiceIdx) {
    const s = state();
    if (s.submitted) return;
    if (s.mode === "practice" && s.answers[qId] !== undefined) return;
    s.answers[qId] = choiceIdx;
    saveState();
    renderAll();
  }

  function navigateStep(delta) {
    const s = state();
    const filtered = getFilteredQuestions();
    const idx = filtered.findIndex((q) => q.id === s.currentQId);
    if (idx === -1) return;
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < filtered.length) {
      tempRevealId = null;
      s.currentQId = filtered[nextIdx].id;
      saveState();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function toggleFlagCurrent() {
    const s = state();
    const filtered = getFilteredQuestions();
    const q = ensureValidCurrent(filtered);
    if (!q) return;
    if (s.flagged[q.id]) {
      delete s.flagged[q.id];
    } else {
      s.flagged[q.id] = true;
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
    updateTimerUI();
    timerHandle = setInterval(() => {
      const s = state();
      if (appState.timerRunning && !s.submitted) {
        s.elapsedSeconds += 1;
        updateTimerUI();
        if (s.elapsedSeconds % 10 === 0) saveState();
      }
    }, 1000);
  }

  function switchExamSet(newSetId) {
    if (!EXAM_SETS[newSetId] || newSetId === appState.activeSetId) return;
    tempRevealId = null;
    appState.timerRunning = false;
    appState.activeSetId = newSetId;
    saveState();
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openSubmitModal() {
    const s = state();
    if (s.submitted) return;
    const total = activeQuestions().length;
    const answered = Object.keys(s.answers).length;
    const flagged = Object.keys(s.flagged).length;
    const remaining = total - answered;
    el.modalSummary.textContent = `${activeSet().shortTitle}: คุณตอบไปแล้ว ${answered} จาก ${total} ข้อ (คงเหลือ ${remaining} ข้อ, ปักธงทบทวน ${flagged} ข้อ) ต้องการส่งข้อสอบเพื่อคำนวณผลคะแนนและเปิดเฉลยทั้งหมดหรือไม่?`;
    el.submitModal.classList.remove("hidden");
  }

  function confirmSubmit() {
    const s = state();
    s.submitted = true;
    appState.timerRunning = false;
    el.submitModal.classList.add("hidden");
    setSidebarOpen(false);
    saveState();
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetAll() {
    if (!window.confirm(`ต้องการล้างคำตอบ เวลา และธงทบทวนของ "${activeSet().shortTitle}" เพื่อเริ่มทำใหม่ใช่หรือไม่?`)) {
      return;
    }
    appState.sets[appState.activeSetId] = createEmptySetState(activeQuestions());
    tempRevealId = null;
    appState.timerRunning = false;
    saveState();
    renderAll();
  }

  function bindEvents() {
    el.setTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const setId = tab.getAttribute("data-set");
        switchExamSet(setId);
      });
    });

    el.btnModePractice.addEventListener("click", () => {
      state().mode = "practice";
      tempRevealId = null;
      saveState();
      renderAll();
    });

    el.btnModeExam.addEventListener("click", () => {
      state().mode = "exam";
      tempRevealId = null;
      saveState();
      renderAll();
    });

    el.btnTheme.addEventListener("click", () => {
      appState.theme = appState.theme === "dark" ? "light" : "dark";
      saveState();
      applyTheme();
    });

    el.btnTimerToggle.addEventListener("click", () => {
      const s = state();
      if (s.submitted) return;
      appState.timerRunning = !appState.timerRunning;
      updateTimerUI();
    });

    el.btnTimerReset.addEventListener("click", () => {
      const s = state();
      if (s.submitted) return;
      if (s.elapsedSeconds > 0 && !window.confirm("ต้องการรีเซ็ตเวลาจับเวลากลับเป็น 00:00:00 ใช่หรือไม่?")) {
        return;
      }
      s.elapsedSeconds = 0;
      appState.timerRunning = false;
      saveState();
      updateTimerUI();
    });

    el.btnMapMobile.addEventListener("click", () => setSidebarOpen(true));
    if (el.btnMapInline) el.btnMapInline.addEventListener("click", () => setSidebarOpen(true));
    el.btnCloseSidebar.addEventListener("click", () => setSidebarOpen(false));
    if (el.sidebarBackdrop) el.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
    window.addEventListener("resize", syncTopbarHeight);

    el.chapterFilter.addEventListener("change", (e) => {
      state().chapterFilter = e.target.value;
      tempRevealId = null;
      saveState();
      renderAll();
    });

    el.btnOnlyFlagged.addEventListener("click", () => {
      const s = state();
      s.onlyFlagged = !s.onlyFlagged;
      if (s.onlyFlagged) s.onlyWrong = false;
      renderAll();
    });

    el.btnOnlyWrong.addEventListener("click", () => {
      const s = state();
      s.onlyWrong = !s.onlyWrong;
      if (s.onlyWrong) s.onlyFlagged = false;
      renderAll();
    });

    el.btnShuffle.addEventListener("click", () => {
      const s = state();
      s.shuffled = !s.shuffled;
      if (s.shuffled) {
        s.shuffleSeedOrder = shuffleArray(activeQuestions().map((q) => q.id));
      }
      renderAll();
    });

    el.btnFlag.addEventListener("click", toggleFlagCurrent);
    el.btnPrev.addEventListener("click", () => navigateStep(-1));
    el.btnNext.addEventListener("click", () => navigateStep(1));

    el.btnRevealOne.addEventListener("click", () => {
      tempRevealId = state().currentQId;
      renderAll();
    });

    el.btnSubmitExam.addEventListener("click", () => openSubmitModal(false));
    el.btnCancelSubmit.addEventListener("click", () => el.submitModal.classList.add("hidden"));
    el.btnConfirmSubmit.addEventListener("click", confirmSubmit);
    el.btnResetExam.addEventListener("click", resetAll);

    el.btnReviewAll.addEventListener("click", () => {
      const s = state();
      s.onlyFlagged = false;
      s.onlyWrong = false;
      s.chapterFilter = "all";
      const filtered = getFilteredQuestions();
      if (filtered.length) s.currentQId = filtered[0].id;
      renderAll();
      el.questionCard.scrollIntoView({ behavior: "smooth" });
    });

    el.btnReviewWrong.addEventListener("click", () => {
      const s = state();
      s.onlyWrong = true;
      s.onlyFlagged = false;
      s.chapterFilter = "all";
      const filtered = getFilteredQuestions();
      if (filtered.length) s.currentQId = filtered[0].id;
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
      if (el.sidebarPanel.classList.contains("open")) {
        if (e.key === "Escape") setSidebarOpen(false);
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
