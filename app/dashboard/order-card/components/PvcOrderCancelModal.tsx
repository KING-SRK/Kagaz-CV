"use client";

import { Loader2, X, XCircle } from "lucide-react";

interface Props {
  open: boolean;
  cancelling: boolean;
  orderId: string;
  kagazId: string;
  onClose: () => void;
  onConfirm: () => void;
}

export default function PvcOrderCancelModal({
  open,
  cancelling,
  orderId,
  kagazId,
  onClose,
  onConfirm,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3">
      <div className="w-full max-w-sm bg-white border border-neutral-200 rounded-xs shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 bg-red-50">
          <h3 className="text-sm font-serif font-bold text-red-950">
            Cancel Order?
          </h3>
          <button
            type="button"
            disabled={cancelling}
            onClick={onClose}
            className="p-1 text-red-700 hover:text-red-950 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-xs font-sans text-neutral-700 leading-relaxed">
            Cancel order <strong className="font-mono">{orderId}</strong> for
            card <strong className="font-mono">{kagazId}</strong>?
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={cancelling}
              onClick={onClose}
              className="py-2.5 px-3 border border-neutral-300 bg-white hover:bg-neutral-100 text-xs font-mono uppercase rounded-xs cursor-pointer"
            >
              Keep
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={onConfirm}
              className="py-2.5 px-3 bg-red-600 hover:bg-red-700 text-white text-xs font-mono font-bold uppercase rounded-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {cancelling ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <XCircle className="h-3.5 w-3.5" />
              )}
              <span>{cancelling ? "Cancelling..." : "Yes, Cancel"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
