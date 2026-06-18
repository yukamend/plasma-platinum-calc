import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Platinum Worth It?",
  description: "Model the card value, XPL lock, and hedge economics of Plasma One Platinum.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
