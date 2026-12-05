import type { Metadata } from "next";
import { Inter, Cinzel_Decorative, Playfair_Display, Great_Vibes, Montserrat } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

/* WHY: Brand typography for the holiday slideshow per UNCS Cares brand guide */
const cinzel = Cinzel_Decorative({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const greatVibes = Great_Vibes({
  variable: "--font-great-vibes",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "UNCS Cares Foundation | Building Stronger Communities",
  description:
    "UNCS Cares Foundation is a 501(c)(3) nonprofit dedicated to serving families in need through annual drives, school supplies, meals, housing support, and community programs.",
  keywords: [
    "UNCS Cares",
    "South Florida nonprofit",
    "community giving",
    "homeless support",
    "back to school drive",
    "Thanksgiving dinner drive",
    "bicycle drive",
    "Fort Lauderdale charity",
  ],
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "UNCS Cares Foundation",
    description: "Building Stronger Communities",
    url: "https://uncscares.org",
    siteName: "UNCS Cares Foundation",
    type: "website",
    images: ["/images/logo/icon-512.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${cinzel.variable} ${playfair.variable} ${greatVibes.variable} ${montserrat.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
