import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady",
  description:
    "Turn messy client messages into a clear, source-grounded scope brief before you quote.",
  icons: {
    icon: "/brand/briefready-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F6F2] text-[#252923] font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
