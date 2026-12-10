// Motor del Simulador Teórico A2 Colombia (Formato CALE 2026)
// Incluye: evaluación dual 80%+80%, dominio estricto 2x, selector por módulo,
// galería de señales SVG, importación JSON de PDF y persistencia en localStorage.

(() => {
  const STORAGE_KEY = "simulador_a2_colombia_v2_state";
  const CUSTOM_Q_KEY = "simulador_a2_colombia_v2_custom_questions";

  const MODULE_META = {
    actitudes: { label: "Actitudes y Convivencia", caleCount: 12, group: "actitudes" },
    movilidad: { label: "Movilidad Segura y Sostenible", caleCount: 10, group: "conocimientos" },
    normas:    { label: "Normas de Tránsito A2", caleCount: 6, group: "conocimientos" },
    senales:   { label: "Señalización e Infraestructura", caleCount: 6, group: "conocimientos" },
    vehiculo:  { label: "El Vehículo (Moto A2)", caleCount: 6, group: "conocimientos" }
  };

  let baseQuestions = [];
  let customQuestions = [];
  let allQuestions = [];

  // Estado persistente:
  // wrongQueue: { [questionId]: { streak: 0|1, misses: number } }
  // history: array de intentos previos
  let userState = {
    theme: "dark",
    fontScale: 1,
    wrongQueue: {},
    history: []
  };

  // Sesión activa
  let session = null;
  let timerInterval = null;

  const $ = (id) => document.getElementById(id);

  // ---------- Utilidades ----------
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

  function loadPersistence() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        userState = {
          theme: parsed.theme || "dark",
          fontScale: Number(parsed.fontScale) || 1,
          wrongQueue: parsed.wrongQueue || {},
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
      console.warn("No se pudo guardar en localStorage:", err);
    }
  }

  function applyVisualPrefs() {
    document.documentElement.setAttribute("data-theme", userState.theme);
    document.documentElement.style.setProperty("--font-scale", String(userState.fontScale));
    const btnTheme = $("btn-theme");
    if (btnTheme) {
      btnTheme.textContent = userState.theme === "dark" ? "☀️ Claro" : "🌙 Oscuro";
    }
  }

  function mergeQuestions() {
    const map = new Map();
    for (const q of baseQuestions) map.set(q.id, q);
    for (const q of customQuestions) map.set(q.id, q);
    allQuestions = Array.from(map.values());
  }

  // ---------- Registro de dominio estricto 2x ----------
  function recordAnswerMastery(questionId, isCorrect) {
    const entry = userState.wrongQueue[questionId];
    if (!isCorrect) {
      userState.wrongQueue[questionId] = {
        streak: 0,
        misses: (entry ? entry.misses : 0) + 1
      };
    } else if (entry) {
      const nextStreak = (entry.streak || 0) + 1;
      if (nextStreak >= 2) {
        delete userState.wrongQueue[questionId];
      } else {
        userState.wrongQueue[questionId] = { ...entry, streak: nextStreak };
      }
    }
    savePersistence();
  }

  // ---------- Navegación de vistas ----------
  function showView(viewId) {
    ["view-home", "view-quiz", "view-results", "view-signals"].forEach((id) => {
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
    const wrongIds = Object.keys(userState.wrongQueue).filter((id) =>
      allQuestions.some((q) => q.id === id)
    );
    const totalAttempts = userState.history.length;
    const caleAttempts = userState.history.filter((h) => h.mode === "cale");
    const lastCale = caleAttempts.length ? caleAttempts[caleAttempts.length - 1] : null;

    $("stat-bank").textContent = `${allQuestions.length}`;
    $("stat-bank-note").textContent = customQuestions.length
      ? `${baseQuestions.length} base + ${customQuestions.length} propias`
      : "5 módulos oficiales CALE";

    $("stat-wrong").textContent = `${wrongIds.length}`;
    $("stat-wrong-note").textContent = wrongIds.length
      ? "Salen tras 2 aciertos seguidos"
      : "¡Sin pendientes por dominar!";

    $("stat-attempts").textContent = `${totalAttempts}`;
    $("stat-last").textContent = lastCale
      ? `${lastCale.grade.toFixed(1)} / 5.0`
      : "—";
    $("stat-last-note").textContent = lastCale
      ? (lastCale.calePassed ? "APROBADO CALE (≥80% + ≥80%)" : "REPROBADO CALE")
      : "Sin simulacro CALE aún";

    const btnWrong = $("btn-start-wrong");
    btnWrong.disabled = wrongIds.length === 0;
    btnWrong.textContent = wrongIds.length
      ? `Repasar ${wrongIds.length} fallada${wrongIds.length === 1 ? "" : "s"} (Dominio 2x)`
      : "No tienes preguntas falladas";

    // Chips de módulos
    const chipsContainer = $("module-chips");
    chipsContainer.innerHTML = "";
    Object.entries(MODULE_META).forEach(([key, meta]) => {
      const count = allQuestions.filter((q) => q.module === key).length;
      const btn = document.createElement("button");
      btn.className = "chip";
      btn.type = "button";
      btn.textContent = `${meta.label} (${count})`;
      btn.addEventListener("click", () => startModulePractice(key));
      chipsContainer.appendChild(btn);
    });

    // Historial reciente
    const histEl = $("history-list");
    if (!userState.history.length) {
      histEl.innerHTML = `<p style="color:var(--text-muted); margin:0;">Todavía no has completado ningún simulacro. Arranca con el Examen CALE Real o el Modo Estudio.</p>`;
    } else {
      const recent = userState.history.slice(-5).reverse();
      histEl.innerHTML = recent.map((h) => {
        const badge = h.mode === "cale"
          ? (h.calePassed ? `<span class="pill pill-success">APROBADO CALE</span>` : `<span class="pill pill-danger">REPROBADO CALE</span>`)
          : `<span class="pill pill-primary">${escapeHtml(h.title)}</span>`;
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

  // ---------- Preparar opciones mezcladas ----------
  function prepareQuestionItem(q) {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    const shuffled = shuffle(indexed);
    return {
      ...q,
      shuffledOptions: shuffled.map((o) => o.text),
      shuffledCorrectIndex: shuffled.findIndex((o) => o.isCorrect)
    };
  }

  // ---------- Modos de inicio ----------
  function startCaleExam() {
    // Selección estratificada oficial: 12 Actitudes + 10 Movilidad + 6 Normas + 6 Señales + 6 Vehículo = 40
    let selected = [];
    Object.entries(MODULE_META).forEach(([modKey, meta]) => {
      const pool = shuffle(allQuestions.filter((q) => q.module === modKey));
      selected = selected.concat(pool.slice(0, meta.caleCount));
    });
    selected = shuffle(selected).map(prepareQuestionItem);

    session = {
      mode: "cale",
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

  function startStudyMode(count = 25) {
    const pool = shuffle(allQuestions).slice(0, Math.min(count, allQuestions.length)).map(prepareQuestionItem);
    session = {
      mode: "study",
      title: `Estudio Guiado (${pool.length} preguntas)`,
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startModulePractice(moduleKey) {
    const pool = shuffle(allQuestions.filter((q) => q.module === moduleKey)).map(prepareQuestionItem);
    if (!pool.length) return;
    session = {
      mode: "module",
      title: `Módulo: ${MODULE_META[moduleKey].label}`,
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

  function startWrongReview() {
    const wrongIds = Object.keys(userState.wrongQueue);
    const pool = shuffle(allQuestions.filter((q) => wrongIds.includes(q.id))).map(prepareQuestionItem);
    if (!pool.length) return;
    session = {
      mode: "wrong",
      title: "Repaso Estricto (Dominio 2x)",
      immediateFeedback: true,
      questions: pool,
      answers: new Array(pool.length).fill(null),
      currentIndex: 0,
      remainingSeconds: 0,
      timed: false
    };
    beginSession();
  }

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

  // ---------- Render Pregunta ----------
  function renderQuestion() {
    const idx = session.currentIndex;
    const q = session.questions[idx];
    const total = session.questions.length;
    const chosen = session.answers[idx];
    const answered = chosen !== null;

    $("quiz-counter").textContent = `Pregunta ${idx + 1} de ${total}`;
    $("quiz-progress-fill").style.width = `${((idx + 1) / total) * 100}%`;

    const modInfo = MODULE_META[q.module] || { label: q.module };
    $("quiz-module-pill").textContent = modInfo.label;

    const wrongInfo = userState.wrongQueue[q.id];
    const streakPill = $("quiz-streak-pill");
    if (wrongInfo) {
      streakPill.classList.remove("hidden");
      streakPill.textContent = `Pendiente · Racha ${wrongInfo.streak}/2`;
    } else {
      streakPill.classList.add("hidden");
    }

    // Señal SVG si aplica
    const signalStage = $("quiz-signal-stage");
    if (q.signalId && window.SIGNALS_DB && window.SIGNALS_DB[q.signalId]) {
      signalStage.innerHTML = window.SIGNALS_DB[q.signalId].svg;
      signalStage.classList.remove("hidden");
    } else {
      signalStage.innerHTML = "";
      signalStage.classList.add("hidden");
    }

    $("quiz-question-text").textContent = q.question;

    // Opciones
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

    // Feedback inmediato (solo en modo estudio/módulo/repaso)
    const fb = $("quiz-feedback");
    if (session.immediateFeedback && answered) {
      const isOk = chosen === q.shuffledCorrectIndex;
      fb.className = `feedback-box ${isOk ? "ok" : "err"}`;
      const extraMastery = session.mode === "wrong" && isOk
        ? (userState.wrongQueue[q.id]
            ? " (Llevas 1/2 aciertos seguidos: aciértala una vez más para limpiarla)."
            : " (¡Dominada 2/2! Eliminada de tu cola de falladas).")
        : "";
      fb.innerHTML = `
        <strong>${isOk ? "✅ ¡Correcto!" : "❌ Respuesta incorrecta"}</strong>${escapeHtml(extraMastery)}
        <p style="margin:0.45rem 0 0;">${escapeHtml(q.explanation)}</p>
        <div class="feedback-law">Base legal: ${escapeHtml(q.law)}</div>
      `;
      fb.classList.remove("hidden");
    } else {
      fb.classList.add("hidden");
    }

    // Botones de navegación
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
      const isOk = optIdx === q.shuffledCorrectIndex;
      recordAnswerMastery(q.id, isOk);
    }
    renderQuestion();
  }

  // ---------- Finalizar y Evaluar (Dual CALE 80% + 80%) ----------
  function finishSession(autoByTimeout = false) {
    stopTimer();
    const total = session.questions.length;

    if (!autoByTimeout && !session.immediateFeedback) {
      const unanswered = session.answers.filter((a) => a === null).length;
      if (unanswered > 0) {
        const confirmEnd = confirm(`Tienes ${unanswered} pregunta(s) sin responder. ¿Deseas finalizar y calificar ahora?`);
        if (!confirmEnd) return;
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
        // En examen CALE registramos el dominio al entregar la prueba
        recordAnswerMastery(q.id, isOk);
      }

      if (isOk) correctTotal++;
      else failedItems.push({ q, chosen });

      const group = MODULE_META[q.module]?.group || "conocimientos";
      if (group === "actitudes") {
        actTotal++;
        if (isOk) actCorrect++;
      } else {
        conTotal++;
        if (isOk) conCorrect++;
      }

      if (!modStats[q.module]) modStats[q.module] = { ok: 0, total: 0 };
      modStats[q.module].total++;
      if (isOk) modStats[q.module].ok++;
    });

    const pct = Math.round((correctTotal / total) * 100);
    const grade = Number(((correctTotal / total) * 5).toFixed(2));
    const actPct = actTotal ? Math.round((actCorrect / actTotal) * 100) : 100;
    const conPct = conTotal ? Math.round((conCorrect / conTotal) * 100) : 100;
    const calePassed = session.mode === "cale" ? (actPct >= 80 && conPct >= 80) : (pct >= 80);

    // Guardar historial
    const nowStr = new Date().toLocaleString("es-CO", {
      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
    });
    userState.history.push({
      mode: session.mode,
      title: session.title,
      correct: correctTotal,
      total,
      pct,
      grade,
      actPct,
      conPct,
      calePassed,
      date: nowStr
    });
    if (userState.history.length > 30) userState.history = userState.history.slice(-30);
    savePersistence();

    // Render resultados
    const banner = $("results-banner");
    banner.className = `verdict-banner ${calePassed ? "pass" : "fail"}`;

    let verdictTitle = calePassed ? "✅ ¡APROBADO!" : "❌ NO APROBADO TODAVÍA";
    let verdictDesc = autoByTimeout
      ? "Se agotó el tiempo reglamentario de 70 minutos. "
      : "";

    if (session.mode === "cale") {
      if (calePassed) {
        verdictDesc += "Superaste el mínimo del 80 % de forma independiente tanto en Actitudes como en Conocimientos (regla oficial CALE).";
      } else if (pct >= 80) {
        verdictDesc += "¡Alerta CALE! Aunque tu promedio global superó el 80 %, reprobaste uno de los dos componentes independientes (Actitudes o Conocimientos).";
      } else {
        verdictDesc += "Debes alcanzar mínimo 80 % en Actitudes (≥10/12) y 80 % en Conocimientos (≥23/28). Usa el botón de Repaso Estricto para atacar tus fallos.";
      }
    } else {
      verdictDesc += `Acertaste ${correctTotal} de ${total} preguntas (${pct} %). Tus errores quedaron guardados en la cola de Dominio 2x.`;
    }

    banner.innerHTML = `
      <h2 style="margin:0 0 0.35rem;">${verdictTitle} · Nota ${grade.toFixed(1)} / 5.0 (${pct} %)</h2>
      <p style="margin:0;">${escapeHtml(verdictDesc)}</p>
    `;

    // Bloques duales CALE
    const dualEl = $("results-dual-cale");
    if (actTotal > 0 && conTotal > 0) {
      dualEl.classList.remove("hidden");
      dualEl.innerHTML = `
        <div class="cale-block ${actPct >= 80 ? "pass" : "fail"}">
          <span class="pill ${actPct >= 80 ? "pill-success" : "pill-danger"}">${actPct >= 80 ? "CUMPLE ≥80%" : "NO CUMPLE <80%"}</span>
          <h3 style="margin:0.45rem 0 0.2rem;">Componente Actitudes</h3>
          <div style="font-size:1.5rem; font-weight:900;">${actCorrect} / ${actTotal} (${actPct} %)</div>
          <div style="font-size:0.82rem; color:var(--text-muted);">Mínimo oficial CALE: 80 %</div>
        </div>
        <div class="cale-block ${conPct >= 80 ? "pass" : "fail"}">
          <span class="pill ${conPct >= 80 ? "pill-success" : "pill-danger"}">${conPct >= 80 ? "CUMPLE ≥80%" : "NO CUMPLE <80%"}</span>
          <h3 style="margin:0.45rem 0 0.2rem;">Componente Conocimientos</h3>
          <div style="font-size:1.5rem; font-weight:900;">${conCorrect} / ${conTotal} (${conPct} %)</div>
          <div style="font-size:0.82rem; color:var(--text-muted);">Movilidad + Normas + Señales + Vehículo</div>
        </div>
      `;
    } else {
      dualEl.classList.add("hidden");
    }

    // Desglose por módulo
    const modEl = $("results-modules");
    modEl.innerHTML = Object.entries(modStats).map(([key, st]) => {
      const mPct = Math.round((st.ok / st.total) * 100);
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:0.55rem 0; border-bottom:1px solid var(--border);">
          <strong>${escapeHtml(MODULE_META[key]?.label || key)}</strong>
          <span class="pill ${mPct >= 80 ? "pill-success" : "pill-warning"}">${st.ok}/${st.total} (${mPct} %)</span>
        </div>
      `;
    }).join("");

    // Lista de errores explicados
    const errEl = $("results-errors");
    if (!failedItems.length) {
      errEl.innerHTML = `<p style="color:var(--success); font-weight:700;">¡Puntaje perfecto! No fallaste ninguna pregunta en esta sesión.</p>`;
    } else {
      errEl.innerHTML = failedItems.map(({ q, chosen }) => {
        const userAns = chosen !== null ? q.shuffledOptions[chosen] : "Sin responder";
        const rightAns = q.shuffledOptions[q.shuffledCorrectIndex];
        const sigHtml = (q.signalId && window.SIGNALS_DB?.[q.signalId])
          ? `<div style="width:72px; margin-bottom:0.5rem;">${window.SIGNALS_DB[q.signalId].svg}</div>`
          : "";
        return `
          <div class="review-item">
            ${sigHtml}
            <div style="font-weight:700; margin-bottom:0.45rem;">${escapeHtml(q.question)}</div>
            <div style="color:var(--danger); font-size:0.9rem;">Tu respuesta: ${escapeHtml(userAns)}</div>
            <div style="color:var(--success); font-size:0.9rem; font-weight:700;">Correcta: ${escapeHtml(rightAns)}</div>
            <p style="margin:0.45rem 0 0.25rem; font-size:0.9rem;">${escapeHtml(q.explanation)}</p>
            <div class="feedback-law">Base legal: ${escapeHtml(q.law)}</div>
          </div>
        `;
      }).join("");
    }

    showView("view-results");
    renderHome();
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

  // ---------- Importar / Exportar JSON ----------
  function handleImportQuestions(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("El archivo debe contener un arreglo JSON de preguntas.");
        const valid = [];
        for (const item of parsed) {
          if (
            item &&
            typeof item.question === "string" &&
            Array.isArray(item.options) &&
            item.options.length === 4 &&
            typeof item.correctIndex === "number" &&
            item.correctIndex >= 0 &&
            item.correctIndex <= 3
          ) {
            valid.push({
              id: item.id || `PDF-${Date.now()}-${valid.length + 1}`,
              module: MODULE_META[item.module] ? item.module : "normas",
              question: item.question.trim(),
              options: item.options.map((o) => String(o).trim()),
              correctIndex: item.correctIndex,
              law: item.law ? String(item.law) : "Banco personal PDF",
              explanation: item.explanation ? String(item.explanation) : "Pregunta importada desde tu material de estudio.",
              signalId: item.signalId || undefined
            });
          }
        }
        if (!valid.length) throw new Error("No se encontraron preguntas con el formato válido.");
        const map = new Map(customQuestions.map((q) => [q.id, q]));
        valid.forEach((q) => map.set(q.id, q));
        customQuestions = Array.from(map.values());
        mergeQuestions();
        savePersistence();
        renderHome();
        alert(`✅ Se importaron ${valid.length} preguntas correctamente. Total en banco: ${allQuestions.length}.`);
      } catch (err) {
        alert(`Error al importar JSON: ${err.message}`);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function exportBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      userState,
      customQuestions
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "respaldo_simulador_a2.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- Atajos de teclado ----------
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

  // ---------- Inicialización ----------
  async function init() {
    loadPersistence();
    applyVisualPrefs();

    // Registro opcional de Service Worker para modo PWA offline en GitHub Pages
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    try {
      const resp = await fetch("./data/questions.json");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      baseQuestions = await resp.json();
    } catch (err) {
      if (Array.isArray(window.FALLBACK_QUESTIONS) && window.FALLBACK_QUESTIONS.length) {
        baseQuestions = window.FALLBACK_QUESTIONS;
      } else {
        $("home-alert").classList.remove("hidden");
        $("home-alert").innerHTML = `
          <strong>Error cargando banco:</strong> No se pudo leer <code>data/questions.json</code>. Publica en GitHub Pages o ejecuta <code>npx serve .</code>.
        `;
        return;
      }
    }

    mergeQuestions();
    renderHome();

    // Listeners Header
    const goHome = () => {
      showView("view-home");
      renderHome();
    };
    $("brand-home").addEventListener("click", goHome);
    $("brand-home").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        goHome();
      }
    });
    $("btn-theme").addEventListener("click", () => {
      userState.theme = userState.theme === "dark" ? "light" : "dark";
      applyVisualPrefs();
      savePersistence();
    });
    $("btn-font-dec").addEventListener("click", () => {
      userState.fontScale = Math.max(0.9, Number((userState.fontScale - 0.1).toFixed(2)));
      applyVisualPrefs();
      savePersistence();
    });
    $("btn-font-inc").addEventListener("click", () => {
      userState.fontScale = Math.min(1.3, Number((userState.fontScale + 0.1).toFixed(2)));
      applyVisualPrefs();
      savePersistence();
    });

    // Listeners Home
    $("btn-start-cale").addEventListener("click", startCaleExam);
    $("btn-start-study").addEventListener("click", () => startStudyMode(25));
    $("btn-start-all").addEventListener("click", () => startStudyMode(allQuestions.length));
    $("btn-start-wrong").addEventListener("click", startWrongReview);
    $("btn-open-signals").addEventListener("click", renderSignalsGallery);

    // Import / Export / Reset
    $("input-import-json").addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleImportQuestions(e.target.files[0]);
        e.target.value = "";
      }
    });
    $("btn-export-backup").addEventListener("click", exportBackup);
    $("btn-reset-progress").addEventListener("click", () => {
      if (confirm("¿Seguro que quieres borrar tu historial y tu cola de preguntas falladas?")) {
        userState.wrongQueue = {};
        userState.history = [];
        savePersistence();
        renderHome();
      }
    });

    // Listeners Quiz
    $("btn-prev").addEventListener("click", () => {
      if (session.currentIndex > 0) {
        session.currentIndex--;
        renderQuestion();
      }
    });
    $("btn-next").addEventListener("click", () => {
      if (session.currentIndex < session.questions.length - 1) {
        session.currentIndex++;
        renderQuestion();
      }
    });
    $("btn-finish").addEventListener("click", () => finishSession(false));
    $("btn-exit-quiz").addEventListener("click", () => {
      if (confirm("¿Salir del simulacro actual y volver al inicio?")) {
        showView("view-home");
        renderHome();
      }
    });

    // Listeners Results y Signals
    $("btn-results-home").addEventListener("click", () => {
      showView("view-home");
      renderHome();
    });
    $("btn-results-retry-wrong").addEventListener("click", () => {
      const hasWrong = Object.keys(userState.wrongQueue).length > 0;
      if (hasWrong) startWrongReview();
      else startCaleExam();
    });
    $("btn-signals-home").addEventListener("click", () => {
      showView("view-home");
      renderHome();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
