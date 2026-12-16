// app/dashboard/order-card/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Navigation,
  PackageCheck,
  Lock,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  BASE_LOCATION,
  PVC_CARD_PRICE,
  GeoCoords,
  PvcOrderRecord,
  calculateDistanceKm,
  cancelPvcOrder,
  getExistingPvcOrder,
  isWithinDeliveryRadius,
  saveOneTimePvcOrder,
} from "@/lib/pvcCardOrder";
import { getActiveSession } from "@/app/auth/_utils/session";
import { getIndividualProfile } from "@/lib/individualService";
import { getCompanyProfile } from "@/lib/organizationService";
import PvcOrderConfirmModal from "./components/PvcOrderConfirmModal";
import PvcOrderCancelModal from "./components/PvcOrderCancelModal";

export default function OrderPvcCardPage() {
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [kagazId, setKagazId] = useState("");
  const [profileKey, setProfileKey] = useState("");
  const [profileType, setProfileType] = useState<"individual" | "organization">(
    "individual",
  );

  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");

  const [coords, setCoords] = useState<GeoCoords | null>(null);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [existingOrder, setExistingOrder] = useState<PvcOrderRecord | null>(
    null,
  );
  const [placedOrder, setPlacedOrder] = useState<PvcOrderRecord | null>(null);

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadUserContext() {
      const session =
        typeof getActiveSession === "function" ? getActiveSession() : null;
      const activeId =
        session?.id ||
        (typeof window !== "undefined"
          ? localStorage.getItem("kagaz_active_id") || ""
          : "");
      const activeRole =
        session?.role === "organization" ||
        (typeof window !== "undefined" &&
          localStorage.getItem("kagaz_role") === "organization")
          ? "organization"
          : "individual";

      if (!active) return;

      setProfileType(activeRole);
      setProfileKey(activeId);
      setKagazId(activeId);

      let lookupKey = activeId;
      let resolvedCardId = activeId;

      if (activeId) {
        if (activeRole === "organization") {
          const { data } = await getCompanyProfile(activeId);
          if (!active) return;

          if (data) {
            resolvedCardId = data.kagaz_id || activeId;
            const resolvedKey = data.profile_id || resolvedCardId;
            lookupKey = resolvedKey;

            setKagazId(resolvedCardId);
            setProfileKey(resolvedKey);
            setRecipientName(data.company_name || "");
            setPhone(data.contacts?.[0]?.phone || "");
            const branch = data.branches?.[0];
            setAddress(
              branch?.city && branch?.state
                ? `${branch.city}, ${branch.state}`
                : branch?.city || branch?.state || "",
            );
          }
        } else {
          const { data } = await getIndividualProfile(activeId);
          if (!active) return;

          if (data) {
            resolvedCardId = data.kagaz_id || activeId;
            const resolvedKey = data.id || resolvedCardId;
            lookupKey = resolvedKey;

            setKagazId(resolvedCardId);
            setProfileKey(resolvedKey);
            setRecipientName(data.full_name || "");
            setPhone(data.phone || "");
            const loc = data.profile_locations?.[0];
            setAddress(
              loc?.city && loc?.state
                ? `${loc.city}, ${loc.state}`
                : loc?.address_line || "",
            );
            if (loc?.pincode) {
              setPincode(loc.pincode.replace(/\D/g, "").slice(0, 6));
            }
          }
        }

        const prev = await getExistingPvcOrder(lookupKey, resolvedCardId);
        if (prev && active) {
          setExistingOrder(prev);
        }
      }

      if (active) {
        setLoadingProfile(false);
      }
    }

    loadUserContext();
    return () => {
      active = false;
    };
  }, []);

  const handleDetectLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErrorMsg("Location check is not supported on this browser or device.");
      return;
    }

    setLocating(true);
    setErrorMsg(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userCoords: GeoCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        const dist = calculateDistanceKm(BASE_LOCATION, userCoords);
        setCoords(userCoords);
        setDistanceKm(dist);
        setLocating(false);

        if (!isWithinDeliveryRadius(dist)) {
          setErrorMsg(
            "PVC card home delivery is currently not available in your area.",
          );
        }
      },
      (geoError) => {
        setLocating(false);
        setErrorMsg(
          geoError.code === geoError.PERMISSION_DENIED
            ? "Location permission was blocked. Please allow location access and try again."
            : "Could not detect your location right now. Please try again.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusNotice(null);

    const activeKey = (profileKey || kagazId).trim();
    if (!activeKey) {
      setErrorMsg("No active profile found. Please sign in first.");
      return;
    }

    const cleanPincode = pincode.trim();
    if (
      !recipientName.trim() ||
      !phone.trim() ||
      !cleanPincode ||
      !address.trim()
    ) {
      setErrorMsg(
        "Please fill in recipient name, phone number, pincode, and delivery address.",
      );
      return;
    }

    if (!/^\d{6}$/.test(cleanPincode)) {
      setErrorMsg("Please enter a valid 6-digit pincode.");
      return;
    }

    if (!coords || distanceKm === null) {
      setErrorMsg(
        "Please click Check Area first to verify delivery availability.",
      );
      return;
    }

    if (!isWithinDeliveryRadius(distanceKm)) {
      setErrorMsg(
        "PVC card home delivery is currently not available in your area.",
      );
      return;
    }

    setIsConfirmModalOpen(true);
  };

  const handleConfirmPlaceOrder = async () => {
    setErrorMsg(null);
    const activeKey = (profileKey || kagazId).trim();
    if (!activeKey || !coords || distanceKm === null) return;

    setSubmitting(true);
    try {
      const alreadyOrdered = await getExistingPvcOrder(activeKey, kagazId);
      if (alreadyOrdered) {
        setExistingOrder(alreadyOrdered);
        setIsConfirmModalOpen(false);
        setErrorMsg("Only one PVC card order is allowed per profile.");
        return;
      }

      const result = await saveOneTimePvcOrder({
        profileKey: activeKey,
        kagazId: kagazId || activeKey,
        profileType,
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        pincode: pincode.trim(),
        coords,
        distanceKm,
      });

      if (!result.ok || !result.order) {
        if (result.order) setExistingOrder(result.order);
        setIsConfirmModalOpen(false);
        setErrorMsg(result.error || "Could not place order. Please try again.");
        return;
      }

      setPlacedOrder(result.order);
      setExistingOrder(result.order);
      setIsConfirmModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancelOrder = async () => {
    const orderToCancel = placedOrder || existingOrder;
    if (!orderToCancel) return;

    setCancelling(true);
    setErrorMsg(null);
    try {
      const res = await cancelPvcOrder(orderToCancel);
      if (!res.ok) {
        setIsCancelModalOpen(false);
        setErrorMsg(res.error || "Could not cancel order right now.");
        return;
      }

      setPlacedOrder(null);
      setExistingOrder(null);
      setIsCancelModalOpen(false);
      setStatusNotice(`Order ${orderToCancel.orderId} has been cancelled.`);
    } finally {
      setCancelling(false);
    }
  };

  const backHref =
    profileType === "organization"
      ? "/dashboard/organization"
      : "/dashboard/individual";

  const activeOrderSummary = placedOrder || existingOrder;
  const isAreaVerified =
    coords !== null &&
    distanceKm !== null &&
    isWithinDeliveryRadius(distanceKm);
  const outOfRadius =
    distanceKm !== null && !isWithinDeliveryRadius(distanceKm);

  if (loadingProfile) {
    return (
      <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center gap-2.5 px-4 text-center text-neutral-500 font-mono text-xs">
        <Loader2 className="h-5 w-5 animate-spin text-neutral-900" />
        <span>Loading PVC card order desk...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-neutral-950 py-4 sm:py-10 px-3 sm:px-6">
      <div className="w-full max-w-2xl mx-auto space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-mono uppercase tracking-wider text-neutral-700 hover:text-neutral-950 border border-neutral-200 bg-white px-2.5 sm:px-3 py-2 rounded-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>Back to Dashboard</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>Official PVC Card</span>
          </span>
        </div>

        <div className="bg-white border border-neutral-200/90 shadow-xs rounded-xs p-4 sm:p-7 space-y-5 sm:space-y-6">
          <div className="border-b border-neutral-100 pb-4 space-y-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-semibold block">
              Physical PVC Card Home Delivery
            </span>
            <h1 className="text-lg sm:text-2xl font-serif font-bold text-neutral-950">
              Order Your PVC Smart Card
            </h1>
            <p className="text-xs sm:text-[13px] font-sans text-neutral-600 leading-relaxed">
              Get a durable PVC smart card delivered to your doorstep. One
              physical card order is allowed per profile.
            </p>
          </div>

          {statusNotice && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xs text-xs flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{statusNotice}</span>
            </div>
          )}

          {activeOrderSummary ? (
            <div className="space-y-4">
              <div className="p-3.5 sm:p-4 bg-emerald-50 border border-emerald-200 rounded-xs flex items-start gap-2.5">
                {placedOrder ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Lock className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                )}
                <div className="text-xs space-y-1">
                  <p className="font-mono font-bold text-emerald-950 uppercase">
                    {placedOrder
                      ? "Order Placed Successfully"
                      : "One-Time Order Already Placed"}
                  </p>
                  <p className="text-emerald-900">
                    Ordered for card{" "}
                    <strong>{activeOrderSummary.kagazId || "Not Set"}</strong>.
                  </p>
                </div>
              </div>

              <div className="border border-neutral-200 bg-neutral-50/60 rounded-xs p-3.5 sm:p-4 space-y-2 text-xs font-mono">
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Order ID:</span>
                  <span className="font-bold text-neutral-950">
                    {activeOrderSummary.orderId}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Card ID:</span>
                  <span className="font-bold text-emerald-800">
                    {activeOrderSummary.kagazId || "Not Set"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Recipient:</span>
                  <span className="text-neutral-900 text-right">
                    {activeOrderSummary.recipientName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Phone:</span>
                  <span className="text-neutral-900">
                    {activeOrderSummary.phone}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500">Amount:</span>
                  <span className="font-bold text-emerald-700">
                    ₹{activeOrderSummary.amount}
                  </span>
                </div>
                <div className="pt-2 border-t border-neutral-200 text-xs font-sans text-neutral-700">
                  <strong className="font-mono text-neutral-900">
                    Address:
                  </strong>{" "}
                  {activeOrderSummary.address} - {activeOrderSummary.pincode}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xs text-xs flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  href={backHref}
                  className="py-3 sm:py-2.5 px-4 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-mono uppercase tracking-wider rounded-xs flex items-center justify-center"
                >
                  Return to Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  className="py-3 sm:py-2.5 px-4 border border-red-300 bg-red-50 hover:bg-red-600 text-red-700 hover:text-white text-xs font-mono uppercase tracking-wider rounded-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Cancel Order</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePreSubmit} className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 bg-neutral-50 border border-neutral-200 rounded-xs text-[11px] font-mono">
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-neutral-500 block text-[10px]">
                    ORDERED CARD ID
                  </span>
                  <strong className="text-neutral-950 text-xs break-all">
                    {kagazId || "Not Set"}
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-500 block text-[10px]">
                    PRINT &amp; DELIVERY
                  </span>
                  <strong className="text-neutral-950 text-xs">
                    ₹{PVC_CARD_PRICE}
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-500 block text-[10px]">
                    ORDER LIMIT
                  </span>
                  <strong className="text-neutral-950 text-xs">
                    1 Per Card
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-neutral-700 mb-1.5">
                  Recipient / Organization Name{" "}
                  <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Enter full name or company name"
                  className="w-full border border-neutral-300 rounded-xs px-3 py-2.5 sm:py-2 text-base sm:text-xs focus:outline-none focus:border-neutral-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-neutral-700 mb-1.5">
                    Mobile / Contact Number{" "}
                    <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full border border-neutral-300 rounded-xs px-3 py-2.5 sm:py-2 text-base sm:text-xs focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-neutral-700 mb-1.5">
                    Pincode <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="e.g. 700132"
                    className="w-full border border-neutral-300 rounded-xs px-3 py-2.5 sm:py-2 text-base sm:text-xs focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-neutral-700 mb-1.5">
                  Full Home / Office Delivery Address{" "}
                  <span className="text-red-500 font-bold">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House/flat/shop no., landmark, street, locality"
                  className="w-full border border-neutral-300 rounded-xs px-3 py-2.5 sm:py-2 text-base sm:text-xs focus:outline-none focus:border-neutral-900"
                />
              </div>

              <div className="border border-neutral-200 rounded-xs p-3.5 bg-neutral-50/70 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <span className="text-[11px] font-mono uppercase text-neutral-800 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    <span>
                      Area Availability Check{" "}
                      <span className="text-red-500 font-bold">*</span>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={locating}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 bg-white border border-neutral-300 hover:bg-neutral-100 text-[11px] font-mono text-neutral-900 rounded-xs cursor-pointer"
                  >
                    {locating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isAreaVerified ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Navigation className="h-3.5 w-3.5 text-emerald-700" />
                    )}
                    <span>
                      {locating
                        ? "Checking..."
                        : isAreaVerified
                          ? "Area Verified"
                          : "Check Area"}
                    </span>
                  </button>
                </div>

                {outOfRadius ? (
                  <p className="text-[11px] font-mono text-red-700">
                    PVC card home delivery is currently not available in your
                    area.
                  </p>
                ) : isAreaVerified ? (
                  <p className="text-[11px] font-mono text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Home delivery is available in your area.</span>
                  </p>
                ) : (
                  <p className="text-[11px] font-sans text-neutral-500">
                    Click &ldquo;Check Area&rdquo; to verify home delivery
                    availability.
                  </p>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xs text-xs flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <Link
                  href={backHref}
                  className="py-3 sm:py-2.5 px-4 border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800 text-xs font-mono uppercase tracking-wider rounded-xs flex items-center justify-center"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={outOfRadius || submitting}
                  className={`sm:col-span-2 py-3 sm:py-2.5 px-4 text-xs font-mono uppercase tracking-wider rounded-xs flex items-center justify-center gap-2 ${
                    outOfRadius || submitting
                      ? "bg-neutral-200 text-neutral-400 cursor-not-allowed"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                  }`}
                >
                  <PackageCheck className="h-4 w-4" />
                  <span>Place PVC Card Order</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <PvcOrderConfirmModal
        open={isConfirmModalOpen}
        submitting={submitting}
        kagazId={kagazId}
        recipientName={recipientName}
        phone={phone}
        address={address}
        pincode={pincode}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={handleConfirmPlaceOrder}
      />

      {activeOrderSummary && (
        <PvcOrderCancelModal
          open={isCancelModalOpen}
          cancelling={cancelling}
          orderId={activeOrderSummary.orderId}
          kagazId={activeOrderSummary.kagazId}
          onClose={() => setIsCancelModalOpen(false)}
          onConfirm={handleConfirmCancelOrder}
        />
      )}
    </div>
  );
}
