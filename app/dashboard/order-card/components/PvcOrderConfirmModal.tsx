"use client";

import { CheckCircle2, Loader2, X } from "lucide-react";
import { PVC_CARD_PRICE } from "@/lib/pvcCardOrder";

interface Props {
  open: boolean;
  submitting: boolean;
  kagazId: string;
  recipientName: string;
  phone: string;
  address: string;
  pincode: string;
  onClose: () => void;
  onConfirm: () => void;
}

export default function PvcOrderConfirmModal({
  open,
  submitting,
  kagazId,
  recipientName,
  phone,
  address,
  pincode,
  onClose,
  onConfirm,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
      <div className="w-full max-w-md bg-white border border-neutral-200 rounded-xs shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 bg-neutral-50">
          <h3 className="text-sm font-serif font-bold text-neutral-950">
            Confirm PVC Card Order
          </h3>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="border border-neutral-200 bg-neutral-50 rounded-xs p-3 space-y-2 text-xs font-mono">
            <div className="flex justify-between gap-2">
              <span className="text-neutral-500">Card ID:</span>
              <span className="font-bold text-neutral-950 break-all">
                {kagazId || "Not Set"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-500">Name:</span>
              <span className="text-neutral-900 text-right">
                {recipientName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-500">Phone:</span>
              <span className="text-neutral-900">{phone}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-500">Amount:</span>
              <span className="font-bold text-emerald-700">
                ₹{PVC_CARD_PRICE}
              </span>
            </div>
            <div className="pt-2 border-t border-neutral-200 text-[11px] font-sans text-neutral-700 wrap-break-word">
              <strong className="font-mono text-neutral-900">Address:</strong>{" "}
              {address} - {pincode}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="py-2.5 px-3 border border-neutral-300 bg-white hover:bg-neutral-100 text-xs font-mono uppercase rounded-xs cursor-pointer"
            >
              Edit
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={onConfirm}
              className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-mono font-bold uppercase rounded-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>{submitting ? "Saving..." : "Confirm"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
