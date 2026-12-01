'use client';

/**
 * Vercel Analytics Wrapper
 * Only loads analytics if user has granted analytics consent
 */

import { useConsent } from '@/context/CookieConsentContext';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

export default function VercelAnalytics() {
  const { consent } = useConsent();

  // Only render analytics if consent granted
  if (!consent.analytics) {
    return null;
  }

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
