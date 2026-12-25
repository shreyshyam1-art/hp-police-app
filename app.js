const TOTAL_TESTS = 50;
const Q_PER_TEST = 90;
const DURATION = 120 * 60;

const syllabus = {
  "English": ["Tenses","Direct and Indirect Speech","Change of Voice","Correction of Sentences","Articles and Determiners","Parts of Speech"],
  "Hindi": ["स्वर और व्यंजन","पर्यायवाची शब्द","विलोमार्थी शब्द","अनेकार्थी शब्द","संज्ञा, सर्वनाम, विशेषण और क्रिया","अव्यय","मुहावरे और लोकोक्तियाँ"],
  "Mathematics": ["Percentage","Fractions and Decimals","Mensuration","Profit and Loss","Time and Distance","Triangles","Statistics","Probability"],
  "Reasoning": ["Visual Memory","Clocks and Calendars","Number Series","Number Ranking","Arithmetical Reasoning","Alphabet Series","Cubes and Dice","Non-Verbal Series","Analogies","Blood Relations"],
  "General Awareness": ["International and National Organizations","Books and Authors","Science: Inventions and Discoveries","Countries and Capitals","Current Affairs","Important Days","Abbreviations","Awards and Honours","Sports","Himachal Geography and Culture","Government Policies and Schemes"]
};

const contentEl = document.getElementById("content");
const timerEl = document.getElementById("timer");

let activeQs = [];
let idx = 0;
let answers = [];
let timeLeft = DURATION;
let timerId = null;
let modeLabel = "";
let storageKey = null;

function formatTime(sec) {
  const s = Math.max(0, sec);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function saveState() {
  if (!storageKey) return;
  localStorage.setItem(storageKey, JSON.stringify({ idx, answers, timeLeft }));
}

function showMocks() {
  clearInterval(timerId);
  storageKey = null;
  timerEl.textContent = formatTime(DURATION);

  const bank = Array.isArray(questionBank) ? questionBank : [];
  contentEl.innerHTML = `
    <h2>50 Mock Tests</h2>
    <p>Bank loaded: ${bank.length} / ${TOTAL_TESTS * Q_PER_TEST} questions</p>
    <div class="grid" id="mock-grid"></div>
  `;
  const grid = document.getElementById("mock-grid");

  for (let t = 1; t <= TOTAL_TESTS; t++) {
    const start = (t - 1) * Q_PER_TEST;
    const slice = bank.slice(start, start + Q_PER_TEST);
    const btn = document.createElement("button");

    let savedScore = null;
    try {
      savedScore = JSON.parse(localStorage.getItem(`hp_mock_${t}_score`) || "null");
    } catch (_) {}

    btn.innerHTML = slice.length
      ? savedScore
        ? `Mock Test ${t}<br><small>Score: ${savedScore.score} / ${savedScore.total} (${savedScore.pct}%)</small>`
        : `Mock Test ${t} (${slice.length})`
      : `Mock Test ${t} (Soon)`;

    if (savedScore) btn.classList.add("done");
    btn.disabled = slice.length === 0;
    btn.onclick = () => {
      activeQs = slice;
      modeLabel = `Mock Test ${t}`;
      storageKey = `hp_mock_${t}`;
      startSession(true);
    };
    grid.appendChild(btn);
  }
}

function showSubjects() {
  clearInterval(timerId);
  storageKey = null;
  timerEl.textContent = "Practice";

  contentEl.innerHTML = `<h2>Subject Practice</h2><div class="grid" id="subj-grid"></div>`;
  const grid = document.getElementById("subj-grid");
  Object.keys(syllabus).forEach((subj) => {
    const btn = document.createElement("button");
    btn.textContent = subj;
    btn.onclick = () => showTopics(subj);
    grid.appendChild(btn);
  });
}

function showTopics(subj) {
  contentEl.innerHTML = `<h2>${subj}</h2><div class="grid" id="topic-grid"></div>`;
  const grid = document.getElementById("topic-grid");
  syllabus[subj].forEach((topic) => {
    const btn = document.createElement("button");
    btn.textContent = topic;
    btn.onclick = () => {
      activeQs = (questionBank || []).filter((q) => q.subject === subj && q.topic === topic);
      if (!activeQs.length) {
        alert("No questions for this topic yet.");
        return;
      }
      modeLabel = topic;
      storageKey = null;
      startSession(false);
    };
    grid.appendChild(btn);
  });
}

function startSession(isMock) {
  clearInterval(timerId);
  idx = 0;
  answers = new Array(activeQs.length).fill(null);
  timeLeft = DURATION;

  if (storageKey) {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (saved && Array.isArray(saved.answers) && saved.answers.length === activeQs.length) {
        answers = saved.answers;
        idx = Math.min(Math.max(0, saved.idx || 0), activeQs.length - 1);
        if (typeof saved.timeLeft === "number" && saved.timeLeft > 0) timeLeft = saved.timeLeft;
      }
    } catch (_) {}
  }

  timerEl.textContent = isMock ? formatTime(timeLeft) : "Practice";
  if (isMock) {
    timerId = setInterval(() => {
      timeLeft--;
      timerEl.textContent = formatTime(timeLeft);
      saveState();
      if (timeLeft <= 0) submitTest(true);
    }, 1000);
  }
  renderQuestion();
}

function renderQuestion() {
  const q = activeQs[idx];
  const doneCount = answers.filter((a) => a !== null).length;

  contentEl.innerHTML = `
    <h3>${modeLabel} · Q${idx + 1}/${activeQs.length}</h3>
    <p>${q.subject} — ${q.topic} | Answered: ${doneCount} | Left: ${activeQs.length - doneCount}</p>
    <h2>${q.question}</h2>
    <div id="opts"></div>
    <div class="controls">
      <button type="button" id="prev" ${idx === 0 ? "disabled" : ""}>Previous</button>
      <button type="button" id="skip">Skip</button>
      <button type="button" id="next" ${idx === activeQs.length - 1 ? "disabled" : ""}>Next</button>
      <button type="button" id="submit" class="danger">Submit Test</button>
    </div>
    <div class="palette" id="palette"></div>
  `;

  const optsEl = document.getElementById("opts");
  ["A", "B", "C", "D"].forEach((lbl, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `option-btn ${answers[idx] === i ? "selected" : ""}`;
    b.textContent = `${lbl}. ${q.options[i]}`;
    b.onclick = () => { answers[idx] = i; saveState(); renderQuestion(); };
    optsEl.appendChild(b);
  });

  const palEl = document.getElementById("palette");
  activeQs.forEach((_, i) => {
    const p = document.createElement("button");
    p.type = "button";
    p.className = `pal-btn ${answers[i] !== null ? "done" : ""} ${i === idx ? "active" : ""}`;
    p.textContent = String(i + 1);
    p.onclick = () => { idx = i; saveState(); renderQuestion(); };
    palEl.appendChild(p);
  });

  document.getElementById("prev").onclick = () => { if (idx > 0) { idx--; saveState(); renderQuestion(); } };
  document.getElementById("next").onclick = () => { if (idx < activeQs.length - 1) { idx++; saveState(); renderQuestion(); } };
  document.getElementById("skip").onclick = () => { idx = (idx + 1) % activeQs.length; saveState(); renderQuestion(); };
  document.getElementById("submit").onclick = () => submitTest(false);
}

function submitTest(auto) {
  if (!auto && !confirm(`Submit ${modeLabel}? Unanswered: ${answers.filter((a) => a === null).length}`)) return;
  clearInterval(timerId);
  if (storageKey) localStorage.removeItem(storageKey);

  let score = 0, correct = 0, wrong = 0;
  activeQs.forEach((q, i) => {
    if (answers[i] === null) return;
    if (answers[i] === q.answer) { score += 1; correct++; }
    else { score -= 0.25; wrong++; }
  });

  const unattempted = activeQs.length - correct - wrong;
  const pct = ((score / activeQs.length) * 100).toFixed(2);

  if (storageKey) {
    localStorage.setItem(
      `${storageKey}_score`,
      JSON.stringify({
        score: Number(score.toFixed(2)),
        total: activeQs.length,
        pct
      })
    );
  }

  contentEl.innerHTML = `
    <h2>${modeLabel} Results</h2>
    <p><strong>Score:</strong> ${score.toFixed(2)} / ${activeQs.length} (${pct}%)</p>
    <p>Correct: ${correct} | Wrong: ${wrong} | Unattempted: ${unattempted}</p>
    <div class="controls">
      <button type="button" class="primary" id="rev-btn">Review Answers</button>
      ${storageKey ? `<button type="button" id="reset-score">Clear Saved Score</button>` : ""}
      <button type="button" onclick="showMocks()">All Mock Tests</button>
    </div>
  `;
  document.getElementById("rev-btn").onclick = renderReview;
  const resetBtn = document.getElementById("reset-score");
  if (resetBtn) {
    resetBtn.onclick = () => {
      localStorage.removeItem(`${storageKey}_score`);
      showMocks();
    };
  }
}

function renderReview() {
  contentEl.innerHTML = `<h2>Review — ${modeLabel}</h2><div id="rev-list"></div><button type="button" onclick="showMocks()">Back to Tests</button>`;
  const list = document.getElementById("rev-list");

  activeQs.forEach((q, i) => {
    const picked = answers[i];
    const status = picked === null ? "Unattempted" : picked === q.answer ? "Correct" : "Wrong";
    const div = document.createElement("div");
    div.className = "review-item";
    div.innerHTML = `
      <strong>Q${i + 1} (${q.subject}): ${status}</strong>
      <p>${q.question}</p>
      <p>Your: ${picked === null ? "—" : q.options[picked]} | Correct: ${q.options[q.answer]}</p>
      <small>${q.explanation}</small>
    `;
    list.appendChild(div);
  });
}

document.getElementById("btn-mocks").onclick = showMocks;
document.getElementById("btn-subjects").onclick = showSubjects;

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}

showMocks();
