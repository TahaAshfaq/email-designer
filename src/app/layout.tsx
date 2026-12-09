import type { Metadata } from "next";
import { Fredoka, Inter, Poppins } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
// Rounded, friendly display face for the landing page.
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: "Emolu — AI email designer",
  description: "Describe an email. Get a beautiful, on-brand, editable design.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable} ${fredoka.variable} h-full antialiased`}>
      <body className="h-full">{children}</body>
    </html>
  );
}
