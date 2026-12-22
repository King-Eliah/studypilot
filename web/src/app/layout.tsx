import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Cabin_Sketch, Kalam } from "next/font/google";
import "./globals.css";

// Atkinson Hyperlegible was designed by the Braille Institute for readers with low vision: the UI face.
const ui = Atkinson_Hyperlegible_Next({ variable: "--font-ui", subsets: ["latin"] });
// Chalk handwriting on the board, and chalky titles.
const hand = Kalam({ variable: "--font-hand", subsets: ["latin"], weight: ["300", "400", "700"] });
const chalkTitle = Cabin_Sketch({ variable: "--font-chalk", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "StudyPilot: a teacher that shows you how to study",
  description:
    "Sage, your AI study teacher, draws and talks you through how learning actually works, then studies with you using the methods research says work best.",
};

export const viewport: Viewport = { themeColor: "#121c19" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${ui.variable} ${hand.variable} ${chalkTitle.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
