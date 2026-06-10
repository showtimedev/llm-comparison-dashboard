import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LLM Comparison Dashboard",
  description:
    "Compare two LLM outputs side-by-side, score them against a rubric, and export your evaluations.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
