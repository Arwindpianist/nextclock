import type { Metadata } from "next";
import { Geist, Metal_Mania } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Metal Mania is loaded once here and exposed as --font-metal-mania so the
// clock numerals (via the `font-metal` utility) render with zero layout
// shift. It is only used for the large digits; small UI text stays Geist.
const metalMania = Metal_Mania({
  weight: "400",
  variable: "--font-metal-mania",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  // The clock overwrites document.title with the live HH:MM after mount;
  // this is only the pre-hydration title.
  title: "Minimal Clock",
  description: "A minimalist Metal Mania clock for a second monitor.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${metalMania.variable} h-full antialiased`}
    >
      <body className="bg-background flex min-h-full flex-col">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
