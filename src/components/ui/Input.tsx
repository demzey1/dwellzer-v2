// Input
"use client";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-white">
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            "dwelzer-input w-full",
            error && "border-destructive focus:border-destructive focus:ring-destructive",
            className
          )}
          aria-invalid={!!error}
          {...props}
        />
        {error && <p className="text-destructive text-xs">{error}</p>}
        {hint && !error && <p className="text-muted-foreground text-xs">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
