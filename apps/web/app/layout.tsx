import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "English Bootcamp",
  description: "AI English listening and speaking training"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

