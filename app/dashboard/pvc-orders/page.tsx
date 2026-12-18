// app/dashboard/pvc-orders/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Package,
  CheckCircle2,
  XCircle,
  Loader2,
  Lock,
  Unlock,
  KeyRound,
} from "lucide-react";
import {
  PvcOrderRecord,
  getAllPvcOrders,
  updatePvcOrderStatus,
} from "@/lib/pvcCardOrder";

type StatusFilter = "all" | "Order Placed" | "Cancelled";

const ADMIN_PIN = process.env.NEXT_PUBLIC_PVC_ADMIN_PIN?.trim() || "2026";
const UNLOCK_STORAGE_KEY = "sutranet_pvc_admin_unlocked_v1";

function readInitialUnlockState(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
}

export default function AdminPvcOrdersPage() {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(readInitialUnlockState);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  const [orders, setOrders] = useState<PvcOrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!isUnlocked) return;

    let active = true;

    async function fetchOrdersOnUnlock() {
      setLoading(true);
      setErrorMsg(null);
      const { data, error } = await getAllPvcOrders();
      if (!active) return;

      if (error) {
        setErrorMsg(error);
      } else {
        setOrders(data);
      }
      setLoading(false);
    }

    fetchOrdersOnUnlock();

    return () => {
      active = false;
    };
  }, [isUnlocked]);

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setPinError(null);
      setIsUnlocked(true);
      setPinInput("");
      if (typeof window !== "undefined") {
        sessionStorage.setItem(UNLOCK_STORAGE_KEY, "true");
      }
    } else {
      setPinError("Incorrect PIN. Please try again.");
    }
  };

  const handleLockPage = () => {
    setIsUnlocked(false);
    setPinInput("");
    setPinError(null);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMsg(null);

    const { data, error } = await getAllPvcOrders();
    if (error) {
      setErrorMsg(error);
    } else {
      setOrders(data);
    }

    setRefreshing(false);
  };

  const handleToggleStatus = async (order: PvcOrderRecord) => {
    const nextStatus =
      order.status === "Order Placed" ? "Cancelled" : "Order Placed";
    setUpdatingId(order.orderId);
    setErrorMsg(null);

    try {
      const res = await updatePvcOrderStatus(order.orderId, nextStatus);
      if (!res.ok) {
        setErrorMsg(res.error || "Could not update status.");
        return;
      }

      setOrders((prev) =>
        prev.map((item) =>
          item.orderId === order.orderId
            ? { ...item, status: nextStatus }
            : item,
        ),
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.orderId.toLowerCase().includes(q) ||
        item.kagazId.toLowerCase().includes(q) ||
        item.recipientName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.pincode.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const activeCount = orders.filter((o) => o.status === "Order Placed").length;
  const cancelledCount = orders.filter((o) => o.status === "Cancelled").length;

  const getMapsUrl = (order: PvcOrderRecord) => {
    if (order.coords?.lat && order.coords?.lng) {
      return `https://www.google.com/maps?q=${order.coords.lat},${order.coords.lng}`;
    }
    const destination = `${order.address} ${order.pincode}`.trim();
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-[#FDFCFB] text-neutral-950 py-8 px-3 sm:px-6 flex items-center justify-center">
        <div className="w-full max-w-sm bg-white border border-neutral-200/90 shadow-xs rounded-xs p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <Link
              href="/dashboard/individual"
              className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-neutral-600 hover:text-neutral-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </Link>

            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase bg-amber-50 text-amber-900 border border-amber-200 px-2 py-1 rounded-xs">
              <Lock className="h-3 w-3 text-amber-700" />
              <span>Protected</span>
            </span>
          </div>

          <div className="space-y-1.5 border-b border-neutral-100 pb-4">
            <h1 className="text-lg font-serif font-bold text-neutral-950 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Admin PIN Required</span>
            </h1>
            <p className="text-xs font-sans text-neutral-600 leading-relaxed">
              Enter your admin PIN to view PVC card orders and customer delivery
              details.
            </p>
          </div>

          <form onSubmit={handleUnlockSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-mono uppercase text-neutral-700 mb-1.5">
                Security PIN <span className="text-red-500 font-bold">*</span>
              </label>
              <input
                type="password"
                inputMode="numeric"
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter admin PIN"
                className="w-full border border-neutral-300 rounded-xs px-3 py-2.5 sm:py-2 text-base sm:text-xs font-mono focus:outline-none focus:border-neutral-900"
              />
            </div>

            {pinError && (
              <p className="text-xs font-mono text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xs">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-mono font-bold uppercase tracking-wider rounded-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Unlock className="h-3.5 w-3.5" />
              <span>Unlock Orders</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-neutral-950 py-4 sm:py-8 px-3 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Link
            href="/dashboard/individual"
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-neutral-700 hover:text-neutral-950 border border-neutral-200 bg-white px-3 py-2 rounded-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-neutral-800 hover:bg-neutral-100 border border-neutral-300 bg-white px-3 py-2 rounded-xs cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>

            <button
              type="button"
              onClick={handleLockPage}
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-red-700 hover:bg-red-600 hover:text-white border border-red-300 bg-red-50 px-3 py-2 rounded-xs cursor-pointer transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Lock</span>
            </button>
          </div>
        </div>

        {/* Title & Summary Cards */}
        <div className="bg-white border border-neutral-200/90 rounded-xs p-4 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-neutral-100 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-semibold block">
                PVC Card Fulfillment Desk
              </span>
              <h1 className="text-xl sm:text-2xl font-serif font-bold text-neutral-950">
                PVC Card Orders List
              </h1>
            </div>
            <p className="text-xs font-mono text-neutral-500">
              Total Orders:{" "}
              <strong className="text-neutral-900">{orders.length}</strong>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs font-mono">
            <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[10px] text-neutral-500 block">ALL</span>
              <strong className="text-sm sm:text-base text-neutral-950">
                {orders.length}
              </strong>
            </div>
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xs">
              <span className="text-[10px] text-emerald-700 block">PLACED</span>
              <strong className="text-sm sm:text-base text-emerald-900">
                {activeCount}
              </strong>
            </div>
            <div className="p-3 bg-red-50/70 border border-red-200 rounded-xs">
              <span className="text-[10px] text-red-700 block">CANCELLED</span>
              <strong className="text-sm sm:text-base text-red-900">
                {cancelledCount}
              </strong>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Card ID, Order ID, Name, Phone, Pincode..."
                className="w-full border border-neutral-300 rounded-xs pl-8 pr-3 py-2 text-base sm:text-xs focus:outline-none focus:border-neutral-900"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
              {(["all", "Order Placed", "Cancelled"] as StatusFilter[]).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-2 rounded-xs border uppercase cursor-pointer transition-colors ${
                      statusFilter === tab
                        ? "bg-neutral-950 text-white border-neutral-950 font-bold"
                        : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50"
                    }`}
                  >
                    {tab === "all"
                      ? "All"
                      : tab === "Order Placed"
                        ? "Placed"
                        : "Cancelled"}
                  </button>
                ),
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xs text-xs font-mono">
              {errorMsg}
            </div>
          )}

          {/* Orders List */}
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-neutral-500 font-mono text-xs">
              <Loader2 className="h-5 w-5 animate-spin text-neutral-900" />
              <span>Loading orders from database...</span>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-12 text-center space-y-1.5 text-neutral-500 font-mono text-xs border border-dashed border-neutral-200 rounded-xs">
              <Package className="h-6 w-6 mx-auto text-neutral-400" />
              <p>No PVC card orders found for this filter.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const isPlaced = order.status === "Order Placed";
                const isUpdating = updatingId === order.orderId;

                return (
                  <div
                    key={order.orderId}
                    className="border border-neutral-200 bg-neutral-50/40 rounded-xs p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-neutral-200/70 pb-2.5">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                          <span className="font-bold text-neutral-950">
                            {order.orderId}
                          </span>
                          <span className="px-2 py-0.5 rounded-xs bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold break-all">
                            Card: {order.kagazId || "Not Set"}
                          </span>
                          <span className="px-2 py-0.5 rounded-xs bg-neutral-100 border border-neutral-200 text-neutral-700 uppercase text-[10px]">
                            {order.profileType}
                          </span>
                        </div>
                        <p className="text-sm font-serif font-bold text-neutral-950 pt-1">
                          {order.recipientName}
                        </p>
                      </div>

                      <div className="text-right font-mono text-xs space-y-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs text-[11px] font-bold ${
                            isPlaced
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {isPlaced ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          <span>{order.status}</span>
                        </span>
                        <p className="text-[11px] text-neutral-500">
                          ₹{order.amount} •{" "}
                          {new Date(order.createdAt).toLocaleDateString(
                            "en-IN",
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-sans text-neutral-700">
                      <div className="flex items-center gap-1.5 font-mono">
                        <Phone className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
                        <a
                          href={`tel:${order.phone}`}
                          className="hover:underline text-neutral-900"
                        >
                          {order.phone}
                        </a>
                      </div>
                      <div className="flex items-start gap-1.5 wrap-break-word">
                        <MapPin className="h-3.5 w-3.5 text-neutral-500 shrink-0 mt-0.5" />
                        <span>
                          {order.address}
                          {order.pincode ? ` - ${order.pincode}` : ""}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
                      {order.kagazId && (
                        <Link
                          href={`/dashboard/pvc-card/${encodeURIComponent(order.kagazId)}?type=${order.profileType}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xs"
                        >
                          <span>View Card</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}

                      <a
                        href={getMapsUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-neutral-100 text-neutral-800 border border-neutral-300 rounded-xs"
                      >
                        <MapPin className="h-3 w-3 text-emerald-700" />
                        <span>Google Maps</span>
                      </a>

                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleToggleStatus(order)}
                        className={`ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-xs border cursor-pointer ${
                          isPlaced
                            ? "border-red-300 bg-red-50 hover:bg-red-600 text-red-700 hover:text-white"
                            : "border-emerald-300 bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white"
                        }`}
                      >
                        {isUpdating ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : null}
                        <span>
                          {isUpdating
                            ? "Updating..."
                            : isPlaced
                              ? "Mark Cancelled"
                              : "Re-open Order"}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
