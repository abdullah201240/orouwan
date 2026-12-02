"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { authClient, useSession } from "@/lib/auth-client";

export default function GoogleOneTap() {
  const { data: session, isPending } = useSession();
  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    // Check if Google script is already loaded (e.g. on client navigation or reload)
    if (typeof window !== "undefined" && (window as any).google?.accounts?.id) {
      setScriptLoaded(true);
    }
  }, []);

  useEffect(() => {
    // Only run if user is not logged in, script is loaded, and session status is resolved
    if (isPending || session || !scriptLoaded) return;

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      console.warn("Google One Tap: NEXT_PUBLIC_GOOGLE_CLIENT_ID environment variable is missing.");
      return;
    }

    try {
      const { google } = window as any;
      if (google?.accounts?.id) {
        const isLocalhost = typeof window !== "undefined" && 
          (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

        google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: any) => {
            try {
              const res = await authClient.signIn.social({
                provider: "google",
                idToken: response.credential,
                callbackURL: window.location.href, // refreshes the current page after login
              });
              if (res.error) {
                console.error("Google One Tap login error:", res.error.message);
              }
            } catch (err) {
              console.error("Google One Tap exception:", err);
            }
          },
          auto_select: false,
          itp_support: true,
          use_fedcm_for_prompt: !isLocalhost,
        });

        // Prompt the user
        google.accounts.id.prompt((notification: any) => {
          if (notification.isNotDisplayed()) {
            console.log("One Tap not displayed reason:", notification.getNotDisplayedReason());
          } else if (notification.isSkippedMoment()) {
            console.log("One Tap skipped reason:", notification.getSkippedReason());
          } else if (notification.isDismissedMoment()) {
            console.log("One Tap dismissed reason:", notification.getDismissedReason());
          }
        });
      }
    } catch (e) {
      console.error("Error initializing Google One Tap:", e);
    }
  }, [session, isPending, scriptLoaded]);

  if (isPending || session) {
    return null;
  }

  return (
    <Script
      src="https://accounts.google.com/gsi/client"
      onLoad={() => setScriptLoaded(true)}
      strategy="afterInteractive"
    />
  );
}
