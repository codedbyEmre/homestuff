import type { Metadata, Viewport } from "next";
import { Gantari } from "next/font/google";
import { AccountStarter } from "@/components/site/account-starter";
import { CartDrawer } from "@/components/site/cart-drawer";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { MobileMenu } from "@/components/site/mobile-menu";
import { SearchPanel } from "@/components/site/search-panel";
import { Toaster } from "@/components/site/toaster";
import "./globals.css";

const gantari = Gantari({
  variable: "--font-gantari",
  // Loaded ahead of time. Other letters, such as ş and ğ, still load when a page has them.
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Antre: things for the home, room by room", template: "%s | Antre" },
  description: "A home shop laid out like a flat. Walk into a room and see what belongs there.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={gantari.variable} data-scroll-behavior="smooth">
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
        <MobileMenu />
        <SearchPanel />
        <CartDrawer />
        <Toaster />
        <AccountStarter />
      </body>
    </html>
  );
}
