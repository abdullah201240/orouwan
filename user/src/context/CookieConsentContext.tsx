'use client';

/**
 * Cookie Consent Context for managing user consent preferences
 * Implements Google Consent Mode v2
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getCookie, setCookie } from '@/lib/cookies';

export type ConsentCategory = 'necessary' | 'analytics' | 'marketing' | 'preferences';

export interface ConsentPreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  preferences: boolean;
}

export interface ConsentContextType {
  consent: ConsentPreferences;
  hasConsented: boolean;
  setConsent: (category: ConsentCategory, value: boolean) => void;
  acceptAll: () => void;
  rejectAll: () => void;
  showBanner: boolean;
  hideBanner: () => void;
}

const COOKIE_NAME = 'orouwan_consent';
const COOKIE_EXPIRY_DAYS = 365;

const defaultConsent: ConsentPreferences = {
  necessary: true, // Always true - cannot be rejected
  analytics: false,
  marketing: false,
  preferences: false,
};

const ConsentContext = createContext<ConsentContextType | undefined>(undefined);

export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const [consent, setConsentState] = useState<ConsentPreferences>(defaultConsent);
  const [hasConsented, setHasConsented] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load consent from cookie on mount
  useEffect(() => {
    const savedConsent = getCookie(COOKIE_NAME);
    
    if (savedConsent) {
      try {
        const parsed = JSON.parse(savedConsent) as ConsentPreferences;
        setConsentState(parsed);
        setHasConsented(true);
        setShowBanner(false);
      } catch {
        // Invalid cookie data - show banner
        setShowBanner(true);
      }
    } else {
      // No consent cookie - show banner
      setShowBanner(true);
    }
    
    setIsInitialized(true);
  }, []);

  // Push consent state to dataLayer when it changes
  const pushConsentToDataLayer = useCallback((updatedConsent: ConsentPreferences) => {
    if (typeof window !== 'undefined') {
      if (window.dataLayer) {
        window.dataLayer.push({
          event: 'consent_update',
          ad_storage: updatedConsent.marketing ? 'granted' : 'denied',
          analytics_storage: updatedConsent.analytics ? 'granted' : 'denied',
          personalization_storage: updatedConsent.preferences ? 'granted' : 'denied',
          functionality_storage: updatedConsent.necessary ? 'granted' : 'denied',
          security_storage: 'granted',
        });
      }

      // Update standard Google Consent Mode
      // eslint-disable-next-line prefer-rest-params
      const gtag = (window as any).gtag || function() { (window as any).dataLayer?.push(arguments); };
      if (typeof gtag === 'function') {
        gtag('consent', 'update', {
          ad_storage: updatedConsent.marketing ? 'granted' : 'denied',
          ad_user_data: updatedConsent.marketing ? 'granted' : 'denied',
          ad_personalization: updatedConsent.marketing ? 'granted' : 'denied',
          analytics_storage: updatedConsent.analytics ? 'granted' : 'denied',
          personalization_storage: updatedConsent.preferences ? 'granted' : 'denied',
          functionality_storage: updatedConsent.necessary ? 'granted' : 'denied',
          security_storage: 'granted',
        });
      }
    }
  }, []);

  // Save consent to cookie
  const saveConsent = useCallback((updatedConsent: ConsentPreferences) => {
    setCookie(COOKIE_NAME, JSON.stringify(updatedConsent), {
      days: COOKIE_EXPIRY_DAYS,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    
    setConsentState(updatedConsent);
    setHasConsented(true);
    pushConsentToDataLayer(updatedConsent);
  }, [pushConsentToDataLayer]);

  const setConsent = useCallback((category: ConsentCategory, value: boolean) => {
    if (category === 'necessary') return; // Cannot change necessary consent
    
    setConsentState(prev => {
      const updated = { ...prev, [category]: value };
      saveConsent(updated);
      return updated;
    });
  }, [saveConsent]);

  const acceptAll = useCallback(() => {
    const allConsent: ConsentPreferences = {
      necessary: true,
      analytics: true,
      marketing: true,
      preferences: true,
    };
    saveConsent(allConsent);
    setShowBanner(false);
  }, [saveConsent]);

  const rejectAll = useCallback(() => {
    const minimalConsent: ConsentPreferences = {
      necessary: true,
      analytics: false,
      marketing: false,
      preferences: false,
    };
    saveConsent(minimalConsent);
    setShowBanner(false);
  }, [saveConsent]);

  const hideBanner = useCallback(() => {
    setShowBanner(false);
  }, []);

  // Initialize Google Consent Mode default state
  useEffect(() => {
    if (!isInitialized) return;

    if (typeof window !== 'undefined') {
      // If user has already consented, push their preferences
      if (hasConsented) {
        pushConsentToDataLayer(consent);
      } else {
        // Only push default denied event to dataLayer if the user hasn't consented yet
        if (window.dataLayer) {
          window.dataLayer.push({
            event: 'consent_default',
            ad_storage: 'denied',
            analytics_storage: 'denied',
            personalization_storage: 'denied',
            functionality_storage: 'granted',
            security_storage: 'granted',
            wait_for_update: 500, // Wait 500ms before sending data
          });
        }
      }
    }
  }, [isInitialized, hasConsented, consent, pushConsentToDataLayer]);

  return (
    <ConsentContext.Provider
      value={{
        consent,
        hasConsented,
        setConsent,
        acceptAll,
        rejectAll,
        showBanner,
        hideBanner,
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  const context = useContext(ConsentContext);
  if (context === undefined) {
    throw new Error('useConsent must be used within a ConsentProvider');
  }
  return context;
}
