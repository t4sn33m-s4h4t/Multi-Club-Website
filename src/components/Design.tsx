import type { ReactNode } from "react";

/**
 * Shared design primitives for public-facing pages.
 * Styling lives in globals.css: plain under Classic/Bold/Minimal,
 * full festival treatment (display type, gradient, motion)
 * under the festival theme. Use these instead of ad-hoc heading
 * or badge markup so every module page shares one design language.
 */

export function SectionHeading({
  children,
  align = "center",
  className = "",
}: {
  children: ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <h2
      className={`${align === "center" ? "fest-heading" : ""} text-2xl font-bold ${className}`}
      style={align === "center" ? { marginTop: 18 } : undefined}
    >
      {children}
    </h2>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-3xl font-bold">{children}</h1>;
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="fest-badge">{children}</span>;
}
