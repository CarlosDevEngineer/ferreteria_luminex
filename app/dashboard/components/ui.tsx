"use client";

import { useEffect, useRef } from "react";

import { Icon } from "./icons";

export const inputCls =
  "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:border-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-800";

export const inputErrorCls =
  "border-red-400 focus:border-red-500 focus:ring-red-400";

export function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return <p className="mt-1 text-sm text-red-500">{text}</p>;
}

export function Field({
  label,
  children,
  className,
  error,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  error?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
      {children}
      <FieldError text={error} />
    </div>
  );
}

export function Input({ error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return <input {...props} className={`${inputCls} ${error ? inputErrorCls : ""} ${props.className ?? ""}`} />;
}

export function Select({ error, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }) {
  return <select {...props} className={`${inputCls} ${error ? inputErrorCls : ""} ${props.className ?? ""}`} />;
}

export function Textarea({
  error,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }) {
  return <textarea {...props} className={`${inputCls} ${error ? inputErrorCls : ""} ${props.className ?? ""}`} />;
}

export function Button({
  children,
  variant = "primary",
  disabled,
  type = "button",
  className,
  ...rest
}: {
  children: React.ReactNode;
  variant?: "primary" | "danger" | "success" | "dangerSoft" | "soft" | "outline";
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls =
    variant === "danger"
      ? "bg-red-600 text-white hover:bg-red-700"
      : variant === "success"
        ? "bg-green-100 text-green-600 hover:bg-green-200"
        : variant === "dangerSoft"
          ? "bg-red-100 text-red-600 hover:bg-red-200"
          : variant === "soft"
            ? "bg-blue-100 text-blue-600 hover:bg-blue-200"
            : variant === "outline"
              ? "border-2 border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
              : "bg-gray-800 text-white hover:bg-gray-900";

  return (
    <button
      type={type}
      disabled={disabled}
      className={`cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${cls} ${className ?? ""}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  wide,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) {
      document.addEventListener("keydown", onKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={overlay}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 md:items-center"
      onClick={(e) => {
        if (e.target === overlay.current) onClose();
      }}
    >
      <div
        className={`my-auto max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-2xl ${wide ? "max-w-3xl" : "max-w-lg"}`}
      >
        <div className="flex items-center justify-between bg-gray-800 p-4 md:p-5">
          <h2 className="text-lg font-bold text-white md:text-xl">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
            aria-label="Cerrar"
          >
            <Icon name="cerrar" className="h-5 w-5" />
          </button>
        </div>
        <div className="p-4 md:p-6">{children}</div>
      </div>
    </div>
  );
}

export function SuccessMessage({ text }: { text: string | null }) {
  if (!text) return null;
  return <p className="rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700">{text}</p>;
}

export function ErrorMessage({ text }: { text: string | null }) {
  if (!text) return null;
  return <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{text}</p>;
}