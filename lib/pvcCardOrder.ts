// lib/pvcCardOrder.ts
import { supabase } from "@/lib/supabaseClient";

export const PVC_CARD_PRICE = 100;
export const MAX_DELIVERY_RADIUS_KM = 10;

// ✅ দোকানের আসল latitude এবং longitude সেট করা আছে
export const BASE_LOCATION = {
  label: "SutraNet Local Hub (10 km Service Zone)",
  lat: 22.672346258154878,
  lng: 88.45416058085216,
};

export interface GeoCoords {
  lat: number;
  lng: number;
}

export interface PvcOrderRecord {
  orderId: string;
  profileKey: string;
  kagazId: string;
  profileType: "individual" | "organization";
  recipientName: string;
  phone: string;
  address: string;
  pincode: string;
  coords?: GeoCoords;
  distanceKm?: number;
  amount: number;
  status: "Order Placed" | "Cancelled";
  createdAt: string;
}

const STORAGE_PREFIX = "sutranet_pvc_order_v1_";
const ORDERS_TABLE = "pvc_card_orders";

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * দুটি GPS পয়েন্টের মধ্যে কিলোমিটারে দূরত্ব মাপে (Haversine formula)
 */
export function calculateDistanceKm(from: GeoCoords, to: GeoCoords): number {
  const earthRadiusKm = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(from.lat)) *
      Math.cos(toRad(to.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((earthRadiusKm * c).toFixed(2));
}

export function isWithinDeliveryRadius(distanceKm: number): boolean {
  return distanceKm <= MAX_DELIVERY_RADIUS_KM;
}

function buildStorageKey(profileKey: string): string {
  return `${STORAGE_PREFIX}${profileKey.trim().toLowerCase()}`;
}

function mapDbRowToOrder(row: Record<string, unknown>): PvcOrderRecord {
  const hasLat = typeof row.lat === "number";
  const hasLng = typeof row.lng === "number";

  return {
    orderId: String(row.order_id || ""),
    profileKey: String(row.profile_key || ""),
    kagazId: String(row.kagaz_id || ""),
    profileType:
      row.profile_type === "organization" ? "organization" : "individual",
    recipientName: String(row.recipient_name || ""),
    phone: String(row.phone || ""),
    address: String(row.address || ""),
    pincode: String(row.pincode || ""),
    coords:
      hasLat && hasLng
        ? { lat: row.lat as number, lng: row.lng as number }
        : undefined,
    distanceKm:
      typeof row.distance_km === "number" ? row.distance_km : undefined,
    amount: typeof row.amount === "number" ? row.amount : PVC_CARD_PRICE,
    status: row.status === "Cancelled" ? "Cancelled" : "Order Placed",
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function cacheOrderLocally(order: PvcOrderRecord): void {
  if (typeof window === "undefined") return;
  try {
    if (order.profileKey) {
      localStorage.setItem(
        buildStorageKey(order.profileKey),
        JSON.stringify(order),
      );
    }
    if (order.kagazId) {
      localStorage.setItem(
        buildStorageKey(order.kagazId),
        JSON.stringify(order),
      );
    }
  } catch (err) {
    console.error("Failed to cache PVC order locally:", err);
  }
}

function clearLocalOrderCache(profileKey?: string, kagazId?: string): void {
  if (typeof window === "undefined") return;
  try {
    if (profileKey?.trim()) {
      localStorage.removeItem(buildStorageKey(profileKey));
    }
    if (kagazId?.trim()) {
      localStorage.removeItem(buildStorageKey(kagazId));
    }
  } catch (err) {
    console.error("Failed to clear local PVC order cache:", err);
  }
}

function readLocalOrder(key?: string): PvcOrderRecord | null {
  if (typeof window === "undefined" || !key?.trim()) {
    return null;
  }
  try {
    const raw = localStorage.getItem(buildStorageKey(key));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PvcOrderRecord;
    if (parsed.status === "Cancelled") return null;
    return parsed;
  } catch (err) {
    console.error("Failed to read cached PVC order:", err);
    return null;
  }
}

/**
 * কোনো প্রোফাইল বা কার্ডের সর্বশেষ রেকর্ড (Cancelled সহ) খুঁজে বের করে
 */
async function findLatestOrderRecord(
  profileKey?: string,
  kagazId?: string,
): Promise<PvcOrderRecord | null> {
  const cleanProfile = (profileKey || "").trim();
  const cleanCard = (kagazId || "").trim();

  if (!cleanProfile && !cleanCard) return null;

  try {
    let query = supabase.from(ORDERS_TABLE).select("*");

    if (cleanProfile && cleanCard && cleanProfile !== cleanCard) {
      query = query.or(
        `profile_key.eq.${cleanProfile},kagaz_id.eq.${cleanCard}`,
      );
    } else {
      const target = cleanProfile || cleanCard;
      query = query.or(`profile_key.eq.${target},kagaz_id.eq.${target}`);
    }

    const { data, error } = await query
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      return mapDbRowToOrder(data as Record<string, unknown>);
    }
  } catch (err) {
    console.error("Supabase latest PVC order lookup failed:", err);
  }

  return null;
}

/**
 * অ্যাক্টিভ (নন-ক্যানসেলড) PVC কার্ড অর্ডার আছে কি না চেক করে
 */
export async function getExistingPvcOrder(
  profileKey?: string,
  kagazId?: string,
): Promise<PvcOrderRecord | null> {
  const latest = await findLatestOrderRecord(profileKey, kagazId);
  if (latest) {
    if (latest.status === "Cancelled") {
      clearLocalOrderCache(profileKey, kagazId);
      return null;
    }
    cacheOrderLocally(latest);
    return latest;
  }

  for (const k of [profileKey, kagazId]) {
    const localMatch = readLocalOrder(k);
    if (localMatch) return localMatch;
  }

  return null;
}

/**
 * অ্যাক্টিভ অর্ডার না থাকলে নতুন অর্ডার সেভ করে; আগে Cancelled থাকলে সেই রো-টাই আবার Order Placed করে আপডেট করে
 */
export async function saveOneTimePvcOrder(
  input: Omit<PvcOrderRecord, "orderId" | "amount" | "status" | "createdAt">,
): Promise<{ ok: boolean; order?: PvcOrderRecord; error?: string }> {
  const cleanKey = input.profileKey.trim();
  const cleanKagazId = (input.kagazId || cleanKey).trim();

  if (!cleanKey) {
    return { ok: false, error: "Profile identifier is missing." };
  }

  const latestRecord = await findLatestOrderRecord(cleanKey, cleanKagazId);
  if (latestRecord && latestRecord.status !== "Cancelled") {
    cacheOrderLocally(latestRecord);
    return {
      ok: false,
      order: latestRecord,
      error: "You already have an active PVC card order.",
    };
  }

  const nowIso = new Date().toISOString();

  try {
    // আগে Cancelled করা রেকর্ড থাকলে নতুন রো না বানিয়ে সেটাই আবার Order Placed করে আপডেট করি
    if (latestRecord && latestRecord.status === "Cancelled") {
      const { data, error } = await supabase
        .from(ORDERS_TABLE)
        .update({
          profile_key: cleanKey,
          kagaz_id: cleanKagazId,
          profile_type: input.profileType,
          recipient_name: input.recipientName,
          phone: input.phone,
          address: input.address,
          pincode: input.pincode || "",
          lat: input.coords?.lat ?? null,
          lng: input.coords?.lng ?? null,
          distance_km: input.distanceKm ?? null,
          amount: PVC_CARD_PRICE,
          status: "Order Placed",
          created_at: nowIso,
        })
        .eq("order_id", latestRecord.orderId)
        .select("*")
        .single();

      if (error) {
        console.error("Failed to re-activate cancelled PVC order:", error);
        return {
          ok: false,
          error: "Could not re-place your order right now. Please try again.",
        };
      }

      const reactivated = data
        ? mapDbRowToOrder(data as Record<string, unknown>)
        : {
            ...input,
            profileKey: cleanKey,
            kagazId: cleanKagazId,
            orderId: latestRecord.orderId,
            amount: PVC_CARD_PRICE,
            status: "Order Placed" as const,
            createdAt: nowIso,
          };

      cacheOrderLocally(reactivated);
      return { ok: true, order: reactivated };
    }

    // একদম প্রথমবার অর্ডার হলে নতুন রো সেভ করি
    const orderId = `PVC-${Date.now().toString().slice(-6)}`;
    const record: PvcOrderRecord = {
      ...input,
      profileKey: cleanKey,
      kagazId: cleanKagazId,
      orderId,
      amount: PVC_CARD_PRICE,
      status: "Order Placed",
      createdAt: nowIso,
    };

    const { data, error } = await supabase
      .from(ORDERS_TABLE)
      .insert([
        {
          order_id: record.orderId,
          profile_key: record.profileKey,
          kagaz_id: record.kagazId,
          profile_type: record.profileType,
          recipient_name: record.recipientName,
          phone: record.phone,
          address: record.address,
          pincode: record.pincode || "",
          lat: record.coords?.lat ?? null,
          lng: record.coords?.lng ?? null,
          distance_km: record.distanceKm ?? null,
          amount: record.amount,
          status: record.status,
          created_at: record.createdAt,
        },
      ])
      .select("*")
      .single();

    if (error) {
      console.error("Failed to insert PVC order into Supabase:", error);
      return {
        ok: false,
        error: "Could not save your order to the server. Please try again.",
      };
    }

    const savedOrder = data
      ? mapDbRowToOrder(data as Record<string, unknown>)
      : record;

    cacheOrderLocally(savedOrder);
    return { ok: true, order: savedOrder };
  } catch (err) {
    console.error("Unexpected error saving PVC order:", err);
    return { ok: false, error: "Could not save your order right now." };
  }
}

/**
 * অর্ডার ক্যানসেল করে Supabase-এ স্ট্যাটাস 'Cancelled' করে এবং লোকাল ক্যাশ পরিষ্কার করে
 */
export async function cancelPvcOrder(
  order: PvcOrderRecord,
): Promise<{ ok: boolean; error?: string }> {
  if (!order.orderId) {
    return { ok: false, error: "Order ID is missing." };
  }

  try {
    const { error } = await supabase
      .from(ORDERS_TABLE)
      .update({ status: "Cancelled" })
      .eq("order_id", order.orderId);

    if (error) {
      console.error("Failed to cancel PVC order in Supabase:", error);
      return {
        ok: false,
        error: "Could not cancel order right now. Please try again.",
      };
    }

    clearLocalOrderCache(order.profileKey, order.kagazId);
    return { ok: true };
  } catch (err) {
    console.error("Unexpected error cancelling PVC order:", err);
    return { ok: false, error: "Could not cancel order right now." };
  }
}

/**
 * অ্যাডমিন ভিউয়ের জন্য pvc_card_orders টেবিল থেকে সব অর্ডার আনে
 */
export async function getAllPvcOrders(): Promise<{
  data: PvcOrderRecord[];
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from(ORDERS_TABLE)
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch PVC orders:", error);
      return { data: [], error: "Could not load PVC card orders." };
    }

    const mapped = Array.isArray(data)
      ? data.map((row) => mapDbRowToOrder(row as Record<string, unknown>))
      : [];

    return { data: mapped };
  } catch (err) {
    console.error("Unexpected error fetching PVC orders:", err);
    return { data: [], error: "Could not load PVC card orders." };
  }
}

/**
 * অ্যাডমিন থেকে অর্ডারের স্ট্যাটাস ('Order Placed' বা 'Cancelled') আপডেট করে
 */
export async function updatePvcOrderStatus(
  orderId: string,
  status: "Order Placed" | "Cancelled",
): Promise<{ ok: boolean; error?: string }> {
  if (!orderId) {
    return { ok: false, error: "Order ID is missing." };
  }

  try {
    const { error } = await supabase
      .from(ORDERS_TABLE)
      .update({ status })
      .eq("order_id", orderId);

    if (error) {
      console.error("Failed to update PVC order status:", error);
      return { ok: false, error: "Could not update order status." };
    }

    return { ok: true };
  } catch (err) {
    console.error("Unexpected error updating PVC order status:", err);
    return { ok: false, error: "Could not update order status." };
  }
}