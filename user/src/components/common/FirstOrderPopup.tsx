"use client";

import { useState, useEffect } from "react";
import { X, Mail, Loader2, CheckCircle, XCircle, Gift } from "lucide-react";
import { sendFirstOrderCoupon } from "@/services/first-order-coupon.service";
import { getDiscounts } from "@/services/discounts.service";
import { useSession } from "@/lib/auth-client";

const DISMISS_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days
const DISMISS_STORAGE_KEY = "first_order_popup_dismissed_at";

export default function FirstOrderPopup() {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [hasFirstOrderOffer, setHasFirstOrderOffer] = useState(false);

  useEffect(() => {
    async function checkFirstOrderOffer() {
      try {
        // Check if user dismissed first order popup recently
        const dismissedAt = localStorage.getItem(DISMISS_STORAGE_KEY);
        if (dismissedAt) {
          const timeSinceDismissal = Date.now() - parseInt(dismissedAt);
          if (timeSinceDismissal < DISMISS_DURATION) {
            setLoading(false);
            return;
          }
        }

        // Fetch active discounts and check if any first-order offer exists
        const discounts = await getDiscounts({ isActive: true });
        const hasFirstOrder = discounts.some(
          (discount) => discount.isFirstOrderOnly === true && discount.isActive
        );
        setHasFirstOrderOffer(hasFirstOrder);
        
        if (!hasFirstOrder) {
          setLoading(false);
          return;
        }

        // If user is logged in, never show the popup
        if (session) {
          setLoading(false);
          return;
        }

        // Show popup after 2 seconds
        const timer = setTimeout(() => {
          setIsOpen(true);
          setLoading(false);
          localStorage.setItem(DISMISS_STORAGE_KEY, Date.now().toString());
        }, 2000);

        return () => clearTimeout(timer);
      } catch (error) {
        setLoading(false);
      }
    }

    checkFirstOrderOffer();
  }, [session]);

  const handleClose = () => {
    setIsOpen(false);
    localStorage.setItem(DISMISS_STORAGE_KEY, Date.now().toString());
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setStatus("error");
      setMessage("Please enter a valid email address");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      const result = await sendFirstOrderCoupon(email);
      setStatus("success");
      setMessage("We've sent your exclusive discount code to your email");
      
      // Auto close after 3 seconds on success
      setTimeout(() => {
        handleClose();
      }, 3000);
    } catch (err: unknown) {
      setStatus("error");
      const errorMessage = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setMessage(errorMessage);
    }
  };

  // Handle escape key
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

  if (loading || !isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs animate-in fade-in duration-300"
      onClick={handleBackdropClick}
    >
      <div className="relative bg-white w-full max-w-lg mx-4 overflow-hidden">
        {/* Decorative Top Pattern */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-primary" />
        
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-10 p-2 hover:bg-primary/10 transition-all duration-200"
          aria-label="Close popup"
        >
          <X size={16} className="text-gray-600 hover:text-primary" />
        </button>

        {/* Content */}
        <div className="p-8">
          {status === "success" ? (
            /* Success State */
            <div className="text-center py-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-primary/10 mb-6">
                <CheckCircle size={40} className="text-primary" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                Check Your Email!
              </h3>
              <p className="text-gray-600 mb-4">
                {message}
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/5 text-primary text-sm">
                <Mail size={14} />
                <span>Discount code sent successfully</span>
              </div>
              <p className="text-xs text-gray-400 mt-6">
                Closing automatically...
              </p>
            </div>
          ) : (
            /* Form State */
            <>
              {/* Header */}
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 mb-4">
                  <Gift size={28} className="text-primary" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  Welcome to Orouwan!
                </h2>
                <p className="text-gray-500">
                  Enjoy an exclusive discount on your first order
                </p>
              </div>

              <form onSubmit={handleSubmit}>
                {/* Email Input */}
                <div className="relative mb-6">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <Mail size={18} />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status === "error") setStatus("idle");
                    }}
                    placeholder="Enter your email address"
                    className={`w-full pl-12 pr-4 py-3.5 border-2 text-sm focus:outline-none transition-all duration-200 bg-white ${
                      status === "error"
                        ? "border-red-300 focus:border-red-400"
                        : "border-gray-200 focus:border-primary"
                    }`}
                    disabled={status === "loading"}
                  />
                </div>

                {/* Error Message */}
                {status === "error" && message && (
                  <div className="flex items-start gap-3 mb-6 p-4 bg-red-50">
                    <XCircle size={18} className="text-red-600 flex-shrink-0 mt-0.5" />
                    <span className="text-red-700 text-sm">{message}</span>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={status === "loading" || !email.trim()}
                  className="w-full bg-primary text-primary-foreground py-3.5 font-semibold text-sm tracking-wide hover:bg-primary/90 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {status === "loading" ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Sending Your Code...
                    </>
                  ) : (
                    <>
                      <Gift size={16} />
                      Get My Discount Code
                    </>
                  )}
                </button>
              </form>

              {/* Footer Note */}
              <div className="mt-6 text-center">
                <p className="text-xs text-gray-400">
                  ✨ First-time customers only • Cannot be combined with other offers
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}