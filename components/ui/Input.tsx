import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-ink"
          >
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            "h-10 w-full rounded-xl border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-subtle",
            "transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand",
            error ? "border-accent-crimson" : "border-border-strong",
            className
          )}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {error && (
          <p className="text-xs font-medium text-accent-crimson">{error}</p>
        )}
        {!error && hint && (
          <p className="text-xs text-ink-subtle">{hint}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
