(() => {
  "use strict";

  const STORAGE_KEY = "simulador_pdf_50_v1";
  let QUESTIONS = [];
  let state = {
    wrongIds: [],
    lastResult: null
  };

  let session = {
    mode: "study", // study | exam
    title: "",
    items: [],
    answers: {},
    index: 0,
    timerId: null,
    remainingSec: 0
  };

  const $ = (id) => document.getElementById(id);

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.wrongIds)) state.wrongIds = parsed.wrongIds;
        if (parsed.lastResult) state.lastResult = parsed.lastResult;
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function showView(id) {
    ["view-home", "view-quiz", "view-results", "view-key"].forEach((v) => {
      $(v).classList.toggle("hidden", v !== id);
    });
    window.scrollTo(0, 0);
  }

  function stopTimer() {
    if (session.timerId) {
      clearInterval(session.timerId);
      session.timerId = null;
    }
  }

  function updateHome() {
    stopTimer();
    $("stat-total").textContent = QUESTIONS.length;
    $("stat-wrong").textContent = state.wrongIds.length;
    if (state.lastResult) {
      $("stat-last").textContent = state.lastResult.pct + "%";
      $("stat-last-sub").textContent = `${state.lastResult.correct}/${state.lastResult.total}`;
    } else {
      $("stat-last").textContent = "—";
      $("stat-last-sub").textContent = "Sin intento";
    }

    const btnWrong = $("btn-wrong");
    if (state.wrongIds.length > 0) {
      btnWrong.disabled = false;
      btnWrong.textContent = `🔥 Repasar falladas (${state.wrongIds.length})`;
    } else {
      btnWrong.disabled = true;
      btnWrong.textContent = "🔥 Sin preguntas falladas";
    }
  }

  function prepareItems(list, shuffleOpts) {
    return list.map((q) => {
      const keys = ["A", "B", "C", "D"];
      const orderedKeys = shuffleOpts ? shuffle(keys) : keys;
      return {
        ...q,
        displayOpts: orderedKeys.map((k, idx) => ({
          displayLetter: ["A", "B", "C", "D"][idx],
          origLetter: k,
          text: q.opciones[k]
        }))
      };
    });
  }

  function startSession(list, mode, title, minutes = 0) {
    if (!list.length) return;
    stopTimer();
    const shuffleOpts = $("chk-shuffle-opts").checked;
    session = {
      mode,
      title,
      items: prepareItems(list, shuffleOpts),
      answers: {},
      index: 0,
      timerId: null,
      remainingSec: minutes * 60
    };

    $("quiz-mode-title").textContent = title;
    const timerEl = $("quiz-timer");
    if (mode === "exam" && minutes > 0) {
      timerEl.classList.remove("hidden");
      renderTimer();
      session.timerId = setInterval(() => {
        session.remainingSec--;
        renderTimer();
        if (session.remainingSec <= 0) {
          finishSession();
        }
      }, 1000);
    } else {
      timerEl.classList.add("hidden");
    }

    showView("view-quiz");
    renderQuestion();
  }

  function renderTimer() {
    const m = Math.floor(session.remainingSec / 60);
    const s = session.remainingSec % 60;
    $("quiz-timer").textContent = `⏱ ${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function renderQuestion() {
    const q = session.items[session.index];
    const total = session.items.length;
    $("quiz-counter").textContent = `Pregunta ${session.index + 1} de ${total} (PDF #${q.number})`;
    $("progress-bar").style.width = `${((session.index + 1) / total) * 100}%`;
    $("quiz-module").textContent = q.modulo;
    $("quiz-question").textContent = `${q.number}. ${q.pregunta}`;

    const chosen = session.answers[q.id];
    const optWrap = $("quiz-options");
    optWrap.innerHTML = "";

    const feedbackEl = $("quiz-feedback");
    feedbackEl.classList.add("hidden");
    feedbackEl.className = "feedback hidden";

    q.displayOpts.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt-btn";
      btn.innerHTML = `<span class="opt-letter">${opt.displayLetter}</span><span>${opt.text}</span>`;

      if (session.mode === "study" && chosen !== undefined) {
        btn.disabled = true;
        if (opt.origLetter === q.correcta_letra) {
          btn.classList.add("correct");
        } else if (opt.origLetter === chosen) {
          btn.classList.add("wrong");
        }
      } else if (chosen === opt.origLetter) {
        btn.classList.add("selected");
      }

      btn.addEventListener("click", () => selectAnswer(q, opt.origLetter));
      optWrap.appendChild(btn);
    });

    if (session.mode === "study" && chosen !== undefined) {
      const isOk = chosen === q.correcta_letra;
      feedbackEl.classList.remove("hidden");
      feedbackEl.classList.add(isOk ? "ok" : "bad");
      feedbackEl.innerHTML = isOk
        ? `<strong>✅ Correcto.</strong> Clave del PDF: <strong>${q.correcta_letra}</strong> — ${q.correcta_texto}`
        : `<strong>❌ Incorrecto.</strong> La respuesta correcta según el PDF es <strong>${q.correcta_letra}</strong>: ${q.correcta_texto}`;
    }

    $("btn-prev").disabled = session.index === 0;
    const isLast = session.index === total - 1;
    $("btn-next").classList.toggle("hidden", isLast);
    $("btn-finish").classList.toggle("hidden", !isLast);
  }

  function selectAnswer(q, origLetter) {
    session.answers[q.id] = origLetter;
    if (session.mode === "study") {
      if (origLetter === q.correcta_letra) {
        state.wrongIds = state.wrongIds.filter((id) => id !== q.id);
      } else if (!state.wrongIds.includes(q.id)) {
        state.wrongIds.push(q.id);
      }
      saveState();
    }
    renderQuestion();
  }

  function finishSession() {
    stopTimer();
    const total = session.items.length;
    let correct = 0;
    const errors = [];

    session.items.forEach((q) => {
      const chosen = session.answers[q.id];
      const ok = chosen === q.correcta_letra;
      if (ok) {
        correct++;
        state.wrongIds = state.wrongIds.filter((id) => id !== q.id);
      } else {
        if (!state.wrongIds.includes(q.id)) state.wrongIds.push(q.id);
        errors.push({
          q,
          chosenText: chosen ? q.opciones[chosen] : "Sin responder"
        });
      }
    });

    const pct = Math.round((correct / total) * 100);
    state.lastResult = { correct, total, pct };
    saveState();

    const banner = $("results-banner");
    const passed = pct >= 80;
    banner.className = `banner ${passed ? "pass" : "fail"}`;
    banner.innerHTML = `
      <h2>${passed ? "✅ ¡APROBADO!" : "❌ SIGUE REPASANDO"} · ${pct}%</h2>
      <p style="margin:0;color:var(--text);">Respondiste correctamente <strong>${correct} de ${total}</strong> preguntas del PDF original.</p>
    `;

    const errWrap = $("results-errors");
    if (errors.length === 0) {
      errWrap.innerHTML = `<p class="txt-ok">¡Impecable! No tuviste ningún fallo.</p>`;
    } else {
      errWrap.innerHTML = errors.map((e) => `
        <div class="review-item">
          <div><strong>#${e.q.number}. ${e.q.pregunta}</strong></div>
          <div class="txt-bad">Tu respuesta: ${e.chosenText}</div>
          <div class="txt-ok">Correcta (PDF · ${e.q.correcta_letra}): ${e.q.correcta_texto}</div>
        </div>
      `).join("");
    }

    $("btn-results-retry-wrong").disabled = errors.length === 0;
    showView("view-results");
  }

  function renderKey() {
    const wrap = $("key-list");
    wrap.innerHTML = QUESTIONS.map((q) => `
      <div class="review-item">
        <div style="font-size:0.8rem;color:var(--muted);">${q.modulo}</div>
        <div><strong>#${q.number}. ${q.pregunta}</strong></div>
        <div class="txt-ok">Respuesta correcta (${q.correcta_letra}): ${q.correcta_texto}</div>
      </div>
    `).join("");
    showView("view-key");
  }

  function bindEvents() {
    $("btn-order").addEventListener("click", () => startSession(QUESTIONS, "study", "Estudio en Orden (#1–#50)"));
    $("btn-random").addEventListener("click", () => startSession(shuffle(QUESTIONS), "study", "Estudio Mezclado (50)"));
    $("btn-exam").addEventListener("click", () => startSession(shuffle(QUESTIONS), "exam", "Simulacro 50 (60 min)", 60));
    $("btn-wrong").addEventListener("click", () => {
      const list = QUESTIONS.filter((q) => state.wrongIds.includes(q.id));
      startSession(list, "study", `Repaso de Falladas (${list.length})`);
    });
    $("btn-key").addEventListener("click", renderKey);
    $("btn-key-home").addEventListener("click", () => { updateHome(); showView("view-home"); });

    $("btn-prev").addEventListener("click", () => {
      if (session.index > 0) {
        session.index--;
        renderQuestion();
      }
    });
    $("btn-next").addEventListener("click", () => {
      if (session.index < session.items.length - 1) {
        session.index++;
        renderQuestion();
      }
    });
    $("btn-finish").addEventListener("click", finishSession);
    $("btn-exit").addEventListener("click", () => {
      stopTimer();
      updateHome();
      showView("view-home");
    });

    $("btn-results-home").addEventListener("click", () => { updateHome(); showView("view-home"); });
    $("btn-results-retry-wrong").addEventListener("click", () => {
      const list = QUESTIONS.filter((q) => state.wrongIds.includes(q.id));
      startSession(list, "study", `Repaso de Falladas (${list.length})`);
    });

    $("btn-reset").addEventListener("click", () => {
      state.wrongIds = [];
      state.lastResult = null;
      saveState();
      updateHome();
    });

    document.querySelectorAll("[data-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = btn.getAttribute("data-group");
        const ranges = { "1": [1, 10], "2": [11, 20], "3": [21, 30], "4": [31, 50] };
        const [a, b] = ranges[g];
        const list = QUESTIONS.filter((q) => q.number >= a && q.number <= b);
        startSession(list, "study", `Grupo ${g} (#${a}–#${b})`);
      });
    });

    document.addEventListener("keydown", (e) => {
      if ($("view-quiz").classList.contains("hidden")) return;
      const q = session.items[session.index];
      if (!q) return;
      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = q.displayOpts[idx];
        if (opt && !(session.mode === "study" && session.answers[q.id] !== undefined)) {
          selectAnswer(q, opt.origLetter);
        }
      } else if (e.key === "ArrowRight" && session.index < session.items.length - 1) {
        session.index++;
        renderQuestion();
      } else if (e.key === "ArrowLeft" && session.index > 0) {
        session.index--;
        renderQuestion();
      }
    });
  }

  async function init() {
    loadState();
    try {
      const res = await fetch("./data/taller_profesor_original.json", { cache: "no-store" });
      if (!res.ok) throw new Error("No se pudo cargar el JSON");
      QUESTIONS = await res.json();
    } catch (_) {
      if (Array.isArray(window.TALLER_PROFESOR_ORIGINAL)) {
        QUESTIONS = window.TALLER_PROFESOR_ORIGINAL;
      }
    }
    bindEvents();
    updateHome();
  }

  init();
})();
