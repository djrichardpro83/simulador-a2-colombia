// Simulador Teórico A2 Colombia · v4 Edición Revancha CEA
// Incluye: Marco Legal (32 artículos Ley 769), Simulacro Ponderado CEA (Alta 3.75% / Media 2.5% / Baja 1.25%),
// Taller del Profesor (50 exactas) y Banco CALE 2026 (100).

(() => {
  const STORAGE_KEY = "simulador_a2_colombia_v6_state";
  const CUSTOM_Q_KEY = "simulador_a2_colombia_v6_custom_questions";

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

  const LEGAL_GROUP_META = {
    leg_base:       { label: "Marco Legal · Base, Autoridades y Licencias" },
    leg_circulacion:{ label: "Marco Legal · Comportamiento y Carriles" },
    leg_moto_luces: { label: "Marco Legal · Motos, Luces y Señales" },
    leg_sanciones:  { label: "Marco Legal · Sanciones y Alcoholemia" }
  };

  const DIFF_WEIGHTS = {
    alta:  { label: "Alta · 3.75 %",  weight: 3.75, pill: "pill-danger" },
    media: { label: "Media · 2.50 %", weight: 2.50, pill: "pill-warning" },
    baja:  { label: "Baja · 1.25 %",  weight: 1.25, pill: "pill-primary" }
  };

  let legalQuestions = [];
  let professorQuestions = [];
  let baseCaleQuestions = [];
  let customQuestions = [];
  let allCaleQuestions = [];

  let userState = {
    theme: "dark",
    fontScale: 1,
    shuffleProfOptions: true,
    legalWrongQueue: {},
    profWrongQueue: {},
    caleWrongQueue: {},
    history: []
  };

  let session = null;
  let timerInterval = null;
  let currentCheatMode = "legal";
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
    return LEGAL_GROUP_META[key]?.label || PROF_GROUP_META[key]?.label || CALE_MODULE_META[key]?.label || key;
  }

  function loadPersistence() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("simulador_a2_colombia_v5_state") || localStorage.getItem("simulador_a2_colombia_v4_state") || localStorage.getItem("simulador_a2_colombia_v3_state");
      if (raw) {
        const parsed = JSON.parse(raw);
        userState = {
          theme: parsed.theme || "dark",
          fontScale: Number(parsed.fontScale) || 1,
          shuffleProfOptions: typeof parsed.shuffleProfOptions === "boolean" ? parsed.shuffleProfOptions : true,
          legalWrongQueue: parsed.legalWrongQueue || {},
          profWrongQueue: parsed.profWrongQueue || {},
          caleWrongQueue: parsed.caleWrongQueue || {},
          history: Array.isArray(parsed.history) ? parsed.history : []
        };
      }
      const rawCustom = localStorage.getItem(CUSTOM_Q_KEY) || localStorage.getItem("simulador_a2_colombia_v5_custom_questions") || localStorage.getItem("simulador_a2_colombia_v4_custom_questions") || localStorage.getItem("simulador_a2_colombia_v3_custom_questions");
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
      console.warn("No se pudo guardar en localStorage:", err);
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

  function inferBankById(qId) {
    if (String(qId).startsWith("LEG-")) return "legal";
    if (String(qId).startsWith("PROF-")) return "prof";
    return "cale";
  }

  function getQueueForBank(bank) {
    if (bank === "legal") return userState.legalWrongQueue;
    if (bank === "prof") return userState.profWrongQueue;
    return userState.caleWrongQueue;
  }

  function recordAnswerMastery(bank, questionId, isCorrect) {
    const targetBank = bank === "cea_mix" ? inferBankById(questionId) : bank;
    const queue = getQueueForBank(targetBank);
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
    const legalWrongIds = Object.keys(userState.legalWrongQueue).filter((id) =>
      legalQuestions.some((q) => q.id === id)
    );
    const profWrongIds = Object.keys(userState.profWrongQueue).filter((id) =>
      professorQuestions.some((q) => q.id === id)
    );
    const caleWrongIds = Object.keys(userState.caleWrongQueue).filter((id) =>
      allCaleQuestions.some((q) => q.id === id)
    );

    const ceaAttempts = userState.history.filter((h) => h.mode === "cea_revancha");
    const lastCea = ceaAttempts.length ? ceaAttempts[ceaAttempts.length - 1] : null;
    const profAttempts = userState.history.filter((h) => h.bank === "prof");
    const lastProf = profAttempts.length ? profAttempts[profAttempts.length - 1] : null;
    const caleAttempts = userState.history.filter((h) => h.mode === "cale");
    const lastCale = caleAttempts.length ? caleAttempts[caleAttempts.length - 1] : null;

    $("stat-legal-count").textContent = `${legalQuestions.length}`;
    const newCount = legalQuestions.filter((q) => q.isNewV6).length + allCaleQuestions.filter((q) => q.isNewV6).length;
    const btnNew = $("btn-new-v6");
    if (btnNew) btnNew.textContent = `✨ Solo las ${newCount} nuevas (Señales + A2)`;
    $("stat-legal-wrong").textContent = `${legalWrongIds.length}`;
    $("stat-legal-wrong-note").textContent = legalWrongIds.length
      ? "Salen tras 2 aciertos seguidos"
      : "¡Sin artículos pendientes!";

    $("stat-cea-last").textContent = lastCea ? `${lastCea.pct}%` : "—";
    $("stat-cea-last-note").textContent = lastCea
      ? (lastCea.calePassed ? "APROBADO REVANCHA CEA" : "REPROBADO (revisar Marco Legal)")
      : "Ponderado 3.75 / 2.5 / 1.25 %";

    const btnLegalWrong = $("btn-legal-wrong");
    btnLegalWrong.disabled = legalWrongIds.length === 0;
    btnLegalWrong.textContent = legalWrongIds.length
      ? `🔥 Repasar ${legalWrongIds.length} artículo${legalWrongIds.length === 1 ? "" : "s"} fallado${legalWrongIds.length === 1 ? "" : "s"} (2x)`
      : "🔥 Sin artículos fallados";

    // Taller del Profesor
    $("stat-prof-wrong").textContent = `${profWrongIds.length}`;
    $("stat-prof-wrong-note").textContent = profWrongIds.length
      ? "Salen tras 2 aciertos seguidos"
      : "¡Sin pendientes en las 50!";
    $("stat-prof-last").textContent = lastProf ? `${lastProf.grade.toFixed(1)} / 5.0` : "—";
    $("stat-prof-last-note").textContent = lastProf
      ? `${lastProf.correct}/${lastProf.total} (${lastProf.pct} %)`
      : "Aún sin intento";

    const btnProfWrong = $("btn-prof-wrong");
    btnProfWrong.disabled = profWrongIds.length === 0;
    btnProfWrong.textContent = profWrongIds.length
      ? `🔥 Repasar ${profWrongIds.length} fallada${profWrongIds.length === 1 ? "" : "s"} (2x)`
      : "🔥 Sin falladas pendientes";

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

    // CALE
    $("stat-bank").textContent = `${allCaleQuestions.length}`;
    $("stat-last-cale").textContent = lastCale ? `${lastCale.grade.toFixed(1)} / 5.0` : "—";
    $("stat-last-cale-note").textContent = lastCale
      ? (lastCale.calePassed ? "APROBADO CALE" : "REPROBADO CALE")
      : "Sin simulacro CALE aún";

    const btnCaleWrong = $("btn-start-wrong");
    btnCaleWrong.disabled = caleWrongIds.length === 0;
    btnCaleWrong.textContent = caleWrongIds.length
      ? `Repasar ${caleWrongIds.length} fallada${caleWrongIds.length === 1 ? "" : "s"} CALE`
      : "No tienes falladas CALE";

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
      histEl.innerHTML = `<p style="color:var(--text-muted); margin:0;">Aún no hay sesiones registradas en v4. Arranca blindando Marco Legal (32 artículos) o lanza el Simulacro Revancha CEA.</p>`;
    } else {
      const recent = userState.history.slice(-7).reverse();
      histEl.innerHTML = recent.map((h) => {
        let badge = `<span class="pill pill-primary">${escapeHtml(h.shortLabel || h.title)}</span>`;
        if (h.mode === "cea_revancha") {
          badge = `<span class="pill ${h.calePassed ? "pill-success" : "pill-danger"}">${h.calePassed ? "APROBADO CEA" : "REPROBADO CEA"}</span>`;
        } else if (h.bank === "legal") {
          badge = `<span class="pill pill-legal">MARCO LEGAL · ${escapeHtml(h.shortLabel || "Artículos")}</span>`;
        } else if (h.bank === "prof") {
          badge = `<span class="pill ${h.pct >= 80 ? "pill-success" : "pill-accent"}">PROFESOR · ${escapeHtml(h.shortLabel || "Taller")}</span>`;
        } else if (h.mode === "cale") {
          badge = `<span class="pill ${h.calePassed ? "pill-success" : "pill-danger"}">${h.calePassed ? "APROBADO CALE" : "REPROBADO CALE"}</span>`;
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

  function prepareQuestionItem(q, shouldShuffleOptions = true, forcedDifficulty = null) {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    const ordered = shouldShuffleOptions ? shuffle(indexed) : indexed;
    return {
      ...q,
      difficulty: forcedDifficulty || q.difficulty || null,
      shuffledOptions: ordered.map((o) => o.text),
      shuffledCorrectIndex: ordered.findIndex((o) => o.isCorrect)
    };
  }

  // ---------- MODOS REVANCHA CEA & MARCO LEGAL ----------
  function startLegalStudy(randomized = false) {
    const base = randomized ? shuffle(legalQuestions) : legalQuestions;
    const pool = base.map((q) => prepareQuestionItem(q, true));
    session = {
      bank: "legal",
      mode: "legal_study",
      shortLabel: randomized ? `${legalQuestions.length} Mezclados` : `${legalQuestions.length} Artículos`,
      title: `Marco Legal Ley 769 · ${randomized ? "Estudio Mezclado" : "Estudio Guiado"} (${pool.length})`,
      immediateFeedback: true,
      weighted: false,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startLegalWrongReview() {
    const wrongIds = Object.keys(userState.legalWrongQueue);
    const pool = shuffle(legalQuestions.filter((q) => wrongIds.includes(q.id)))
      .map((q) => prepareQuestionItem(q, true));
    if (!pool.length) return;
    session = {
      bank: "legal",
      mode: "wrong",
      shortLabel: "Artículos 2x",
      title: "Marco Legal · Repaso Estricto (Dominio 2x)",
      immediateFeedback: true,
      weighted: false,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  // Simulacro Revancha CEA: 40 preguntas con ponderación exacta de Aulapp
  // 10 Alta (3.75% = 37.5%) + 20 Media (2.5% = 50.0%) + 10 Baja (1.25% = 12.5%) = 100.0%
  // Mezcla real: 12 Marco Legal (incluyendo siempre al menos 2 de los 4 fallos) + 16 Taller Profe + 12 CALE
  function startCeaRevanchaExam() {
    // Siempre incluye tus 4 fallos reales del CEA (Art. 96, 152, 68, 86) + 8 más de Marco Legal = 12
    const fourRealFails = legalQuestions.slice(0, 4);
    const otherLegal = shuffle(legalQuestions.slice(4)).slice(0, 8);
    const legalPick = shuffle(fourRealFails.concat(otherLegal)); // 12 Marco Legal

    // Remarca fuerte el Taller del Profesor: 18 de las 40 preguntas
    const profPick = shuffle(professorQuestions).slice(0, 18); // 18 Taller Profe
    const calePick = shuffle(allCaleQuestions).slice(0, 10);   // 10 CALE + Refuerzo/Señales

    // Asignar 10 Alta (3.75%), 20 Media (2.5%), 10 Baja (1.25%) = 100.0 % exacto
    // Legal: 6 Alta, 2 Media, 4 Baja | Profe: 2 Alta, 13 Media, 3 Baja | CALE: 2 Alta, 5 Media, 3 Baja
    const combined = [];
    legalPick.forEach((q, idx) => {
      const diff = idx < 6 ? "alta" : (idx < 8 ? "media" : "baja");
      combined.push(prepareQuestionItem(q, true, diff));
    });
    profPick.forEach((q, idx) => {
      const diff = idx < 2 ? "alta" : (idx < 15 ? "media" : "baja");
      combined.push(prepareQuestionItem(q, true, diff));
    });
    calePick.forEach((q, idx) => {
      const diff = idx < 2 ? "alta" : (idx < 7 ? "media" : "baja");
      combined.push(prepareQuestionItem(q, true, diff));
    });

    const finalPool = shuffle(combined);
    session = {
      bank: "cea_mix",
      mode: "cea_revancha",
      shortLabel: "Blindado CEA",
      title: "Examen Blindado CEA (4 Fallos + 8 Legal + 18 Profe + 10 CALE)",
      immediateFeedback: false,
      weighted: true,
      questions: finalPool,
      answers: new Array(finalPool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 50 * 60,
      timed: true
    };
    beginSession();
  }

  function startProfPlusFourFails() {
    const fourFails = legalQuestions.slice(0, 4).map((q) => prepareQuestionItem(q, true));
    const profAll = shuffle(professorQuestions).map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    const pool = fourFails.concat(profAll);
    session = {
      bank: "cea_mix",
      mode: "study",
      shortLabel: "Profe + 4 CEA",
      title: "Combo Estrella · 4 Fallos Reales CEA + 50 del Profesor (54 preg.)",
      immediateFeedback: true,
      weighted: false,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startNewV6Study() {
    const newLegal = legalQuestions.filter((q) => q.isNewV6);
    const newCale = allCaleQuestions.filter((q) => q.isNewV6);
    const pool = shuffle(newLegal.concat(newCale)).map((q) => prepareQuestionItem(q, true));
    if (!pool.length) return;
    session = {
      bank: "cea_mix",
      mode: "study",
      shortLabel: `Nuevas v6 (${pool.length})`,
      title: `Último Refuerzo v6 · Señales + Infracciones A2 (${pool.length} preguntas)`,
      immediateFeedback: true,
      weighted: false,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  // ---------- MODOS PROFESOR (50) ----------
  function startProfessorOrdered() {
    const pool = professorQuestions.map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    session = {
      bank: "prof", mode: "prof_study", shortLabel: "Orden 1–50",
      title: "Taller del Profesor · Estudio en Orden (1–50)",
      immediateFeedback: true, weighted: false, questions: pool,
      answers: new Array(pool.length).fill(null), currentIndex: 0, remainingSeconds: 0, timed: false
    };
    beginSession();
  }

  function startProfessorRandomStudy() {
    const pool = shuffle(professorQuestions).map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    session = {
      bank: "prof", mode: "prof_study", shortLabel: "Aleatorio 50",
      title: "Taller del Profesor · Estudio Mezclado (50)",
      immediateFeedback: true, weighted: false, questions: pool,
      answers: new Array(pool.length).fill(null), currentIndex: 0, remainingSeconds: 0, timed: false
    };
    beginSession();
  }

  function startProfessorMockExam() {
    const pool = shuffle(professorQuestions).map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    session = {
      bank: "prof", mode: "prof_exam", shortLabel: "Simulacro 50",
      title: "Simulacro Taller del Profesor (50 preg. · 60 min)",
      immediateFeedback: false, weighted: false, questions: pool,
      answers: new Array(pool.length).fill(null), currentIndex: 0, remainingSeconds: 60 * 60, timed: true
    };
    beginSession();
  }

  function startProfessorGroup(groupKey) {
    const pool = professorQuestions.filter((q) => q.module === groupKey)
      .map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    session = {
      bank: "prof", mode: "prof_group", shortLabel: PROF_GROUP_META[groupKey].label.split("·")[0].trim(),
      title: `Taller del Profesor · ${PROF_GROUP_META[groupKey].label}`,
      immediateFeedback: true, weighted: false, questions: pool,
      answers: new Array(pool.length).fill(null), currentIndex: 0, remainingSeconds: 0, timed: false
    };
    beginSession();
  }

  function startProfessorWrongReview() {
    const wrongIds = Object.keys(userState.profWrongQueue);
    const pool = shuffle(professorQuestions.filter((q) => wrongIds.includes(q.id)))
      .map((q) => prepareQuestionItem(q, userState.shuffleProfOptions));
    if (!pool.length) return;
    session = {
      bank: "prof", mode: "wrong", shortLabel: "Repaso 2x",
      title: "Taller del Profesor · Repaso Estricto (2x)",
      immediateFeedback: true, weighted: false, questions: pool,
      answers: new Array(pool.length).fill(null), currentIndex: 0, remainingSeconds: 0, timed: false
    };
    beginSession();
  }

  // ---------- MODOS CALE (100) ----------
  function startCaleExam() {
    let selected = [];
    Object.entries(CALE_MODULE_META).forEach(([modKey, meta]) => {
      const pool = shuffle(allCaleQuestions.filter((q) => q.module === modKey));
      selected = selected.concat(pool.slice(0, meta.caleCount));
    });
    selected = shuffle(selected).map((q) => prepareQuestionItem(q, true));
    session = {
      bank: "cale", mode: "cale", shortLabel: "CALE 40",
      title: "Examen CALE Oficial (40 preg. · 70 min)",
      immediateFeedback: false, weighted: false, questions: selected,
      answers: new Array(selected.length).fill(null), currentIndex: 0, remainingSeconds: 70 * 60, timed: true
    };
    beginSession();
  }

  function startCaleStudy(count = 25) {
    const pool = shuffle(allCaleQuestions).slice(0, Math.min(count, allCaleQuestions.length))
      .map((q) => prepareQuestionItem(q, true));
    session = {
      bank: "cale", mode: "study", shortLabel: `CALE ${pool.length}`,
      title: `Banco CALE · Estudio Guiado (${pool.length})`,
      immediateFeedback: true, weighted: false, questions: pool,
      answers: new Array(pool.length).fill(null), currentIndex: 0, remainingSeconds: 0, timed: false
    };
    beginSession();
  }

  function startCaleModule(moduleKey) {
    const pool = shuffle(allCaleQuestions.filter((q) => q.module === moduleKey))
      .map((q) => prepareQuestionItem(q, true));
    if (!pool.length) return;
    session = {
      bank: "cale", mode: "module", shortLabel: CALE_MODULE_META[moduleKey].label,
      title: `Módulo CALE: ${CALE_MODULE_META[moduleKey].label}`,
      immediateFeedback: true, weighted: false, questions: pool,
      answers: new Array(pool.length).fill(null), currentIndex: 0, remainingSeconds: 0, timed: false
    };
    beginSession();
  }

  function startCaleWrongReview() {
    const wrongIds = Object.keys(userState.caleWrongQueue);
    const pool = shuffle(allCaleQuestions.filter((q) => wrongIds.includes(q.id)))
      .map((q) => prepareQuestionItem(q, true));
    if (!pool.length) return;
    session = {
      bank: "cale", mode: "wrong", shortLabel: "CALE 2x",
      title: "Banco CALE · Repaso Estricto (2x)",
      immediateFeedback: true, weighted: false, questions: pool,
      answers: new Array(pool.length).fill(null), currentIndex: 0, remainingSeconds: 0, timed: false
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

    const qBank = inferBankById(q.id);
    const modPill = $("quiz-module-pill");
    const isRealFail = ["LEG-01", "LEG-02", "LEG-03", "LEG-04"].includes(q.id);
    if (isRealFail) {
      modPill.textContent = `🚨 FALLO REAL CEA · ${q.article}`;
      modPill.className = "pill pill-danger";
    } else if (qBank === "prof") {
      modPill.textContent = `⭐ DEL PROFESOR · ${getModuleLabel(q.module)}`;
      modPill.className = "pill pill-accent";
    } else {
      modPill.textContent = getModuleLabel(q.module);
      modPill.className = `pill ${qBank === "legal" ? "pill-legal" : "pill-primary"}`;
    }

    const diffPill = $("quiz-diff-pill");
    if (session.weighted && q.difficulty && DIFF_WEIGHTS[q.difficulty]) {
      const dm = DIFF_WEIGHTS[q.difficulty];
      diffPill.textContent = dm.label;
      diffPill.className = `pill ${dm.pill}`;
      diffPill.classList.remove("hidden");
    } else {
      diffPill.classList.add("hidden");
    }

    const wrongInfo = getQueueForBank(qBank)[q.id];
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
      const qAfter = getQueueForBank(qBank)[q.id];
      const extraMastery = session.mode === "wrong" && isOk
        ? (qAfter
            ? " (Llevas 1/2 aciertos seguidos: aciértala una vez más para limpiarla)."
            : " (¡Dominada 2/2! Eliminada de tus pendientes).")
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
    let weightedEarned = 0;
    let weightedPossible = 0;
    let legalOk = 0, legalTotal = 0;
    let restOk = 0, restTotal = 0;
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

      if (session.weighted && q.difficulty && DIFF_WEIGHTS[q.difficulty]) {
        const w = DIFF_WEIGHTS[q.difficulty].weight;
        weightedPossible += w;
        if (isOk) weightedEarned += w;
      }

      const qBank = inferBankById(q.id);
      if (qBank === "legal") { legalTotal++; if (isOk) legalOk++; }
      else { restTotal++; if (isOk) restOk++; }

      if (session.mode === "cale") {
        const group = CALE_MODULE_META[q.module]?.group || "conocimientos";
        if (group === "actitudes") { actTotal++; if (isOk) actCorrect++; }
        else { conTotal++; if (isOk) conCorrect++; }
      }

      if (!modStats[q.module]) modStats[q.module] = { ok: 0, total: 0 };
      modStats[q.module].total++;
      if (isOk) modStats[q.module].ok++;
    });

    const pct = session.weighted && weightedPossible > 0
      ? Number(((weightedEarned / weightedPossible) * 100).toFixed(2))
      : Math.round((correctTotal / total) * 100);
    const grade = Number(((pct / 100) * 5).toFixed(2));
    const legalPct = legalTotal ? Math.round((legalOk / legalTotal) * 100) : 100;
    const restPct = restTotal ? Math.round((restOk / restTotal) * 100) : 100;
    const actPct = actTotal ? Math.round((actCorrect / actTotal) * 100) : 100;
    const conPct = conTotal ? Math.round((conCorrect / conTotal) * 100) : 100;

    let passed = pct >= 80;
    if (session.mode === "cale") passed = (actPct >= 80 && conPct >= 80);
    if (session.mode === "cea_revancha") passed = (pct >= 90 && legalPct >= 80);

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
      pct: Math.round(pct),
      grade,
      calePassed: passed,
      date: nowStr
    });
    if (userState.history.length > 40) userState.history = userState.history.slice(-40);
    savePersistence();

    const banner = $("results-banner");
    banner.className = `verdict-banner ${passed ? "pass" : "fail"}`;
    let desc = autoByTimeout ? "Se agotó el tiempo reglamentario. " : "";

    if (session.mode === "cea_revancha") {
      desc += passed
        ? `¡Revancha superada! Lograste ${pct}% ponderado (≥90%) y ${legalPct}% en Marco Legal (≥80%). Estás listo para romper ese examen.`
        : `Obtuviste ${pct}% ponderado (${correctTotal}/40). Para blindar la revancha exigimos ≥90% ponderado Y ≥80% en Marco Legal (sacaste ${legalPct}%). Repasa tus artículos fallados abajo.`;
    } else if (session.mode === "cale") {
      desc += passed
        ? "Superaste ≥80 % en Actitudes y ≥80 % en Conocimientos por separado."
        : "Debes lograr mínimo 80 % en Actitudes (≥10/12) y 80 % en Conocimientos (≥23/28).";
    } else if (session.bank === "legal") {
      desc += failedItems.length
        ? `Acertaste ${correctTotal} de ${total} artículos de la Ley 769. Los ${failedItems.length} fallados quedaron en tu cola Dominio 2x.`
        : `¡Impecable! Dominaste los ${total} artículos de la Ley 769 sin un solo error.`;
    } else {
      desc += `Acertaste ${correctTotal} de ${total} (${pct} %).`;
    }

    banner.innerHTML = `
      <h2 style="margin:0 0 0.35rem;">${passed ? "✅ ¡APROBADO!" : "❌ SIGUE PULIENDO"} · ${pct}% (Nota ${grade.toFixed(1)} / 5.0)</h2>
      <p style="margin:0;">${escapeHtml(desc)}</p>
    `;

    const dualEl = $("results-dual-cale");
    if (session.mode === "cea_revancha") {
      dualEl.classList.remove("hidden");
      dualEl.innerHTML = `
        <div class="cale-block ${legalPct >= 80 ? "pass" : "fail"}">
          <span class="pill ${legalPct >= 80 ? "pill-success" : "pill-danger"}">${legalPct >= 80 ? "MARCO LEGAL OK ≥80%" : "ALERTA MARCO LEGAL <80%"}</span>
          <h3 style="margin:0.45rem 0 0.2rem;">Marco Legal (Artículos)</h3>
          <div style="font-size:1.5rem; font-weight:900;">${legalOk} / ${legalTotal} (${legalPct} %)</div>
        </div>
        <div class="cale-block ${pct >= 90 ? "pass" : "fail"}">
          <span class="pill ${pct >= 90 ? "pill-success" : "pill-danger"}">${pct >= 90 ? "PONDERADO OK ≥90%" : "PONDERADO <90%"}</span>
          <h3 style="margin:0.45rem 0 0.2rem;">Puntaje Ponderado CEA</h3>
          <div style="font-size:1.5rem; font-weight:900;">${pct} % (${correctTotal}/${total})</div>
          <div style="font-size:0.8rem; color:var(--text-muted);">Resto del examen: ${restOk}/${restTotal} (${restPct}%)</div>
        </div>
      `;
    } else if (session.mode === "cale" && actTotal > 0 && conTotal > 0) {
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
        const diffTag = (session.weighted && q.difficulty && DIFF_WEIGHTS[q.difficulty])
          ? `<span class="pill ${DIFF_WEIGHTS[q.difficulty].pill}" style="margin-bottom:0.4rem;">${DIFF_WEIGHTS[q.difficulty].label}</span>`
          : "";
        return `
          <div class="review-item">
            ${diffTag}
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
      if (Object.keys(userState.legalWrongQueue).length > 0 && (lastBank === "legal" || lastBank === "cea_mix")) {
        startLegalWrongReview();
      } else if (lastBank === "prof" && Object.keys(userState.profWrongQueue).length > 0) {
        startProfessorWrongReview();
      } else if (Object.keys(userState.caleWrongQueue).length > 0) {
        startCaleWrongReview();
      } else {
        startCeaRevanchaExam();
      }
    };

    showView("view-results");
    renderHome();
  }

  // ---------- Hoja de Repaso Rápido (Artículos Ley 769 o 50 del Profesor) ----------
  function openCheatSheet(mode) {
    currentCheatMode = mode;
    $("cheat-search-input").value = "";
    if (mode === "legal") {
      $("cheat-title").textContent = "Mapa Rápido · 44 Artículos y Reglas Ley 769 (Marco Legal)";
      $("cheat-sub").textContent = "Busca por número (ej. 96, 152, 68, 86) o palabra clave (carriles, luces, alcoholemia)";
    } else {
      $("cheat-title").textContent = "Hoja de Repaso Rápido · 50 del Profesor";
      $("cheat-sub").textContent = "Lectura veloz con respuesta subrayada y alertas de trampa";
    }
    renderCheatSheet("");
    showView("view-cheatsheet");
  }

  function renderCheatSheet(filterText = "") {
    const list = $("cheat-list");
    const term = filterText.trim().toLowerCase();
    const letters = ["A", "B", "C", "D"];
    const source = currentCheatMode === "legal" ? legalQuestions : professorQuestions;

    const filtered = source.filter((q) => {
      if (!term) return true;
      return q.question.toLowerCase().includes(term) ||
        (q.article && q.article.toLowerCase().includes(term)) ||
        q.options[q.correctIndex].toLowerCase().includes(term) ||
        q.explanation.toLowerCase().includes(term);
    });

    list.innerHTML = filtered.map((q) => {
      const badgeClass = currentCheatMode === "legal" ? "pill-legal" : "pill-accent";
      const badgeLabel = currentCheatMode === "legal" ? `${q.article} · ${getModuleLabel(q.module)}` : getModuleLabel(q.module);
      return `
        <div class="cheat-item">
          <span class="pill ${badgeClass}">${escapeHtml(badgeLabel)}</span>
          <div style="font-weight:700; margin-top:0.4rem;">${escapeHtml(q.question)}</div>
          <div class="cheat-ans">${currentCheatMode === "legal" ? "✅ " : `${letters[q.correctIndex]}. `}${escapeHtml(q.options[q.correctIndex])}</div>
          <div style="font-size:0.86rem; color:var(--text-muted); margin-top:0.4rem;">${escapeHtml(q.explanation)}</div>
        </div>
      `;
    }).join("") || `<p style="color:var(--text-muted);">Sin coincidencias para "${escapeHtml(filterText)}".</p>`;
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
        alert(`✅ Se importaron ${valid.length} preguntas adicionales.`);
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
    a.download = "respaldo_simulador_a2_v6.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- Teclado ----------
  document.addEventListener("keydown", (e) => {
    if ($("view-quiz").classList.contains("hidden") || !session) return;
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (["1", "2", "3", "4"].includes(e.key)) {
      e.preventDefault(); selectOption(Number(e.key) - 1);
    } else if (e.key === "ArrowRight") {
      if (session.currentIndex < session.questions.length - 1) { session.currentIndex++; renderQuestion(); }
    } else if (e.key === "Enter" && tag !== "BUTTON") {
      e.preventDefault();
      if (session.currentIndex < session.questions.length - 1) { session.currentIndex++; renderQuestion(); }
      else finishSession(false);
    } else if (e.key === "ArrowLeft" && session.currentIndex > 0) {
      session.currentIndex--; renderQuestion();
    }
  });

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
      [legalQuestions, professorQuestions, baseCaleQuestions] = await Promise.all([
        loadJsonWithFallback("./data/legal_questions.json", window.FALLBACK_LEGAL_QUESTIONS),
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

    // Controles Revancha CEA & Marco Legal
    $("btn-cea-revancha").addEventListener("click", startCeaRevanchaExam);
    $("btn-legal-study").addEventListener("click", () => startLegalStudy(false));
    $("btn-legal-random").addEventListener("click", () => startLegalStudy(true));
    $("btn-legal-wrong").addEventListener("click", startLegalWrongReview);
    $("btn-legal-cheat").addEventListener("click", () => openCheatSheet("legal"));
    $("btn-new-v6").addEventListener("click", startNewV6Study);
    $("btn-combo-profe-4").addEventListener("click", startProfPlusFourFails);

    // Controles Profesor
    $("chk-prof-shuffle-opts").addEventListener("change", (e) => {
      userState.shuffleProfOptions = Boolean(e.target.checked);
      savePersistence();
    });
    $("btn-prof-order").addEventListener("click", startProfessorOrdered);
    $("btn-prof-random").addEventListener("click", startProfessorRandomStudy);
    $("btn-prof-exam").addEventListener("click", startProfessorMockExam);
    $("btn-prof-wrong").addEventListener("click", startProfessorWrongReview);
    $("btn-prof-cheat").addEventListener("click", () => openCheatSheet("prof"));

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
        userState.legalWrongQueue = {};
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
