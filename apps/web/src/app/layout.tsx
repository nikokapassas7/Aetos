import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aetos Flow | Aetos Engineering Solutions",
  description: "A focused workspace for mechanical site surveys.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html className="light" lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
