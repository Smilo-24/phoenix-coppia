/**
 * config.js — Configurazione di default per PHOENIX (Simone & Angela)
 *
 * Puoi inserire URL e Anon Key di Supabase qui prima del deploy su GitHub Pages,
 * OPPURE inserirli direttamente dall'app cliccando sull'icona "Cloud Sync" nell'header
 * (verranno salvati nel browser/telefono di entrambi).
 */
export const PHOENIX_CONFIG = {
  appName: "PHOENIX",
  subtitle: "Simone & Angela — Risorgiamo dalle Ceneri",
  defaultPin: "2025", // Settembre 2025 — modificabile dalle impostazioni
  supabaseUrl: "https://kfbgdmvuspwwxxlnllam.supabase.co",
  supabaseAnonKey: "sb_publishable_dYd6NjT8QxA3NZdP1cic1w_u5IDNbhf"
};

export function getRuntimeSupabaseConfig() {
  const savedUrl = localStorage.getItem("phoenix_sb_url") || "";
  const savedKey = localStorage.getItem("phoenix_sb_key") || "";
  return {
    url: (savedUrl || PHOENIX_CONFIG.supabaseUrl || "").trim().replace(/\/$/, ""),
    anonKey: (savedKey || PHOENIX_CONFIG.supabaseAnonKey || "").trim()
  };
}

export function saveRuntimeSupabaseConfig(url, anonKey) {
  localStorage.setItem("phoenix_sb_url", (url || "").trim().replace(/\/$/, ""));
  localStorage.setItem("phoenix_sb_key", (anonKey || "").trim());
}

export function getCouplePin() {
  return localStorage.getItem("phoenix_pin") || PHOENIX_CONFIG.defaultPin;
}
