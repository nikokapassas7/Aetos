import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import { themeScript } from "@/components/theme-script";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aetos Flow | Aetos Engineering Solutions",
  description:
    "The live equipment and specification record for MEP projects: the current answer, with its source.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The inline script applies the saved theme before first paint, so the
    // class on <html> may differ from the server's default.
    <html className="light" lang="en" suppressHydrationWarning>
      <head>
        {/* Browser extensions sometimes rewrite the first <head> script. */}
        <script
          dangerouslySetInnerHTML={{ __html: themeScript }}
          suppressHydrationWarning
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
