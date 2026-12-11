// Simulador Teórico A2 Colombia · v7 Producción
// Cero doble carga JS/JSON, cero estilos inline (CSP strict), History API móvil, <dialog> accesible y restaurador completo de respaldo.

(() => {
  const STORAGE_KEY = "simulador_a2_colombia_v7_state";
  const CUSTOM_Q_KEY = "simulador_a2_colombia_v7_custom_questions";
  const LEGACY_STATE_KEYS = [
    "simulador_a2_colombia_v6_state",
    "simulador_a2_colombia_v5_state",
    "simulador_a2_colombia_v4_state",
    "simulador_a2_colombia_v3_state"
  ];
  const LEGACY_CUSTOM_KEYS = [
    "simulador_a2_colombia_v6_custom_questions",
    "simulador_a2_colombia_v5_custom_questions",
    "simulador_a2_colombia_v4_custom_questions",
    "simulador_a2_colombia_v3_custom_questions"
  ];

  const FONT_STEPS = [90, 100, 110, 120, 130];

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
    leg_base:        { label: "Marco Legal · Base, Autoridades y Licencias" },
    leg_circulacion: { label: "Marco Legal · Comportamiento y Carriles" },
    leg_moto_luces:  { label: "Marco Legal · Motos, Luces y Señales" },
    leg_sanciones:   { label: "Marco Legal · Sanciones y Alcoholemia" }
  };

  const DIFF_WEIGHTS = {
    alta:  { label: "Alta · 3.75 %",  weight: 3.75, pill: "pill-danger" },
    media: { label: "Media · 2.50 %", weight: 2.50, pill: "pill-warning" },
    baja:  { label: "Baja · 1.25 %",  weight: 1.25, pill: "pill-primary" }
  };

  const VIEW_HASH_MAP = {
    "view-home": "home",
    "view-quiz": "quiz",
    "view-results": "results",
    "view-cheatsheet": "cheatsheet",
    "view-signals": "signals"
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
  let currentViewId = "view-home";
  let dialogOpen = false;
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

  function showHomeAlert(message) {
    const el = $("home-alert");
    if (!el) return;
    if (!message) {
      el.textContent = "";
      el.classList.add("hidden");
      return;
    }
    el.textContent = message;
    el.classList.remove("hidden");
  }

  // ---------- Modal accesible (<dialog>) ----------
  function openDialog({ title, message, confirmText = "Aceptar", cancelText = "Cancelar", showCancel = true, danger = false }) {
    return new Promise((resolve) => {
      const dlg = $("app-dialog");
      const titleEl = $("dialog-title");
      const msgEl = $("dialog-message");
      const btnConfirm = $("dialog-confirm");
      const btnCancel = $("dialog-cancel");

      titleEl.textContent = title;
      msgEl.textContent = message;
      btnConfirm.textContent = confirmText;
      btnConfirm.className = `btn ${danger ? "btn-danger" : "btn-primary"}`;
      btnCancel.textContent = cancelText;
      btnCancel.classList.toggle("hidden", !showCancel);

      const cleanup = (result) => {
        dialogOpen = false;
        btnConfirm.removeEventListener("click", onConfirm);
        btnCancel.removeEventListener("click", onCancel);
        dlg.removeEventListener("cancel", onNativeCancel);
        if (dlg.open) dlg.close();
        resolve(result);
      };

      const onConfirm = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onNativeCancel = (e) => {
        e.preventDefault();
        cleanup(false);
      };

      btnConfirm.addEventListener("click", onConfirm);
      btnCancel.addEventListener("click", onCancel);
      dlg.addEventListener("cancel", onNativeCancel);

      dialogOpen = true;
      if (typeof dlg.showModal === "function") dlg.showModal();
      else dlg.setAttribute("open", "");
      btnConfirm.focus();
    });
  }

  function confirmAction(title, message, confirmText = "Confirmar", danger = false) {
    return openDialog({ title, message, confirmText, cancelText: "Cancelar", showCancel: true, danger });
  }

  function notifyAction(title, message) {
    return openDialog({ title, message, confirmText: "Entendido", showCancel: false });
  }

  // ---------- Persistencia segura ----------
  function detectDefaultTheme() {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
        return "light";
      }
    } catch {
      // fallback dark
    }
    return "dark";
  }

  function normalizeFontScale(rawScale) {
    const pct = Math.round((Number(rawScale) || 1) * 100);
    let closest = 100;
    let minDiff = Infinity;
    for (const step of FONT_STEPS) {
      const d = Math.abs(step - pct);
      if (d < minDiff) { minDiff = d; closest = step; }
    }
    return closest / 100;
  }

  function loadPersistence() {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const k of LEGACY_STATE_KEYS) {
          raw = localStorage.getItem(k);
          if (raw) break;
        }
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        userState = {
          theme: parsed.theme === "light" || parsed.theme === "dark" ? parsed.theme : detectDefaultTheme(),
          fontScale: normalizeFontScale(parsed.fontScale),
          shuffleProfOptions: typeof parsed.shuffleProfOptions === "boolean" ? parsed.shuffleProfOptions : true,
          legalWrongQueue: parsed.legalWrongQueue && typeof parsed.legalWrongQueue === "object" ? parsed.legalWrongQueue : {},
          profWrongQueue: parsed.profWrongQueue && typeof parsed.profWrongQueue === "object" ? parsed.profWrongQueue : {},
          caleWrongQueue: parsed.caleWrongQueue && typeof parsed.caleWrongQueue === "object" ? parsed.caleWrongQueue : {},
          history: Array.isArray(parsed.history) ? parsed.history : []
        };
      } else {
        userState.theme = detectDefaultTheme();
      }

      let rawCustom = localStorage.getItem(CUSTOM_Q_KEY);
      if (!rawCustom) {
        for (const k of LEGACY_CUSTOM_KEYS) {
          rawCustom = localStorage.getItem(k);
          if (rawCustom) break;
        }
      }
      if (rawCustom) {
        const parsedCustom = JSON.parse(rawCustom);
        if (Array.isArray(parsedCustom)) customQuestions = parsedCustom;
      }
    } catch (err) {
      showHomeAlert("Aviso: no se pudo leer tu almacenamiento local (modo privado o datos dañados). Tu sesión funcionará igual, pero exporta un respaldo si quieres conservar cambios.");
    }
  }

  function savePersistence() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userState));
      localStorage.setItem(CUSTOM_Q_KEY, JSON.stringify(customQuestions));
    } catch {
      showHomeAlert("No se pudo guardar en almacenamiento local (cuota llena o modo privado). Usa 'Exportar respaldo' para no perder tu progreso.");
    }
  }

  function applyVisualPrefs() {
    document.documentElement.setAttribute("data-theme", userState.theme);
    const scalePct = Math.round(normalizeFontScale(userState.fontScale) * 100);
    document.documentElement.setAttribute("data-font-scale", String(scalePct));

    const metaTheme = $("meta-theme-color");
    if (metaTheme) {
      metaTheme.setAttribute("content", userState.theme === "dark" ? "#0f172a" : "#f1f5f9");
    }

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

  // ---------- Navegación + History API (Android Back friendly) ----------
  function showView(viewId, { pushHistory = true } = {}) {
    currentViewId = viewId;
    ["view-home", "view-quiz", "view-results", "view-cheatsheet", "view-signals"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.toggle("hidden", id !== viewId);
    });
    if (viewId !== "view-quiz") stopTimer();

    if (pushHistory && window.history && typeof window.history.pushState === "function") {
      const slug = VIEW_HASH_MAP[viewId] || "home";
      const targetHash = `#${slug}`;
      if (location.hash !== targetHash) {
        try {
          window.history.pushState({ viewId }, "", targetHash);
        } catch {
          // ignore on restricted file:// origins
        }
      }
    }

    const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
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

    // CALE dinámico (sin cifras viejas)
    $("stat-bank").textContent = `${allCaleQuestions.length}`;
    $("cale-bank-copy-count").textContent = `${allCaleQuestions.length}`;
    $("btn-start-all").textContent = `${allCaleQuestions.length} Completas`;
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
      histEl.innerHTML = `<p class="empty-note">Aún no hay sesiones registradas. Arranca blindando Marco Legal (44 artículos) o lanza el Examen Blindado CEA.</p>`;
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
          <div class="list-row">
            <div>
              ${badge}
              <span class="history-score">${h.correct}/${h.total} (${h.pct}%) · Nota ${Number(h.grade).toFixed(1)}</span>
            </div>
            <span class="history-date">${escapeHtml(h.date)}</span>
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

  function startCeaRevanchaExam() {
    const fourRealFails = legalQuestions.slice(0, 4);
    const otherLegal = shuffle(legalQuestions.slice(4)).slice(0, 8);
    const legalPick = shuffle(fourRealFails.concat(otherLegal));

    const profPick = shuffle(professorQuestions).slice(0, 18);
    const calePick = shuffle(allCaleQuestions).slice(0, 10);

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
      shortLabel: `Nuevas (${pool.length})`,
      title: `Último Refuerzo · Señales + Infracciones A2 (${pool.length} preguntas)`,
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

  // ---------- MODOS CALE ----------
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
    const progressEl = $("quiz-progress");
    progressEl.max = total;
    progressEl.value = idx + 1;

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
        <p class="feedback-text">${escapeHtml(q.explanation)}</p>
        <div class="feedback-law">Referencia: ${escapeHtml(q.law)}</div>
      `;
      fb.classList.remove("hidden");
    } else {
      fb.innerHTML = "";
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

  async function finishSession(autoByTimeout = false) {
    if (!session) return;
    if (!autoByTimeout && !session.immediateFeedback) {
      const unanswered = session.answers.filter((a) => a === null).length;
      if (unanswered > 0) {
        const ok = await confirmAction(
          "Preguntas sin responder",
          `Tienes ${unanswered} pregunta(s) sin responder. ¿Deseas finalizar y calificar el simulacro ahora?`,
          "Finalizar y calificar"
        );
        if (!ok) return;
      }
    }

    stopTimer();
    const total = session.questions.length;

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
      <h2 class="verdict-title">${passed ? "✅ ¡APROBADO!" : "❌ SIGUE PULIENDO"} · ${pct}% (Nota ${grade.toFixed(1)} / 5.0)</h2>
      <p class="verdict-desc">${escapeHtml(desc)}</p>
    `;

    const dualEl = $("results-dual-cale");
    if (session.mode === "cea_revancha") {
      dualEl.classList.remove("hidden");
      dualEl.innerHTML = `
        <div class="cale-block ${legalPct >= 80 ? "pass" : "fail"}">
          <span class="pill ${legalPct >= 80 ? "pill-success" : "pill-danger"}">${legalPct >= 80 ? "MARCO LEGAL OK ≥80%" : "ALERTA MARCO LEGAL <80%"}</span>
          <h3 class="cale-block-title">Marco Legal (Artículos)</h3>
          <div class="cale-block-score">${legalOk} / ${legalTotal} (${legalPct} %)</div>
        </div>
        <div class="cale-block ${pct >= 90 ? "pass" : "fail"}">
          <span class="pill ${pct >= 90 ? "pill-success" : "pill-danger"}">${pct >= 90 ? "PONDERADO OK ≥90%" : "PONDERADO <90%"}</span>
          <h3 class="cale-block-title">Puntaje Ponderado CEA</h3>
          <div class="cale-block-score">${pct} % (${correctTotal}/${total})</div>
          <div class="cale-block-sub">Resto del examen: ${restOk}/${restTotal} (${restPct}%)</div>
        </div>
      `;
    } else if (session.mode === "cale" && actTotal > 0 && conTotal > 0) {
      dualEl.classList.remove("hidden");
      dualEl.innerHTML = `
        <div class="cale-block ${actPct >= 80 ? "pass" : "fail"}">
          <span class="pill ${actPct >= 80 ? "pill-success" : "pill-danger"}">${actPct >= 80 ? "CUMPLE ≥80%" : "NO CUMPLE <80%"}</span>
          <h3 class="cale-block-title">Actitudes</h3>
          <div class="cale-block-score">${actCorrect} / ${actTotal} (${actPct} %)</div>
        </div>
        <div class="cale-block ${conPct >= 80 ? "pass" : "fail"}">
          <span class="pill ${conPct >= 80 ? "pill-success" : "pill-danger"}">${conPct >= 80 ? "CUMPLE ≥80%" : "NO CUMPLE <80%"}</span>
          <h3 class="cale-block-title">Conocimientos</h3>
          <div class="cale-block-score">${conCorrect} / ${conTotal} (${conPct} %)</div>
        </div>
      `;
    } else {
      dualEl.classList.add("hidden");
    }

    $("results-modules").innerHTML = Object.entries(modStats).map(([key, st]) => {
      const mPct = Math.round((st.ok / st.total) * 100);
      return `
        <div class="list-row">
          <strong>${escapeHtml(getModuleLabel(key))}</strong>
          <span class="pill ${mPct >= 80 ? "pill-success" : "pill-warning"}">${st.ok}/${st.total} (${mPct} %)</span>
        </div>
      `;
    }).join("");

    const errEl = $("results-errors");
    if (!failedItems.length) {
      errEl.innerHTML = `<p class="perfect-note">¡Puntaje perfecto! Cero fallos en esta sesión.</p>`;
    } else {
      errEl.innerHTML = failedItems.map(({ q, chosen }) => {
        const userAns = chosen !== null ? q.shuffledOptions[chosen] : "Sin responder";
        const rightAns = q.shuffledOptions[q.shuffledCorrectIndex];
        const diffTag = (session.weighted && q.difficulty && DIFF_WEIGHTS[q.difficulty])
          ? `<div class="review-diff-wrap"><span class="pill ${DIFF_WEIGHTS[q.difficulty].pill}">${DIFF_WEIGHTS[q.difficulty].label}</span></div>`
          : "";
        return `
          <div class="review-item">
            ${diffTag}
            <div class="review-q">${escapeHtml(q.question)}</div>
            <div class="review-user">Tu respuesta: ${escapeHtml(userAns)}</div>
            <div class="review-right">Correcta: ${escapeHtml(rightAns)}</div>
            <p class="review-exp">${escapeHtml(q.explanation)}</p>
            <div class="feedback-law">${escapeHtml(q.law)}</div>
          </div>
        `;
      }).join("");
    }

    const lastBank = session.bank;
    session = null;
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

  // ---------- Hoja de Repaso Rápido ----------
  function openCheatSheet(mode) {
    currentCheatMode = mode;
    $("cheat-search-input").value = "";
    if (mode === "legal") {
      $("cheat-title").textContent = `Mapa Rápido · ${legalQuestions.length} Artículos y Reglas Ley 769 (Marco Legal)`;
      $("cheat-sub").textContent = "Busca por número (ej. 96, 152, 68, 86) o palabra clave (carriles, luces, alcoholemia)";
    } else {
      $("cheat-title").textContent = `Hoja de Repaso Rápido · ${professorQuestions.length} del Profesor`;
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
          <div class="cheat-q">${escapeHtml(q.question)}</div>
          <div class="cheat-ans">${currentCheatMode === "legal" ? "✅ " : `${letters[q.correctIndex]}. `}${escapeHtml(q.options[q.correctIndex])}</div>
          <div class="cheat-exp">${escapeHtml(q.explanation)}</div>
        </div>
      `;
    }).join("") || `<p class="empty-note">Sin coincidencias para "${escapeHtml(filterText)}".</p>`;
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

  // ---------- Importar preguntas / Exportar y Restaurar respaldo ----------
  function handleImportQuestions(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("El archivo debe contener un arreglo JSON de preguntas.");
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
        if (!valid.length) throw new Error("No se encontraron preguntas válidas en el archivo.");
        const map = new Map(customQuestions.map((q) => [q.id, q]));
        valid.forEach((q) => map.set(q.id, q));
        customQuestions = Array.from(map.values());
        mergeCaleQuestions();
        savePersistence();
        renderHome();
        await notifyAction("Preguntas importadas", `Se agregaron ${valid.length} pregunta(s) al banco CALE.`);
      } catch (err) {
        await notifyAction("Error al importar preguntas", err.message);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function handleRestoreBackup(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== "object" || !parsed.userState || typeof parsed.userState !== "object") {
          throw new Error("El archivo no corresponde a un respaldo válido exportado por el simulador.");
        }
        const histCount = Array.isArray(parsed.userState.history) ? parsed.userState.history.length : 0;
        const ok = await confirmAction(
          "Restaurar respaldo",
          `Se restaurará tu progreso (${histCount} sesiones registradas y colas de falladas) reemplazando el estado actual en este dispositivo. ¿Continuar?`,
          "Restaurar ahora"
        );
        if (!ok) return;

        const st = parsed.userState;
        userState = {
          theme: st.theme === "light" || st.theme === "dark" ? st.theme : userState.theme,
          fontScale: normalizeFontScale(st.fontScale),
          shuffleProfOptions: typeof st.shuffleProfOptions === "boolean" ? st.shuffleProfOptions : true,
          legalWrongQueue: st.legalWrongQueue && typeof st.legalWrongQueue === "object" ? st.legalWrongQueue : {},
          profWrongQueue: st.profWrongQueue && typeof st.profWrongQueue === "object" ? st.profWrongQueue : {},
          caleWrongQueue: st.caleWrongQueue && typeof st.caleWrongQueue === "object" ? st.caleWrongQueue : {},
          history: Array.isArray(st.history) ? st.history : []
        };
        if (Array.isArray(parsed.customQuestions)) {
          customQuestions = parsed.customQuestions;
          mergeCaleQuestions();
        }
        applyVisualPrefs();
        savePersistence();
        renderHome();
        await notifyAction("Respaldo restaurado", "Tu historial, preferencias y colas Dominio 2x se restauraron correctamente.");
      } catch (err) {
        await notifyAction("Error al restaurar respaldo", err.message);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ version: "v7", exportedAt: new Date().toISOString(), userState, customQuestions }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "respaldo_simulador_a2_v7.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- Carga única de datos (sin doble descarga sobre HTTPS) ----------
  function injectScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
      document.head.appendChild(s);
    });
  }

  async function loadBank(jsonUrl, fallbackScriptSrc, globalKey) {
    try {
      const resp = await fetch(jsonUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } catch (fetchErr) {
      if (location.protocol === "file:") {
        await injectScriptOnce(fallbackScriptSrc);
        if (Array.isArray(window[globalKey]) && window[globalKey].length) {
          return window[globalKey];
        }
      }
      throw fetchErr;
    }
  }

  // ---------- Teclado ----------
  document.addEventListener("keydown", (e) => {
    if (dialogOpen || currentViewId !== "view-quiz" || !session) return;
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

  // ---------- Manejo de salida y botón Atrás (History API) ----------
  async function requestReturnHome({ fromPopstate = false } = {}) {
    if (currentViewId === "view-quiz" && session) {
      const ok = await confirmAction(
        "¿Salir del simulacro?",
        "Si vuelves al inicio ahora se perderá el progreso de la sesión en curso.",
        "Salir al inicio",
        true
      );
      if (!ok) {
        if (fromPopstate && window.history && typeof window.history.pushState === "function") {
          try { window.history.pushState({ viewId: "view-quiz" }, "", "#quiz"); } catch {}
        }
        return;
      }
      session = null;
    }
    showView("view-home", { pushHistory: !fromPopstate });
    renderHome();
  }

  window.addEventListener("popstate", () => {
    if (currentViewId !== "view-home") {
      requestReturnHome({ fromPopstate: true });
    }
  });

  async function init() {
    loadPersistence();
    applyVisualPrefs();

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    try {
      [legalQuestions, professorQuestions, baseCaleQuestions] = await Promise.all([
        loadBank("./data/legal_questions.json", "./data/legal_questions.js", "FALLBACK_LEGAL_QUESTIONS"),
        loadBank("./data/professor_questions.json", "./data/professor_questions.js", "FALLBACK_PROFESSOR_QUESTIONS"),
        loadBank("./data/questions.json", "./data/questions.js", "FALLBACK_QUESTIONS")
      ]);
    } catch (err) {
      showHomeAlert(`Error cargando los bancos de preguntas: ${err.message}. Recarga la página o verifica tu conexión.`);
      return;
    }

    mergeCaleQuestions();
    renderHome();

    if (window.history && typeof window.history.replaceState === "function") {
      try { window.history.replaceState({ viewId: "view-home" }, "", "#home"); } catch {}
    }

    const goHomeClick = (e) => {
      if (e) e.preventDefault();
      requestReturnHome({ fromPopstate: false });
    };
    $("brand-home").addEventListener("click", goHomeClick);

    $("btn-theme").addEventListener("click", () => {
      userState.theme = userState.theme === "dark" ? "light" : "dark";
      applyVisualPrefs();
      savePersistence();
    });

    $("btn-font-dec").addEventListener("click", () => {
      const idx = FONT_STEPS.indexOf(Math.round(normalizeFontScale(userState.fontScale) * 100));
      const nextIdx = Math.max(0, idx - 1);
      userState.fontScale = FONT_STEPS[nextIdx] / 100;
      applyVisualPrefs();
      savePersistence();
    });

    $("btn-font-inc").addEventListener("click", () => {
      const idx = FONT_STEPS.indexOf(Math.round(normalizeFontScale(userState.fontScale) * 100));
      const nextIdx = Math.min(FONT_STEPS.length - 1, idx + 1);
      userState.fontScale = FONT_STEPS[nextIdx] / 100;
      applyVisualPrefs();
      savePersistence();
    });

    // Controles Revancha CEA & Marco Legal
    $("btn-cea-revancha").addEventListener("click", startCeaRevanchaExam);
    $("btn-combo-profe-4").addEventListener("click", startProfPlusFourFails);
    $("btn-legal-study").addEventListener("click", () => startLegalStudy(false));
    $("btn-legal-random").addEventListener("click", () => startLegalStudy(true));
    $("btn-legal-wrong").addEventListener("click", startLegalWrongReview);
    $("btn-legal-cheat").addEventListener("click", () => openCheatSheet("legal"));
    $("btn-new-v6").addEventListener("click", startNewV6Study);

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
    $("btn-cheat-home").addEventListener("click", goHomeClick);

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
    $("input-restore-backup").addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleRestoreBackup(e.target.files[0]);
        e.target.value = "";
      }
    });
    $("btn-export-backup").addEventListener("click", exportBackup);
    $("btn-reset-progress").addEventListener("click", async () => {
      const ok = await confirmAction(
        "Reiniciar todo el progreso",
        "¿Seguro que quieres borrar todo tu historial de sesiones y las colas de preguntas falladas?",
        "Sí, reiniciar",
        true
      );
      if (ok) {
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
      if (session && session.currentIndex > 0) {
        session.currentIndex--;
        renderQuestion();
      }
    });
    $("btn-next").addEventListener("click", () => {
      if (session && session.currentIndex < session.questions.length - 1) {
        session.currentIndex++;
        renderQuestion();
      }
    });
    $("btn-finish").addEventListener("click", () => finishSession(false));
    $("btn-exit-quiz").addEventListener("click", goHomeClick);

    $("btn-results-home").addEventListener("click", goHomeClick);
    $("btn-signals-home").addEventListener("click", goHomeClick);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
