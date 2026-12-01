"use client";

import { useEffect } from "react";
import RecentlyViewed from "./RecentlyViewed";
import { useConsent } from "@/context/CookieConsentContext";

export default function RecentlyViewedTracker({ slug }: { slug: string }) {
  const { consent } = useConsent();

  useEffect(() => {
    // Only track recently viewed if preferences consent granted
    if (!consent.preferences) return;

    // Load existing recently viewed
    const stored = localStorage.getItem("recentlyViewed");
    let parsed: unknown = [];
    try {
      parsed = stored ? JSON.parse(stored) : [];
    } catch {
      // Invalid JSON in localStorage - reset to empty array
      localStorage.removeItem("recentlyViewed");
      parsed = [];
    }

    let slugs: string[] = Array.isArray(parsed)
      ? parsed.filter((s) => typeof s === "string")
      : [];

    // Remove current slug if already exists
    slugs = slugs.filter((s) => s !== slug);

    // Add current slug to the beginning
    slugs.unshift(slug);

    // Keep only last 20 products
    slugs = slugs.slice(0, 20);

    // Save back to localStorage
    localStorage.setItem("recentlyViewed", JSON.stringify(slugs));
  }, [slug, consent.preferences]); // Add consent.preferences as dependency

  return <RecentlyViewed />;
}
