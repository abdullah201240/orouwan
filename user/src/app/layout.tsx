import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";

import "./globals.css";
import { cn } from "@/lib/utils";
import { CartProvider } from "@/lib/cart-context";
import PromotionalPopup from "@/components/common/PromotionalPopup";
import FirstOrderPopup from "@/components/common/FirstOrderPopup";
import DataLayer from "@/components/seo/DataLayer";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { generateOrganizationSchema, generateWebsiteSchema } from "@/lib/seo-schema";
import { ConsentProvider } from "@/context/CookieConsentContext";
import CookieConsentBanner from "@/components/common/CookieConsentBanner";
import VercelAnalytics from "@/components/common/VercelAnalytics";
import Script from "next/script";
import GoogleOneTap from "@/components/common/GoogleOneTap";
import MetaPixel from "@/components/seo/MetaPixel";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ['300', '400', '500', '600', '700'],
  variable: "--font-cormorant",
  display: 'swap',
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes('localhost')
  ? process.env.NEXT_PUBLIC_SITE_URL
  : 'https://orouwan.com';

export const metadata: Metadata = {
  title: {
    default: "Orouwan – Premium Bedsheets & Home Decor | Free Delivery",
    template: "%s | Orouwan",
  },
  description:
    "Upgrade your home with Orouwan's premium bedsheets, decor & accessories. Trusted by thousands. Beautiful designs, unbeatable quality— shop the latest collection now!",
  metadataBase: new URL(SITE_URL),
  
  // Facebook App ID (Optional)
  ...(process.env.NEXT_PUBLIC_FACEBOOK_APP_ID && {
    facebook: {
      appId: process.env.NEXT_PUBLIC_FACEBOOK_APP_ID,
    },
  }),

  // Open Graph
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'Orouwan',
    title: 'Orouwan – Premium Bedsheets & Home Decor | Free Delivery',
    description: "Upgrade your home with Orouwan's premium bedsheets, decor & accessories. Trusted by thousands. Beautiful designs, unbeatable quality— shop the latest collection now!",
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Orouwan – Premium Bedsheets & Home Decor',
      },
    ],
  },

  // Twitter Card
  twitter: {
    card: 'summary_large_image',
    title: 'Orouwan – Premium Bedsheets & Home Decor | Free Delivery',
    description: "Upgrade your home with Orouwan's premium bedsheets, decor & accessories. Trusted by thousands. Beautiful designs, unbeatable quality— shop the latest collection now!",
    images: ['/og-image.png'],
    creator: '@orouwan',
    site: '@orouwan',
  },

  // Canonical
  alternates: {
    canonical: SITE_URL,
  },

  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // Icons
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.ico', sizes: '32x32'}
    ],
    apple: [
      { url: '/favicon.ico', sizes: '180x180'}
    ]
  },

  // Other
  applicationName: 'Orouwan',
  keywords: [
    'Bedsheets Online',
    'Home Decor Online',
    'Premium Bedsheets',
    'Buy Home Decor Bangladesh',
    'Home & Living Accessories',
    'Cotton Bedsheets Online',
    'Luxury Bedsheets',
    'Bedroom Decor Items',
    'Online Home Shop BD',
    'Affordable Home Accessories'
  ],
  authors: [{ name: 'Orouwan' }],
  creator: 'Orouwan',
  publisher: 'Orouwan',
};

// Prevents iOS Safari from auto-zooming when tapping input fields
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
};

import LiveChat from "@/components/common/LiveChat";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("h-full antialiased", cormorant.variable, inter.variable)}
    >
      
      <head>
        <link rel="preconnect" href="https://ik.imagekit.io" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://ik.imagekit.io" />
        
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              generateOrganizationSchema({
                name: 'Orouwan',
                url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001',
                logo: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://orouwan.com'}/logo.png`,
                description: 'Exceptional Bangladeshi textiles, blending artisanal heritage with refined comfort for your curated living space.',
                sameAs: [
                  'https://www.facebook.com/profile.php?id=61590622500993',
                  'https://www.instagram.com/orouwanhome/',
                ],
              })
            ),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              generateWebsiteSchema(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001')
            ),
          }}
        />
        
        {/* Site Verification */}
        <meta name="facebook-domain-verification" content="ac39kk59ifr8mbd0640yavf23jkuu8" />
        
        {/* Theme & App */}
        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
 
        {/* Google Consent Mode - Must load before page interaction */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              window.gtag = window.gtag || function() { window.dataLayer.push(arguments); };
              
              // Synchronously resolve consent from cookie in head to prevent race conditions
              let consent = { analytics: false, marketing: false, preferences: false, necessary: true };
              try {
                const consentCookie = document.cookie
                  .split(';')
                  .find(function(c) { return c.trim().startsWith('orouwan_consent='); });
                if (consentCookie) {
                  const consentValue = decodeURIComponent(consentCookie.split('=')[1]);
                  consent = JSON.parse(consentValue);
                }
              } catch (e) {
                // Fail-safe: use defaults
              }

              window.gtag('consent', 'default', {
                'ad_storage': consent.marketing ? 'granted' : 'denied',
                'ad_user_data': consent.marketing ? 'granted' : 'denied',
                'ad_personalization': consent.marketing ? 'granted' : 'denied',
                'analytics_storage': consent.analytics ? 'granted' : 'denied',
                'personalization_storage': consent.preferences ? 'granted' : 'denied',
                'functionality_storage': 'granted',
                'security_storage': 'granted',
                'wait_for_update': 500
              });
            `,
          }}
        />
 
      </head>
      <body className={cn("min-h-full flex flex-col", inter.className)}>
        {/* Google Tag Manager - loaded via next/script for better performance */}
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','GTM-TPZ8HQ6');
            `,
          }}
        />
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-TPZ8HQ6"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        
        <ErrorBoundary>
          <ConsentProvider>
            <DataLayer />
            <CartProvider>
              {children}
              <PromotionalPopup />
              <FirstOrderPopup />
              <LiveChat />
              <GoogleOneTap />
            </CartProvider>
            <CookieConsentBanner />
            <VercelAnalytics />
            <MetaPixel />
          </ConsentProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
