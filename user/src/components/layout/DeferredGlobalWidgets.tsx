"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const LiveChat = dynamic(() => import("@/components/common/LiveChat"), {
  ssr: false,
});

const PromotionalPopup = dynamic(
  () => import("@/components/common/PromotionalPopup"),
  { ssr: false },
);

const FirstOrderPopup = dynamic(
  () => import("@/components/common/FirstOrderPopup"),
  { ssr: false },
);

const GoogleOneTap = dynamic(
  () => import("@/components/common/GoogleOneTap"),
  { ssr: false },
);

export default function DeferredGlobalWidgets() {
  const [idleReady, setIdleReady] = useState(false);

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(() => setIdleReady(true), { timeout: 2500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setIdleReady(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <LiveChat />
      {idleReady && (
        <>
          <PromotionalPopup />
          <FirstOrderPopup />
          <GoogleOneTap />
        </>
      )}
    </>
  );
}
