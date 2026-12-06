// app/auth/_utils/session.ts
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // ২৪ ঘণ্টা

export function createUserSession(
  id: string,
  kagazId: string,
  role: "individual" | "organization",
) {
  if (typeof window === "undefined") return;
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  localStorage.setItem("kagaz_active_id", id);
  localStorage.setItem("kagaz_card_id", kagazId);
  localStorage.setItem("kagaz_role", role);
  localStorage.setItem("kagaz_session_expires_at", expiresAt.toString());
}

export function getActiveSession() {
  if (typeof window === "undefined") return null;

  const id = localStorage.getItem("kagaz_active_id");
  const kagazId = localStorage.getItem("kagaz_card_id");
  const role = localStorage.getItem("kagaz_role") as
    | "individual"
    | "organization"
    | null;
  const expiresRaw = localStorage.getItem("kagaz_session_expires_at");

  if (!id || !role || !expiresRaw) return null;

  // ২৪ ঘণ্টা পেরিয়ে গেলে সেশন মুছে ফেলবে
  if (Date.now() > Number(expiresRaw)) {
    clearUserSession();
    return null;
  }

  return { id, kagazId, role };
}

export function clearUserSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("kagaz_active_id");
  localStorage.removeItem("kagaz_card_id");
  localStorage.removeItem("kagaz_role");
  localStorage.removeItem("kagaz_session_expires_at");
}
