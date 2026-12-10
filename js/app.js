// Motor del Simulador Teórico A2 Colombia (v3: Edición Examen del Profesor + CALE 2026)

(() => {
  const STORAGE_KEY = "simulador_a2_colombia_v3_state";
  const CUSTOM_Q_KEY = "simulador_a2_colombia_v3_custom_questions";

  const CALE_MODULE_META = {
    actitudes: { label: "Actitudes y Convivencia", caleCount: 12, group: "actitudes" },
    movilidad: { label: "Movilidad Segura y Sostenible", caleCount: 10, group: "conocimientos" },
    normas:    { label: "Normas de Tránsito A2", caleCount: 6, group: "conocimientos" },
    senales:   { label: "Señalización e Infraestructura", caleCount: 6, group: "conocimientos" },
    vehiculo:  { label: "El Vehículo (Moto A2)", caleCount: 6, group: "conocimientos" }
  };

  const PROF_GROUP_META = {
    prof_g1: { label: "Grupo I · Generales y Mecánica (1–10)" },
    prof_g2: { label: "Grupo II · Comportamiento (11–20)" },
    prof_g3: { label: "Grupo III · Señales e Infraestructura (21–30)" },
    prof_g4: { label: "Grupo IV · Infracciones y Normas (31–50)" }
  };

  let professorQuestions = [];
  let baseCaleQuestions = [];
  let customQuestions = [];
  let allCaleQuestions = [];

  // Estado persistente separado:
  // profWrongQueue: fallos exclusivos del Examen del Profesor (50)
  // caleWrongQueue: fallos del Banco CALE (100)
  let userState = {
    theme: "dark",
    fontScale: 1,
    shuffleProfOptions: true,
    profWrongQueue: {},
    caleWrongQueue: {},
    history: []
  };

  let session = null;
  let timerInterval = null;
  const $ = (id) => document.getElementById(id);

  function shuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(Math.max(0, totalSeconds) / 60);
    const secs = Math.max(0, totalSeconds) % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function getModuleLabel(key) {
    return PROF_GROUP_META[key]?.label || CALE_MODULE_META[key]?.label || key;
  }

  function loadPersistence() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("simulador_a2_colombia_v2_state");
      if (raw) {
        const parsed = JSON.parse(raw);
        userState = {
          theme: parsed.theme || "dark",
          fontScale: Number(parsed.fontScale) || 1,
          shuffleProfOptions: typeof parsed.shuffleProfOptions === "boolean" ? parsed.shuffleProfOptions : true,
          profWrongQueue: parsed.profWrongQueue || {},
          caleWrongQueue: parsed.caleWrongQueue || parsed.wrongQueue || {},
          history: Array.isArray(parsed.history) ? parsed.history : []
        };
      }
      const rawCustom = localStorage.getItem(CUSTOM_Q_KEY);
      if (rawCustom) {
        const parsedCustom = JSON.parse(rawCustom);
        if (Array.isArray(parsedCustom)) customQuestions = parsedCustom;
      }
    } catch (err) {
      console.warn("No se pudo leer localStorage:", err);
    }
  }

  function savePersistence() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userState));
      localStorage.setItem(CUSTOM_Q_KEY, JSON.stringify(customQuestions));
    } catch (err) {
      console.warn("No se pudo guardar localStorage:", err);
    }
  }

  function applyVisualPrefs() {
    document.documentElement.setAttribute("data-theme", userState.theme);
    document.documentElement.style.setProperty("--font-scale", String(userState.fontScale));
    const btnTheme = $("btn-theme");
    if (btnTheme) btnTheme.textContent = userState.theme === "dark" ? "☀️ Claro" : "🌙 Oscuro";
    const chk = $("chk-prof-shuffle-opts");
    if (chk) chk.checked = userState.shuffleProfOptions;
  }

  function mergeCaleQuestions() {
    const map = new Map();
    for (const q of baseCaleQuestions) map.set(q.id, q);
    for (const q of customQuestions) map.set(q.id, q);
    allCaleQuestions = Array.from(map.values());
  }

  function getQueueForBank(bank) {
    return bank === "prof" ? userState.profWrongQueue : userState.caleWrongQueue;
  }

  function recordAnswerMastery(bank, questionId, isCorrect) {
    const queue = getQueueForBank(bank);
    const entry = queue[questionId];
    if (!isCorrect) {
      queue[questionId] = { streak: 0, misses: (entry ? entry.misses : 0) + 1 };
    } else if (entry) {
      const nextStreak = (entry.streak || 0) + 1;
      if (nextStreak >= 2) delete queue[questionId];
      else queue[questionId] = { ...entry, streak: nextStreak };
    }
    savePersistence();
  }

  function showView(viewId) {
    ["view-home", "view-quiz", "view-results", "view-signals", "view-cheatsheet"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.toggle("hidden", id !== viewId);
    });
    if (viewId !== "view-quiz") stopTimer();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  // ---------- Render Home ----------
  function renderHome() {
    const profWrongIds = Object.keys(userState.profWrongQueue).filter((id) =>
      professorQuestions.some((q) => q.id === id)
    );
    const caleWrongIds = Object.keys(userState.caleWrongQueue).filter((id) =>
      allCaleQuestions.some((q) => q.id === id)
    );

    const profAttempts = userState.history.filter((h) => h.bank === "prof");
    const lastProf = profAttempts.length ? profAttempts[profAttempts.length - 1] : null;
    const caleAttempts = userState.history.filter((h) => h.mode === "cale");
    const lastCale = caleAttempts.length ? caleAttempts[caleAttempts.length - 1] : null;

    $("stat-prof-wrong").textContent = `${profWrongIds.length}`;
    $("stat-prof-wrong-note").textContent = profWrongIds.length
      ? "Salen tras 2 aciertos seguidos"
      : "¡Sin pendientes en las 50!";

    $("stat-prof-last").textContent = lastProf ? `${lastProf.grade.toFixed(1)} / 5.0` : "—";
    $("stat-prof-last-note").textContent = lastProf
      ? `${lastProf.correct}/${lastProf.total} (${lastProf.pct} %)`
      : "Aún sin intento";

    $("stat-bank").textContent = `${allCaleQuestions.length}`;
    $("stat-last-cale").textContent = lastCale ? `${lastCale.grade.toFixed(1)} / 5.0` : "—";
    $("stat-last-cale-note").textContent = lastCale
      ? (lastCale.calePassed ? "APROBADO CALE" : "REPROBADO CALE")
      : "Sin simulacro CALE aún";

    // Botón repaso falladas del profesor
    const btnProfWrong = $("btn-prof-wrong");
    btnProfWrong.disabled = profWrongIds.length === 0;
    btnProfWrong.textContent = profWrongIds.length
      ? `🔥 Repasar ${profWrongIds.length} fallada${profWrongIds.length === 1 ? "" : "s"} (Dominio 2x)`
      : "🔥 Sin falladas pendientes";

    // Chips de los 4 grupos del profesor
    const profChips = $("prof-group-chips");
    profChips.innerHTML = "";
    Object.entries(PROF_GROUP_META).forEach(([key, meta]) => {
      const btn = document.createElement("button");
      btn.className = "chip chip-accent";
      btn.type = "button";
      btn.textContent = meta.label;
      btn.addEventListener("click", () => startProfessorGroup(key));
      profChips.appendChild(btn);
    });

    // Botón repaso falladas CALE
    const btnCaleWrong = $("btn-start-wrong");
    btnCaleWrong.disabled = caleWrongIds.length === 0;
    btnCaleWrong.textContent = caleWrongIds.length
      ? `Repasar ${caleWrongIds.length} fallada${caleWrongIds.length === 1 ? "" : "s"} CALE`
      : "No tienes falladas CALE";

    // Chips módulos CALE
    const chipsContainer = $("module-chips");
    chipsContainer.innerHTML = "";
    Object.entries(CALE_MODULE_META).forEach(([key, meta]) => {
      const count = allCaleQuestions.filter((q) => q.module === key).length;
      const btn = document.createElement("button");
      btn.className = "chip";
      btn.type = "button";
      btn.textContent = `${meta.label} (${count})`;
      btn.addEventListener("click", () => startCaleModule(key));
      chipsContainer.appendChild(btn);
    });

    // Historial
    const histEl = $("history-list");
    if (!userState.history.length) {
      histEl.innerHTML = `<p style="color:var(--text-muted); margin:0;">Todavía no has completado ninguna sesión. Empieza arriba con el Examen del Profesor (50 preguntas).</p>`;
    } else {
      const recent = userState.history.slice(-6).reverse();
      histEl.innerHTML = recent.map((h) => {
        let badge = `<span class="pill pill-primary">${escapeHtml(h.title)}</span>`;
        if (h.bank === "prof") {
          badge = `<span class="pill ${h.pct >= 80 ? "pill-success" : "pill-accent"}">PROFESOR · ${escapeHtml(h.shortLabel || "Taller")}</span>`;
        } else if (h.mode === "cale") {
          badge = h.calePassed
            ? `<span class="pill pill-success">APROBADO CALE</span>`
            : `<span class="pill pill-danger">REPROBADO CALE</span>`;
        }
        return `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; padding:0.6rem 0; border-bottom:1px solid var(--border);">
            <div>
              ${badge}
              <span style="margin-left:0.5rem; font-weight:700;">${h.correct}/${h.total} (${h.pct}%) · Nota ${h.grade.toFixed(1)}</span>
            </div>
            <span style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(h.date)}</span>
          </div>
        `;
      }).join("");
    }
  }

  function prepareQuestionItem(q, shouldShuffleOptions = true) {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    const ordered = shouldShuffleOptions ? shuffle(indexed) : indexed;
    return {
      ...q,
      shuffledOptions: ordered.map((o) => o.text),
      shuffledCorrectIndex: ordered.findIndex((o) => o.isCorrect)
    };
  }

  // ---------- Modos Examen del Profesor (50 exactas) ----------
  function startProfessorOrdered() {
    const pool = professorQuestions.map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    session = {
      bank: "prof",
      mode: "prof_study",
      shortLabel: "Orden 1–50",
      title: "Examen del Profesor · Estudio en Orden (1–50)",
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startProfessorRandomStudy() {
    const pool = shuffle(professorQuestions).map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    session = {
      bank: "prof",
      mode: "prof_study",
      shortLabel: "Aleatorio 50",
      title: "Examen del Profesor · Estudio Mezclado (50)",
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startProfessorMockExam() {
    const pool = shuffle(professorQuestions).map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    session = {
      bank: "prof",
      mode: "prof_exam",
      shortLabel: "Simulacro 50",
      title: "Simulacro Examen del Profesor (50 preg. · 60 min)",
      immediateFeedback: false,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 60 * 60,
      timed: true
    };
    beginSession();
  }

  function startProfessorGroup(groupKey) {
    const pool = professorQuestions
      .filter((q) => q.module === groupKey)
      .map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    session = {
      bank: "prof",
      mode: "prof_group",
      shortLabel: PROF_GROUP_META[groupKey].label.split("·")[0].trim(),
      title: `Examen del Profesor · ${PROF_GROUP_META[groupKey].label}`,
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startProfessorWrongReview() {
    const wrongIds = Object.keys(userState.profWrongQueue);
    const pool = shuffle(professorQuestions.filter((q) => wrongIds.includes(q.id)))
      .map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    if (!pool.length) return;
    session = {
      bank: "prof",
      mode: "wrong",
      shortLabel: "Repaso 2x",
      title: "Examen del Profesor · Repaso Estricto (Dominio 2x)",
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  // ---------- Modos CALE (100) ----------
  function startCaleExam() {
    let selected = [];
    Object.entries(CALE_MODULE_META).forEach(([modKey, meta]) => {
      const pool = shuffle(allCaleQuestions.filter((q) => q.module === modKey));
      selected = selected.concat(pool.slice(0, meta.caleCount));
    });
    selected = shuffle(selected).map((q) => prepareQuestionItem(q, true));
    session = {
      bank: "cale",
      mode: "cale",
      shortLabel: "CALE 40",
      title: "Examen CALE Oficial (40 preg. · 70 min)",
      immediateFeedback: false,
      questions: selected,
      answers: new Array(selected.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 70 * 60,
      timed: true
    };
    beginSession();
  }

  function startCaleStudy(count = 25) {
    const pool = shuffle(allCaleQuestions)
      .slice(0, Math.min(count, allCaleQuestions.length))
      .map((q) => prepareQuestionItem(q, true));
    session = {
      bank: "cale",
      mode: "study",
      shortLabel: `CALE ${pool.length}`,
      title: `Banco CALE · Estudio Guiado (${pool.length})`,
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startCaleModule(moduleKey) {
    const pool = shuffle(allCaleQuestions.filter((q) => q.module === moduleKey))
      .map((q) => prepareQuestionItem(q, true));
    if (!pool.length) return;
    session = {
      bank: "cale",
      mode: "module",
      shortLabel: CALE_MODULE_META[moduleKey].label,
      title: `Módulo CALE: ${CALE_MODULE_META[moduleKey].label}`,
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startCaleWrongReview() {
    const wrongIds = Object.keys(userState.caleWrongQueue);
    const pool = shuffle(allCaleQuestions.filter((q) => wrongIds.includes(q.id)))
      .map((q) => prepareQuestionItem(q, true));
    if (!pool.length) return;
    session = {
      bank: "cale",
      mode: "wrong",
      shortLabel: "CALE 2x",
      title: "Banco CALE · Repaso Estricto (Dominio 2x)",
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  // ---------- Motor de Sesión ----------
  function beginSession() {
    showView("view-quiz");
    $("quiz-mode-title").textContent = session.title;
    const timerBox = $("quiz-timer");
    if (session.timed) {
      timerBox.classList.remove("hidden");
      timerBox.classList.remove("urgent");
      timerBox.textContent = `⏱ ${formatTime(session.remainingSeconds)}`;
      stopTimer();
      timerInterval = setInterval(() => {
        session.remainingSeconds -= 1;
        timerBox.textContent = `⏱ ${formatTime(session.remainingSeconds)}`;
        if (session.remainingSeconds <= 300) timerBox.classList.add("urgent");
        if (session.remainingSeconds <= 0) {
          stopTimer();
          finishSession(true);
        }
      }, 1000);
    } else {
      timerBox.classList.add("hidden");
    }
    renderQuestion();
  }

  function renderQuestion() {
    const idx = session.currentIndex;
    const q = session.questions[idx];
    const total = session.questions.length;
    const chosen = session.answers[idx];
    const answered = chosen !== null;

    $("quiz-counter").textContent = `Pregunta ${idx + 1} de ${total}`;
    $("quiz-progress-fill").style.width = `${((idx + 1) / total) * 100}%`;

    const modPill = $("quiz-module-pill");
    modPill.textContent = getModuleLabel(q.module);
    modPill.className = `pill ${session.bank === "prof" ? "pill-accent" : "pill-primary"}`;

    const wrongInfo = getQueueForBank(session.bank)[q.id];
    const streakPill = $("quiz-streak-pill");
    if (wrongInfo) {
      streakPill.classList.remove("hidden");
      streakPill.textContent = `Pendiente · Racha ${wrongInfo.streak}/2`;
    } else {
      streakPill.classList.add("hidden");
    }

    const signalStage = $("quiz-signal-stage");
    if (q.signalId && window.SIGNALS_DB && window.SIGNALS_DB[q.signalId]) {
      signalStage.innerHTML = window.SIGNALS_DB[q.signalId].svg;
      signalStage.classList.remove("hidden");
    } else {
      signalStage.innerHTML = "";
      signalStage.classList.add("hidden");
    }

    $("quiz-question-text").textContent = q.question;

    const optList = $("quiz-options");
    optList.innerHTML = "";
    const letters = ["A", "B", "C", "D"];

    q.shuffledOptions.forEach((optText, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";

      if (session.immediateFeedback && answered) {
        btn.disabled = true;
        if (optIdx === q.shuffledCorrectIndex) btn.classList.add("correct");
        else if (optIdx === chosen) btn.classList.add("wrong");
      } else if (!session.immediateFeedback && chosen === optIdx) {
        btn.classList.add("selected");
      }

      btn.innerHTML = `
        <span class="option-letter">${letters[optIdx]}</span>
        <span>${escapeHtml(optText)}</span>
      `;
      btn.addEventListener("click", () => selectOption(optIdx));
      optList.appendChild(btn);
    });

    const fb = $("quiz-feedback");
    if (session.immediateFeedback && answered) {
      const isOk = chosen === q.shuffledCorrectIndex;
      fb.className = `feedback-box ${isOk ? "ok" : "err"}`;
      const qAfter = getQueueForBank(session.bank)[q.id];
      const extraMastery = session.mode === "wrong" && isOk
        ? (qAfter
            ? " (Llevas 1/2 aciertos seguidos: aciértala una vez más para limpiarla)."
            : " (¡Dominada 2/2! Eliminada de tu lista de pendientes).")
        : "";
      fb.innerHTML = `
        <strong>${isOk ? "✅ ¡Correcto!" : "❌ Respuesta incorrecta"}</strong>${escapeHtml(extraMastery)}
        <p style="margin:0.45rem 0 0;">${escapeHtml(q.explanation)}</p>
        <div class="feedback-law">Referencia: ${escapeHtml(q.law)}</div>
      `;
      fb.classList.remove("hidden");
    } else {
      fb.classList.add("hidden");
    }

    $("btn-prev").disabled = idx === 0;
    const isLast = idx === total - 1;
    $("btn-next").classList.toggle("hidden", isLast);
    $("btn-finish").classList.toggle("hidden", !isLast);
  }

  function selectOption(optIdx) {
    const idx = session.currentIndex;
    const q = session.questions[idx];
    if (session.immediateFeedback && session.answers[idx] !== null) return;

    session.answers[idx] = optIdx;
    if (session.immediateFeedback) {
      recordAnswerMastery(session.bank, q.id, optIdx === q.shuffledCorrectIndex);
    }
    renderQuestion();
  }

  function finishSession(autoByTimeout = false) {
    stopTimer();
    const total = session.questions.length;

    if (!autoByTimeout && !session.immediateFeedback) {
      const unanswered = session.answers.filter((a) => a === null).length;
      if (unanswered > 0) {
        if (!confirm(`Tienes ${unanswered} pregunta(s) sin responder. ¿Finalizar y calificar ahora?`)) return;
      }
    }

    let correctTotal = 0;
    let actCorrect = 0, actTotal = 0;
    let conCorrect = 0, conTotal = 0;
    const modStats = {};
    const failedItems = [];

    session.questions.forEach((q, i) => {
      const chosen = session.answers[i];
      const isOk = chosen === q.shuffledCorrectIndex;

      if (!session.immediateFeedback) {
        recordAnswerMastery(session.bank, q.id, isOk);
      }

      if (isOk) correctTotal++;
      else failedItems.push({ q, chosen });

      if (session.mode === "cale") {
        const group = CALE_MODULE_META[q.module]?.group || "conocimientos";
        if (group === "actitudes") { actTotal++; if (isOk) actCorrect++; }
        else { conTotal++; if (isOk) conCorrect++; }
      }

      if (!modStats[q.module]) modStats[q.module] = { ok: 0, total: 0 };
      modStats[q.module].total++;
      if (isOk) modStats[q.module].ok++;
    });

    const pct = Math.round((correctTotal / total) * 100);
    const grade = Number(((correctTotal / total) * 5).toFixed(2));
    const actPct = actTotal ? Math.round((actCorrect / actTotal) * 100) : 100;
    const conPct = conTotal ? Math.round((conCorrect / conTotal) * 100) : 100;
    const passed = session.mode === "cale" ? (actPct >= 80 && conPct >= 80) : (pct >= 80);

    const nowStr = new Date().toLocaleString("es-CO", {
      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
    });
    userState.history.push({
      bank: session.bank,
      mode: session.mode,
      shortLabel: session.shortLabel,
      title: session.title,
      correct: correctTotal,
      total,
      pct,
      grade,
      calePassed: passed,
      date: nowStr
    });
    if (userState.history.length > 35) userState.history = userState.history.slice(-35);
    savePersistence();

    const banner = $("results-banner");
    banner.className = `verdict-banner ${passed ? "pass" : "fail"}`;
    let desc = autoByTimeout ? "Se agotó el tiempo reglamentario. " : "";
    if (session.mode === "cale") {
      desc += passed
        ? "Superaste ≥80 % en Actitudes y ≥80 % en Conocimientos por separado."
        : "Debes lograr mínimo 80 % en Actitudes (≥10/12) y 80 % en Conocimientos (≥23/28).";
    } else if (session.bank === "prof") {
      desc += failedItems.length
        ? `Acertaste ${correctTotal} de ${total} del Examen del Profesor. Las ${failedItems.length} falladas quedaron guardadas en tu cola Dominio 2x para machacarlas hoy.`
        : `¡Impecable! Acertaste las ${total} preguntas del Examen del Profesor sin ningún error.`;
    } else {
      desc += `Acertaste ${correctTotal} de ${total} (${pct} %).`;
    }
    banner.innerHTML = `
      <h2 style="margin:0 0 0.35rem;">${passed ? "✅ ¡APROBADO!" : "❌ SIGUE REPASANDO"} · Nota ${grade.toFixed(1)} / 5.0 (${pct} %)</h2>
      <p style="margin:0;">${escapeHtml(desc)}</p>
    `;

    const dualEl = $("results-dual-cale");
    if (session.mode === "cale" && actTotal > 0 && conTotal > 0) {
      dualEl.classList.remove("hidden");
      dualEl.innerHTML = `
        <div class="cale-block ${actPct >= 80 ? "pass" : "fail"}">
          <span class="pill ${actPct >= 80 ? "pill-success" : "pill-danger"}">${actPct >= 80 ? "CUMPLE ≥80%" : "NO CUMPLE <80%"}</span>
          <h3 style="margin:0.45rem 0 0.2rem;">Actitudes</h3>
          <div style="font-size:1.5rem; font-weight:900;">${actCorrect} / ${actTotal} (${actPct} %)</div>
        </div>
        <div class="cale-block ${conPct >= 80 ? "pass" : "fail"}">
          <span class="pill ${conPct >= 80 ? "pill-success" : "pill-danger"}">${conPct >= 80 ? "CUMPLE ≥80%" : "NO CUMPLE <80%"}</span>
          <h3 style="margin:0.45rem 0 0.2rem;">Conocimientos</h3>
          <div style="font-size:1.5rem; font-weight:900;">${conCorrect} / ${conTotal} (${conPct} %)</div>
        </div>
      `;
    } else {
      dualEl.classList.add("hidden");
    }

    $("results-modules").innerHTML = Object.entries(modStats).map(([key, st]) => {
      const mPct = Math.round((st.ok / st.total) * 100);
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; padding:0.55rem 0; border-bottom:1px solid var(--border);">
          <strong>${escapeHtml(getModuleLabel(key))}</strong>
          <span class="pill ${mPct >= 80 ? "pill-success" : "pill-warning"}">${st.ok}/${st.total} (${mPct} %)</span>
        </div>
      `;
    }).join("");

    const errEl = $("results-errors");
    if (!failedItems.length) {
      errEl.innerHTML = `<p style="color:var(--success); font-weight:700;">¡Puntaje perfecto! Cero fallos en esta sesión.</p>`;
    } else {
      errEl.innerHTML = failedItems.map(({ q, chosen }) => {
        const userAns = chosen !== null ? q.shuffledOptions[chosen] : "Sin responder";
        const rightAns = q.shuffledOptions[q.shuffledCorrectIndex];
        return `
          <div class="review-item">
            <div style="font-weight:700; margin-bottom:0.4rem;">${escapeHtml(q.question)}</div>
            <div style="color:var(--danger); font-size:0.9rem;">Tu respuesta: ${escapeHtml(userAns)}</div>
            <div style="color:var(--success); font-size:0.9rem; font-weight:700;">Correcta: ${escapeHtml(rightAns)}</div>
            <p style="margin:0.4rem 0 0.2rem; font-size:0.9rem;">${escapeHtml(q.explanation)}</p>
            <div class="feedback-law">${escapeHtml(q.law)}</div>
          </div>
        `;
      }).join("");
    }

    const lastBank = session.bank;
    $("btn-results-retry-wrong").onclick = () => {
      const qQueue = getQueueForBank(lastBank);
      if (Object.keys(qQueue).length > 0) {
        if (lastBank === "prof") startProfessorWrongReview();
        else startCaleWrongReview();
      } else {
        if (lastBank === "prof") startProfessorMockExam();
        else startCaleExam();
      }
    };

    showView("view-results");
    renderHome();
  }

  // ---------- Chuleta / Clave Rápida (50 del Profesor) ----------
  function renderCheatSheet(filterText = "") {
    const list = $("cheat-list");
    const term = filterText.trim().toLowerCase();
    const letters = ["A", "B", "C", "D"];
    const filtered = professorQuestions.filter((q) => {
      if (!term) return true;
      return q.question.toLowerCase().includes(term) ||
        q.options[q.correctIndex].toLowerCase().includes(term) ||
        q.explanation.toLowerCase().includes(term);
    });

    list.innerHTML = filtered.map((q) => `
      <div class="cheat-item">
        <span class="pill pill-accent">${escapeHtml(getModuleLabel(q.module))}</span>
        <div style="font-weight:700; margin-top:0.4rem;">${escapeHtml(q.question)}</div>
        <div class="cheat-ans">${letters[q.correctIndex]}. ${escapeHtml(q.options[q.correctIndex])}</div>
        <div style="font-size:0.86rem; color:var(--text-muted); margin-top:0.4rem;">${escapeHtml(q.explanation)}</div>
      </div>
    `).join("") || `<p style="color:var(--text-muted);">Sin coincidencias para "${escapeHtml(filterText)}".</p>`;
  }

  // ---------- Galería de Señales ----------
  function renderSignalsGallery() {
    const grid = $("signals-grid");
    grid.innerHTML = "";
    Object.values(window.SIGNALS_DB || {}).forEach((sig) => {
      const card = document.createElement("div");
      card.className = "signal-card";
      card.innerHTML = `
        ${sig.svg}
        <span class="pill pill-primary">${escapeHtml(sig.code)} · ${escapeHtml(sig.category)}</span>
        <h3>${escapeHtml(sig.name)}</h3>
        <p>${escapeHtml(sig.desc)}</p>
      `;
      grid.appendChild(card);
    });
    showView("view-signals");
  }

  // ---------- Importar / Exportar ----------
  function handleImportQuestions(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("El archivo debe contener un arreglo JSON.");
        const valid = [];
        for (const item of parsed) {
          if (item && typeof item.question === "string" && Array.isArray(item.options) && item.options.length === 4 && typeof item.correctIndex === "number" && item.correctIndex >= 0 && item.correctIndex <= 3) {
            valid.push({
              id: item.id || `PDF-${Date.now()}-${valid.length + 1}`,
              module: CALE_MODULE_META[item.module] ? item.module : "normas",
              question: item.question.trim(),
              options: item.options.map((o) => String(o).trim()),
              correctIndex: item.correctIndex,
              law: item.law ? String(item.law) : "Banco personal",
              explanation: item.explanation ? String(item.explanation) : "Pregunta importada.",
              signalId: item.signalId || undefined
            });
          }
        }
        if (!valid.length) throw new Error("No se encontraron preguntas válidas.");
        const map = new Map(customQuestions.map((q) => [q.id, q]));
        valid.forEach((q) => map.set(q.id, q));
        customQuestions = Array.from(map.values());
        mergeCaleQuestions();
        savePersistence();
        renderHome();
        alert(`✅ Se importaron ${valid.length} preguntas adicionales al banco CALE.`);
      } catch (err) {
        alert(`Error al importar JSON: ${err.message}`);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), userState, customQuestions }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "respaldo_simulador_a2_v3.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- Teclado ----------
  document.addEventListener("keydown", (e) => {
    if ($("view-quiz").classList.contains("hidden") || !session) return;
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (["1", "2", "3", "4"].includes(e.key)) {
      e.preventDefault();
      selectOption(Number(e.key) - 1);
    } else if (e.key === "ArrowRight") {
      if (session.currentIndex < session.questions.length - 1) {
        session.currentIndex++;
        renderQuestion();
      }
    } else if (e.key === "Enter" && tag !== "BUTTON") {
      e.preventDefault();
      if (session.currentIndex < session.questions.length - 1) {
        session.currentIndex++;
        renderQuestion();
      } else {
        finishSession(false);
      }
    } else if (e.key === "ArrowLeft" && session.currentIndex > 0) {
      session.currentIndex--;
      renderQuestion();
    }
  });

  // ---------- Carga de JSON con respaldo local ----------
  async function loadJsonWithFallback(url, fallbackGlobal) {
    try {
      const resp = await fetch(url, { cache: "no-cache" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } catch {
      if (Array.isArray(fallbackGlobal) && fallbackGlobal.length) return fallbackGlobal;
      throw new Error(`No se pudo cargar ${url}`);
    }
  }

  async function init() {
    loadPersistence();
    applyVisualPrefs();

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    try {
      [professorQuestions, baseCaleQuestions] = await Promise.all([
        loadJsonWithFallback("./data/professor_questions.json", window.FALLBACK_PROFESSOR_QUESTIONS),
        loadJsonWithFallback("./data/questions.json", window.FALLBACK_QUESTIONS)
      ]);
    } catch (err) {
      $("home-alert").classList.remove("hidden");
      $("home-alert").textContent = `Error cargando bancos de preguntas: ${err.message}`;
      return;
    }

    mergeCaleQuestions();
    renderHome();

    const goHome = () => { showView("view-home"); renderHome(); };
    $("brand-home").addEventListener("click", goHome);
    $("brand-home").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goHome(); }
    });

    $("btn-theme").addEventListener("click", () => {
      userState.theme = userState.theme === "dark" ? "light" : "dark";
      applyVisualPrefs(); savePersistence();
    });
    $("btn-font-dec").addEventListener("click", () => {
      userState.fontScale = Math.max(0.9, Number((userState.fontScale - 0.1).toFixed(2)));
      applyVisualPrefs(); savePersistence();
    });
    $("btn-font-inc").addEventListener("click", () => {
      userState.fontScale = Math.min(1.3, Number((userState.fontScale + 0.1).toFixed(2)));
      applyVisualPrefs(); savePersistence();
    });

    // Controles Examen del Profesor
    $("chk-prof-shuffle-opts").addEventListener("change", (e) => {
      userState.shuffleProfOptions = Boolean(e.target.checked);
      savePersistence();
    });
    $("btn-prof-order").addEventListener("click", startProfessorOrdered);
    $("btn-prof-random").addEventListener("click", startProfessorRandomStudy);
    $("btn-prof-exam").addEventListener("click", startProfessorMockExam);
    $("btn-prof-wrong").addEventListener("click", startProfessorWrongReview);
    $("btn-prof-cheat").addEventListener("click", () => {
      $("cheat-search-input").value = "";
      renderCheatSheet("");
      showView("view-cheatsheet");
    });
    $("cheat-search-input").addEventListener("input", (e) => renderCheatSheet(e.target.value));
    $("btn-cheat-home").addEventListener("click", goHome);

    // Controles CALE
    $("btn-start-cale").addEventListener("click", startCaleExam);
    $("btn-start-study").addEventListener("click", () => startCaleStudy(25));
    $("btn-start-all").addEventListener("click", () => startCaleStudy(allCaleQuestions.length));
    $("btn-start-wrong").addEventListener("click", startCaleWrongReview);
    $("btn-open-signals").addEventListener("click", renderSignalsGallery);

    // Herramientas
    $("input-import-json").addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleImportQuestions(e.target.files[0]);
        e.target.value = "";
      }
    });
    $("btn-export-backup").addEventListener("click", exportBackup);
    $("btn-reset-progress").addEventListener("click", () => {
      if (confirm("¿Seguro que quieres borrar todo tu historial y colas de falladas?")) {
        userState.profWrongQueue = {};
        userState.caleWrongQueue = {};
        userState.history = [];
        savePersistence();
        renderHome();
      }
    });

    // Quiz
    $("btn-prev").addEventListener("click", () => {
      if (session.currentIndex > 0) { session.currentIndex--; renderQuestion(); }
    });
    $("btn-next").addEventListener("click", () => {
      if (session.currentIndex < session.questions.length - 1) { session.currentIndex++; renderQuestion(); }
    });
    $("btn-finish").addEventListener("click", () => finishSession(false));
    $("btn-exit-quiz").addEventListener("click", () => {
      if (confirm("¿Salir del simulacro actual y volver al inicio?")) goHome();
    });

    $("btn-results-home").addEventListener("click", goHome);
    $("btn-signals-home").addEventListener("click", goHome);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
