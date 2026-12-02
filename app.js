/**
 * app.js — Motore Applicativo PHOENIX V2 (Simone & Angela)
 * Navigazione a Tab mobile-first, Messaggino Solo Partner + Risposta Rapida,
 * Routine & Check-in, Allenamenti espandibili + Timer HIIT, Spesa Live + Menu/Ricette,
 * Spazio Privato + Modalità Admin esplicita per Simone, Sync Realtime Supabase.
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
  FRIDGE_CATALOG,
  GROCERY_ZONES,
  PORTION_GUIDE,
  RECIPES,
  SIMONE_BASE_SCHEDULE,
  SMART_RECIPES,
  SPORTS_CATALOG,
  WEEKLY_MENU,
  WORKOUTS
} from "./data.js";
import { initPhoenix3D } from "./scene3d.js";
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
    text: "Bacheca attiva! Segnate qui idee nuove (es. svuota-frigo, diario pasti, videoteca film/serie) così le costruiamo insieme.",
    author: "coppia",
    status: "open",
    created_at: new Date().toISOString().slice(0, 10)
  }
];

const DEFAULT_SHARED_CONFIG = {
  weeklyChallenge: "3 allenamenti a testa + 0 junk food → Sabato serata premio insieme!",
  customMenus: {},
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
        },
        fridgeItems: Array.isArray(parsed.fridgeItems) ? parsed.fridgeItems : ["Zucchine", "Insalata / Rucola", "Uova", "Ricotta", "Limone / Lime"],
        dailyMealsLog: parsed.dailyMealsLog || {},
        privateWeightLog: {
          simone: Array.isArray(parsed.privateWeightLog?.simone) ? parsed.privateWeightLog.simone : [],
          angela: Array.isArray(parsed.privateWeightLog?.angela) ? parsed.privateWeightLog.angela : []
        },
        privateMealNotes: {
          simone: parsed.privateMealNotes?.simone || {},
          angela: parsed.privateMealNotes?.angela || {}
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
    userPrefs: structuredClone(DEFAULT_USER_PREFS),
    fridgeItems: ["Zucchine", "Insalata / Rucola", "Uova", "Ricotta", "Limone / Lime"],
    dailyMealsLog: {},
    privateWeightLog: { simone: [], angela: [] },
    privateMealNotes: { simone: {}, angela: {} }
  };
}

function getFullSharedStatePayload() {
  return {
    ideas: store.ideas || [],
    sharedConfig: store.sharedConfig || structuredClone(DEFAULT_SHARED_CONFIG),
    userPrefs: store.userPrefs || structuredClone(DEFAULT_USER_PREFS),
    fridgeItems: store.fridgeItems || [],
    dailyMealsLog: store.dailyMealsLog || {},
    privateWeightLog: store.privateWeightLog || { simone: [], angela: [] },
    privateMealNotes: store.privateMealNotes || { simone: {}, angela: {} }
  };
}

async function syncSharedStateToCloud() {
  return upsertSharedStateCloud(getFullSharedStatePayload(), activeUser);
}

let store = loadLocalStore();
let activeUser = localStorage.getItem("phoenix_active_user") || "simone"; // 'simone' | 'angela'
let activeTab = "oggi"; // 'oggi' | 'sport' | 'cucina' | 'idee' | 'profilo'
let activeKitchenTab = "spesa"; // 'spesa' | 'frigo' | 'menu'
let selectedDayKey = getTodayDayKey();
let activeWorkoutFilter = "all";
let activeIdeasFilter = "all"; // 'all' | 'open' | 'done'
let selectedPortionId = "pasta";
let portionMode = "normal"; // 'normal' | 'light'
let adminMode = false; // Attivabile esplicitamente SOLO da Simone
let profileTargetUser = activeUser; // Di default sempre il proprio profilo (in Admin Simone può ispezionare Angela)
let scene3dController = { setMode: () => {}, pulse: () => {} };

function persistLocal() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn("[PHOENIX] Errore salvataggio localStorage:", e);
  }
}

function getPartnerId(uid = activeUser) {
  return uid === "simone" ? "angela" : "simone";
}

function isSimone() {
  return activeUser === "simone";
}

function isAdminActive() {
  return activeUser === "simone" && adminMode === true;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeAngelaScheduleId(raw, dayKey = "lun") {
  if (!raw) return dayKey === "sab" || dayKey === "dom" ? "Weekend" : "Ufficio 07–16:30";
  const legacyMap = {
    Mattina: "Ufficio 07–16:30",
    Pomeriggio: "Ufficio 07–17:00",
    Notte: "Ufficio 07–17:00",
    Riposo: "Ferie / Riposo",
    Libero: "Weekend"
  };
  return legacyMap[raw] || raw;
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
    el.style.transform = "translateY(-8px)";
    el.style.transition = "all 0.22s ease";
    setTimeout(() => el.remove(), 240);
  }, 3000);
}

// ============================================================================
// NAVIGAZIONE A TAB (SPA MOBILE-FIRST)
// ============================================================================
function switchTab(tabId) {
  const valid = ["oggi", "sport", "cucina", "idee", "profilo"];
  if (!valid.includes(tabId)) return;
  activeTab = tabId;

  document.querySelectorAll(".tab-view").forEach((v) => {
    v.classList.toggle("active", v.id === `view-${tabId}`);
  });
  document.querySelectorAll(".nav-tab-btn, .dock-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });

  window.scrollTo({ top: 0, behavior: "instant" });
}

function switchKitchenTab(subId) {
  const valid = ["spesa", "frigo", "menu"];
  activeKitchenTab = valid.includes(subId) ? subId : "spesa";
  document.querySelectorAll(".subtab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.kitchenTab === activeKitchenTab);
  });
  document.getElementById("kitchen-panel-spesa")?.classList.toggle("active", activeKitchenTab === "spesa");
  document.getElementById("kitchen-panel-frigo")?.classList.toggle("active", activeKitchenTab === "frigo");
  document.getElementById("kitchen-panel-menu")?.classList.toggle("active", activeKitchenTab === "menu");
}

function initNavigation() {
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-tab-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tabJump));
  });
  document.querySelectorAll("[data-kitchen-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchKitchenTab(btn.dataset.kitchenTab));
  });
}

// ============================================================================
// PIN GATE & CAMBIO PROFILO
// ============================================================================
function initPinGate() {
  const overlay = document.getElementById("pin-overlay");
  const pinInput = document.getElementById("pin-input");
  const pinError = document.getElementById("pin-error");
  const submitBtn = document.getElementById("pin-submit-btn");

  if (sessionStorage.getItem("phoenix_unlocked") === "1") {
    overlay.classList.add("hidden");
  }

  let chosenWho = activeUser;
  const syncPinWhoButtons = () => {
    document.querySelectorAll("#pin-overlay .who-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.who === chosenWho);
    });
  };
  syncPinWhoButtons();

  document.querySelectorAll("#pin-overlay .who-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      chosenWho = btn.dataset.who;
      syncPinWhoButtons();
    });
  });

  const attemptUnlock = () => {
    const val = pinInput.value.trim();
    if (val === getCouplePin()) {
      sessionStorage.setItem("phoenix_unlocked", "1");
      setActiveUser(chosenWho);
      overlay.classList.add("hidden");
      pinInput.value = "";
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

function initSwitchUserModal() {
  const modal = document.getElementById("switch-user-modal");
  const openBtn = document.getElementById("active-user-pill");
  const closeBtn = document.getElementById("switch-modal-close");
  const lockBtn = document.getElementById("lock-app-btn");

  const openModal = () => {
    document.querySelectorAll(".switch-choice-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.switchUser === activeUser);
    });
    modal.classList.add("open");
  };

  openBtn?.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", () => modal.classList.remove("open"));
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("open");
  });

  document.querySelectorAll(".switch-choice-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveUser(btn.dataset.switchUser);
      modal.classList.remove("open");
      showToast(`Profilo attivo: ${store.profiles[activeUser].avatar_emoji} ${store.profiles[activeUser].display_name}`);
    });
  });

  lockBtn?.addEventListener("click", () => {
    sessionStorage.removeItem("phoenix_unlocked");
    modal.classList.remove("open");
    document.getElementById("pin-overlay")?.classList.remove("hidden");
  });
}

// ============================================================================
// UTENTE ATTIVO, PRIVACY & MODALITÀ ADMIN
// ============================================================================
function setActiveUser(uid) {
  activeUser = uid === "angela" ? "angela" : "simone";
  localStorage.setItem("phoenix_active_user", activeUser);

  // Privacy: al cambio utente si disattiva sempre Admin e si punta al proprio profilo
  adminMode = false;
  profileTargetUser = activeUser;

  // Aggiorna pill utente nella Topbar
  const me = store.profiles[activeUser];
  const pillEmoji = document.getElementById("active-user-pill-emoji");
  const pillName = document.getElementById("active-user-pill-name");
  if (pillEmoji) pillEmoji.textContent = me.avatar_emoji;
  if (pillName) pillName.textContent = me.display_name;

  // Chiude eventuale quick-note aperto
  document.getElementById("quick-note-form")?.classList.add("hidden");

  renderAllViews();
  startBotSession(profileTargetUser);
}

function applyUserPersonalization() {
  const prefs = store.userPrefs?.[activeUser] || DEFAULT_USER_PREFS[activeUser];
  const accent = prefs.accent || "ember";
  if (accent === "ember") document.body.removeAttribute("data-accent");
  else document.body.setAttribute("data-accent", accent);

  const mantraChip = document.getElementById("personal-mantra-chip");
  if (mantraChip) mantraChip.textContent = prefs.mantra || "🔥 Modalità Fenice";

  const titleEl = document.getElementById("personal-app-title");
  if (titleEl) titleEl.textContent = `🎨 Stile di ${store.profiles[activeUser].display_name}`;

  const mantraInput = document.getElementById("personal-mantra-input");
  if (mantraInput) mantraInput.value = prefs.mantra || "";

  document.querySelectorAll(".accent-swatch").forEach((sw) => {
    sw.classList.toggle("active", sw.dataset.accent === accent);
  });

  // Visibilità opzione "Condiviso per entrambi" nei nuovi allenamenti
  const coppiaOpt = document.getElementById("cw-owner-coppia");
  const ownerSelect = document.getElementById("cw-owner");
  const hint = document.getElementById("custom-workout-scope-hint");
  if (coppiaOpt && ownerSelect) {
    // Entrambi possono proporre allenamenti condivisi o solo propri!
    coppiaOpt.disabled = false;
    coppiaOpt.hidden = false;
  }
  if (hint) {
    hint.textContent = "Puoi salvare l'allenamento solo per te oppure condividerlo per entrambi.";
  }
}

function renderAdminSection() {
  const toggleWrap = document.getElementById("admin-toggle-wrap");
  const toggleBtn = document.getElementById("toggle-admin-btn");
  const panel = document.getElementById("manager-panel");
  const inspectBtn = document.getElementById("admin-switch-inspect-btn");

  // Banner sfida in Home sempre aggiornato per entrambi
  const shared = store.sharedConfig || DEFAULT_SHARED_CONFIG;
  const challengeText = document.getElementById("shared-challenge-text");
  if (challengeText) challengeText.textContent = shared.weeklyChallenge || DEFAULT_SHARED_CONFIG.weeklyChallenge;

  if (!isSimone()) {
    toggleWrap?.classList.add("hidden");
    panel?.classList.add("hidden");
    return;
  }

  toggleWrap?.classList.remove("hidden");
  if (toggleBtn) {
    toggleBtn.textContent = adminMode ? "👑 Admin Attivo" : "👑 Entra in Admin";
    toggleBtn.classList.toggle("btn-primary", adminMode);
    toggleBtn.classList.toggle("btn-soft", !adminMode);
  }

  if (!adminMode) {
    panel?.classList.add("hidden");
    return;
  }

  panel?.classList.remove("hidden");

  // Panoramica di entrambi (solo in Admin!)
  const overview = document.getElementById("admin-overview-grid");
  if (overview) {
    const todayKey = getTodayDayKey();
    overview.innerHTML = ["simone", "angela"]
      .map((uid) => {
        const p = store.profiles[uid];
        const ck = getOrCreateTodayCheckin(uid);
        const doneCount =
          (ck.movement_done ? 1 : 0) +
          (ck.clean_food_done ? 1 : 0) +
          (ck.sleep_screen_done ? 1 : 0) +
          (ck.couple_moment_done ? 1 : 0);
        const weightStr = p.current_weight ? `${p.current_weight} kg` : "non inserito";
        return `
          <div class="admin-mini-card">
            <h4>${p.avatar_emoji} ${escapeHtml(p.display_name)}</h4>
            <div>⚡ Energia: <strong>${p.energy_level || 7}/10</strong> · ⚖️ Peso: <strong>${weightStr}</strong></div>
            <div>✅ Check-in oggi: <strong>${doneCount}/4</strong> · 💧 ${Number(ck.water_liters || 0).toFixed(1)} L</div>
            <div>📅 Oggi: ${escapeHtml(uid === "angela" ? normalizeAngelaScheduleId(p.weekly_shifts?.[todayKey], todayKey) : (p.weekly_shifts?.[todayKey] || "-"))}</div>
            ${ck.note ? `<div style="margin-top:4px;color:var(--text-muted);">📝 "${escapeHtml(ck.note)}"</div>` : ""}
          </div>
        `;
      })
      .join("");
  }

  // Campi condivisi
  const dayObj = DAYS.find((d) => d.key === selectedDayKey) || DAYS[0];
  const dayNameEl = document.getElementById("mgr-day-name");
  if (dayNameEl) dayNameEl.textContent = dayObj.label;

  const customDay = shared.customMenus?.[selectedDayKey] || {};
  const baseDay = WEEKLY_MENU[selectedDayKey] || WEEKLY_MENU.lun;
  document.getElementById("mgr-challenge-input").value = shared.weeklyChallenge || "";
  document.getElementById("mgr-dinner-input").value = customDay.dinner || baseDay.dinner;
  document.getElementById("mgr-chef-note-input").value = customDay.chefNote || baseDay.chefNote;

  if (inspectBtn) {
    inspectBtn.textContent =
      profileTargetUser === "angela" ? "↩️ Torna alla Scheda Simone" : "🔍 Ispeziona Scheda Angela";
  }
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
    badge.textContent = mode === "survival" ? "🫂 Modalità Soft" : "🔥 Fenice";
    badge.className = mode === "survival" ? "eyebrow-tag teal" : "eyebrow-tag";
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
      ? "🫂 Modalità Soft attiva: zero pressioni, solo l'essenziale."
      : "🔥 Modalità Fenice attiva!"
  );
  await upsertProfileCloud(store.profiles[activeUser]);
}

// ============================================================================
// TAB 1 (OGGI): MESSAGGINO SOLO PARTNER + RISPOSTA RAPIDA + STREAK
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
  const tigellePct = Math.min(100, Math.round((points / 28) * 100));
  return { streak, tigellePct };
}

function renderTodayPartnerCard() {
  const todayFormatted = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(new Date());
  const dateLabel = todayFormatted.charAt(0).toUpperCase() + todayFormatted.slice(1);

  const me = store.profiles[activeUser];
  const partnerUid = getPartnerId(activeUser);
  const partner = store.profiles[partnerUid];
  const todayKey = getTodayDayKey();

  document.getElementById("today-date-label").textContent = dateLabel;
  document.getElementById("topbar-date-sub").textContent = dateLabel;
  document.getElementById("today-greeting").textContent = `Ciao ${me.display_name} ${me.avatar_emoji}`;

  // SOLO IL MESSAGGINO DEL PARTNER!
  document.getElementById("partner-avatar").textContent = partner.avatar_emoji;
  document.getElementById("partner-msg-eyebrow").textContent = `Messaggino da ${partner.display_name}`;
  document.getElementById("partner-energy-chip").textContent = `⚡ ${partner.energy_level || 7}/10`;

  const partnerShiftRaw = partnerUid === "angela"
    ? normalizeAngelaScheduleId(partner.weekly_shifts?.[todayKey], todayKey)
    : (partner.weekly_shifts?.[todayKey] || "Sede S07");
  document.getElementById("partner-shift-chip").textContent =
    partnerUid === "angela" ? `💼 ${partnerShiftRaw}` : partnerShiftRaw;

  const partnerNote = (partner.status_note || "").trim();
  document.getElementById("partner-msg-text").textContent = partnerNote
    ? `«${partnerNote}»`
    : `«${partner.display_name} non ha ancora lasciato un messaggino oggi.»`;

  // Pulsante & form rapido per rispondere / lasciare il PROPRIO messaggino
  document.getElementById("reply-partner-name").textContent = partner.display_name;
  document.getElementById("quick-note-label").textContent =
    `Il tuo messaggino per ${partner.display_name} (lo vedrà subito in Home)`;

  const quickInput = document.getElementById("quick-note-input");
  const quickEnergy = document.getElementById("quick-energy-range");
  const quickEnergyVal = document.getElementById("quick-energy-val");
  if (quickInput && document.activeElement !== quickInput) {
    quickInput.value = me.status_note || "";
  }
  if (quickEnergy) {
    quickEnergy.value = me.energy_level || 7;
    if (quickEnergyVal) quickEnergyVal.textContent = String(me.energy_level || 7);
  }

  // Streak & barra premio sabato
  const { streak, tigellePct } = computeWeeklyStats();
  document.getElementById("couple-streak-count").textContent = String(streak);
  document.getElementById("tigelle-pct-label").textContent =
    tigellePct >= 70 ? `${tigellePct}% · SBLOCCATO! 🎉` : `${tigellePct}% (target 70%)`;
  document.getElementById("tigelle-progress-fill").style.width = `${Math.max(8, tigellePct)}%`;
}

function initQuickNoteEvents() {
  const toggleBtn = document.getElementById("toggle-my-note-btn");
  const cancelBtn = document.getElementById("cancel-my-note-btn");
  const form = document.getElementById("quick-note-form");
  const input = document.getElementById("quick-note-input");
  const range = document.getElementById("quick-energy-range");
  const rangeVal = document.getElementById("quick-energy-val");

  toggleBtn?.addEventListener("click", () => {
    const isHidden = form.classList.toggle("hidden");
    if (!isHidden) {
      const me = store.profiles[activeUser];
      input.value = me.status_note || "";
      range.value = me.energy_level || 7;
      rangeVal.textContent = String(me.energy_level || 7);
      input.focus();
    }
  });

  cancelBtn?.addEventListener("click", () => {
    form.classList.add("hidden");
  });

  range?.addEventListener("input", () => {
    rangeVal.textContent = range.value;
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const me = store.profiles[activeUser];
    const partnerName = store.profiles[getPartnerId(activeUser)].display_name;
    me.status_note = input.value.trim();
    me.energy_level = Number(range.value) || 7;

    persistLocal();
    populateDirectProfileForm();
    renderAdminSection();
    form.classList.add("hidden");
    scene3dController.pulse();

    const synced = await upsertProfileCloud(me);
    showToast(
      synced
        ? `💌 Messaggino inviato! ${partnerName} lo vedrà in Home!`
        : `💌 Messaggino salvato in locale!`
    );
  });
}

// ============================================================================
// ROUTINE SETTIMANALE & INCASTRO TURNI
// ============================================================================
function renderDaysStrip() {
  const strips = [
    document.getElementById("days-strip"),
    document.getElementById("kitchen-days-strip")
  ].filter(Boolean);

  const angShifts = store.profiles.angela.weekly_shifts || {};

  strips.forEach((strip) => {
    strip.innerHTML = "";
    DAYS.forEach((d) => {
      const shiftId = normalizeAngelaScheduleId(angShifts[d.key], d.key);
      const shiftMeta = ANGELA_SHIFT_OPTIONS.find((x) => x.id === shiftId) || ANGELA_SHIFT_OPTIONS[0];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `day-pill ${d.key === selectedDayKey ? "active" : ""}`;
      btn.innerHTML = `<strong>${d.short}</strong><span>${shiftMeta.emoji} ${shiftMeta.id.replace("Ufficio ", "")}</span>`;
      btn.addEventListener("click", () => {
        selectedDayKey = d.key;
        renderDaysStrip();
        renderRoutineDay();
        renderDailyMenu();
        renderAdminSection();
      });
      strip.appendChild(btn);
    });
  });
}

function renderRoutineDay() {
  const dayObj = DAYS.find((d) => d.key === selectedDayKey) || DAYS[0];
  const simoSched = SIMONE_BASE_SCHEDULE[selectedDayKey];
  const angShiftId = normalizeAngelaScheduleId(store.profiles.angela.weekly_shifts?.[selectedDayKey], selectedDayKey);
  const angShift = ANGELA_SHIFT_OPTIONS.find((x) => x.id === angShiftId) || ANGELA_SHIFT_OPTIONS[0];
  const survival = getCurrentMode() === "survival";

  document.getElementById("routine-day-title").textContent = dayObj.label;
  document.getElementById("routine-day-theme").textContent = `${dayObj.label} · ${dayObj.theme}`;

  document.getElementById("simone-day-work").textContent = `💼 ${simoSched.work}`;
  document.getElementById("simone-day-sport").textContent = survival
    ? "🫂 Modalità Soft: 20' camminata + stretching"
    : simoSched.sport;

  document.getElementById("angela-day-shift-info").textContent = `${angShift.emoji} ${angShift.id} (${angShift.time})`;

  document.getElementById("sacred-slot-title").textContent = survival
    ? "🫂 Slot Protetto (Modalità Soft)"
    : `✨ Incastro di Coppia — ${dayObj.label}`;
  document.getElementById("sacred-slot-desc").textContent = survival
    ? "Zero pressioni: cena calda semplice, mobilità leggera e riposo."
    : angShift.coupleWindow;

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
      renderTodayPartnerCard();
      showToast(`💼 Orario Angela (${dayObj.short}): ${opt.id}`);
      await upsertProfileCloud(store.profiles.angela);
    });
    chipsWrap.appendChild(chip);
  });
}

// ============================================================================
// CHECK-IN GIORNALIERO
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
  const otherUid = getPartnerId(activeUser);
  const other = getOrCreateTodayCheckin(otherUid);
  const otherEmoji = store.profiles[otherUid].avatar_emoji;

  document.getElementById("checkin-active-user-pill").textContent =
    `${store.profiles[activeUser].avatar_emoji} ${store.profiles[activeUser].display_name}`;

  const items = [
    { field: "movement_done", label: "🏃 Movimento / Allenamento" },
    { field: "clean_food_done", label: "🥗 Pasti puliti (no junk)" },
    { field: "sleep_screen_done", label: "🛌 Sonno & no telefono a letto" },
    { field: "couple_moment_done", label: "❤️ Momento insieme senza schermi" }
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
      <span class="partner-dot-status" title="Stato partner">${otherEmoji} ${otherDone ? "✅" : "·"}</span>
    `;
    row.addEventListener("click", () => {
      me[it.field] = !me[it.field];
      persistLocal();
      renderCheckinPanel();
      renderTodayPartnerCard();
      renderAdminSection();
      if (me[it.field]) scene3dController.pulse();
    });
    listEl.appendChild(row);
  });

  document.getElementById("water-liters-label").textContent = `${Number(me.water_liters || 0).toFixed(1)} L`;
  const noteInput = document.getElementById("checkin-note-input");
  if (noteInput && document.activeElement !== noteInput) {
    noteInput.value = me.note || "";
  }
}

function initCheckinEvents() {
  document.getElementById("water-minus-btn")?.addEventListener("click", () => {
    const me = getOrCreateTodayCheckin(activeUser);
    me.water_liters = Math.max(0, Number(((me.water_liters || 0) - 0.5).toFixed(1)));
    persistLocal();
    renderCheckinPanel();
  });
  document.getElementById("water-plus-btn")?.addEventListener("click", () => {
    const me = getOrCreateTodayCheckin(activeUser);
    me.water_liters = Math.min(5, Number(((me.water_liters || 0) + 0.5).toFixed(1)));
    persistLocal();
    renderCheckinPanel();
  });
  document.getElementById("save-checkin-btn")?.addEventListener("click", async () => {
    const me = getOrCreateTodayCheckin(activeUser);
    me.note = document.getElementById("checkin-note-input").value.trim();
    me.mood_mode = getCurrentMode();
    persistLocal();
    renderTodayPartnerCard();
    renderAdminSection();
    scene3dController.pulse();
    const synced = await upsertCheckinCloud(me);
    showToast(synced ? "✅ Check-in salvato e sincronizzato!" : "✅ Check-in salvato in locale!");
  });
}

// ============================================================================
// TAB 2 (SPORT): ALLENAMENTI ESPANDIBILI + TIMER HIIT
// ============================================================================
function getAllWorkouts() {
  const sharedExtra = store.sharedConfig?.sharedWorkouts || [];
  const simoneExtra = store.userPrefs?.simone?.customWorkouts || [];
  const angelaExtra = store.userPrefs?.angela?.customWorkouts || [];
  return [...sharedExtra, ...simoneExtra, ...angelaExtra, ...WORKOUTS];
}

function renderWorkouts() {
  const grid = document.getElementById("workouts-grid");
  if (!grid) return;
  grid.innerHTML = "";
  const list = getAllWorkouts().filter((w) => activeWorkoutFilter === "all" || w.owner === activeWorkoutFilter);

  list.forEach((w) => {
    const card = document.createElement("article");
    card.className = "item-card";
    const tagClass = w.owner === "angela" ? "teal" : w.owner === "coppia" ? "gold" : "";

    card.innerHTML = `
      <div>
        <div class="item-card-top">
          <span class="eyebrow-tag ${tagClass}">${escapeHtml(w.tag)}</span>
          <span class="item-emoji">${w.emoji}</span>
        </div>
        <h3 class="item-title">${escapeHtml(w.title)}</h3>
        <div class="item-meta-row">
          <span class="item-meta-pill">⏱️ ${escapeHtml(w.duration)}</span>
          <span class="item-meta-pill">⚡ ${escapeHtml(w.intensity)}</span>
          <span class="item-meta-pill">🔥 ${escapeHtml(w.kcal)}</span>
        </div>
        <p class="item-summary">${escapeHtml(w.summary)}</p>
        <div class="item-details-box hidden">
          <ul>
            ${(w.exercises || []).map((ex) => `<li>${escapeHtml(ex)}</li>`).join("")}
          </ul>
        </div>
      </div>
      <div class="item-card-actions">
        <button type="button" class="btn btn-soft btn-sm toggle-details-btn">📋 Esercizi (${(w.exercises || []).length})</button>
        <button type="button" class="btn btn-primary btn-sm load-timer-btn">⏱️ Carica Timer</button>
      </div>
    `;

    const detailsBox = card.querySelector(".item-details-box");
    const toggleBtn = card.querySelector(".toggle-details-btn");
    toggleBtn.addEventListener("click", () => {
      const isHidden = detailsBox.classList.toggle("hidden");
      toggleBtn.textContent = isHidden
        ? `📋 Esercizi (${(w.exercises || []).length})`
        : "▲ Chiudi esercizi";
    });

    card.querySelector(".load-timer-btn").addEventListener("click", () => {
      loadTimerPreset(w.timerPreset);
      document.querySelector(".timer-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    grid.appendChild(card);
  });
}

// Timer HIIT
const timerState = {
  label: "Circuito Fenice 40/20",
  workSec: 40,
  restSec: 20,
  rounds: 4,
  currentRound: 1,
  phase: "work",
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
          ? "LAVORO 🔥"
          : "RECUPERO 💨";
  document.getElementById("timer-phase").textContent = phaseLabel;

  document.getElementById("timer-meta").textContent =
    `Round ${timerState.currentRound} / ${timerState.rounds} · ${timerState.workSec}s lavoro / ${timerState.restSec}s recupero`;

  const totalPhase = timerState.phase === "rest" ? timerState.restSec : timerState.workSec;
  const ratio = Math.max(0, Math.min(1, timerState.remaining / Math.max(1, totalPhase)));
  const circumference = 326.72;
  const fg = document.getElementById("timer-ring-fg");
  fg.style.strokeDashoffset = String(circumference * (1 - ratio));
  fg.style.stroke = timerState.phase === "rest" ? "#10b981" : "var(--accent)";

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

  document.getElementById("timer-start-btn")?.addEventListener("click", () => {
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

  document.getElementById("timer-reset-btn")?.addEventListener("click", () => {
    stopTimer();
    timerState.currentRound = 1;
    timerState.phase = "work";
    timerState.remaining = timerState.workSec;
    updateTimerUI();
  });

  document.getElementById("timer-done-btn")?.addEventListener("click", async () => {
    const me = getOrCreateTodayCheckin(activeUser);
    me.movement_done = true;
    persistLocal();
    renderCheckinPanel();
    renderTodayPartnerCard();
    renderAdminSection();
    scene3dController.pulse();
    await upsertCheckinCloud(me);
    showToast(`✅ Allenamento segnato nel Check-in di ${store.profiles[activeUser].display_name}!`);
  });
}

// ============================================================================
// TAB 3 (CUCINA): SPESA LIVE + MENU DEL GIORNO + RICETTE ESPANDIBILI
// ============================================================================
function renderDailyMenu() {
  const dayObj = DAYS.find((d) => d.key === selectedDayKey) || DAYS[0];
  const base = WEEKLY_MENU[selectedDayKey] || WEEKLY_MENU.lun;
  const override = store.sharedConfig?.customMenus?.[selectedDayKey] || {};
  const m = { ...base, ...override };

  document.getElementById("menu-day-badge").textContent = dayObj.label;
  document.getElementById("menu-chef-note").textContent = `👨‍🍳 ${m.chefNote}`;

  const grid = document.getElementById("daily-meal-grid");
  grid.innerHTML = `
    <div class="meal-slot"><h5>🌅 Colazione</h5><p>${escapeHtml(m.breakfast)}</p></div>
    <div class="meal-slot"><h5>🥗 Pranzo</h5><p>${escapeHtml(m.lunch)}</p></div>
    <div class="meal-slot"><h5>⚡ Spuntino</h5><p>${escapeHtml(m.snack)}</p></div>
    <div class="meal-slot"><h5>🍽️ Cena (20:30)</h5><p>${escapeHtml(m.dinner)}</p></div>
  `;
}

function renderRecipes() {
  const grid = document.getElementById("recipes-grid");
  if (!grid) return;
  grid.innerHTML = "";

  RECIPES.forEach((r) => {
    const card = document.createElement("article");
    card.className = `item-card ${r.isCheat ? "cheat-card" : ""}`;
    card.innerHTML = `
      <div>
        <div class="item-card-top">
          <span class="eyebrow-tag ${r.isCheat ? "gold" : "teal"}">${escapeHtml(r.tag)}</span>
          <span class="item-emoji">${r.emoji}</span>
        </div>
        <h3 class="item-title">${escapeHtml(r.title)}</h3>
        <div class="item-meta-row">
          <span class="item-meta-pill">🔥 ${escapeHtml(r.calories)}</span>
        </div>
        <div class="portion-box"><strong>🥊 Simone:</strong> ${escapeHtml(r.portions.simone)}</div>
        <div class="portion-box"><strong>🩺 Angela:</strong> ${escapeHtml(r.portions.angela)}</div>
        <div class="item-details-box hidden">
          <ol>
            ${(r.steps || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
          </ol>
        </div>
      </div>
      <div class="item-card-actions">
        <span class="card-sub">1 piatto · 2 dosi</span>
        <button type="button" class="btn btn-soft btn-sm toggle-steps-btn">👨‍🍳 Preparazione</button>
      </div>
    `;

    const detailsBox = card.querySelector(".item-details-box");
    const toggleBtn = card.querySelector(".toggle-steps-btn");
    toggleBtn.addEventListener("click", () => {
      const isHidden = detailsBox.classList.toggle("hidden");
      toggleBtn.textContent = isHidden ? "👨‍🍳 Preparazione" : "▲ Nascondi step";
    });

    grid.appendChild(card);
  });
}

function normalizeGroceryZone(rawCat, itemName = "") {
  const validIds = GROCERY_ZONES.map((z) => z.id);
  if (validIds.includes(rawCat)) return rawCat;
  const n = String(itemName || "").toLowerCase();
  if (rawCat === "Ortofrutta") {
    if (/banan|mel[ae]|per[ae]|kiwi|frutt|limon|lime|aranc/.test(n)) return "Frutta";
    return "Verdura";
  }
  if (rawCat === "Proteine") {
    if (/salmon|orat|branzin|gamber|tonn|merluzz|pesc/.test(n)) return "Pesce";
    if (/uov/.test(n)) return "Frigo & Uova";
    return "Carne";
  }
  if (rawCat === "Frigo") return "Frigo & Uova";
  if (rawCat === "Dispensa") return "Carboidrati & Dispensa";
  return "Carboidrati & Dispensa";
}

function guessZoneForIngredient(ingName) {
  for (const z of FRIDGE_CATALOG) {
    if (z.items.includes(ingName)) return z.zone;
  }
  const n = ingName.toLowerCase();
  if (/pollo|tacchino|carne|fassona|bresaola|crudo|macinato/.test(n)) return "Carne";
  if (/salmon|tonn|gamber|merluzz|orat|branzin|pesce/.test(n)) return "Pesce";
  if (/mel[ae]|per[ae]|banan|limon|lime|aranc|frutti/.test(n)) return "Frutta";
  if (/zucchin|insalat|rucol|pomodor|spinac|patat|broccol|fungh|zucc|carot|avocad/.test(n)) return "Verdura";
  if (/uov|feta|ricott|yogurt|skyr|parmigian|grana|stracchin|mozzarell/.test(n)) return "Frigo & Uova";
  return "Carboidrati & Dispensa";
}

function renderGrocery() {
  const cols = document.getElementById("grocery-columns");
  if (!cols) return;
  cols.innerHTML = "";

  const checkedCount = store.grocery.filter((g) => g.checked).length;
  document.getElementById("grocery-counter").textContent =
    `${checkedCount} / ${store.grocery.length} nel carrello`;

  GROCERY_ZONES.forEach((zone) => {
    const items = store.grocery.filter((g) => normalizeGroceryZone(g.category, g.name) === zone.id);
    const remaining = items.filter((i) => !i.checked).length;
    const box = document.createElement("div");
    box.className = "grocery-cat";
    box.innerHTML = `<h4>${zone.label} · ${remaining} da prendere</h4>`;

    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "card-sub";
      empty.textContent = "Nessun prodotto in questa corsia.";
      box.appendChild(empty);
    }

    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = `grocery-item ${item.checked ? "checked" : ""}`;
      const whoBadge = item.added_by === "simone" ? "🥊" : item.added_by === "angela" ? "🩺" : "🔥";
      row.innerHTML = `
        <div class="g-left">
          <span class="check-box-ui" style="width:22px;height:22px;font-size:0.78rem;">${item.checked ? "✓" : ""}</span>
          <span class="g-name">${escapeHtml(item.name)}${item.qty ? ` <small style="color:var(--text-muted);">(${escapeHtml(item.qty)})</small>` : ""}</span>
        </div>
        <div style="display:flex;align-items:center;gap:4px;">
          <span style="font-size:0.82rem;" title="Aggiunto da ${escapeHtml(item.added_by)}">${whoBadge}</span>
          <button type="button" class="g-del" title="Rimuovi" aria-label="Rimuovi">✕</button>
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

// ============================================================================
// SUB-VISTA B (CUCINA): COSA ABBIAMO MANGIATO OGGI + FRIGO/OFFERTE + RICETTE SMART
// ============================================================================
const MEAL_TYPE_LABELS = {
  carbo: "🍝 Pasta / Carbo",
  protein: "🥩 Proteine & Verdure",
  light: "🥗 Leggero",
  heavy: "🍕 Fuori / Pesante"
};

function getTodayMealsEntry() {
  const today = getTodayIso();
  if (!store.dailyMealsLog) store.dailyMealsLog = {};
  if (!store.dailyMealsLog[today]) store.dailyMealsLog[today] = {};
  return store.dailyMealsLog[today];
}

function getRecommendedDinnerProfile() {
  const todayLog = getTodayMealsEntry();
  const types = [todayLog.simone?.type, todayLog.angela?.type].filter(Boolean);
  if (!types.length) {
    return {
      profile: "balanced",
      title: "✨ Consiglio Cena di Stasera",
      desc: "Segna com'hai mangiato a pranzo: bilanciamo subito le proposte cena per entrambi!"
    };
  }
  if (types.includes("heavy") || types.includes("carbo")) {
    return {
      profile: "light_protein",
      title: "🥗 Stasera: Cena Proteica & Leggera",
      desc: "Oggi ci sono già stati carboidrati o un pasto più ricco → in cima ti propongo cene proteiche con verdure (es. Fassona, pollo/tacchino, frittata, salmone o insalatone)."
    };
  }
  if (types.every((t) => t === "light")) {
    return {
      profile: "comfort_energy",
      title: "⚡ Stasera: Piatto Completo & Ricarica",
      desc: "Oggi siete stati leggeri → via libera a un piatto completo bilanciato (pasta proteica, riso & gamberi o salmone & patate)!"
    };
  }
  return {
    profile: "balanced",
    title: "⚖️ Stasera: Cena Equilibrata 1 Piatto / 2 Dosi",
    desc: "Giornata super pulita → perfette bowl mediterranee, pesce con patate o piatti completi con porzioni calibrate."
  };
}

function renderDayMealBalancer() {
  const todayLog = getTodayMealsEntry();
  const myLog = todayLog[activeUser] || {};
  const partnerUid = getPartnerId(activeUser);
  const partnerLog = todayLog[partnerUid] || {};
  const partnerName = store.profiles[partnerUid].display_name;

  document.querySelectorAll(".day-meal-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.mealType === myLog.type);
  });

  const noteInput = document.getElementById("day-meal-note-input");
  if (noteInput && document.activeElement !== noteInput) {
    noteInput.value = myLog.note || "";
  }

  const partnerPill = document.getElementById("day-meal-partner-pill");
  if (partnerPill) {
    const pTypeLabel = MEAL_TYPE_LABELS[partnerLog.type] || "non ancora segnato";
    partnerPill.textContent = `${partnerName}: ${pTypeLabel}`;
  }

  const rec = getRecommendedDinnerProfile();
  const titleEl = document.getElementById("dinner-balance-title");
  const descEl = document.getElementById("dinner-balance-desc");
  if (titleEl) titleEl.textContent = rec.title;
  if (descEl) {
    const partnerNoteBit = partnerLog.note ? ` (${partnerName} oggi: "${partnerLog.note}")` : "";
    descEl.textContent = rec.desc + partnerNoteBit;
  }
}

function initDayMealBalancerEvents() {
  document.querySelectorAll(".day-meal-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const todayLog = getTodayMealsEntry();
      const prev = todayLog[activeUser] || {};
      const nextType = prev.type === btn.dataset.mealType ? "" : btn.dataset.mealType;
      todayLog[activeUser] = { ...prev, type: nextType };
      persistLocal();
      renderDayMealBalancer();
      renderFridgeAndSmartRecipes();
      await syncSharedStateToCloud();
    });
  });

  document.getElementById("day-meal-note-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("day-meal-note-input");
    const todayLog = getTodayMealsEntry();
    todayLog[activeUser] = { ...(todayLog[activeUser] || {}), note: input.value.trim() };
    persistLocal();
    renderDayMealBalancer();
    await syncSharedStateToCloud();
    showToast("🍽️ Pranzo di oggi salvato per bilanciare la cena!");
  });
}

function renderFridgeAndSmartRecipes() {
  const zonesEl = document.getElementById("fridge-zones-container");
  const gridEl = document.getElementById("smart-recipes-grid");
  const counterEl = document.getElementById("fridge-counter");
  if (!zonesEl || !gridEl) return;

  const selectedSet = new Set(store.fridgeItems || []);
  if (counterEl) {
    counterEl.textContent = selectedSet.size
      ? `${selectedSet.size} ingredienti selezionati nel frigo / in offerta (sync live).`
      : "Tocca cosa avete già a casa o cosa vedi in offerta al supermercato.";
  }

  // Catalogo standard + eventuali ingredienti personalizzati aggiunti dall'utente
  const catalogItemsSet = new Set(FRIDGE_CATALOG.flatMap((z) => z.items));
  const customExtras = (store.fridgeItems || []).filter((it) => !catalogItemsSet.has(it));

  zonesEl.innerHTML = "";
  FRIDGE_CATALOG.forEach((zone) => {
    const block = document.createElement("div");
    block.className = "fridge-zone-block";
    block.innerHTML = `<div class="fridge-zone-title">${zone.label}</div><div class="fridge-chips-wrap"></div>`;
    const wrap = block.querySelector(".fridge-chips-wrap");

    zone.items.forEach((item) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `fridge-chip ${selectedSet.has(item) ? "selected" : ""}`;
      chip.textContent = selectedSet.has(item) ? `✓ ${item}` : item;
      chip.addEventListener("click", async () => {
        if (selectedSet.has(item)) {
          store.fridgeItems = (store.fridgeItems || []).filter((x) => x !== item);
        } else {
          store.fridgeItems = [...(store.fridgeItems || []), item];
        }
        persistLocal();
        renderFridgeAndSmartRecipes();
        await syncSharedStateToCloud();
      });
      wrap.appendChild(chip);
    });
    zonesEl.appendChild(block);
  });

  if (customExtras.length) {
    const extraBlock = document.createElement("div");
    extraBlock.className = "fridge-zone-block";
    extraBlock.innerHTML = `<div class="fridge-zone-title">✨ Extra in Frigo / Offerte</div><div class="fridge-chips-wrap"></div>`;
    const wrap = extraBlock.querySelector(".fridge-chips-wrap");
    customExtras.forEach((item) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "fridge-chip selected";
      chip.textContent = `✓ ${item} ✕`;
      chip.addEventListener("click", async () => {
        store.fridgeItems = (store.fridgeItems || []).filter((x) => x !== item);
        persistLocal();
        renderFridgeAndSmartRecipes();
        await syncSharedStateToCloud();
      });
      wrap.appendChild(chip);
    });
    zonesEl.appendChild(extraBlock);
  }

  // Ranking ricette in base a: (1) ingredienti già in frigo + (2) bilanciamento pranzo di oggi
  const recProfile = getRecommendedDinnerProfile().profile;
  const scored = SMART_RECIPES.map((r) => {
    const have = r.ingredients.filter((ing) => selectedSet.has(ing));
    const missing = r.ingredients.filter((ing) => !selectedSet.has(ing));
    const ratio = have.length / Math.max(1, r.ingredients.length);
    const balanceBonus = r.profile === recProfile ? 0.32 : 0;
    return { recipe: r, have, missing, ratio, score: ratio + balanceBonus };
  }).sort((a, b) => b.score - a.score || a.missing.length - b.missing.length);

  gridEl.innerHTML = "";
  scored.forEach(({ recipe: r, have, missing }) => {
    const isReady = missing.length === 0;
    const isBalancedMatch = r.profile === recProfile;
    const statusBadge = isReady
      ? `<span class="eyebrow-tag teal">✅ Hai già tutto!</span>`
      : missing.length === 1
        ? `<span class="eyebrow-tag gold">🛒 Manca solo 1 cosa</span>`
        : `<span class="eyebrow-tag">🛒 Mancano ${missing.length} cose</span>`;

    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML = `
      <div>
        <div class="item-card-top">
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${statusBadge}
            ${isBalancedMatch ? `<span class="eyebrow-tag teal">🎯 Bilanciata oggi</span>` : ""}
          </div>
          <span class="item-emoji">${r.emoji}</span>
        </div>
        <h3 class="item-title">${escapeHtml(r.title)}</h3>
        <div class="item-meta-row">
          <span class="item-meta-pill">⏱️ ${escapeHtml(r.time)}</span>
          <span class="item-meta-pill">${escapeHtml(r.profileLabel)}</span>
          <span class="item-meta-pill">🔥 ${escapeHtml(r.calories)}</span>
        </div>
        <div class="ing-pills-row">
          ${have.map((i) => `<span class="ing-pill have">✓ ${escapeHtml(i)}</span>`).join("")}
          ${missing.map((i) => `<span class="ing-pill missing">+ ${escapeHtml(i)}</span>`).join("")}
        </div>
        <div class="portion-box"><strong>🥊 Simone:</strong> ${escapeHtml(r.portions.simone)}</div>
        <div class="portion-box"><strong>🩺 Angela:</strong> ${escapeHtml(r.portions.angela)}</div>
        <div class="item-details-box hidden">
          <ol>
            ${r.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
          </ol>
        </div>
      </div>
      <div class="item-card-actions">
        <button type="button" class="btn btn-soft btn-sm toggle-smart-steps">👨‍🍳 Preparazione</button>
        ${
          missing.length
            ? `<button type="button" class="btn btn-primary btn-sm add-missing-grocery-btn">🛒 Metti mancanti in Spesa (${missing.length})</button>`
            : `<span class="eyebrow-tag teal">Pronta da cucinare!</span>`
        }
      </div>
    `;

    const detailsBox = card.querySelector(".item-details-box");
    const toggleBtn = card.querySelector(".toggle-smart-steps");
    toggleBtn.addEventListener("click", () => {
      const hidden = detailsBox.classList.toggle("hidden");
      toggleBtn.textContent = hidden ? "👨‍🍳 Preparazione" : "▲ Chiudi step";
    });

    card.querySelector(".add-missing-grocery-btn")?.addEventListener("click", async () => {
      const existingNames = new Set(store.grocery.map((g) => g.name.toLowerCase()));
      const added = [];
      missing.forEach((ing, idx) => {
        if (!existingNames.has(ing.toLowerCase())) {
          const newItem = {
            id: `g-${Date.now()}-${idx}`,
            category: guessZoneForIngredient(ing),
            name: ing,
            qty: "per cena",
            checked: false,
            added_by: activeUser
          };
          store.grocery.unshift(newItem);
          added.push(newItem);
        }
      });
      if (!added.length) {
        showToast("🛒 Gli ingredienti mancanti erano già nella Lista Spesa!");
        return;
      }
      persistLocal();
      renderGrocery();
      await upsertManyGroceryCloud(added);
      showToast(`🛒 Aggiunti ${added.length} ingredienti alla Spesa!`);
    });

    gridEl.appendChild(card);
  });
}

function initFridgeEvents() {
  document.getElementById("fridge-clear-btn")?.addEventListener("click", async () => {
    store.fridgeItems = [];
    persistLocal();
    renderFridgeAndSmartRecipes();
    await syncSharedStateToCloud();
    showToast("🧊 Frigo svuotato!");
  });

  document.getElementById("fridge-custom-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("fridge-custom-input");
    const val = input.value.trim();
    if (!val) return;
    if (!(store.fridgeItems || []).includes(val)) {
      store.fridgeItems = [...(store.fridgeItems || []), val];
      persistLocal();
      renderFridgeAndSmartRecipes();
      await syncSharedStateToCloud();
      showToast(`🧊 "${val}" aggiunto al frigo!`);
    }
    input.value = "";
  });
}

// ============================================================================
// SUB-VISTA C (CUCINA): BILANCIA RAPIDA 1 PIATTO / 2 DOSI
// ============================================================================
function renderPortionCalculator() {
  const chipsEl = document.getElementById("portion-chips");
  const resEl = document.getElementById("portion-result-box");
  if (!chipsEl || !resEl) return;

  chipsEl.innerHTML = "";
  PORTION_GUIDE.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-pill ${p.id === selectedPortionId ? "active" : ""}`;
    btn.textContent = p.label;
    btn.addEventListener("click", () => {
      selectedPortionId = p.id;
      renderPortionCalculator();
    });
    chipsEl.appendChild(btn);
  });

  const item = PORTION_GUIDE.find((p) => p.id === selectedPortionId) || PORTION_GUIDE[0];
  const factor = portionMode === "light" ? item.lightFactor : 1;
  const sVal = Math.round((item.simone * factor) / 5) * 5;
  const aVal = Math.round((item.angela * factor) / 5) * 5;
  const totVal = sVal + aVal;

  resEl.innerHTML = `
    <div class="portion-stat-card">
      <div class="portion-stat-label">🥊 Simone</div>
      <div class="portion-stat-val">${sVal} ${item.unit}</div>
    </div>
    <div class="portion-stat-card">
      <div class="portion-stat-label">🩺 Angela</div>
      <div class="portion-stat-val">${aVal} ${item.unit}</div>
    </div>
    <div class="portion-stat-card total">
      <div class="portion-stat-label">🍳 Totale Pentola</div>
      <div class="portion-stat-val">${totVal} ${item.unit}</div>
    </div>
  `;
}

function initPortionCalculatorEvents() {
  document.querySelectorAll(".portion-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      portionMode = btn.dataset.portionMode === "light" ? "light" : "normal";
      document.querySelectorAll(".portion-mode-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderPortionCalculator();
    });
  });
}

// ============================================================================
// STANZA PRIVATA: PESATURA CORPOREA + DIARIO PASTI PESATI (SOLO PROFILO ATTIVO)
// ============================================================================
function renderPrivateWeightAndMeals() {
  const uid = isAdminActive() ? profileTargetUser : activeUser;
  const p = store.profiles[uid];
  const logs = store.privateWeightLog?.[uid] || [];

  const titleEl = document.getElementById("weight-log-title");
  if (titleEl) {
    titleEl.textContent = uid === activeUser
      ? `⚖️ La Mia Pesatura (Privata)`
      : `👑 Admin · Pesatura di ${p.display_name}`;
  }

  // Calcolo progresso peso & delta
  const latest = logs[0];
  const prev = logs[1];
  const currentKg = latest ? Number(latest.kg) : (p.current_weight ? Number(p.current_weight) : null);
  const targetKg = p.target_weight ? Number(p.target_weight) : null;

  const deltaEl = document.getElementById("weight-delta-badge");
  if (deltaEl) {
    if (latest && prev) {
      const diff = Number((latest.kg - prev.kg).toFixed(1));
      deltaEl.textContent = diff === 0 ? "Stabile (0 kg)" : `${diff > 0 ? "+" : ""}${diff} kg`;
    } else if (currentKg) {
      deltaEl.textContent = `${currentKg} kg`;
    } else {
      deltaEl.textContent = "Nessuna pesata";
    }
  }

  const sumEl = document.getElementById("weight-summary-label");
  const remEl = document.getElementById("weight-remaining-label");
  const fillEl = document.getElementById("weight-progress-fill");
  if (sumEl && remEl && fillEl) {
    sumEl.textContent = `Attuale: ${currentKg ? currentKg + " kg" : "—"} · Target: ${targetKg ? targetKg + " kg" : "—"}`;
    if (currentKg && targetKg) {
      const diffToTarget = Number((currentKg - targetKg).toFixed(1));
      remEl.textContent = diffToTarget <= 0 ? "🎯 Obiettivo raggiunto!" : `-${diffToTarget} kg al target`;
      const startKg = logs.length ? Number(logs[logs.length - 1].kg) : currentKg + 3;
      const totalSpan = Math.max(1, Math.abs(startKg - targetKg));
      const doneSpan = Math.max(0, Math.abs(startKg - currentKg));
      const pct = diffToTarget <= 0 ? 100 : Math.min(95, Math.max(10, Math.round((doneSpan / totalSpan) * 100)));
      fillEl.style.width = `${pct}%`;
    } else {
      remEl.textContent = "Imposta target nella scheda";
      fillEl.style.width = "12%";
    }
  }

  const historyEl = document.getElementById("weight-history-list");
  if (historyEl) {
    historyEl.innerHTML = "";
    if (!logs.length) {
      historyEl.innerHTML = `<div class="card-sub">Registra la tua prima pesata qui sopra (resta privata).</div>`;
    } else {
      logs.slice(0, 8).forEach((entry) => {
        const row = document.createElement("div");
        row.className = "mini-log-row";
        row.innerHTML = `
          <div>
            <strong>${Number(entry.kg).toFixed(1)} kg</strong>
            ${entry.note ? ` · <span>${escapeHtml(entry.note)}</span>` : ""}
            <div class="mini-log-meta">${escapeHtml(entry.date)}</div>
          </div>
          <button type="button" class="g-del" title="Elimina pesata">✕</button>
        `;
        row.querySelector(".g-del").addEventListener("click", async () => {
          store.privateWeightLog[uid] = (store.privateWeightLog[uid] || []).filter((x) => x.id !== entry.id);
          persistLocal();
          renderPrivateWeightAndMeals();
          await syncSharedStateToCloud();
        });
        historyEl.appendChild(row);
      });
    }
  }

  // Diario Pasti Pesati di Oggi (Privato)
  const today = getTodayIso();
  const todayMeals = store.privateMealNotes?.[uid]?.[today] || [];
  const countEl = document.getElementById("private-meals-count");
  if (countEl) countEl.textContent = `${todayMeals.length} oggi`;

  const mealsEl = document.getElementById("private-meals-list");
  if (mealsEl) {
    mealsEl.innerHTML = "";
    if (!todayMeals.length) {
      mealsEl.innerHTML = `<div class="card-sub">Nessun pasto pesato segnato oggi nel tuo diario privato.</div>`;
    } else {
      todayMeals.forEach((m) => {
        const row = document.createElement("div");
        row.className = "mini-log-row";
        row.innerHTML = `
          <div>
            <strong>${escapeHtml(m.slot)}</strong> · ${escapeHtml(m.desc)}
            ${m.grams ? `<div class="mini-log-meta">⚖️ ${escapeHtml(m.grams)}</div>` : ""}
          </div>
          <button type="button" class="g-del" title="Rimuovi">✕</button>
        `;
        row.querySelector(".g-del").addEventListener("click", async () => {
          store.privateMealNotes[uid][today] = (store.privateMealNotes[uid][today] || []).filter((x) => x.id !== m.id);
          persistLocal();
          renderPrivateWeightAndMeals();
          await syncSharedStateToCloud();
        });
        mealsEl.appendChild(row);
      });
    }
  }
}

function initPrivateWeightAndMealsEvents() {
  document.getElementById("weight-log-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const uid = isAdminActive() ? profileTargetUser : activeUser;
    const kgInput = document.getElementById("weight-log-kg");
    const noteInput = document.getElementById("weight-log-note");
    const kgVal = Number(kgInput.value);
    if (!kgVal || isNaN(kgVal)) return;

    if (!store.privateWeightLog) store.privateWeightLog = { simone: [], angela: [] };
    if (!Array.isArray(store.privateWeightLog[uid])) store.privateWeightLog[uid] = [];

    store.privateWeightLog[uid].unshift({
      id: `w-${Date.now()}`,
      date: getTodayIso(),
      kg: Number(kgVal.toFixed(1)),
      note: noteInput.value.trim()
    });
    store.profiles[uid].current_weight = Number(kgVal.toFixed(1));

    kgInput.value = "";
    noteInput.value = "";
    persistLocal();
    renderPrivateWeightAndMeals();
    populateDirectProfileForm();
    renderAdminSection();

    await upsertProfileCloud(store.profiles[uid]);
    await syncSharedStateToCloud();
    showToast(`⚖️ Pesata salvata (${kgVal.toFixed(1)} kg) nel tuo spazio privato!`);
  });

  document.getElementById("private-meal-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const uid = isAdminActive() ? profileTargetUser : activeUser;
    const slot = document.getElementById("private-meal-slot").value;
    const grams = document.getElementById("private-meal-grams").value.trim();
    const descInput = document.getElementById("private-meal-desc");
    const desc = descInput.value.trim();
    if (!desc) return;

    const today = getTodayIso();
    if (!store.privateMealNotes) store.privateMealNotes = { simone: {}, angela: {} };
    if (!store.privateMealNotes[uid]) store.privateMealNotes[uid] = {};
    if (!Array.isArray(store.privateMealNotes[uid][today])) store.privateMealNotes[uid][today] = [];

    store.privateMealNotes[uid][today].unshift({
      id: `pm-${Date.now()}`,
      slot,
      grams,
      desc
    });

    descInput.value = "";
    document.getElementById("private-meal-grams").value = "";
    persistLocal();
    renderPrivateWeightAndMeals();
    await syncSharedStateToCloud();
    showToast("🍽️ Pasto salvato nel tuo diario privato!");
  });
}

function initGroceryEvents() {
  document.getElementById("grocery-add-form")?.addEventListener("submit", async (e) => {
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
    showToast(`🛒 Aggiunto "${name}" alla spesa!`);
  });

  document.getElementById("grocery-reset-btn")?.addEventListener("click", async () => {
    store.grocery.forEach((g) => (g.checked = false));
    persistLocal();
    renderGrocery();
    await upsertManyGroceryCloud(store.grocery);
    showToast("🛒 Spunte azzerate per la nuova spesa!");
  });
}

// ============================================================================
// TAB 4 (MIO SPAZIO): SCHEDA PERSONALE PRIVATA + BOT + STILE + IDEE + ADMIN
// ============================================================================
const BOT_STEPS = [
  {
    key: "mood_mode",
    ask: (p) => `Ciao ${p.display_name} ${p.avatar_emoji}! Come ti senti oggi?`,
    quick: [
      { label: "🔥 Modalità Fenice", value: "phoenix" },
      { label: "🫂 Modalità Soft", value: "survival" }
    ],
    apply: (p, val) => {
      p.mood_mode = val.toLowerCase().includes("soft") || val.toLowerCase().includes("soprav") || val === "survival"
        ? "survival"
        : "phoenix";
    }
  },
  {
    key: "energy_level",
    ask: () => "Livello di energia oggi da 1 a 10?",
    quick: [
      { label: "⚡ 9/10 Top", value: "9" },
      { label: "😊 7/10 Buona", value: "7" },
      { label: "🔋 5/10 Media", value: "5" },
      { label: "🪫 3/10 Stanc@", value: "3" }
    ],
    apply: (p, val) => {
      const n = parseInt(String(val).replace(/\D/g, ""), 10);
      p.energy_level = Math.min(10, Math.max(1, isNaN(n) ? 7 : n));
    }
  },
  {
    key: "goal_text",
    ask: () => "Qual è il tuo obiettivo principale in questo periodo?",
    quick: [
      { label: "✨ Più tono & leggerezza", value: "Ritrovare tono, leggerezza ed energia costante." },
      { label: "💪 Definizione & forza", value: "Scendere di massa grassa mantenendo forza." },
      { label: "🌿 Benessere & costanza", value: "Allenarmi con costanza, dormire bene e mangiare pulito." }
    ],
    apply: (p, val) => {
      p.goal_text = val;
    }
  },
  {
    key: "diet_likes",
    ask: () => "Quali cibi sani ti va di mangiare più spesso questa settimana?",
    quick: [
      { label: "🐟 Pesce, verdure & avocado", value: "Pesce fresco, verdure di stagione, avocado, riso venere" },
      { label: "🍗 Pollo, uova & patate", value: "Pollo, uova, pasta integrale, patate al forno" },
      { label: "🥗 Bowl fresche & legumi", value: "Bowl mediterranee, ceci, ricotta, frutta secca" }
    ],
    apply: (p, val) => {
      p.diet_likes = val;
    }
  },
  {
    key: "status_note",
    ask: (p) => `Ultimo step! Lascia un messaggino per ${p.user_id === "angela" ? "Simone 🥊" : "Angela 🩺"}:`,
    quick: [
      { label: "🔥 Oggi spacchiamo insieme!", value: "Oggi spacchiamo insieme! 🔥" },
      { label: "🫂 Giornata tosta, coccole stasera", value: "Giornata intensa, stasera coccole e cena tranquilla 🫂" },
      { label: "⛰️ Weekend in collina insieme!", value: "Questo weekend andiamo in collina insieme! ⛰️" }
    ],
    apply: (p, val) => {
      p.status_note = val;
    }
  }
];

let botStepIndex = 0;

function appendBotBubble(text, who = "bot") {
  const box = document.getElementById("bot-messages");
  if (!box) return;
  const div = document.createElement("div");
  div.className = `chat-bubble ${who}`;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function renderBotStep() {
  const profile = store.profiles[profileTargetUser];
  const quickBox = document.getElementById("bot-quick-replies");
  if (!quickBox) return;
  quickBox.innerHTML = "";

  if (botStepIndex >= BOT_STEPS.length) {
    appendBotBubble(
      `Fatto ${profile.display_name}! 🎉 Ho salvato e sincronizzato il tuo profilo.`,
      "bot"
    );
    const restartChip = document.createElement("button");
    restartChip.type = "button";
    restartChip.className = "quick-chip";
    restartChip.textContent = "🔄 Aggiorna di nuovo";
    restartChip.addEventListener("click", () => startBotSession(profileTargetUser));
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

  const profile = store.profiles[profileTargetUser];
  BOT_STEPS[botStepIndex].apply(profile, val);
  persistLocal();
  populateDirectProfileForm();
  renderTodayPartnerCard();
  renderRoutineDay();
  syncModeButtonsUI();

  botStepIndex += 1;

  if (botStepIndex >= BOT_STEPS.length) {
    scene3dController.pulse();
    const synced = await upsertProfileCloud(profile);
    showToast(
      synced
        ? `🤖 Profilo di ${profile.display_name} sincronizzato!`
        : `🤖 Profilo di ${profile.display_name} salvato in locale!`
    );
  }
  setTimeout(renderBotStep, 180);
}

function startBotSession(uid) {
  // Sicurezza privacy: se non sei in modalità Admin, puoi sempre vedere/editare solo il tuo profilo
  profileTargetUser = isAdminActive() ? uid : activeUser;
  botStepIndex = 0;

  const p = store.profiles[profileTargetUser];
  const sub = document.getElementById("bot-subtitle");
  if (sub) sub.textContent = `Profilo: ${p.display_name}`;

  const msgBox = document.getElementById("bot-messages");
  if (msgBox) msgBox.innerHTML = "";
  populateDirectProfileForm();
  renderBotStep();
}

function populateDirectProfileForm() {
  // Privacy enforcement: fuori da Admin mostra sempre solo activeUser
  if (!isAdminActive()) {
    profileTargetUser = activeUser;
  }
  const p = store.profiles[profileTargetUser];
  const partnerName = store.profiles[getPartnerId(profileTargetUser)].display_name;

  document.getElementById("personal-space-title").textContent =
    `${store.profiles[activeUser].avatar_emoji} Spazio di ${store.profiles[activeUser].display_name}`;

  document.getElementById("profile-form-title").textContent =
    profileTargetUser === activeUser
      ? `${p.avatar_emoji} La Mia Scheda (${p.display_name})`
      : `👑 Admin · Scheda di ${p.display_name}`;

  document.getElementById("profile-privacy-note").textContent =
    profileTargetUser === activeUser
      ? "I tuoi dati personali restano nel tuo spazio privato."
      : `Stai modificando la scheda di ${p.display_name} in Modalità Admin.`;

  document.getElementById("pf-note-label").textContent =
    `Messaggino per ${partnerName} (appare in Home sul suo telefono)`;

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
  document.getElementById("bot-restart-btn")?.addEventListener("click", () => startBotSession(profileTargetUser));

  document.getElementById("bot-chat-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("bot-chat-input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    handleBotAnswer(text, text);
  });

  document.getElementById("pf-energy")?.addEventListener("input", (e) => {
    document.getElementById("pf-energy-val").textContent = e.target.value;
  });

  document.getElementById("profile-direct-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = store.profiles[profileTargetUser];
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
    renderTodayPartnerCard();
    renderAdminSection();
    scene3dController.pulse();
    const synced = await upsertProfileCloud(p);
    showToast(synced ? `💾 Scheda di ${p.display_name} salvata e sincronizzata!` : `💾 Scheda salvata in locale!`);
  });
}

// ============================================================================
// BACHECA IDEE
// ============================================================================
function renderIdeas() {
  const list = document.getElementById("ideas-list");
  if (!list) return;
  list.innerHTML = "";

  const ideas = store.ideas || [];
  const openCount = ideas.filter((i) => i.status !== "done").length;
  const badge = document.getElementById("ideas-open-badge");
  if (badge) badge.textContent = `${openCount} da fare`;

  const filtered = ideas.filter((i) => {
    if (activeIdeasFilter === "open") return i.status !== "done";
    if (activeIdeasFilter === "done") return i.status === "done";
    return true;
  });

  if (!filtered.length) {
    list.innerHTML = `<div class="card-sub">Nessuna osservazione o idea in questa vista.</div>`;
    return;
  }

  filtered.forEach((idea) => {
    const isDone = idea.status === "done";
    const who = idea.author === "simone" ? "🥊 Simone" : idea.author === "angela" ? "🩺 Angela" : "🔥 Coppia";
    const row = document.createElement("div");
    row.className = `check-row ${isDone ? "done" : ""}`;
    row.style.alignItems = "flex-start";
    row.innerHTML = `
      <div class="check-left" style="align-items:flex-start;flex:1;">
        <span class="check-box-ui" style="margin-top:2px;">${isDone ? "✓" : "💡"}</span>
        <div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px;">
            <span class="eyebrow-tag ${isDone ? "teal" : ""}">${escapeHtml(idea.category)}</span>
            <span style="font-size:0.78rem;color:var(--text-muted);">${who} · ${escapeHtml(idea.created_at || "")}</span>
          </div>
          <div style="font-size:0.92rem;font-weight:500;${isDone ? "text-decoration:line-through;opacity:0.65;" : ""}">${escapeHtml(idea.text)}</div>
        </div>
      </div>
      <button type="button" class="g-del" title="Elimina">✕</button>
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
  document.querySelectorAll(".ideas-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeIdeasFilter = btn.dataset.ideasFilter || "all";
      document.querySelectorAll(".ideas-filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderIdeas();
    });
  });

  document.getElementById("idea-add-form")?.addEventListener("submit", async (e) => {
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
    const synced = await syncSharedStateToCloud();
    showToast(synced ? "💡 Salvata su Supabase (pronta per il Vault Virgo)!" : "💡 Salvata in locale!");
  });
}

// ============================================================================
// STILE PERSONALE, ALLENAMENTI CUSTOM & ADMIN CONTROLS
// ============================================================================
function initPersonalizationAndAdminEvents() {
  document.querySelectorAll(".accent-swatch").forEach((sw) => {
    sw.addEventListener("click", async () => {
      const accent = sw.dataset.accent;
      store.userPrefs[activeUser] = { ...(store.userPrefs[activeUser] || {}), accent };
      persistLocal();
      applyUserPersonalization();
      await syncSharedStateToCloud();
      showToast(`🎨 Colore aggiornato per ${store.profiles[activeUser].display_name}!`);
    });
  });

  document.getElementById("personal-mantra-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = document.getElementById("personal-mantra-input").value.trim();
    store.userPrefs[activeUser] = { ...(store.userPrefs[activeUser] || {}), mantra: val || "🔥 Modalità Fenice" };
    persistLocal();
    applyUserPersonalization();
    await syncSharedStateToCloud();
    showToast("✨ Motto salvato!");
  });

  document.getElementById("custom-workout-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("cw-title").value.trim();
    const duration = document.getElementById("cw-duration").value.trim() || "30 min";
    const exRaw = document.getElementById("cw-exercises").value.trim();
    const scope = document.getElementById("cw-owner").value;
    if (!title || !exRaw) return;

    const owner = scope === "coppia" ? "coppia" : activeUser;
    const newWorkout = {
      id: `cw-${Date.now()}`,
      owner,
      tag: owner === "coppia" ? "🔥 INSIEME · CUSTOM" : `${store.profiles[activeUser].display_name.toUpperCase()} · PERSONALE`,
      title,
      duration,
      intensity: "Su misura",
      kcal: "Custom",
      emoji: owner === "coppia" ? "🔥" : store.profiles[activeUser].avatar_emoji,
      summary: owner === "coppia" ? "Allenamento condiviso aggiunto in app." : `Allenamento personale di ${store.profiles[activeUser].display_name}.`,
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
    await syncSharedStateToCloud();
    showToast(owner === "coppia" ? "🔥 Allenamento condiviso salvato!" : "✅ Allenamento personale salvato!");
  });

  // Toggle Modalità Admin (solo Simone)
  document.getElementById("toggle-admin-btn")?.addEventListener("click", () => {
    if (!isSimone()) return;
    adminMode = !adminMode;
    if (!adminMode) profileTargetUser = activeUser;
    renderAdminSection();
    populateDirectProfileForm();
    renderPrivateWeightAndMeals();
    showToast(adminMode ? "👑 Modalità Admin attivata" : "Modalità Admin chiusa");
  });

  document.getElementById("close-admin-btn")?.addEventListener("click", () => {
    adminMode = false;
    profileTargetUser = activeUser;
    renderAdminSection();
    populateDirectProfileForm();
    renderPrivateWeightAndMeals();
  });

  document.getElementById("admin-switch-inspect-btn")?.addEventListener("click", () => {
    if (!isAdminActive()) return;
    profileTargetUser = profileTargetUser === "angela" ? "simone" : "angela";
    renderAdminSection();
    startBotSession(profileTargetUser);
    renderPrivateWeightAndMeals();
    showToast(`🔍 Scheda attiva: ${store.profiles[profileTargetUser].display_name}`);
  });

  document.getElementById("manager-shared-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isAdminActive()) return;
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
    renderAdminSection();
    renderDailyMenu();
    const synced = await syncSharedStateToCloud();
    showToast(synced ? "👑 Aggiornamento pubblicato per entrambi!" : "👑 Salvato in locale!");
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

  pill?.classList.remove("live", "error");
  if (status === "connected") {
    pill?.classList.add("live");
    if (label) label.textContent = "Live";
    if (modalStatus) modalStatus.textContent = "✅ Connesso a Supabase Realtime! Tutto si sincronizza tra i vostri telefoni.";
  } else if (status === "error") {
    pill?.classList.add("error");
    if (label) label.textContent = "Errore";
    if (modalStatus) modalStatus.textContent = `⚠️ Errore connessione: ${error}`;
  } else {
    if (label) label.textContent = "Locale";
    if (modalStatus) modalStatus.textContent = "🟡 Modalità Locale. Inserisci URL e chiave Supabase per sincronizzare in tempo reale.";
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
    if (Array.isArray(cloud.state?.fridgeItems)) {
      store.fridgeItems = cloud.state.fridgeItems;
    }
    if (cloud.state?.dailyMealsLog) {
      store.dailyMealsLog = cloud.state.dailyMealsLog;
    }
    if (cloud.state?.privateWeightLog) {
      store.privateWeightLog = {
        simone: Array.isArray(cloud.state.privateWeightLog.simone) ? cloud.state.privateWeightLog.simone : [],
        angela: Array.isArray(cloud.state.privateWeightLog.angela) ? cloud.state.privateWeightLog.angela : []
      };
    }
    if (cloud.state?.privateMealNotes) {
      store.privateMealNotes = {
        simone: cloud.state.privateMealNotes.simone || {},
        angela: cloud.state.privateMealNotes.angela || {}
      };
    }
    persistLocal();
    renderAllViews();
    if (!silent) showToast("☁️ Dati aggiornati!");
  } catch (err) {
    console.error("[PHOENIX] Errore pullCloudIntoStore:", err);
  }
}

async function connectSupabase() {
  await initSupabaseSync(async (table) => {
    await pullCloudIntoStore(true);
    const labelMap = {
      profiles: "💌 Nuovo aggiornamento dal partner!",
      checkins: "✅ Check-in aggiornato!",
      grocery: "🛒 Lista spesa aggiornata!",
      state: "💡 Aggiornamento condiviso ricevuto!"
    };
    showToast(labelMap[table] || "☁️ Sincronizzato!");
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

  document.getElementById("sync-status-btn")?.addEventListener("click", openModal);
  document.getElementById("sync-modal-close")?.addEventListener("click", () => modal.classList.remove("open"));
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("open");
  });

  document.getElementById("supabase-config-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = document.getElementById("sb-url-input").value.trim();
    const key = document.getElementById("sb-key-input").value.trim();
    const pin = document.getElementById("couple-pin-input").value.trim();
    if (/^\d{4}$/.test(pin)) localStorage.setItem("phoenix_pin", pin);
    saveRuntimeSupabaseConfig(url, key);
    await connectSupabase();
    if (getSyncStatus().connected) showToast("✅ Supabase Realtime connesso!");
  });

  document.getElementById("seed-cloud-btn")?.addEventListener("click", async () => {
    if (!getSyncStatus().connected) {
      showToast("⚠️ Connetti prima Supabase.");
      return;
    }
    await upsertProfileCloud(store.profiles.simone);
    await upsertProfileCloud(store.profiles.angela);
    await upsertManyGroceryCloud(store.grocery);
    await upsertCheckinCloud(getOrCreateTodayCheckin(activeUser));
    await syncSharedStateToCloud();
    showToast("⬆️ Dati inviati al cloud!");
  });

  document.getElementById("export-virgo-btn")?.addEventListener("click", () => {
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
    showToast("📥 Snapshot JSON scaricato!");
  });
}

// ============================================================================
// RENDER GENERALE & BOOTSTRAP
// ============================================================================
function renderAllViews() {
  const me = store.profiles[activeUser];
  const pillEmoji = document.getElementById("active-user-pill-emoji");
  const pillName = document.getElementById("active-user-pill-name");
  if (pillEmoji) pillEmoji.textContent = me.avatar_emoji;
  if (pillName) pillName.textContent = me.display_name;

  renderTodayPartnerCard();
  renderDaysStrip();
  renderRoutineDay();
  renderCheckinPanel();
  renderWorkouts();
  renderDailyMenu();
  renderRecipes();
  renderGrocery();
  renderDayMealBalancer();
  renderFridgeAndSmartRecipes();
  renderPortionCalculator();
  renderIdeas();
  applyUserPersonalization();
  renderAdminSection();
  populateDirectProfileForm();
  renderPrivateWeightAndMeals();
  syncModeButtonsUI();
}

async function bootstrap() {
  // Tema salvato
  if (localStorage.getItem("phoenix_theme") === "light") {
    document.body.classList.add("light-mode");
    document.getElementById("theme-toggle-btn").textContent = "🌙";
  }

  document.getElementById("theme-toggle-btn")?.addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light-mode");
    localStorage.setItem("phoenix_theme", isLight ? "light" : "dark");
    document.getElementById("theme-toggle-btn").textContent = isLight ? "🌙" : "☀️";
  });

  document.querySelectorAll(".mode-switch-btn").forEach((btn) => {
    btn.addEventListener("click", () => setMoodMode(btn.dataset.mode));
  });

  document.querySelectorAll(".workout-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWorkoutFilter = btn.dataset.filter;
      document.querySelectorAll(".workout-filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderWorkouts();
    });
  });

  initNavigation();
  initPinGate();
  initSwitchUserModal();
  initQuickNoteEvents();
  initCheckinEvents();
  initTimerControls();
  initGroceryEvents();
  initDayMealBalancerEvents();
  initFridgeEvents();
  initPortionCalculatorEvents();
  initPrivateWeightAndMealsEvents();
  initIdeasEvents();
  initPersonalizationAndAdminEvents();
  initBotAndProfileEvents();
  initSyncModal();

  renderAllViews();
  startBotSession(activeUser);

  // Sfondo 3D discreto (leggerissimo)
  scene3dController = await initPhoenix3D(document.getElementById("phoenix-3d-canvas"));
  syncModeButtonsUI();

  await connectSupabase();
}

bootstrap();
