"use client";

import React from "react";

function cx(...a: (string | false | null | undefined)[]) {
  return a.filter(Boolean).join(" ");
}

export default function Card({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-white/10",
        "bg-gradient-to-b from-white/[0.06] to-white/[0.03]",
        "shadow-[0_10px_40px_rgba(0,0,0,0.35)]",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}