// app/layout.tsx
import "./globals.css";
import type { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* Avoids dev-only / extension-injected attributes from tripping hydration */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}