import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "malkinmockportal",
  description: "Chapter-wise NEET-UG mock portal for Malkin ji",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
