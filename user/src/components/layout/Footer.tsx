"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Logo from "./Logo";
import { ArrowRight, Mail, Phone, MapPin } from "lucide-react";
import { getNavigation } from "@/services/categories.service";
import type { NavigationItem } from "@/types";

// Module-level cache to prevent duplicate navigation fetches (Header already fetches this)
let cachedNavigation: NavigationItem[] | null = null;
let navPromise: Promise<NavigationItem[]> | null = null;

async function getSharedNavigation(): Promise<NavigationItem[]> {
  if (cachedNavigation) return cachedNavigation;
  if (!navPromise) {
    navPromise = getNavigation().then((data) => {
      cachedNavigation = data;
      return data;
    }).catch(() => {
      cachedNavigation = [];
      return [] as NavigationItem[];
    });
  }
  return navPromise;
}

export default function Footer({
  initialNavigation,
}: {
  initialNavigation?: NavigationItem[];
} = {}) {
  const [navigation, setNavigation] = useState<NavigationItem[]>(initialNavigation || []);
  const [loading, setLoading] = useState(!initialNavigation);

  useEffect(() => {
    if (initialNavigation && initialNavigation.length > 0) {
      cachedNavigation = initialNavigation;
      setNavigation(initialNavigation);
      setLoading(false);
      return;
    }
    async function fetchNav() {
      try {
        const data = await getSharedNavigation();
        setNavigation(data);
      } catch {
        // Error handled silently - navigation will be empty
      } finally {
        setLoading(false);
      }
    }
    fetchNav();
  }, [initialNavigation]);

  // Support links - can be extended with dynamic CMS pages in the future
  const supportLinks = [
    { label: 'Contact Us', href: '/contact' },
    { label: 'Shipping Info', href: '/pages/shipping' },
    { label: 'Size Guide', href: '/pages/size-guide' },
    { label: 'FAQ', href: '/pages/faq' },
    { label: 'Returns & Exchanges', href: '/pages/returns' },
    { label: 'Track Order', href: '/order-tracking' },
  ];

  // Policy links
  const policyLinks = [
    { label: 'Privacy Policy', href: '/pages/privacy' },
    { label: 'Terms of Service', href: '/pages/terms' },
    { label: 'Refund Policy', href: '/pages/refund' },
    { label: 'Cookie Settings', href: '/pages/cookie-settings' },
    { label: 'Data Deletion', href: '/pages/data-deletion' },
  ];

  return (
    <footer className="bg-[#FAF9F6] text-zinc-900 border-t border-zinc-200/80">
      {/* Newsletter Section */}
      <div className="border-b border-zinc-200/80">
        <div className="container mx-auto px-4 md:px-8 py-16">
          <div className="max-w-2xl mx-auto text-center">
            <h3 className="text-2xl md:text-3xl font-bold tracking-tight mb-3 text-zinc-900">
              JOIN THE MOVEMENT
            </h3>
            <p className="text-sm text-zinc-600 mb-8">
              Subscribe to get special offers, free giveaways, and exclusive
              deals.
            </p>
            <form className="flex gap-2 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 text-sm bg-white border border-zinc-200 text-black placeholder:text-zinc-400 focus:outline-none focus:border-primary transition-colors"
                required
              />
              <button
                type="submit"
                className="px-6 py-3 bg-linear-to-r from-primary to-primary/80 bg-size-[200%_auto] hover:bg-right text-white text-sm font-bold tracking-wider uppercase transition-all duration-500 flex items-center gap-2 shadow-sm cursor-pointer"
              >
                Subscribe
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="container mx-auto px-4 md:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="logo-hover-group relative block h-8 w-37.75 mb-4">
              <Logo className="w-full h-full" />
            </Link>
            <p className="text-sm text-zinc-600 leading-relaxed mb-6">
              Exceptional Bangladeshi textiles, blending artisanal heritage with refined
              comfort for your curated living space.
            </p>

            {/* Contact Info */}
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Mail size={16} className="text-primary mt-0.5 shrink-0" />
                <a
                  href="mailto:info@orouwan.com"
                  className="text-sm text-zinc-600 hover:text-primary transition-colors"
                >
                  info@orouwan.com
                </a>
              </div>
              <div className="flex items-start gap-3">
                <Phone size={16} className="text-primary mt-0.5 shrink-0" />
                <a
                  href="tel:+8801636009035"
                  className="text-sm text-zinc-600 hover:text-primary transition-colors"
                >
                  +880 1636-009035
                </a>
              </div>
              <div className="flex items-start gap-3">
                <MapPin size={16} className="text-primary mt-0.5 shrink-0" />
                <span className="text-sm text-zinc-600">Dhaka, Bangladesh</span>
              </div>
            </div>

            {/* Social Media */}
            <div className="flex items-center gap-3 mt-6">
              {/* Facebook */}
              <a
                href="https://www.facebook.com/profile.php?id=61590622500993"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex items-center justify-center w-9 h-9 rounded-full border border-zinc-200 text-zinc-500 hover:text-white hover:bg-[#1877F2] hover:border-[#1877F2] transition-all duration-300"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              {/* Instagram */}
              <a
                href="https://www.instagram.com/orouwanhome/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex items-center justify-center w-9 h-9 rounded-full border border-zinc-200 text-zinc-500 hover:text-white hover:bg-[#E1306C] hover:border-[#E1306C] transition-all duration-300"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              {/* TikTok */}
              <a
                href="https://www.tiktok.com/@orouwan"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="flex items-center justify-center w-9 h-9 rounded-full border border-zinc-200 text-zinc-500 hover:text-white hover:bg-black hover:border-black transition-all duration-300"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                </svg>
              </a>
              {/* YouTube */}
              <a
                href="https://www.youtube.com/@orouwan"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="flex items-center justify-center w-9 h-9 rounded-full border border-zinc-200 text-zinc-500 hover:text-white hover:bg-[#FF0000] hover:border-[#FF0000] transition-all duration-300"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3z" fill="currentColor" />
                </svg>
              </a>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-zinc-900">
              Shop
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/collections/new-arrivals"
                  className="text-sm text-zinc-600 hover:text-primary transition-colors"
                >
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/all"
                  className="text-sm text-zinc-600 hover:text-primary transition-colors"
                >
                  All Products
                </Link>
              </li>
              {loading ? (
                // Loading skeleton
                Array.from({ length: 4 }).map((_, i) => (
                  <li key={i}>
                    <div className="h-4 w-24 bg-zinc-200 rounded animate-pulse"></div>
                  </li>
                ))
              ) : (
                navigation.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/collections/${cat.slug}`}
                      className="text-sm text-zinc-600 hover:text-primary transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-zinc-900">
              Support
            </h4>
            <ul className="space-y-2.5">
              {supportLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-600 hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-zinc-900">
              Policies
            </h4>
            <ul className="space-y-2.5">
              {policyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-600 hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-zinc-200/80">
        <div className="w-full px-4 md:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-zinc-500">
              &copy; {new Date().getFullYear()} Orouwan. All rights
              reserved.
            </p>

            <div className="flex items-center gap-6 flex-wrap justify-center">
              {policyLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-xs text-zinc-500 hover:text-primary transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Payment Methods */}
            <div className="flex items-center gap-3">
              <div className="px-3 py-1.5 bg-white border border-zinc-200 text-[11px] font-bold text-zinc-500 rounded hover:border-primary/40 hover:text-primary transition-colors">
                VISA
              </div>
              <div className="px-3 py-1.5 bg-white border border-zinc-200 text-[11px] font-bold text-zinc-500 rounded hover:border-primary/40 hover:text-primary transition-colors">
                MASTERCARD
              </div>
              <div className="px-3 py-1.5 bg-white border border-zinc-200 text-[11px] font-bold text-zinc-500 rounded hover:border-primary/40 hover:text-primary transition-colors">
                BKASH
              </div>
              <div className="px-3 py-1.5 bg-white border border-zinc-200 text-[11px] font-bold text-zinc-500 rounded hover:border-primary/40 hover:text-primary transition-colors">
                NAGAD
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
