'use client';

import { useState, useLayoutEffect } from 'react';
import { useConsent } from '@/context/CookieConsentContext';
import { Check, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

export default function CookieSettingsClient() {
  const { consent, setConsent, acceptAll, rejectAll, hasConsented } = useConsent();
  const [isMounted, setIsMounted] = useState(false);
  const [saved, setSaved] = useState(false);

  useLayoutEffect(() => {
    setIsMounted(true);
  }, []);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (!isMounted) {
    return (
      <>
      <Header forceSolid />
      <div className="min-h-screen bg-white pt-15 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
      </>
    );
  }

  return (
    <>
    <Header forceSolid />
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Link 
              href="/"
              className="inline-flex items-center gap-2 text-sm text-zinc-600 hover:text-primary transition-colors mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
            <h1 className="text-3xl md:text-4xl font-bold mb-2 tracking-tight">
              Cookie Settings
            </h1>
            <p className="text-sm text-zinc-500">
              Manage your cookie preferences. You can change these settings at any time.
            </p>
          </div>

          {/* Success Message */}
          {saved && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-800 font-medium">
                Your cookie preferences have been saved successfully.
              </p>
            </div>
          )}

          {/* Cookie Categories */}
          <div className="space-y-4 mb-8">
            {/* Necessary Cookies */}
            <div className="p-6 border border-zinc-200 rounded-lg bg-zinc-50">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-zinc-900 mb-1">
                    Necessary Cookies
                  </h3>
                  <p className="text-sm text-zinc-600">
                    Required for website functionality including cart, checkout, and authentication. These cookies cannot be disabled.
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-4 px-3 py-1 bg-primary/10 rounded-full">
                  <Check className="w-4 h-4 text-primary" />
                  <span className="text-xs font-medium text-primary">Always Active</span>
                </div>
              </div>
            </div>

            {/* Analytics Cookies */}
            <div className="p-6 border border-zinc-200 rounded-lg">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-zinc-900 mb-1">
                    Analytics Cookies
                  </h3>
                  <p className="text-sm text-zinc-600 mb-3">
                    Help us understand how visitors interact with our website by collecting anonymous usage data.
                  </p>
                  <div className="text-xs text-zinc-500 space-y-1">
                    <p><strong>Cookies:</strong> _ga, _gid, _gat, _gcl_au</p>
                    <p><strong>Providers:</strong> Google Analytics 4, Google Ads</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer ml-4">
                  <input
                    type="checkbox"
                    checked={consent.analytics}
                    onChange={(e) => {
                      setConsent('analytics', e.target.checked);
                      handleSave();
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            </div>

            {/* Marketing Cookies */}
            <div className="p-6 border border-zinc-200 rounded-lg">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-zinc-900 mb-1">
                    Marketing Cookies
                  </h3>
                  <p className="text-sm text-zinc-600 mb-3">
                    Used to deliver relevant advertisements and track the performance of our marketing campaigns.
                  </p>
                  <div className="text-xs text-zinc-500 space-y-1">
                    <p><strong>Cookies:</strong> _fbp, _tt_pixel</p>
                    <p><strong>Providers:</strong> Facebook Pixel, TikTok Pixel</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer ml-4">
                  <input
                    type="checkbox"
                    checked={consent.marketing}
                    onChange={(e) => {
                      setConsent('marketing', e.target.checked);
                      handleSave();
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            </div>

            {/* Preference Cookies */}
            <div className="p-6 border border-zinc-200 rounded-lg">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-zinc-900 mb-1">
                    Preference Cookies
                  </h3>
                  <p className="text-sm text-zinc-600 mb-3">
                    Remember your settings and preferences to provide a personalized shopping experience.
                  </p>
                  <div className="text-xs text-zinc-500 space-y-1">
                    <p><strong>Uses:</strong> Language, currency, recently viewed products</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer ml-4">
                  <input
                    type="checkbox"
                    checked={consent.preferences}
                    onChange={(e) => {
                      setConsent('preferences', e.target.checked);
                      handleSave();
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-zinc-200">
            <button
              onClick={() => {
                rejectAll();
                handleSave();
              }}
              className="flex-1 px-6 py-3 text-sm font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors"
            >
              Reject All
            </button>
            <button
              onClick={() => {
                acceptAll();
                handleSave();
              }}
              className="flex-1 px-6 py-3 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors"
            >
              Accept All
            </button>
          </div>

          {/* Additional Info */}
          <div className="mt-8 p-6 bg-zinc-50 rounded-lg border border-zinc-200">
            <h3 className="text-base font-semibold text-zinc-900 mb-3">
              More Information
            </h3>
            <p className="text-sm text-zinc-600 mb-4">
              For detailed information about the cookies we use and how we process your data, please read our Privacy Policy.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link 
                href="/pages/privacy"
                className="text-sm text-primary hover:underline font-medium"
              >
                Privacy Policy
              </Link>
              <Link 
                href="/contact"
                className="text-sm text-primary hover:underline font-medium"
              >
                Contact Us
              </Link>
            </div>
          </div>

          {/* Consent Status */}
          {hasConsented && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Current Status:</strong> You last updated your cookie preferences on{' '}
                {new Date().toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
    <Footer />
    </>
  );
}
