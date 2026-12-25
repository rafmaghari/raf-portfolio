import type { Metadata } from "next";
import { DM_Sans, Syne } from "next/font/google";
import "./globals.css";
import "./doomsday-intro.css";
import "./doomsday-cameos.css";
import "@/components/christmas/christmas.css";
import { ThemeProvider } from "@/components/theme-provider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { introBootstrap } from "@/components/doomsday/intro";
import { seasonBootstrap } from "@/components/christmas/season";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
});

const themes = ["light", "dark", "doom"];
// OpenNext can add out-of-scope helpers to next-themes' stringified function.
// Run a self-contained bootstrap before paint; next-themes still owns updates and persistence.
const themeBootstrap = `try {
  const themes = ${JSON.stringify(themes)};
  ${seasonBootstrap}
  ${introBootstrap}
  const theme = themes.includes(stored) ? stored : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.classList.add(theme);
  if (theme !== 'doom') document.documentElement.style.colorScheme = theme;
} catch {}`;

const title = "Rafael Maghari - Fullstack Developer";
const description =
  "Portfolio website of Rafael Maghari, a Fullstack Developer with 11 years of experience in the software industry.";
const socialImage = {
  url: "/rafael-maghari-social-card.jpg",
  width: 1200,
  height: 630,
  alt: "Rafael Maghari, Fullstack Developer, holding a laptop in a Code Coffee and Chill illustration",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://rafmaghari.com"),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Rafael Maghari",
    type: "website",
    images: [socialImage],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [socialImage],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head>
      <body
        className={`${dmSans.className} ${syne.variable}`}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          themes={themes}
          scriptProps={{ type: "text/plain" }}
          enableSystem
          disableTransitionOnChange
        >
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-grow">{children}</main>
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
