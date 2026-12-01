"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Facebook Pixel ID
const FB_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";

declare global {
  interface Window {
    fbq: (...args: any[]) => void;
    _fbq: any;
    __fbq_pageview_tracked?: string;
  }
}

export default function MetaPixel() {
  const pathname = usePathname();

  useEffect(() => {
    if (!FB_PIXEL_ID) return;
    if (typeof window === "undefined") return;

    // Deduplicate PageView: do not fire if this exact pathname was already tracked
    if (window.__fbq_pageview_tracked === pathname) {
      return;
    }

    if (typeof window.fbq === "function") {
      window.fbq("track", "PageView");
      window.__fbq_pageview_tracked = pathname;
    }
  }, [pathname]);

  // Skip rendering if no Pixel ID configured
  if (!FB_PIXEL_ID) return null;

  return (
    <>
      {/* Meta Pixel base code — loaded via next/script for performance */}
      <Script
        id="meta-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${FB_PIXEL_ID}');
            if (!window.__fbq_pageview_tracked) {
              fbq('track', 'PageView');
              window.__fbq_pageview_tracked = window.location.pathname;
            }
          `,
        }}
      />
      {/* noscript fallback */}
      <noscript>
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${FB_PIXEL_ID}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
