import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TypeAnchor | Minimalist Typing Test",
  description: "Gauge and master your typing speed with a sleek, minimalist testing engine.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-[var(--main-color)] selection:text-[var(--bg-color)]">
        {children}
      </body>
    </html>
  );
}