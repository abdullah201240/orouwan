"use client";

import { useState, useLayoutEffect, useEffect, useRef } from "react";
import { useCart } from "@/lib/cart-context";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { createOrder, getUserOrders } from "@/services/order.service";
import { getShippingSettings, type ShippingSettings } from "@/services/shipping-settings.service";
import { saveCheckoutSession } from "@/services/cart.service";
import { pushToDataLayer } from "@/components/seo/DataLayer";
import { useSession } from "@/lib/auth-client";
import { checkoutSchema } from "@/lib/validation-schemas";
import { getProductBySlug } from "@/services/products.service";

// Checkout sub-components
import MobileOrderDropdown from "@/components/checkout/MobileOrderDropdown";
import CheckoutFormFields from "@/components/checkout/CheckoutFormFields";
import OrderSummaryCard from "@/components/checkout/OrderSummaryCard";
import type { BuyNowItem, CheckoutFormData, CouponMessage } from "@/components/checkout/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const {
    items,
    totalPrice,
    appliedDiscounts,
    finalPrice,
    clearCart,
    sessionId,
    isLoading: isCartLoading,
    isRefreshing,
    refreshCart,
  } = useCart();

  // ── UI State ──────────────────────────────────────────────────────────────
  const [isMounted, setIsMounted] = useState(false);
  const [mobileOrderOpen, setMobileOrderOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(88);
  const [dropdownBarHeight, setDropdownBarHeight] = useState(52);
  const [isBottomSummaryVisible, setIsBottomSummaryVisible] = useState(false);
  const dropdownBarRef = useRef<HTMLDivElement>(null);
  const bottomSummaryRef = useRef<HTMLDivElement>(null);

  // ── Form State ────────────────────────────────────────────────────────────
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [couponMessage, setCouponMessage] = useState<CouponMessage | null>(null);
  const [couponErrorJustOccurred, setCouponErrorJustOccurred] = useState(false);
  const [isBuyNow, setIsBuyNow] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<BuyNowItem | null>(null);
  const [formData, setFormData] = useState<CheckoutFormData>({
    email: "",
    fullName: "",
    phone: "",
    address: "",
    apartment: "",
    shippingZone: "dhaka",
    paymentMethod: "cod",
    couponCode: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phoneFocus, setPhoneFocus] = useState(false);
  const [shippingSettings, setShippingSettings] = useState<ShippingSettings | null>(null);
  const [loadingShipping, setLoadingShipping] = useState(true);

  // ── Mount & Buy Now Detection ─────────────────────────────────────────────
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
    if (typeof window !== "undefined") {
      const buyNowData = sessionStorage.getItem("buyNowCheckout");
      if (buyNowData) {
        try {
          const parsed = JSON.parse(buyNowData);
          setIsBuyNow(true);
          setBuyNowItem(parsed);
        } catch {
          setIsBuyNow(false);
        }
      }
    }
  }, []);

  const validateBuyNow = async (item: BuyNowItem): Promise<boolean> => {
    try {
      const product = await getProductBySlug(item.slug);
      const variantId = item.variantId || (item as any).id;
      const variant = product.variants.find(
        (v) => String(v.id) === String(variantId)
      );

      if (!variant) {
        setError("This product variant is no longer available.");
        return false;
      }

      const sizeInventory = variant.inventory.find(
        (i) => i.size === item.size
      );
      if (!sizeInventory || sizeInventory.stock < 1) {
        setError(`Insufficient stock for ${product.name} - Size ${item.size}`);
        return false;
      }

      if (item.price > product.price) {
        setBuyNowItem((prev) => {
          if (!prev) return null;
          return { ...prev, price: product.price };
        });
        setError(`The price of this item has changed to ${product.price} BDT.`);
        return false;
      }

      return true;
    } catch {
      setError("Failed to validate Buy Now item stock.");
      return false;
    }
  };

  // ── Buy Now Stock Pre-Validation Effect ───────────────────────────────────
  useEffect(() => {
    if (!isMounted || !isBuyNow || !buyNowItem) return;
    validateBuyNow(buyNowItem);
  }, [isMounted, isBuyNow, buyNowItem?.slug, buyNowItem?.variantId, (buyNowItem as any)?.id]);

  // ── Header Height (ResizeObserver tracks CSS transitions) ─────────────────
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const measure = () => {
      setHeaderHeight(header.getBoundingClientRect().height);
      if (dropdownBarRef.current) {
        setDropdownBarHeight(dropdownBarRef.current.getBoundingClientRect().height);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    window.addEventListener("resize", measure);
    const t = setTimeout(measure, 800);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      clearTimeout(t);
    };
  }, [isMounted]);

  // ── Bottom Summary Visibility (hide top dropdown when visible) ────────────
  useEffect(() => {
    if (!isMounted) return;
    const el = bottomSummaryRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsBottomSummaryVisible(entry.isIntersecting),
      { threshold: 0.4, rootMargin: "0px 0px -100px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isMounted]);

  // ── Shipping Settings ─────────────────────────────────────────────────────
  useEffect(() => {
    getShippingSettings()
      .then(({ data }) => { if (data) setShippingSettings(data); })
      .catch(() => {})
      .finally(() => setLoadingShipping(false));
  }, []);

  useEffect(() => {
    if (!isMounted) return;
    const email = formData.email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validEmail = emailRegex.test(email) ? email : undefined;
    const userId = session?.user?.id;
    if (!validEmail && !userId) return;
    const timer = setTimeout(() => {
      getShippingSettings(validEmail, userId)
        .then(({ data }) => { if (data) setShippingSettings(data); })
        .catch(() => {});
    }, 1000);
    return () => clearTimeout(timer);
  }, [formData.email, session?.user?.id, isMounted]);

  // ── Save Checkout Session (debounced) ─────────────────────────────────────
  useEffect(() => {
    if (!isMounted || !sessionId) return;
    const timer = setTimeout(() => {
      const hasData = Object.values(formData).some((v) => v.trim().length > 0);
      if (hasData) saveCheckoutSession(formData, sessionId).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [formData, sessionId, isMounted]);

  // ── Coupon Error Auto-Reset ───────────────────────────────────────────────
  useEffect(() => {
    if (couponErrorJustOccurred) {
      const timer = setTimeout(() => setCouponErrorJustOccurred(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [couponErrorJustOccurred]);

  useEffect(() => {
    if (!session?.user) return;
    setFormData((prev) => ({
      ...prev,
      email: prev.email || session.user.email || "",
      fullName: prev.fullName || (session.user.name || "").trim(),
    }));

    const saved = localStorage.getItem("saved_addresses");
    let hasPreFilledFromLocal = false;
    if (saved) {
      try {
        const addressList = JSON.parse(saved);
        const defaultAddress = addressList.find((a: any) => a.isDefault) || addressList[0];
        if (defaultAddress) {
          setFormData((prev) => {
            let rawPhone = defaultAddress.phone || "";
            if (rawPhone.startsWith("+880")) rawPhone = "0" + rawPhone.slice(4);
            else if (rawPhone.startsWith("+88")) rawPhone = rawPhone.slice(3);
            return {
              ...prev,
              fullName: prev.fullName || defaultAddress.name || "",
              phone: prev.phone || rawPhone,
              address: prev.address || defaultAddress.address || "",
            };
          });
          hasPreFilledFromLocal = true;
        }
      } catch {}
    }

    if (!hasPreFilledFromLocal) {
      getUserOrders(1, 1)
        .then(({ data }) => {
          if (data?.orders?.length) {
            const last = data.orders[0];
            setFormData((prev) => {
              let rawPhone = last.customerPhone || "";
              if (rawPhone.startsWith("+880")) rawPhone = "0" + rawPhone.slice(4);
              else if (rawPhone.startsWith("+88")) rawPhone = rawPhone.slice(3);
              return {
                ...prev,
                phone: prev.phone || rawPhone,
                address: prev.address || last.shippingAddress.address || "",
                apartment: prev.apartment || last.shippingAddress.apartment || "",
                shippingZone: prev.shippingZone || last.shippingAddress.shippingZone || "dhaka",
              };
            });
          }
        })
        .catch(() => {});
    }
  }, [session]);

  // ── begin_checkout Analytics ───────────────────────────────────────────────
  const hasTrackedBeginCheckout = useRef(false);
  useEffect(() => {
    if (!isMounted || hasTrackedBeginCheckout.current) return;
    const nameParts = formData.fullName.trim().split(/\s+/);
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";
    const partialCustomer = {
      first_name: firstName,
      last_name: lastName,
      email: formData.email || "",
      phone: formData.phone ? normalizePhone(formData.phone) : "",
      phone_digits: formData.phone ? normalizePhone(formData.phone).replace(/\+/g, "") : "",
      address: formData.address || "",
      apartment: formData.apartment || "",
      shipping_zone: formData.shippingZone || "dhaka",
      payment_type: formData.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment",
    };
    if (isBuyNow && buyNowItem) {
      pushToDataLayer({
        event: "begin_checkout",
        ecommerce: {
          currency: "BDT",
          value: buyNowItem.price,
          items: [{
            item_id: String(buyNowItem.variantId || (buyNowItem as any).id) || buyNowItem.sku,
            item_name: buyNowItem.productName,
            price: buyNowItem.price,
            quantity: 1,
            item_brand: "Orouwan",
            item_variant: buyNowItem.variantName
              ? `${buyNowItem.variantName} / ${buyNowItem.size}`
              : buyNowItem.size,
            item_category: buyNowItem.categoryName || buyNowItem.categoryId || "",
          }],
        },
        customer: partialCustomer,
      });
      hasTrackedBeginCheckout.current = true;
    } else if (items.length > 0) {
      pushToDataLayer({
        event: "begin_checkout",
        ecommerce: {
          currency: "BDT",
          value: finalPrice,
          coupon: appliedDiscounts[0]?.code || "",
          items: items.map((item) => ({
            item_id: String(item.variantId) || item.sku,
            item_name: item.productName,
            price: item.price,
            quantity: item.quantity,
            item_brand: "Orouwan",
            item_variant: item.variantName
              ? `${item.variantName} / ${item.size}`
              : item.size,
            item_category: item.categoryName || item.categoryId || "",
          })),
        },
        customer: partialCustomer,
      });
      hasTrackedBeginCheckout.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted, isBuyNow, buyNowItem, items, finalPrice, appliedDiscounts]);

  // ── Coupon clear on empty input ───────────────────────────────────────────
  useEffect(() => {
    if (!formData.couponCode.trim() && couponMessage?.type === "success") {
      setCouponMessage(null);
    }
  }, [formData.couponCode, couponMessage]);

  // ── Shipping Options ──────────────────────────────────────────────────────
  const shippingOptions = shippingSettings
    ? [
        { value: "dhaka", label: "Inside Dhaka", cost: shippingSettings.dhakaRate },
        { value: "outsideDhaka", label: "Outside Dhaka", cost: shippingSettings.outsideDhakaRate },
      ]
    : [
        { value: "dhaka", label: "Inside Dhaka", cost: 80 },
        { value: "outsideDhaka", label: "Outside Dhaka", cost: 130 },
      ];

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const n = { ...prev };
        delete n[name];
        return n;
      });
    }
  };

  function normalizePhone(phone: string): string {
    const cleaned = phone.trim().replace(/[^\d+]/g, "");
    
    // Detect Bangladeshi formats
    const isBD = 
      cleaned.startsWith("+880") ||
      cleaned.startsWith("+88") ||
      cleaned.startsWith("880") ||
      cleaned.startsWith("88") ||
      /^(01[3-9]\d{8})$/.test(cleaned) ||
      /^(1[3-9]\d{8})$/.test(cleaned);
      
    if (isBD) {
      if (cleaned.startsWith("+880")) {
        return cleaned.slice(0, 14);
      }
      if (cleaned.startsWith("+88")) {
        return `+880${cleaned.slice(3, 13)}`;
      }
      if (cleaned.startsWith("880")) {
        return `+${cleaned.slice(0, 13)}`;
      }
      if (cleaned.startsWith("88")) {
        return `+880${cleaned.slice(2, 12)}`;
      }
      if (cleaned.startsWith("0")) {
        return `+880${cleaned.substring(1, 11)}`;
      }
      return `+880${cleaned.slice(0, 10)}`;
    }
    
    // Otherwise, treat as international number
    if (!cleaned.startsWith("+")) {
      return `+${cleaned}`;
    }
    return cleaned;
  }

  const validateForm = (): boolean => {
    const result = checkoutSchema.safeParse(formData);
    if (result.success) {
      setErrors({});
      return true;
    }
    
    const newErrors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join(".");
      newErrors[path] = issue.message;
    }
    setErrors(newErrors);
    return false;
  };

  const handleApplyCoupon = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (!formData.couponCode.trim()) { setCouponMessage({ type: "error", text: "Please enter a coupon code" }); return; }
    
    const emailToValidate = formData.email.trim() || (formData.phone ? `${normalizePhone(formData.phone).replace(/\+/g, "")}@orouwan-guest.com` : "");
    if (!emailToValidate) { setCouponMessage({ type: "error", text: "Please enter your phone number or email first to validate the coupon" }); return; }
    
    if (formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) { setCouponMessage({ type: "error", text: "Please enter a valid email address" }); return; }
    }
    
    setCouponMessage(null);
    try {
      await refreshCart(formData.couponCode, emailToValidate);
      setCouponMessage({ type: "success", text: "Coupon applied successfully!" });
    } catch (err: unknown) {
      setFormData((prev) => ({ ...prev, couponCode: "" }));
      setCouponErrorJustOccurred(true);
      setCouponMessage({ type: "error", text: err instanceof Error ? err.message : "Invalid coupon code" });
    }
  };

  const handleCouponKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); handleApplyCoupon(e); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;
    setIsLoading(true);

    if (isBuyNow && buyNowItem) {
      const isValid = await validateBuyNow(buyNowItem);
      if (!isValid) {
        setIsLoading(false);
        return;
      }
    }

    const nameParts = formData.fullName.trim().split(/\s+/);
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";

    try {
      const selectedShippingOption = shippingOptions.find((o) => o.value === formData.shippingZone);
      let computedShippingCost = selectedShippingOption?.cost || 80;
      const computedCheckoutPrice = isBuyNow && buyNowItem ? buyNowItem.price : finalPrice;
      const isFreeGlobal = !!(shippingSettings?.freeShippingOrderLimit && shippingSettings?.currentOrderCount !== undefined && shippingSettings.currentOrderCount < shippingSettings.freeShippingOrderLimit);
      const isFreeFirst = !!(shippingSettings?.isFirstOrderFreeShippingEnabled && shippingSettings?.isEligibleForFirstOrderFreeShipping);
      const isFreeThreshold = !!(shippingSettings?.isFreeShippingEnabled && computedCheckoutPrice >= shippingSettings.freeShippingThreshold);
      if (isFreeThreshold || isFreeGlobal || isFreeFirst) computedShippingCost = 0;
      const computedTotal = computedCheckoutPrice + computedShippingCost;

      const shippingTierLabel = formData.shippingZone === "dhaka" ? "Inside Dhaka" : "Outside Dhaka";
      const paymentTypeLabel = formData.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment";

      const customerInfo = {
        first_name: firstName,
        last_name: lastName,
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: normalizePhone(formData.phone),
        phone_digits: normalizePhone(formData.phone).replace(/\+/g, ""),
        address: formData.address,
        apartment: formData.apartment || "",
        shipping_zone: formData.shippingZone,
        shipping_label: shippingTierLabel,
        shipping_cost: computedShippingCost,
        payment_type: paymentTypeLabel,
      };

      if (isBuyNow && buyNowItem) {
        const itemsList = [{ item_id: String(buyNowItem.variantId || (buyNowItem as any).id) || buyNowItem.sku, item_name: buyNowItem.productName, price: buyNowItem.price, quantity: 1, item_brand: "Orouwan", item_variant: buyNowItem.variantName ? `${buyNowItem.variantName} / ${buyNowItem.size}` : buyNowItem.size, item_category: buyNowItem.categoryName || buyNowItem.categoryId || "" }];
        pushToDataLayer({ event: "add_shipping_info", ecommerce: { currency: "BDT", value: computedTotal, shipping: computedShippingCost, shipping_tier: shippingTierLabel, coupon: formData.couponCode || "", items: itemsList }, customer: customerInfo });
        pushToDataLayer({ event: "add_payment_info", ecommerce: { currency: "BDT", value: computedTotal, shipping: computedShippingCost, payment_type: paymentTypeLabel, coupon: formData.couponCode || "", items: itemsList }, customer: customerInfo });
      } else {
        const itemsList = items.map((item) => ({ item_id: String(item.variantId) || item.sku, item_name: item.productName, price: item.price, quantity: item.quantity, item_brand: "Orouwan", item_variant: item.variantName ? `${item.variantName} / ${item.size}` : item.size, item_category: item.categoryName || item.categoryId || "" }));
        const appliedCoupon = appliedDiscounts[0]?.code || formData.couponCode || "";
        pushToDataLayer({ event: "add_shipping_info", ecommerce: { currency: "BDT", value: computedTotal, shipping: computedShippingCost, shipping_tier: shippingTierLabel, coupon: appliedCoupon, items: itemsList }, customer: customerInfo });
        pushToDataLayer({ event: "add_payment_info", ecommerce: { currency: "BDT", value: computedTotal, shipping: computedShippingCost, payment_type: paymentTypeLabel, coupon: appliedCoupon, items: itemsList }, customer: customerInfo });
      }
    } catch (trackErr) {
      console.warn("Failed to track checkout steps:", trackErr);
    }

    try {
      const emailToSend = formData.email.trim();
      if (isBuyNow && buyNowItem) {
        const { data, error: orderError } = await createOrder(
          { items: [{ variantId: parseInt(String(buyNowItem.variantId || (buyNowItem as any).id), 10), quantity: 1, size: buyNowItem.size }], shippingAddress: { address: formData.address, apartment: formData.apartment, shippingZone: formData.shippingZone }, customerName: formData.fullName.trim(), customerEmail: emailToSend, customerPhone: normalizePhone(formData.phone), paymentMethod: formData.paymentMethod as "cod" | "online", couponCode: formData.couponCode.trim() || undefined },
          sessionId || undefined
        );
        if (orderError) { setError(orderError.message || "Failed to place order"); return; }
        if (data) {
          sessionStorage.removeItem("buyNowCheckout");
          router.push(`/orders/${data.id}/success`);
        }
      } else {
        const { data, error: orderError } = await createOrder(
          { items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity, size: item.size })), shippingAddress: { address: formData.address, apartment: formData.apartment, shippingZone: formData.shippingZone }, customerName: formData.fullName.trim(), customerEmail: emailToSend, customerPhone: normalizePhone(formData.phone), paymentMethod: formData.paymentMethod as "cod" | "online", couponCode: formData.couponCode.trim() || undefined },
          sessionId || undefined
        );
        if (orderError) { setError(orderError.message || "Failed to place order"); return; }
        if (data) { await clearCart(); router.push(`/orders/${data.id}/success`); }
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  // ── Loading Skeleton ──────────────────────────────────────────────────────
  if (!isMounted || (isCartLoading && !isRefreshing && items.length === 0 && !couponErrorJustOccurred)) {
    return (
      <>
        <Header forceSolid />
        <div className="min-h-screen bg-white pt-15 pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8"><div className="h-8 w-48 bg-gray-200 rounded animate-pulse" /></div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="border border-gray-200 rounded-lg p-6 space-y-4">
                    <div className="h-5 w-40 bg-gray-200 rounded animate-pulse" />
                    <div className="h-10 bg-gray-100 rounded animate-pulse" />
                    <div className="h-10 bg-gray-100 rounded animate-pulse" />
                  </div>
                ))}
              </div>
              <div className="lg:col-span-5">
                <div className="border border-gray-200 rounded-lg p-6 space-y-4 sticky top-24">
                  <div className="h-5 w-32 bg-gray-200 rounded animate-pulse" />
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex gap-4">
                      <div className="w-20 h-20 bg-gray-200 rounded animate-pulse shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
                        <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2" />
                      </div>
                    </div>
                  ))}
                  <div className="h-12 bg-gray-300 rounded animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  // ── Empty Cart ────────────────────────────────────────────────────────────
  if (items.length === 0 && !isBuyNow) {
    return (
      <>
        <Header forceSolid />
        <div className="min-h-screen flex items-center justify-center bg-white pt-15">
          <div className="text-center px-4">
            <h1 className="text-2xl font-bold mb-4">Your cart is empty</h1>
            <p className="text-gray-600 mb-8">Add some products before checking out.</p>
            <Link href="/collections/all" className="inline-block bg-primary text-white px-8 py-3 text-sm font-bold tracking-wider uppercase hover:bg-primary/90 transition-colors">
              Continue Shopping
            </Link>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  // ── Computed Pricing ──────────────────────────────────────────────────────
  const selectedShipping = shippingOptions.find((o) => o.value === formData.shippingZone);
  let shippingCost = selectedShipping?.cost || 80;
  const checkoutPrice = isBuyNow && buyNowItem ? buyNowItem.price : finalPrice;
  const freeShippingEligiblePrice = checkoutPrice;

  const isGlobalFreeShipping = !!(shippingSettings?.freeShippingOrderLimit && shippingSettings?.currentOrderCount !== undefined && shippingSettings.currentOrderCount < shippingSettings.freeShippingOrderLimit);
  const isFirstOrderFreeShipping = !!(shippingSettings?.isFirstOrderFreeShippingEnabled && shippingSettings?.isEligibleForFirstOrderFreeShipping);
  const isThresholdFreeShipping = !!(shippingSettings?.isFreeShippingEnabled && freeShippingEligiblePrice >= shippingSettings.freeShippingThreshold);
  if (isThresholdFreeShipping || isGlobalFreeShipping || isFirstOrderFreeShipping) shippingCost = 0;

  const totalWithShipping = checkoutPrice + shippingCost;

  // Shared props for coupon & pricing
  const couponProps = { formData, couponMessage, handleChange, handleCouponKeyDown, handleApplyCoupon };
  const pricingProps = { shippingCost, totalWithShipping, selectedShipping, appliedDiscounts, totalPrice };

  // ── Main Render ───────────────────────────────────────────────────────────
  return (
    <>
      <Header forceSolid />

      {/* Mobile Order Summary Dropdown (fixed below header, hidden when bottom card visible) */}
      {!isBottomSummaryVisible && (
        <MobileOrderDropdown
          dropdownBarRef={dropdownBarRef}
          headerHeight={headerHeight}
          isMounted={isMounted}
          mobileOrderOpen={mobileOrderOpen}
          setMobileOrderOpen={setMobileOrderOpen}
          items={items as any}
          isBuyNow={isBuyNow}
          buyNowItem={buyNowItem}
          {...pricingProps}
          {...couponProps}
        />
      )}

      {/* Main Content */}
      <div
        className="min-h-screen bg-white"
        style={{
          paddingTop: isBottomSummaryVisible
            ? `${headerHeight}px`
            : `${headerHeight + dropdownBarHeight}px`,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 md:py-8 lg:pt-8">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8 lg:gap-12">

            {/* Left: Form */}
            <CheckoutFormFields
              formData={formData}
              errors={errors}
              shippingOptions={shippingOptions}
              phoneFocus={phoneFocus}
              isLoading={isLoading}
              totalWithShipping={totalWithShipping}
              error={error}
              handleChange={handleChange}
              handleSubmit={handleSubmit}
              setFormData={setFormData as any}
              setErrors={setErrors}
              setPhoneFocus={setPhoneFocus}
            />

            {/* Right / Bottom: Order Summary */}
            <OrderSummaryCard
              bottomSummaryRef={bottomSummaryRef}
              items={items as any}
              isBuyNow={isBuyNow}
              buyNowItem={buyNowItem}
              isGlobalFreeShipping={isGlobalFreeShipping}
              isFirstOrderFreeShipping={isFirstOrderFreeShipping}
              isThresholdFreeShipping={isThresholdFreeShipping}
              freeShippingEligiblePrice={freeShippingEligiblePrice}
              shippingSettings={shippingSettings}
              {...pricingProps}
              {...couponProps}
            />
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
