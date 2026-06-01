import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface FieldShellProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  id?: string;
}

export function FieldShell({ label, hint, error, required, children, id }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink-700 dark:text-cream-200">
          {label}
          {required && <span className="text-blush-500 ml-0.5">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-500 dark:text-cream-200/60">{hint}</p>
      ) : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, leftIcon, rightSlot, required, className, id, ...rest },
  ref
) {
  const inputId = id || rest.name;
  return (
    <FieldShell label={label} hint={hint} error={error} required={required} id={inputId}>
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 dark:text-cream-200/50 pointer-events-none">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          ref={ref}
          {...rest}
          className={cn(
            "input-base",
            leftIcon && "pl-10",
            rightSlot && "pr-10",
            error && "border-red-500 focus:ring-red-500",
            className
          )}
        />
        {rightSlot && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</span>
        )}
      </div>
    </FieldShell>
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, required, className, id, ...rest },
  ref
) {
  const inputId = id || rest.name;
  return (
    <FieldShell label={label} hint={hint} error={error} required={required} id={inputId}>
      <textarea
        id={inputId}
        ref={ref}
        rows={4}
        {...rest}
        className={cn("input-base resize-y", error && "border-red-500 focus:ring-red-500", className)}
      />
    </FieldShell>
  );
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, options, required, className, id, ...rest },
  ref
) {
  const inputId = id || rest.name;
  return (
    <FieldShell label={label} hint={hint} error={error} required={required} id={inputId}>
      <select
        id={inputId}
        ref={ref}
        {...rest}
        className={cn("input-base appearance-none pr-10", error && "border-red-500", className)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
});
