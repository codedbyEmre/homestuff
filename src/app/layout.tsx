import type { Metadata, Viewport } from "next";
import { Google_Sans } from "next/font/google";
import { AccountStarter } from "@/components/site/account-starter";
import { CartDrawer } from "@/components/site/cart-drawer";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { MobileMenu } from "@/components/site/mobile-menu";
import { SearchPanel } from "@/components/site/search-panel";
import { Toaster } from "@/components/site/toaster";
import { getCategories } from "@/lib/catalog-server";
import "./globals.css";

const googleSans = Google_Sans({
  variable: "--font-google-sans",
  // Loaded ahead of time. Other letters, such as ş and ğ, still load when a page has them.
  subsets: ["latin"],
  display: "swap",
  // Next.js has no metrics for this font yet. globals.css has a fallback of matching size.
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: "HomeStuff: smart gadgets for a better home", template: "%s | HomeStuff" },
  description: "Practical, stylish and smart products for every room: lighting, audio, storage and smart home.",
};

export const viewport: Viewport = { themeColor: "#f5f4f1" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={googleSans.variable} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="btn btn-solid fixed left-4 top-3 z-50 -translate-y-20 focus:translate-y-0"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <MobileMenu categories={await getCategories()} />
        <SearchPanel />
        <CartDrawer />
        <Toaster />
        <AccountStarter />
      </body>
    </html>
  );
}
