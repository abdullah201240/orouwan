"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { getActivePopup } from "@/services/popup.service";
import type { Popup } from "@/types";

const DISMISS_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
const DISMISS_STORAGE_KEY = "popup_dismissed_at";

export default function PromotionalPopup() {
  const [popup, setPopup] = useState<Popup | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPopup() {
      try {
        // Check if user dismissed popup recently
        const dismissedAt = localStorage.getItem(DISMISS_STORAGE_KEY);
        if (dismissedAt) {
          const timeSinceDismissal = Date.now() - parseInt(dismissedAt);
          if (timeSinceDismissal < DISMISS_DURATION) {
            setLoading(false);
            return; // Don't show popup if dismissed within 24 hours
          }
        }

        // Fetch active popup
        const activePopup = await getActivePopup();
        if (activePopup && activePopup.enabled) {
          setPopup(activePopup);
          setIsOpen(true);
          localStorage.setItem(DISMISS_STORAGE_KEY, Date.now().toString());
        }
      } catch (error) {
        // Error handled silently - popup won't show
      } finally {
        setLoading(false);
      }
    }

    fetchPopup();
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    localStorage.setItem(DISMISS_STORAGE_KEY, Date.now().toString());
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (loading || !popup || !isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={handleBackdropClick}
    >
      <div className="relative bg-white w-full max-w-lg mx-4 rounded-sm shadow-2xl animate-in fade-in zoom-in duration-300 overflow-hidden">
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-10 p-1.5 bg-white/90 hover:bg-white rounded-full transition-colors shadow-md"
          aria-label="Close popup"
        >
          <X size={18} className="text-gray-700" />
        </button>

        {/* Image Only - Clickable if link exists */}
        {popup.image && (
          popup.link ? (
            <a
              href={popup.link}
              target="_blank"
              rel="noopener noreferrer"
              className="block relative w-full aspect-[4/3] bg-gray-100 hover:opacity-95 transition-opacity"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={popup.image}
                alt={popup.title}
                fill
                sizes="(max-width: 640px) 92vw, 512px"
                className="object-cover"
              />
            </a>
          ) : (
            <div className="relative w-full aspect-[4/3] bg-gray-100">
              <Image
                src={popup.image}
                alt={popup.title}
                fill
                sizes="(max-width: 640px) 92vw, 512px"
                className="object-cover"
              />
            </div>
          )
        )}
      </div>
    </div>
  );
}
