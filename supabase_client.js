/**
 * supabase_client.js — Motore di Sincronizzazione Live (Supabase Realtime + Fallback Locale)
 *
 * Funziona SUBITO offline/locale tramite localStorage.
 * Appena Simone o Angela inseriscono Supabase URL + Anon Key:
 * - Carica i dati dal cloud
 * - Sincronizza ogni modifica in tempo reale tra i due telefoni via WebSocket
 */
import { getRuntimeSupabaseConfig } from "./config.js";

let client = null;
let realtimeChannel = null;
let connectionStatus = "local"; // 'local' | 'connecting' | 'connected' | 'error'
let lastError = "";

export function getSyncStatus() {
  return { status: connectionStatus, error: lastError, connected: connectionStatus === "connected" };
}

export async function initSupabaseSync(onRemoteChange) {
  const { url, anonKey } = getRuntimeSupabaseConfig();
  if (!url || !anonKey) {
    connectionStatus = "local";
    lastError = "";
    return { connected: false, status: "local" };
  }

  connectionStatus = "connecting";
  try {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    client = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // Verifica rapida lettura tabella profili
    const { error } = await client.from("phoenix_profiles").select("user_id").limit(1);
    if (error) {
      throw new Error(error.message || "Tabella non trovata: esegui supabase_schema.sql su Supabase.");
    }

    connectionStatus = "connected";
    lastError = "";

    // Sottoscrizione Realtime su tutte le tabelle PHOENIX
    if (realtimeChannel) {
      await client.removeChannel(realtimeChannel);
    }
    realtimeChannel = client
      .channel("phoenix-live-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "phoenix_profiles" }, (payload) => {
        onRemoteChange?.("profiles", payload);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "phoenix_checkins" }, (payload) => {
        onRemoteChange?.("checkins", payload);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "phoenix_grocery" }, (payload) => {
        onRemoteChange?.("grocery", payload);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "phoenix_state" }, (payload) => {
        onRemoteChange?.("state", payload);
      })
      .subscribe();

    return { connected: true, status: "connected" };
  } catch (err) {
    console.error("[PHOENIX Supabase] Errore connessione:", err);
    client = null;
    connectionStatus = "error";
    lastError = err?.message || String(err);
    return { connected: false, status: "error", error: lastError };
  }
}

export async function fetchAllFromSupabase() {
  if (!client || connectionStatus !== "connected") return null;
  const [profilesRes, checkinsRes, groceryRes, stateRes] = await Promise.all([
    client.from("phoenix_profiles").select("*"),
    client.from("phoenix_checkins").select("*").order("checkin_date", { ascending: false }).limit(30),
    client.from("phoenix_grocery").select("*").order("category", { ascending: true }),
    client.from("phoenix_state").select("*").eq("id", "current").maybeSingle()
  ]);

  if (profilesRes.error) throw profilesRes.error;
  return {
    profiles: profilesRes.data || [],
    checkins: checkinsRes.data || [],
    grocery: groceryRes.data || [],
    state: stateRes.data?.data || null
  };
}

export async function upsertProfileCloud(profile) {
  if (!client || connectionStatus !== "connected") return false;
  const payload = {
    user_id: profile.user_id,
    display_name: profile.display_name,
    avatar_emoji: profile.avatar_emoji,
    role_label: profile.role_label || "",
    goal_text: profile.goal_text || "",
    current_weight: profile.current_weight === "" ? null : profile.current_weight,
    target_weight: profile.target_weight === "" ? null : profile.target_weight,
    energy_level: Number(profile.energy_level) || 7,
    mood_mode: profile.mood_mode || "phoenix",
    status_note: profile.status_note || "",
    favorite_sports: profile.favorite_sports || [],
    weekly_workout_target: Number(profile.weekly_workout_target) || 3,
    diet_likes: profile.diet_likes || "",
    diet_dislikes: profile.diet_dislikes || "",
    favorite_cheat_meal: profile.favorite_cheat_meal || "",
    weekly_shifts: profile.weekly_shifts || {}
  };
  const { error } = await client.from("phoenix_profiles").upsert(payload, { onConflict: "user_id" });
  if (error) {
    console.error("[PHOENIX] Errore upsertProfileCloud:", error);
    return false;
  }
  return true;
}

export async function upsertCheckinCloud(checkin) {
  if (!client || connectionStatus !== "connected") return false;
  const { error } = await client.from("phoenix_checkins").upsert(checkin, { onConflict: "id" });
  if (error) {
    console.error("[PHOENIX] Errore upsertCheckinCloud:", error);
    return false;
  }
  return true;
}

export async function upsertGroceryItemCloud(item) {
  if (!client || connectionStatus !== "connected") return false;
  const { error } = await client.from("phoenix_grocery").upsert(item, { onConflict: "id" });
  if (error) {
    console.error("[PHOENIX] Errore upsertGroceryItemCloud:", error);
    return false;
  }
  return true;
}

export async function upsertManyGroceryCloud(items) {
  if (!client || connectionStatus !== "connected" || !items?.length) return false;
  const { error } = await client.from("phoenix_grocery").upsert(items, { onConflict: "id" });
  if (error) {
    console.error("[PHOENIX] Errore upsertManyGroceryCloud:", error);
    return false;
  }
  return true;
}

export async function deleteGroceryItemCloud(id) {
  if (!client || connectionStatus !== "connected") return false;
  const { error } = await client.from("phoenix_grocery").delete().eq("id", id);
  return !error;
}

export async function upsertSharedStateCloud(dataObj, updatedBy = "coppia") {
  if (!client || connectionStatus !== "connected") return false;
  const { error } = await client.from("phoenix_state").upsert(
    { id: "current", data: dataObj, updated_by: updatedBy },
    { onConflict: "id" }
  );
  return !error;
}
