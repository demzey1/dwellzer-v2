"use client";
import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

// ── Modal ──
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={cn(
        "relative z-10 w-full sm:max-w-lg dwelzer-card animate-slide-up sm:animate-scale-in",
        // Mobile: bottom sheet
        "rounded-t-2xl sm:rounded-xl",
        className
      )}>
        {title && (
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-border">
            <h2 className="font-display text-xl font-semibold text-white">{title}</h2>
            <button onClick={onClose} className="text-muted-foreground hover:text-white p-1">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
