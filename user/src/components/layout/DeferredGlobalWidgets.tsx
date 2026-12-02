"use client";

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
  return (
    <>
      <PromotionalPopup />
      <FirstOrderPopup />
      <LiveChat />
      <GoogleOneTap />
    </>
  );
}
