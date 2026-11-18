import type { Metadata } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { StoreProvider } from "@/components/store";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { VisitorTracking } from "@/components/visitor-tracking";
import {siteOrigin, siteIndexable} from '@/lib/production';
import "./globals.css";
const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-serif",
});
export const metadata: Metadata = {
  title: { default: "FORME. — Wear What Moves You.", template: "%s | FORME." },
  description:
    "A new perspective on everyday style. Explore womenswear, menswear, footwear, bags and accessories.",
  metadataBase:new URL(siteOrigin()),
  openGraph:{siteName:'FORME.',type:'website',title:'FORME. — Wear What Moves You.',description:'A new perspective on everyday style.'},
  robots: siteIndexable()?{index:true,follow:true}:{ index: false, follow: false },
  other: { "page-type": "product", "site-kind": "other" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  const content = (
        <StoreProvider>
          <Header />
          {process.env.NODE_ENV!=='production' && process.env.COMMERCE_ENABLED !== 'true' && (
            <div className="preview-notice">
              Design preview · Illustrative collection, prices and photography ·
              Purchases are disabled
            </div>
          )}
          <main id="main">{children}</main>
          <Footer />
          <VisitorTracking />
        </StoreProvider>
  );
  return <html lang="en" data-type="product"><body className={`${sans.variable} ${serif.variable}`}>
    {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? <ClerkProvider>{content}</ClerkProvider> : content}
  </body></html>;
}
