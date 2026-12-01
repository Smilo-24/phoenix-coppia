/**
 * app.js — Motore Applicativo PHOENIX (Simone & Angela)
 * Gestisce: PIN, Profilo Attivo, Modalità Fenice/Sopravvivenza, Routine + Incastro Turni,
 * Check-in di Coppia, Flip-Card 3D Allenamenti + Timer HIIT, Menu + Ricette 3D + Spesa Live,
 * Chat Bot Interattiva Profilo Personale (stile Telegram) e Sync Realtime Supabase.
 */

import {
  getCouplePin,
  getRuntimeSupabaseConfig,
  saveRuntimeSupabaseConfig
} from "./config.js";
import {
  ANGELA_SHIFT_OPTIONS,
  DAYS,
  DEFAULT_GROCERY,
  DEFAULT_PROFILES,
  RECIPES,
  SIMONE_BASE_SCHEDULE,
  SPORTS_CATALOG,
  WEEKLY_MENU,
  WORKOUTS
} from "./data.js";
import { bindTiltCards, initPhoenix3D } from "./scene3d.js";
import {
  deleteGroceryItemCloud,
  fetchAllFromSupabase,
  getSyncStatus,
  initSupabaseSync,
  upsertCheckinCloud,
  upsertGroceryItemCloud,
  upsertManyGroceryCloud,
  upsertProfileCloud,
  upsertSharedStateCloud
} from "./supabase_client.js";

// ============================================================================
// STATO IN MEMORIA + PERSISTENZA LOCALE
// ============================================================================
const LS_KEY = "phoenix_coppia_store_v1";

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTodayDayKey() {
  const map = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
  return map[new Date().getDay()] || "lun";
}

const DEFAULT_IDEAS = [
  {
    id: "idea-welcome",
    category: "✨ Nuova Funzione",
    text: "Bacheca attiva! Scrivete qui nuove ricette, esercizi o modifiche alla vetrina: appena mi avvisate in Virgo le leggo e le implemento.",
    author: "coppia",
    status: "open",
    created_at: new Date().toISOString().slice(0, 10)
  }
];

const DEFAULT_SHARED_CONFIG = {
  weeklyChallenge: "3 allenamenti a testa + 0 junk food → Sabato serata premio insieme!",
  customMenus: {}, // es. { lun: { dinner: "...", chefNote: "..." } }
  sharedWorkouts: []
};

const DEFAULT_USER_PREFS = {
  simone: {
    accent: "ember",
    mantra: "🔥 Disciplina & Cuore",
    customWorkouts: []
  },
  angela: {
    accent: "emerald",
    mantra: "✨ Un passo alla volta",
    customWorkouts: []
  }
};

function loadLocalStore() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        profiles: {
          simone: { ...DEFAULT_PROFILES.simone, ...(parsed.profiles?.simone || {}) },
          angela: { ...DEFAULT_PROFILES.angela, ...(parsed.profiles?.angela || {}) }
        },
        grocery: Array.isArray(parsed.grocery) && parsed.grocery.length ? parsed.grocery : structuredClone(DEFAULT_GROCERY),
        checkins: parsed.checkins || {},
        ideas: Array.isArray(parsed.ideas) && parsed.ideas.length ? parsed.ideas : structuredClone(DEFAULT_IDEAS),
        sharedConfig: { ...DEFAULT_SHARED_CONFIG, ...(parsed.sharedConfig || {}) },
        userPrefs: {
          simone: { ...DEFAULT_USER_PREFS.simone, ...(parsed.userPrefs?.simone || {}) },
          angela: { ...DEFAULT_USER_PREFS.angela, ...(parsed.userPrefs?.angela || {}) }
        }
      };
    }
  } catch (e) {
    console.warn("[PHOENIX] Errore lettura localStorage, uso default:", e);
  }
  return {
    profiles: structuredClone(DEFAULT_PROFILES),
    grocery: structuredClone(DEFAULT_GROCERY),
    checkins: {},
    ideas: structuredClone(DEFAULT_IDEAS),
    sharedConfig: structuredClone(DEFAULT_SHARED_CONFIG),
    userPrefs: structuredClone(DEFAULT_USER_PREFS)
  };
}

function getFullSharedStatePayload() {
  return {
    ideas: store.ideas || [],
    sharedConfig: store.sharedConfig || structuredClone(DEFAULT_SHARED_CONFIG),
    userPrefs: store.userPrefs || structuredClone(DEFAULT_USER_PREFS)
  };
}

async function syncSharedStateToCloud() {
  return upsertSharedStateCloud(getFullSharedStatePayload(), activeUser);
}

let store = loadLocalStore();
let activeUser = localStorage.getItem("phoenix_active_user") || "simone"; // 'simone' | 'angela'
let selectedDayKey = getTodayDayKey();
let activeWorkoutFilter = "all";
let botTargetUser = "angela";
let scene3dController = { setMode: () => {}, pulse: () => {} };

function persistLocal() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn("[PHOENIX] Errore salvataggio localStorage:", e);
  }
}

// ============================================================================
// TOAST NOTIFICATIONS
// ============================================================================
function showToast(msg) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateX(18px)";
    el.style.transition = "all 0.25s ease";
    setTimeout(() => el.remove(), 260);
  }, 3200);
}

// ============================================================================
// PIN GATE DI COPPIA
// ============================================================================
function initPinGate() {
  const overlay = document.getElementById("pin-overlay");
  const pinInput = document.getElementById("pin-input");
  const pinError = document.getElementById("pin-error");
  const submitBtn = document.getElementById("pin-submit-btn");

  if (sessionStorage.getItem("phoenix_unlocked") === "1") {
    overlay.classList.add("hidden");
    return;
  }

  let chosenWho = activeUser;
  document.querySelectorAll(".who-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.who === chosenWho);
    btn.addEventListener("click", () => {
      chosenWho = btn.dataset.who;
      document.querySelectorAll(".who-btn").forEach((b) => b.classList.toggle("active", b.dataset.who === chosenWho));
    });
  });

  const attemptUnlock = () => {
    const val = pinInput.value.trim();
    if (val === getCouplePin()) {
      sessionStorage.setItem("phoenix_unlocked", "1");
      setActiveUser(chosenWho);
      overlay.classList.add("hidden");
      scene3dController.pulse();
      showToast(`🔥 Bentornat${chosenWho === "angela" ? "a" : "o"} ${store.profiles[chosenWho].display_name}!`);
    } else {
      pinError.textContent = "PIN errato. 💡 Indizio: l'anno in cui ci siamo conosciuti!";
      pinInput.value = "";
      pinInput.focus();
    }
  };

  pinInput.addEventListener("input", () => {
    pinError.textContent = "";
    if (pinInput.value.length === 4) attemptUnlock();
  });
  pinInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") attemptUnlock();
  });
  submitBtn.addEventListener("click", attemptUnlock);
}

// ============================================================================
// UTENTE ATTIVO & MODALITÀ (FENICE / SOPRAVVIVENZA)
// ============================================================================
function setActiveUser(uid) {
  activeUser = uid === "angela" ? "angela" : "simone";
  localStorage.setItem("phoenix_active_user", activeUser);

  document.querySelectorAll(".user-switch-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.user === activeUser);
  });

  applyUserPersonalization();
  syncModeButtonsUI();
  renderCheckinPanel();
  renderHeroPulse();
  renderWorkouts();
  renderManagerPanel();
}

function isManager() {
  return activeUser === "simone";
}

function applyUserPersonalization() {
  const prefs = store.userPrefs?.[activeUser] || DEFAULT_USER_PREFS[activeUser];
  const accent = prefs.accent || "ember";
  if (accent === "ember") document.body.removeAttribute("data-accent");
  else document.body.setAttribute("data-accent", accent);

  const mantraChip = document.getElementById("personal-mantra-chip");
  if (mantraChip) mantraChip.textContent = prefs.mantra || "🔥 Modalità Fenice";

  const titleEl = document.getElementById("personal-app-title");
  if (titleEl) titleEl.textContent = `🎨 La Versione App di ${store.profiles[activeUser].display_name}`;
  const badgeEl = document.getElementById("personal-app-user-badge");
  if (badgeEl) badgeEl.textContent = `Profilo attivo: ${store.profiles[activeUser].display_name}`;

  const mantraInput = document.getElementById("personal-mantra-input");
  if (mantraInput) mantraInput.value = prefs.mantra || "";

  document.querySelectorAll(".accent-swatch").forEach((sw) => {
    sw.classList.toggle("active", sw.dataset.accent === accent);
  });

  // Permessi Gestore per aggiungere allenamenti condivisi
  const coppiaOpt = document.getElementById("cw-owner-coppia");
  const ownerSelect = document.getElementById("cw-owner");
  if (coppiaOpt && ownerSelect) {
    coppiaOpt.disabled = !isManager();
    coppiaOpt.hidden = !isManager();
    if (!isManager() && ownerSelect.value === "coppia") {
      ownerSelect.value = "mine";
    }
  }
}

function renderManagerPanel() {
  const panel = document.getElementById("manager-panel");
  if (!panel) return;
  panel.style.display = isManager() ? "block" : "none";

  const shared = store.sharedConfig || DEFAULT_SHARED_CONFIG;
  const challengeText = document.getElementById("shared-challenge-text");
  if (challengeText) challengeText.textContent = shared.weeklyChallenge || DEFAULT_SHARED_CONFIG.weeklyChallenge;

  if (!isManager()) return;
  const dayObj = DAYS.find((d) => d.key === selectedDayKey) || DAYS[0];
  const dayNameEl = document.getElementById("mgr-day-name");
  if (dayNameEl) dayNameEl.textContent = dayObj.label;

  const customDay = shared.customMenus?.[selectedDayKey] || {};
  const baseDay = WEEKLY_MENU[selectedDayKey] || WEEKLY_MENU.lun;
  document.getElementById("mgr-challenge-input").value = shared.weeklyChallenge || "";
  document.getElementById("mgr-dinner-input").value = customDay.dinner || baseDay.dinner;
  document.getElementById("mgr-chef-note-input").value = customDay.chefNote || baseDay.chefNote;
}

function getCurrentMode() {
  return store.profiles[activeUser]?.mood_mode || "phoenix";
}

function syncModeButtonsUI() {
  const mode = getCurrentMode();
  document.querySelectorAll(".mode-switch-btn").forEach((b) => {
    const isActive = b.dataset.mode === mode;
    b.classList.toggle("active", isActive);
    b.classList.toggle("survival", isActive && mode === "survival");
  });
  scene3dController.setMode(mode);

  const badge = document.getElementById("routine-mode-badge");
  if (badge) {
    badge.textContent = mode === "survival" ? "🫂 Modalità Sopravvivenza" : "🔥 Modalità Fenice";
    badge.className = mode === "survival" ? "card-tag teal" : "card-tag";
  }
}

async function setMoodMode(mode) {
  store.profiles[activeUser].mood_mode = mode;
  persistLocal();
  syncModeButtonsUI();
  renderRoutineDay();
  scene3dController.pulse();
  showToast(
    mode === "survival"
      ? "🫂 Modalità Sopravvivenza attiva: zero sensi di colpa, solo Minimo Vitale."
      : "🔥 Modalità Fenice attiva: si spinge insieme!"
  );
  await upsertProfileCloud(store.profiles[activeUser]);
}

// ============================================================================
// HERO PULSE & STREAK DI COPPIA
// ============================================================================
function computeWeeklyStats() {
  const entries = Object.values(store.checkins || {});
  const activeDates = new Set();
  let points = 0;
  entries.forEach((c) => {
    const score =
      (c.movement_done ? 1 : 0) +
      (c.clean_food_done ? 1 : 0) +
      (c.sleep_screen_done ? 1 : 0) +
      (c.couple_moment_done ? 1 : 0);
    if (score > 0) activeDates.add(c.checkin_date);
    points += score;
  });
  const streak = Math.max(1, activeDates.size);
  // Target 70% su ~28 punti coppia nella settimana
  const tigellePct = Math.min(100, Math.round((points / 28) * 100));
  return { streak, tigellePct };
}

function renderHeroPulse() {
  const todayFormatted = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(new Date());
  document.getElementById("today-date-label").textContent =
    todayFormatted.charAt(0).toUpperCase() + todayFormatted.slice(1);

  const s = store.profiles.simone;
  const a = store.profiles.angela;
  const todayKey = getTodayDayKey();

  document.getElementById("hero-simone-energy").textContent = `⚡ ${s.energy_level || 8}/10`;
  document.getElementById("hero-simone-note").textContent = `«${s.status_note || "Pronto a risorgere!"}»`;
  document.getElementById("hero-simone-shift").textContent = s.weekly_shifts?.[todayKey] || "Sede S07";

  document.getElementById("hero-angela-energy").textContent = `⚡ ${a.energy_level || 7}/10`;
  document.getElementById("hero-angela-note").textContent = `«${a.status_note || "Compila il profilo Bot!"}»`;
  document.getElementById("hero-angela-shift").textContent = `Turno: ${a.weekly_shifts?.[todayKey] || "Mattina"}`;

  const { streak, tigellePct } = computeWeeklyStats();
  document.getElementById("couple-streak-count").textContent = String(streak);
  document.getElementById("tigelle-pct-label").textContent =
    tigellePct >= 70 ? `${tigellePct}% · SBLOCCATE! 🎉` : `${tigellePct}% (target 70%)`;
  document.getElementById("tigelle-progress-fill").style.width = `${Math.max(8, tigellePct)}%`;
}

// ============================================================================
// PILASTRO 1: ROUTINE SETTIMANALE & INCASTRO TURNI
// ============================================================================
function renderDaysStrip() {
  const strip = document.getElementById("days-strip");
  strip.innerHTML = "";
  const angShifts = store.profiles.angela.weekly_shifts || {};

  DAYS.forEach((d) => {
    const shiftId = angShifts[d.key] || "Mattina";
    const shiftMeta = ANGELA_SHIFT_OPTIONS.find((x) => x.id === shiftId) || ANGELA_SHIFT_OPTIONS[0];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `day-pill ${d.key === selectedDayKey ? "active" : ""}`;
    btn.innerHTML = `<strong>${d.short}</strong><span>${shiftMeta.emoji} ${shiftMeta.id}</span>`;
    btn.addEventListener("click", () => {
      selectedDayKey = d.key;
      renderDaysStrip();
      renderRoutineDay();
      renderDailyMenu();
      renderManagerPanel();
    });
    strip.appendChild(btn);
  });
}

function renderRoutineDay() {
  const dayObj = DAYS.find((d) => d.key === selectedDayKey) || DAYS[0];
  const simoSched = SIMONE_BASE_SCHEDULE[selectedDayKey];
  const angShiftId = store.profiles.angela.weekly_shifts?.[selectedDayKey] || "Mattina";
  const angShift = ANGELA_SHIFT_OPTIONS.find((x) => x.id === angShiftId) || ANGELA_SHIFT_OPTIONS[0];
  const survival = getCurrentMode() === "survival";

  document.getElementById("routine-day-title").textContent = dayObj.label;
  document.getElementById("routine-day-theme").textContent = dayObj.theme;

  document.getElementById("simone-day-work").textContent = `💼 ${simoSched.work}`;
  document.getElementById("simone-day-sport").textContent = survival
    ? "🫂 Sopravvivenza: 20' camminata + stretching serale"
    : simoSched.sport;

  document.getElementById("angela-day-shift-info").textContent = `${angShift.emoji} ${angShift.id} (${angShift.time})`;

  document.getElementById("sacred-slot-title").textContent = survival
    ? "🫂 Slot Protetto (Modalità Sopravvivenza)"
    : `✨ Slot Sacro di Coppia — ${dayObj.label}`;
  document.getElementById("sacred-slot-desc").textContent = survival
    ? "Zero pressioni: cena calda preparata da Simone, 15' mobilità schiena e luci spente presto."
    : angShift.coupleWindow;

  // Chip rapidi per cambiare il turno di Angela con 1 tap
  const chipsWrap = document.getElementById("angela-shift-chips");
  chipsWrap.innerHTML = "";
  ANGELA_SHIFT_OPTIONS.forEach((opt) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `shift-chip ${opt.id === angShiftId ? "active" : ""}`;
    chip.textContent = `${opt.emoji} ${opt.id}`;
    chip.addEventListener("click", async () => {
      store.profiles.angela.weekly_shifts = {
        ...(store.profiles.angela.weekly_shifts || {}),
        [selectedDayKey]: opt.id
      };
      persistLocal();
      renderDaysStrip();
      renderRoutineDay();
      renderHeroPulse();
      showToast(`🩺 Turno di Angela (${dayObj.short}) aggiornato: ${opt.id}`);
      await upsertProfileCloud(store.profiles.angela);
    });
    chipsWrap.appendChild(chip);
  });
}

// ============================================================================
// CHECK-IN SERALE DI COPPIA
// ============================================================================
function getOrCreateTodayCheckin(uid) {
  const today = getTodayIso();
  const id = `${today}_${uid}`;
  if (!store.checkins[id]) {
    store.checkins[id] = {
      id,
      checkin_date: today,
      user_id: uid,
      movement_done: false,
      clean_food_done: false,
      sleep_screen_done: false,
      couple_moment_done: false,
      water_liters: 1.5,
      mood_mode: store.profiles[uid]?.mood_mode || "phoenix",
      note: ""
    };
  }
  return store.checkins[id];
}

function renderCheckinPanel() {
  const me = getOrCreateTodayCheckin(activeUser);
  const otherUid = activeUser === "simone" ? "angela" : "simone";
  const other = getOrCreateTodayCheckin(otherUid);
  const otherEmoji = otherUid === "angela" ? "🩺" : "🥊";

  document.getElementById("checkin-active-user-pill").textContent =
    `Stai segnando: ${store.profiles[activeUser].display_name}`;

  const items = [
    { field: "movement_done", label: "🏃 Movimento / Allenamento fatto" },
    { field: "clean_food_done", label: "🥗 Pasti puliti (no junk)" },
    { field: "sleep_screen_done", label: "🛌 Sonno & Telefono fuori camera" },
    { field: "couple_moment_done", label: "❤️ Momento di coppia vero (no schermi)" }
  ];

  const listEl = document.getElementById("checkin-list");
  listEl.innerHTML = "";
  items.forEach((it) => {
    const done = Boolean(me[it.field]);
    const otherDone = Boolean(other[it.field]);
    const row = document.createElement("div");
    row.className = `check-row ${done ? "done" : ""}`;
    row.innerHTML = `
      <div class="check-left">
        <span class="check-box-ui">${done ? "✓" : ""}</span>
        <span>${it.label}</span>
      </div>
      <span class="partner-dot-status" title="Stato del partner">${otherEmoji} ${otherDone ? "✅" : "⏳"}</span>
    `;
    row.addEventListener("click", () => {
      me[it.field] = !me[it.field];
      persistLocal();
      renderCheckinPanel();
      renderHeroPulse();
      if (me[it.field]) scene3dController.pulse();
    });
    listEl.appendChild(row);
  });

  document.getElementById("water-liters-label").textContent = `${Number(me.water_liters || 0).toFixed(1)} L`;
  document.getElementById("checkin-note-input").value = me.note || "";
}

function initCheckinEvents() {
  document.getElementById("water-minus-btn").addEventListener("click", () => {
    const me = getOrCreateTodayCheckin(activeUser);
    me.water_liters = Math.max(0, Number(((me.water_liters || 0) - 0.5).toFixed(1)));
    persistLocal();
    renderCheckinPanel();
  });
  document.getElementById("water-plus-btn").addEventListener("click", () => {
    const me = getOrCreateTodayCheckin(activeUser);
    me.water_liters = Math.min(5, Number(((me.water_liters || 0) + 0.5).toFixed(1)));
    persistLocal();
    renderCheckinPanel();
  });
  document.getElementById("save-checkin-btn").addEventListener("click", async () => {
    const me = getOrCreateTodayCheckin(activeUser);
    me.note = document.getElementById("checkin-note-input").value.trim();
    me.mood_mode = getCurrentMode();
    persistLocal();
    renderHeroPulse();
    scene3dController.pulse();
    const synced = await upsertCheckinCloud(me);
    showToast(synced ? "🔥 Check-in salvato e sincronizzato su Supabase!" : "🔥 Check-in salvato in locale!");
  });
}

// ============================================================================
// PILASTRO 2: ALLENAMENTI 3D FLIP-CARD + TIMER HIIT
// ============================================================================
function getAllWorkouts() {
  const sharedExtra = store.sharedConfig?.sharedWorkouts || [];
  const simoneExtra = store.userPrefs?.simone?.customWorkouts || [];
  const angelaExtra = store.userPrefs?.angela?.customWorkouts || [];
  return [...sharedExtra, ...simoneExtra, ...angelaExtra, ...WORKOUTS];
}

function renderWorkouts() {
  const grid = document.getElementById("workouts-grid");
  grid.innerHTML = "";
  const list = getAllWorkouts().filter((w) => activeWorkoutFilter === "all" || w.owner === activeWorkoutFilter);

  list.forEach((w) => {
    const wrap = document.createElement("div");
    wrap.className = "flip-wrapper";
    const tagClass = w.owner === "angela" ? "teal" : w.owner === "coppia" ? "gold" : "";

    wrap.innerHTML = `
      <div class="flip-card" data-workout-id="${w.id}">
        <div class="flip-face front tilt-card">
          <div>
            <span class="card-emoji">${w.emoji}</span>
            <span class="card-tag ${tagClass}">${w.tag}</span>
            <h3 class="card-title">${w.title}</h3>
            <div class="card-meta-row">
              <span class="card-meta-pill">⏱️ ${w.duration}</span>
              <span class="card-meta-pill">⚡ ${w.intensity}</span>
              <span class="card-meta-pill">🔥 ${w.kcal}</span>
            </div>
            <p style="font-size:0.86rem;color:var(--text-soft);margin:0;">${w.summary}</p>
          </div>
          <div class="card-footer-actions">
            <button type="button" class="btn btn-glass btn-sm flip-trigger">🔄 Dettagli 3D</button>
            <button type="button" class="btn btn-primary btn-sm load-timer-btn">⏱️ Carica Timer</button>
          </div>
        </div>

        <div class="flip-face back">
          <div>
            <span class="card-tag ${tagClass}">SEQUENZA ESERCIZI</span>
            <h4 style="margin:0 0 8px;font-family:var(--font-display);">${w.emoji} ${w.title}</h4>
            <ul class="card-list">
              ${w.exercises.map((ex) => `<li>${ex}</li>`).join("")}
            </ul>
          </div>
          <div class="card-footer-actions">
            <button type="button" class="btn btn-glass btn-sm flip-trigger">← Torna</button>
            <button type="button" class="btn btn-primary btn-sm load-timer-btn">▶️ Vai al Timer</button>
          </div>
        </div>
      </div>
    `;

    const flipCard = wrap.querySelector(".flip-card");
    wrap.querySelectorAll(".flip-trigger").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        flipCard.classList.toggle("flipped");
      });
    });

    wrap.querySelectorAll(".load-timer-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        loadTimerPreset(w.timerPreset);
        document.querySelector(".timer-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    grid.appendChild(wrap);
  });

  bindTiltCards();
}

// Timer HIIT interattivo con segnale Web Audio leggero
const timerState = {
  label: "Circuito Fenice 40/20",
  workSec: 40,
  restSec: 20,
  rounds: 4,
  currentRound: 1,
  phase: "work", // 'work' | 'rest' | 'done'
  remaining: 40,
  running: false,
  intervalId: null
};

function beep(freq = 660, duration = 0.14) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // audio opzionale
  }
}

function updateTimerUI() {
  const mins = String(Math.floor(timerState.remaining / 60)).padStart(2, "0");
  const secs = String(timerState.remaining % 60).padStart(2, "0");
  document.getElementById("timer-digits").textContent = `${mins}:${secs}`;
  document.getElementById("timer-title").textContent = timerState.label;

  const phaseLabel =
    timerState.phase === "done"
      ? "FATTO! 🔥"
      : !timerState.running
        ? "PRONTI"
        : timerState.phase === "work"
          ? "SPINGI 🔥"
          : "RECUPERO 💨";
  document.getElementById("timer-phase").textContent = phaseLabel;

  document.getElementById("timer-meta").textContent =
    `Round ${timerState.currentRound} / ${timerState.rounds} · ${timerState.workSec}s lavoro / ${timerState.restSec}s recupero`;

  const totalPhase = timerState.phase === "rest" ? timerState.restSec : timerState.workSec;
  const ratio = Math.max(0, Math.min(1, timerState.remaining / Math.max(1, totalPhase)));
  const circumference = 326.72;
  const fg = document.getElementById("timer-ring-fg");
  fg.style.strokeDashoffset = String(circumference * (1 - ratio));
  fg.style.stroke = timerState.phase === "rest" ? "#10b981" : "#ff6b35";

  document.getElementById("timer-start-btn").textContent = timerState.running ? "⏸️ Pausa" : "▶️ Avvia";
}

function loadTimerPreset(preset) {
  stopTimer();
  timerState.label = preset.label;
  timerState.workSec = preset.workSec;
  timerState.restSec = preset.restSec;
  timerState.rounds = preset.rounds;
  timerState.currentRound = 1;
  timerState.phase = "work";
  timerState.remaining = preset.workSec;
  updateTimerUI();
  showToast(`⏱️ Caricato: ${preset.label}`);
}

function stopTimer() {
  timerState.running = false;
  if (timerState.intervalId) {
    clearInterval(timerState.intervalId);
    timerState.intervalId = null;
  }
}

function initTimerControls() {
  updateTimerUI();

  document.getElementById("timer-start-btn").addEventListener("click", () => {
    if (timerState.running) {
      stopTimer();
      updateTimerUI();
      return;
    }
    if (timerState.phase === "done") {
      timerState.currentRound = 1;
      timerState.phase = "work";
      timerState.remaining = timerState.workSec;
    }
    timerState.running = true;
    beep(740, 0.12);
    updateTimerUI();

    timerState.intervalId = setInterval(() => {
      timerState.remaining -= 1;
      if (timerState.remaining <= 0) {
        if (timerState.phase === "work") {
          if (timerState.currentRound >= timerState.rounds) {
            timerState.phase = "done";
            timerState.remaining = 0;
            stopTimer();
            beep(980, 0.35);
            scene3dController.pulse();
            showToast("🔥 Circuito completato! Grandissimi!");
          } else {
            timerState.phase = "rest";
            timerState.remaining = timerState.restSec;
            beep(520, 0.18);
          }
        } else {
          timerState.currentRound += 1;
          timerState.phase = "work";
          timerState.remaining = timerState.workSec;
          beep(820, 0.16);
        }
      }
      updateTimerUI();
    }, 1000);
  });

  document.getElementById("timer-reset-btn").addEventListener("click", () => {
    stopTimer();
    timerState.currentRound = 1;
    timerState.phase = "work";
    timerState.remaining = timerState.workSec;
    updateTimerUI();
  });

  document.getElementById("timer-done-btn").addEventListener("click", async () => {
    const me = getOrCreateTodayCheckin(activeUser);
    me.movement_done = true;
    persistLocal();
    renderCheckinPanel();
    renderHeroPulse();
    scene3dController.pulse();
    await upsertCheckinCloud(me);
    showToast(`✅ Allenamento segnato nel Check-in di ${store.profiles[activeUser].display_name}!`);
  });
}

// ============================================================================
// PILASTRO 3: MENU, RICETTE 3D FLIP-CARD & SPESA CONDIVISA
// ============================================================================
function renderDailyMenu() {
  const dayObj = DAYS.find((d) => d.key === selectedDayKey) || DAYS[0];
  const base = WEEKLY_MENU[selectedDayKey] || WEEKLY_MENU.lun;
  const override = store.sharedConfig?.customMenus?.[selectedDayKey] || {};
  const m = { ...base, ...override };

  document.getElementById("menu-day-badge").textContent = `Menu di ${dayObj.label}`;
  document.getElementById("menu-chef-note").textContent = `👨‍🍳 Nota Chef Simone: ${m.chefNote}`;

  const grid = document.getElementById("daily-meal-grid");
  grid.innerHTML = `
    <div class="meal-slot tilt-card"><h5>🌅 Colazione</h5><p>${m.breakfast}</p></div>
    <div class="meal-slot tilt-card"><h5>🥗 Pranzo (Meal Prep)</h5><p>${m.lunch}</p></div>
    <div class="meal-slot tilt-card"><h5>⚡ Spuntino</h5><p>${m.snack}</p></div>
    <div class="meal-slot tilt-card"><h5>🍽️ Cena Sacra (20:30)</h5><p>${m.dinner}</p></div>
  `;
  bindTiltCards();
}

function renderRecipes() {
  const grid = document.getElementById("recipes-grid");
  grid.innerHTML = "";
  RECIPES.forEach((r) => {
    const wrap = document.createElement("div");
    wrap.className = "flip-wrapper";
    wrap.innerHTML = `
      <div class="flip-card">
        <div class="flip-face front tilt-card ${r.isCheat ? "cheat-card" : ""}">
          <div>
            <span class="card-emoji">${r.emoji}</span>
            <span class="card-tag ${r.isCheat ? "gold" : "teal"}">${r.tag}</span>
            <h3 class="card-title">${r.title}</h3>
            <p style="font-size:0.8rem;color:var(--gold);font-weight:700;margin:0 0 10px;">${r.calories}</p>
            <div class="portion-box"><strong>🥊 Simone:</strong> ${r.portions.simone}</div>
            <div class="portion-box"><strong>🩺 Angela:</strong> ${r.portions.angela}</div>
          </div>
          <div class="card-footer-actions">
            <span style="font-size:0.75rem;color:var(--text-muted);">1 piatto · 2 dosi</span>
            <button type="button" class="btn btn-glass btn-sm flip-trigger">🔄 Preparazione</button>
          </div>
        </div>

        <div class="flip-face back ${r.isCheat ? "cheat-card" : ""}">
          <div>
            <span class="card-tag ${r.isCheat ? "gold" : "teal"}">STEP RAPIDI</span>
            <h4 style="margin:0 0 8px;font-family:var(--font-display);">${r.emoji} ${r.title}</h4>
            <ol class="card-list">
              ${r.steps.map((s) => `<li>${s}</li>`).join("")}
            </ol>
          </div>
          <div class="card-footer-actions">
            <button type="button" class="btn btn-glass btn-sm flip-trigger">← Vedi Dosi</button>
          </div>
        </div>
      </div>
    `;

    const card = wrap.querySelector(".flip-card");
    wrap.querySelectorAll(".flip-trigger").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        card.classList.toggle("flipped");
      });
    });
    grid.appendChild(wrap);
  });
  bindTiltCards();
}

function renderGrocery() {
  const cols = document.getElementById("grocery-columns");
  cols.innerHTML = "";
  const categories = ["Ortofrutta", "Proteine", "Frigo", "Dispensa"];

  const checkedCount = store.grocery.filter((g) => g.checked).length;
  document.getElementById("grocery-counter").textContent =
    `${checkedCount} / ${store.grocery.length} nel carrello`;

  categories.forEach((cat) => {
    const items = store.grocery.filter((g) => g.category === cat);
    const box = document.createElement("div");
    box.className = "grocery-cat";
    box.innerHTML = `<h4>${cat} (${items.filter((i) => !i.checked).length} da prendere)</h4>`;

    if (!items.length) {
      const empty = document.createElement("div");
      empty.style.cssText = "font-size:0.82rem;color:var(--text-muted);padding:6px 0;";
      empty.textContent = "Nessun articolo in questa categoria.";
      box.appendChild(empty);
    }

    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = `grocery-item ${item.checked ? "checked" : ""}`;
      const whoBadge = item.added_by === "simone" ? "🥊" : item.added_by === "angela" ? "🩺" : "🔥";
      row.innerHTML = `
        <div class="g-left">
          <span class="check-box-ui" style="width:20px;height:20px;font-size:0.75rem;">${item.checked ? "✓" : ""}</span>
          <span class="g-name">${item.name}${item.qty ? ` <small style="color:var(--text-muted);">(${item.qty})</small>` : ""}</span>
        </div>
        <div style="display:flex;align-items:center;gap:4px;">
          <span style="font-size:0.78rem;" title="Aggiunto da ${item.added_by}">${whoBadge}</span>
          <button type="button" class="g-del" title="Rimuovi">✕</button>
        </div>
      `;

      row.querySelector(".g-left").addEventListener("click", async () => {
        item.checked = !item.checked;
        persistLocal();
        renderGrocery();
        await upsertGroceryItemCloud(item);
      });

      row.querySelector(".g-del").addEventListener("click", async (e) => {
        e.stopPropagation();
        store.grocery = store.grocery.filter((g) => g.id !== item.id);
        persistLocal();
        renderGrocery();
        await deleteGroceryItemCloud(item.id);
      });

      box.appendChild(row);
    });

    cols.appendChild(box);
  });
}

function initGroceryEvents() {
  document.getElementById("grocery-add-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("grocery-name-input");
    const qtyInput = document.getElementById("grocery-qty-input");
    const catInput = document.getElementById("grocery-cat-input");
    const name = nameInput.value.trim();
    if (!name) return;

    const newItem = {
      id: `g-${Date.now()}`,
      category: catInput.value,
      name,
      qty: qtyInput.value.trim(),
      checked: false,
      added_by: activeUser
    };
    store.grocery.unshift(newItem);
    persistLocal();
    renderGrocery();
    nameInput.value = "";
    qtyInput.value = "";
    await upsertGroceryItemCloud(newItem);
    showToast(`🛒 Aggiunto "${name}" alla lista condivisa!`);
  });

  document.getElementById("grocery-reset-btn").addEventListener("click", async () => {
    store.grocery.forEach((g) => (g.checked = false));
    persistLocal();
    renderGrocery();
    await upsertManyGroceryCloud(store.grocery);
    showToast("🛒 Lista della spesa pronta per la nuova settimana!");
  });
}

// ============================================================================
// SEZIONE 4: PROFILO PERSONALE STILE BOT TELEGRAM + SCHEDA DIRETTA
// ============================================================================
const BOT_STEPS = [
  {
    key: "mood_mode",
    ask: (p) => `Ciao ${p.display_name} ${p.avatar_emoji}! Come ti senti oggi per la nostra rinascita?`,
    quick: [
      { label: "🔥 Modalità Fenice (Caric@!)", value: "phoenix" },
      { label: "🫂 Sopravvivenza (Turno pesante)", value: "survival" }
    ],
    apply: (p, val) => {
      p.mood_mode = val.toLowerCase().includes("soprav") || val === "survival" ? "survival" : "phoenix";
    }
  },
  {
    key: "energy_level",
    ask: () => "Livello di energia reale oggi da 1 a 10?",
    quick: [
      { label: "⚡ 9/10 Top", value: "9" },
      { label: "😊 7/10 Buona", value: "7" },
      { label: "🔋 5/10 Media", value: "5" },
      { label: "🪫 3/10 Distrutt@", value: "3" }
    ],
    apply: (p, val) => {
      const n = parseInt(String(val).replace(/\D/g, ""), 10);
      p.energy_level = Math.min(10, Math.max(1, isNaN(n) ? 7 : n));
    }
  },
  {
    key: "goal_text",
    ask: () => "Qual è il tuo obiettivo principale per le prossime 8 settimane? (Zero fuffa, scrivi quello che vuoi davvero!)",
    quick: [
      { label: "✨ Più tono & leggerezza", value: "Ritrovare tono, leggerezza ed energia costante incastrando lavoro e riposo." },
      { label: "💪 Definizione & forza", value: "Scendere di massa grassa mantenendo muscolo e forza costante." },
      { label: "🌿 Benessere & zero stress", value: "Rimettermi in moto con costanza, dormire bene e mangiare pulito insieme." }
    ],
    apply: (p, val) => {
      p.goal_text = val;
    }
  },
  {
    key: "favorite_sports",
    ask: () => "Quali allenamenti ti piacerebbe fare questa settimana? (Scrivi o scegli un mix rapido)",
    quick: [
      { label: "⛰️ Collina + Circuito Coppia + Pilates", value: "Camminata Collina, Circuito Coppia Home, Pilates & Mobilità" },
      { label: "🥊 Boxe + Palestra + Corsa", value: "Boxe, Palestra, Corsa, Camminata Collina" },
      { label: "🫂 Dolce: Camminate + Stretching", value: "Camminata Collina, Stretching Post-Turno" }
    ],
    apply: (p, val) => {
      p.favorite_sports = val.split(",").map((s) => s.trim()).filter(Boolean);
    }
  },
  {
    key: "diet_likes",
    ask: () => "Lato cucina 👨‍🍳: quali cibi sani ami di più (così Chef Simone li mette nel menu)?",
    quick: [
      { label: "🐟 Pesce, verdure, avocado & riso", value: "Pesce fresco, verdure di stagione, avocado, riso venere, yogurt greco" },
      { label: "🍗 Pollo, uova, pasta integrale", value: "Petto di pollo, uova, pasta integrale, patate al forno, frutta fresca" },
      { label: "🥗 Bowl fresche, legumi & formaggi light", value: "Bowl mediterranee, ceci, feta leggera, ricotta, frutta secca" }
    ],
    apply: (p, val) => {
      p.diet_likes = val;
    }
  },
  {
    key: "favorite_cheat_meal",
    ask: () => "Domanda sacra 👑: qual è il tuo sgarro del cuore del sabato sera?",
    quick: [
      { label: "🫓 Tigelle fatte in casa!", value: "Tigelle artigianali fatte in casa insieme" },
      { label: "🍝 La Gambero Pork!", value: "La Gambero Pork di Simone" },
      { label: "🍕 Pizza / Sushi di coppia", value: "Pizza o Sushi del sabato sera insieme" }
    ],
    apply: (p, val) => {
      p.favorite_cheat_meal = val;
    }
  },
  {
    key: "status_note",
    ask: (p) => `Ultimo step! Lascia un messaggio live per ${p.user_id === "angela" ? "Simone 🥊" : "Angela 🩺"} (apparirà subito nella Home 3D):`,
    quick: [
      { label: "🔥 Caric@! Stasera spacchiamo!", value: "Carico/a! Risorgiamo dalle ceneri insieme 🔥" },
      { label: "🫂 Oggi turno tosto, coccole e cena calda", value: "Oggi giornata intensa, stasera modalità coccole e cena calda 🫂" },
      { label: "⛰️ Prenoto camminata in collina nel weekend!", value: "Questo weekend si va in collina o montagna insieme! ⛰️" }
    ],
    apply: (p, val) => {
      p.status_note = val;
    }
  }
];

let botStepIndex = 0;

function appendBotBubble(text, who = "bot") {
  const box = document.getElementById("bot-messages");
  const div = document.createElement("div");
  div.className = `chat-bubble ${who}`;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function renderBotStep() {
  const profile = store.profiles[botTargetUser];
  const quickBox = document.getElementById("bot-quick-replies");
  quickBox.innerHTML = "";

  if (botStepIndex >= BOT_STEPS.length) {
    appendBotBubble(
      `Perfetto ${profile.display_name}! 🎉 Ho salvato tutte le tue info e le ho sincronizzate con la vetrina di coppia (e pronte per il Vault Virgo). Puoi rifinire ogni dettaglio anche nella scheda qui a destra!`,
      "bot"
    );
    const restartChip = document.createElement("button");
    restartChip.type = "button";
    restartChip.className = "quick-chip";
    restartChip.textContent = "🔄 Aggiorna di nuovo";
    restartChip.addEventListener("click", () => startBotSession(botTargetUser));
    quickBox.appendChild(restartChip);
    return;
  }

  const step = BOT_STEPS[botStepIndex];
  appendBotBubble(step.ask(profile), "bot");

  (step.quick || []).forEach((q) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quick-chip";
    btn.textContent = q.label;
    btn.addEventListener("click", () => handleBotAnswer(q.value, q.label));
    quickBox.appendChild(btn);
  });
}

async function handleBotAnswer(rawValue, displayLabel) {
  const val = String(rawValue || "").trim();
  if (!val || botStepIndex >= BOT_STEPS.length) return;

  appendBotBubble(displayLabel || val, "user");

  const profile = store.profiles[botTargetUser];
  BOT_STEPS[botStepIndex].apply(profile, val);
  persistLocal();
  populateDirectProfileForm();
  renderHeroPulse();
  renderRoutineDay();
  syncModeButtonsUI();

  botStepIndex += 1;

  if (botStepIndex >= BOT_STEPS.length) {
    scene3dController.pulse();
    const synced = await upsertProfileCloud(profile);
    showToast(
      synced
        ? `🤖 Profilo di ${profile.display_name} salvato e sincronizzato su Supabase!`
        : `🤖 Profilo di ${profile.display_name} salvato in locale!`
    );
  }
  setTimeout(renderBotStep, 220);
}

function startBotSession(uid) {
  botTargetUser = uid;
  botStepIndex = 0;

  document.querySelectorAll(".bot-target-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.target === uid);
  });

  const p = store.profiles[uid];
  document.getElementById("bot-subtitle").textContent = `Online · Stai compilando per ${p.display_name}`;
  document.getElementById("profile-form-title").textContent = `${p.avatar_emoji} Scheda Live di ${p.display_name}`;

  const msgBox = document.getElementById("bot-messages");
  msgBox.innerHTML = "";
  populateDirectProfileForm();
  renderBotStep();
}

function populateDirectProfileForm() {
  const p = store.profiles[botTargetUser];
  document.getElementById("pf-goal").value = p.goal_text || "";
  document.getElementById("pf-weight").value = p.current_weight ?? "";
  document.getElementById("pf-target").value = p.target_weight ?? "";
  document.getElementById("pf-energy").value = p.energy_level || 7;
  document.getElementById("pf-energy-val").textContent = String(p.energy_level || 7);
  document.getElementById("pf-workouts").value = p.weekly_workout_target || 3;
  document.getElementById("pf-likes").value = p.diet_likes || "";
  document.getElementById("pf-dislikes").value = p.diet_dislikes || "";
  document.getElementById("pf-cheat").value = p.favorite_cheat_meal || "";
  document.getElementById("pf-note").value = p.status_note || "";

  const chipsWrap = document.getElementById("pf-sports-chips");
  chipsWrap.innerHTML = "";
  const selected = new Set(p.favorite_sports || []);
  SPORTS_CATALOG.forEach((sp) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `quick-chip ${selected.has(sp) ? "selected" : ""}`;
    chip.textContent = sp;
    chip.addEventListener("click", () => {
      if (selected.has(sp)) selected.delete(sp);
      else selected.add(sp);
      p.favorite_sports = Array.from(selected);
      chip.classList.toggle("selected");
    });
    chipsWrap.appendChild(chip);
  });
}

function initBotAndProfileEvents() {
  document.querySelectorAll(".bot-target-btn").forEach((btn) => {
    btn.addEventListener("click", () => startBotSession(btn.dataset.target));
  });

  document.getElementById("bot-restart-btn").addEventListener("click", () => startBotSession(botTargetUser));

  document.getElementById("bot-chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("bot-chat-input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    handleBotAnswer(text, text);
  });

  document.getElementById("pf-energy").addEventListener("input", (e) => {
    document.getElementById("pf-energy-val").textContent = e.target.value;
  });

  document.getElementById("profile-direct-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = store.profiles[botTargetUser];
    p.goal_text = document.getElementById("pf-goal").value.trim();
    const cw = document.getElementById("pf-weight").value;
    const tw = document.getElementById("pf-target").value;
    p.current_weight = cw === "" ? null : Number(cw);
    p.target_weight = tw === "" ? null : Number(tw);
    p.energy_level = Number(document.getElementById("pf-energy").value) || 7;
    p.weekly_workout_target = Number(document.getElementById("pf-workouts").value) || 3;
    p.diet_likes = document.getElementById("pf-likes").value.trim();
    p.diet_dislikes = document.getElementById("pf-dislikes").value.trim();
    p.favorite_cheat_meal = document.getElementById("pf-cheat").value.trim();
    p.status_note = document.getElementById("pf-note").value.trim();

    persistLocal();
    renderHeroPulse();
    scene3dController.pulse();
    const synced = await upsertProfileCloud(p);
    showToast(synced ? `💾 Scheda di ${p.display_name} sincronizzata su Supabase!` : `💾 Scheda di ${p.display_name} salvata in locale!`);
  });
}

// ============================================================================
// SEZIONE 5: BACHECA IDEE & MODIFICHE PER VIRGO AI (REAL-TIME)
// ============================================================================
function renderIdeas() {
  const list = document.getElementById("ideas-list");
  if (!list) return;
  list.innerHTML = "";

  const ideas = store.ideas || [];
  const openCount = ideas.filter((i) => i.status !== "done").length;
  const badge = document.getElementById("ideas-open-badge");
  if (badge) badge.textContent = `${openCount} apert${openCount === 1 ? "a" : "e"}`;

  if (!ideas.length) {
    list.innerHTML = `<div style="font-size:0.86rem;color:var(--text-muted);padding:10px 4px;">Nessuna idea ancora. Scrivi qui sopra cosa vuoi aggiungere o cambiare!</div>`;
    return;
  }

  ideas.forEach((idea) => {
    const isDone = idea.status === "done";
    const who = idea.author === "simone" ? "🥊 Simone" : idea.author === "angela" ? "🩺 Angela" : "🔥 Coppia";
    const row = document.createElement("div");
    row.className = `check-row ${isDone ? "done" : ""}`;
    row.style.alignItems = "flex-start";
    row.innerHTML = `
      <div class="check-left" style="align-items:flex-start;flex:1;">
        <span class="check-box-ui" style="margin-top:2px;flex-shrink:0;" title="Segna fatta / riapri">${isDone ? "✓" : "💡"}</span>
        <div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px;">
            <span class="card-tag ${isDone ? "teal" : ""}" style="margin:0;">${idea.category}</span>
            <span style="font-size:0.74rem;color:var(--text-muted);">${who} · ${idea.created_at || ""}</span>
            <span style="font-size:0.72rem;font-weight:800;color:${isDone ? "var(--teal)" : "var(--gold)"};">${isDone ? "✅ Implementata" : "🆕 Da fare"}</span>
          </div>
          <div style="font-size:0.9rem;font-weight:600;${isDone ? "text-decoration:line-through;opacity:0.7;" : ""}">${idea.text}</div>
        </div>
      </div>
      <button type="button" class="g-del" title="Elimina idea">✕</button>
    `;

    row.querySelector(".check-left").addEventListener("click", async () => {
      idea.status = isDone ? "open" : "done";
      persistLocal();
      renderIdeas();
      await syncSharedStateToCloud();
    });

    row.querySelector(".g-del").addEventListener("click", async (e) => {
      e.stopPropagation();
      store.ideas = store.ideas.filter((x) => x.id !== idea.id);
      persistLocal();
      renderIdeas();
      await syncSharedStateToCloud();
    });

    list.appendChild(row);
  });
}

function initIdeasEvents() {
  const form = document.getElementById("idea-add-form");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cat = document.getElementById("idea-cat-input").value;
    const input = document.getElementById("idea-text-input");
    const text = input.value.trim();
    if (!text) return;

    const newIdea = {
      id: `idea-${Date.now()}`,
      category: cat,
      text,
      author: activeUser,
      status: "open",
      created_at: getTodayIso()
    };
    store.ideas = [newIdea, ...(store.ideas || [])];
    persistLocal();
    renderIdeas();
    input.value = "";
    scene3dController.pulse();

    const synced = await syncSharedStateToCloud();
    showToast(synced ? "💡 Idea salvata in tempo reale su Supabase (pronta per Virgo)!" : "💡 Idea salvata in locale!");
  });
}

function initPersonalizationAndManagerEvents() {
  // Scelta Tema Colore Personale (solo per activeUser!)
  document.querySelectorAll(".accent-swatch").forEach((sw) => {
    sw.addEventListener("click", async () => {
      const accent = sw.dataset.accent;
      store.userPrefs[activeUser] = { ...(store.userPrefs[activeUser] || {}), accent };
      persistLocal();
      applyUserPersonalization();
      scene3dController.pulse();
      await syncSharedStateToCloud();
      showToast(`🎨 Stile personale di ${store.profiles[activeUser].display_name} salvato!`);
    });
  });

  // Motto personale nella Home
  document.getElementById("personal-mantra-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = document.getElementById("personal-mantra-input").value.trim();
    store.userPrefs[activeUser] = { ...(store.userPrefs[activeUser] || {}), mantra: val || "🔥 Modalità Fenice" };
    persistLocal();
    applyUserPersonalization();
    await syncSharedStateToCloud();
    showToast(`✨ Motto personale di ${store.profiles[activeUser].display_name} salvato!`);
  });

  // Aggiunta Allenamento Personalizzato (personale o condiviso se Simone Gestore)
  document.getElementById("custom-workout-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("cw-title").value.trim();
    const duration = document.getElementById("cw-duration").value.trim() || "30 min";
    const exRaw = document.getElementById("cw-exercises").value.trim();
    const scope = document.getElementById("cw-owner").value;
    if (!title || !exRaw) return;

    const owner = scope === "coppia" && isManager() ? "coppia" : activeUser;
    const newWorkout = {
      id: `cw-${Date.now()}`,
      owner,
      tag: owner === "coppia" ? "👑 GESTORE · INSIEME" : `${store.profiles[activeUser].display_name.toUpperCase()} · PERSONALE`,
      title,
      duration,
      intensity: "Su misura",
      kcal: "Custom",
      emoji: owner === "coppia" ? "🔥" : store.profiles[activeUser].avatar_emoji,
      summary: owner === "coppia" ? "Allenamento condiviso aggiunto da Simone Gestore." : `Allenamento personalizzato nella versione di ${store.profiles[activeUser].display_name}.`,
      exercises: exRaw.split(",").map((s) => s.trim()).filter(Boolean),
      timerPreset: { workSec: 40, restSec: 20, rounds: 4, label: title }
    };

    if (owner === "coppia") {
      store.sharedConfig.sharedWorkouts = [newWorkout, ...(store.sharedConfig.sharedWorkouts || [])];
    } else {
      store.userPrefs[activeUser].customWorkouts = [newWorkout, ...(store.userPrefs[activeUser].customWorkouts || [])];
    }

    persistLocal();
    renderWorkouts();
    document.getElementById("cw-title").value = "";
    document.getElementById("cw-exercises").value = "";
    scene3dController.pulse();
    await syncSharedStateToCloud();
    showToast(owner === "coppia" ? "👑 Allenamento condiviso pubblicato per entrambi!" : `✅ Allenamento aggiunto alla versione di ${store.profiles[activeUser].display_name}!`);
  });

  // Pannello Regia Gestore (Solo Simone -> aggiorna live per entrambi!)
  document.getElementById("manager-shared-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isManager()) return;
    const challenge = document.getElementById("mgr-challenge-input").value.trim();
    const dinner = document.getElementById("mgr-dinner-input").value.trim();
    const chefNote = document.getElementById("mgr-chef-note-input").value.trim();

    if (challenge) store.sharedConfig.weeklyChallenge = challenge;
    store.sharedConfig.customMenus = {
      ...(store.sharedConfig.customMenus || {}),
      [selectedDayKey]: {
        ...(store.sharedConfig.customMenus?.[selectedDayKey] || {}),
        ...(dinner ? { dinner } : {}),
        ...(chefNote ? { chefNote } : {})
      }
    };

    persistLocal();
    renderManagerPanel();
    renderDailyMenu();
    scene3dController.pulse();
    const synced = await syncSharedStateToCloud();
    showToast(synced ? "👑 Aggiornamento Gestore pubblicato in tempo reale per entrambi!" : "👑 Salvato in locale!");
  });
}

// ============================================================================
// SUPABASE CLOUD SYNC & MODALE IMPOSTAZIONI
// ============================================================================
function updateSyncBadgeUI() {
  const { status, error } = getSyncStatus();
  const pill = document.getElementById("sync-status-btn");
  const label = document.getElementById("sync-status-label");
  const modalStatus = document.getElementById("sync-modal-status");

  pill.classList.remove("live", "error");
  if (status === "connected") {
    pill.classList.add("live");
    label.textContent = "Supabase Live";
    modalStatus.textContent = "✅ Connesso a Supabase Realtime! Ogni modifica si sincronizza tra i vostri telefoni.";
  } else if (status === "error") {
    pill.classList.add("error");
    label.textContent = "Errore Sync";
    modalStatus.textContent = `⚠️ Errore connessione Supabase: ${error}`;
  } else {
    label.textContent = "Locale";
    modalStatus.textContent = "🟡 Modalità Locale attiva. Inserisci Project URL e Anon Key di Supabase per attivare la sincronizzazione live di coppia.";
  }
}

async function pullCloudIntoStore(silent = false) {
  try {
    const cloud = await fetchAllFromSupabase();
    if (!cloud) return;

    if (cloud.profiles?.length) {
      cloud.profiles.forEach((p) => {
        if (p.user_id === "simone" || p.user_id === "angela") {
          store.profiles[p.user_id] = { ...store.profiles[p.user_id], ...p };
        }
      });
    }
    if (cloud.grocery?.length) {
      store.grocery = cloud.grocery;
    }
    if (cloud.checkins?.length) {
      cloud.checkins.forEach((c) => {
        store.checkins[c.id] = c;
      });
    }
    if (Array.isArray(cloud.state?.ideas)) {
      store.ideas = cloud.state.ideas;
    }
    if (cloud.state?.sharedConfig) {
      store.sharedConfig = { ...DEFAULT_SHARED_CONFIG, ...cloud.state.sharedConfig };
    }
    if (cloud.state?.userPrefs) {
      store.userPrefs = {
        simone: { ...DEFAULT_USER_PREFS.simone, ...(cloud.state.userPrefs.simone || {}) },
        angela: { ...DEFAULT_USER_PREFS.angela, ...(cloud.state.userPrefs.angela || {}) }
      };
    }
    persistLocal();
    renderAllViews();
    if (!silent) showToast("☁️ Dati aggiornati da Supabase!");
  } catch (err) {
    console.error("[PHOENIX] Errore pullCloudIntoStore:", err);
  }
}

async function connectSupabase() {
  await initSupabaseSync(async (table, payload) => {
    await pullCloudIntoStore(true);
    const labelMap = {
      profiles: "👤 Profilo o turni aggiornati dal partner!",
      checkins: "🔥 Nuovo Check-in live registrato!",
      grocery: "🛒 Lista della spesa aggiornata in tempo reale!",
      state: "💡 Bacheca Idee aggiornata in tempo reale!"
    };
    showToast(labelMap[table] || "☁️ Aggiornamento live ricevuto!");
    scene3dController.pulse();
  });
  updateSyncBadgeUI();
  if (getSyncStatus().connected) {
    await pullCloudIntoStore(true);
  }
}

function initSyncModal() {
  const modal = document.getElementById("sync-modal");
  const openModal = () => {
    const cfg = getRuntimeSupabaseConfig();
    document.getElementById("sb-url-input").value = cfg.url;
    document.getElementById("sb-key-input").value = cfg.anonKey;
    document.getElementById("couple-pin-input").value = getCouplePin();
    updateSyncBadgeUI();
    modal.classList.add("open");
  };

  document.getElementById("sync-status-btn").addEventListener("click", openModal);
  document.getElementById("sync-modal-close").addEventListener("click", () => modal.classList.remove("open"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("open");
  });

  document.getElementById("supabase-config-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = document.getElementById("sb-url-input").value.trim();
    const key = document.getElementById("sb-key-input").value.trim();
    const pin = document.getElementById("couple-pin-input").value.trim();
    if (/^\d{4}$/.test(pin)) {
      localStorage.setItem("phoenix_pin", pin);
    }
    saveRuntimeSupabaseConfig(url, key);
    await connectSupabase();
    if (getSyncStatus().connected) {
      showToast("✅ Supabase Realtime connesso!");
    }
  });

  document.getElementById("seed-cloud-btn").addEventListener("click", async () => {
    if (!getSyncStatus().connected) {
      showToast("⚠️ Connetti prima Supabase inserendo URL e Anon Key.");
      return;
    }
    await upsertProfileCloud(store.profiles.simone);
    await upsertProfileCloud(store.profiles.angela);
    await upsertManyGroceryCloud(store.grocery);
    const todayCheckin = getOrCreateTodayCheckin(activeUser);
    await upsertCheckinCloud(todayCheckin);
    await syncSharedStateToCloud();
    showToast("⬆️ Dati iniziali di Simone & Angela inviati su Supabase!");
  });

  document.getElementById("export-virgo-btn").addEventListener("click", () => {
    const payload = {
      exported_at: new Date().toISOString(),
      profiles: Object.values(store.profiles),
      checkins: Object.values(store.checkins),
      grocery: store.grocery
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vault_snapshot.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("📥 Snapshot JSON scaricato per il Vault Virgo!");
  });
}

// ============================================================================
// SCROLL REVEAL, TEMA & INIZIALIZZAZIONE GENERALE
// ============================================================================
function renderAllViews() {
  renderHeroPulse();
  renderDaysStrip();
  renderRoutineDay();
  renderCheckinPanel();
  renderWorkouts();
  renderDailyMenu();
  renderRecipes();
  renderGrocery();
  renderIdeas();
  applyUserPersonalization();
  renderManagerPanel();
  populateDirectProfileForm();
  syncModeButtonsUI();
}

function initScrollRevealAndNav() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          const id = entry.target.id;
          if (id) {
            document.querySelectorAll(".nav-links a, .mobile-dock a").forEach((link) => {
              link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
            });
          }
        }
      });
    },
    { threshold: 0.14 }
  );
  document.querySelectorAll(".reveal, #hero").forEach((sec) => observer.observe(sec));
}

async function bootstrap() {
  // Tema salvato
  if (localStorage.getItem("phoenix_theme") === "light") {
    document.body.classList.add("light-mode");
    document.getElementById("theme-toggle-btn").textContent = "🌙";
  }

  document.getElementById("theme-toggle-btn").addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light-mode");
    localStorage.setItem("phoenix_theme", isLight ? "light" : "dark");
    document.getElementById("theme-toggle-btn").textContent = isLight ? "🌙" : "☀️";
  });

  // Switch utente & modalità
  document.querySelectorAll(".user-switch-btn").forEach((btn) => {
    btn.addEventListener("click", () => setActiveUser(btn.dataset.user));
  });
  document.querySelectorAll(".mode-switch-btn").forEach((btn) => {
    btn.addEventListener("click", () => setMoodMode(btn.dataset.mode));
  });

  // Filtro allenamenti
  document.querySelectorAll(".workout-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWorkoutFilter = btn.dataset.filter;
      document.querySelectorAll(".workout-filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderWorkouts();
    });
  });

  document.getElementById("pulse-3d-btn").addEventListener("click", () => {
    scene3dController.pulse();
    showToast("🔥 Fenice accesa! Risorgiamo dalle ceneri!");
  });

  initPinGate();
  renderAllViews();
  initCheckinEvents();
  initTimerControls();
  initGroceryEvents();
  initIdeasEvents();
  initPersonalizationAndManagerEvents();
  initBotAndProfileEvents();
  startBotSession("angela");
  initSyncModal();
  initScrollRevealAndNav();

  // Motore 3D WebGL
  scene3dController = await initPhoenix3D(document.getElementById("phoenix-3d-canvas"));
  syncModeButtonsUI();

  // Connessione automatica a Supabase se già configurato
  await connectSupabase();
}

bootstrap();
