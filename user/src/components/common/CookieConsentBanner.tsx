'use client';

/**
 * Cookie Consent Banner Component
 * Implements Google Consent Mode v2 compliant UI
 */

import { usePathname } from 'next/navigation';
import { useConsent } from '@/context/CookieConsentContext';
import { X, Cookie } from 'lucide-react';

export default function CookieConsentBanner() {
  const { showBanner, acceptAll, rejectAll, hideBanner } = useConsent();
  const pathname = usePathname();

  // Don't show on product pages — sticky ATC bar already occupies the bottom
  if (!showBanner || pathname.startsWith('/products/')) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up bg-white border-t border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Icon + Text */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Cookie className="w-3.5 h-3.5 text-primary flex-shrink-0" />
            <p className="text-xs text-zinc-700 truncate">
              We use cookies to enhance your experience.
            </p>
          </div>

          {/* Right: Buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={rejectAll}
              className="px-2.5 py-1.5 text-xs text-zinc-600 hover:text-zinc-900 transition-colors"
            >
              Reject
            </button>
            <button
              onClick={acceptAll}
              className="px-3 py-1.5 text-xs text-white bg-primary hover:bg-primary/90 transition-colors"
            >
              Accept
            </button>
            <button
              onClick={hideBanner}
              className="p-1 hover:bg-zinc-100 transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5 text-zinc-500" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
