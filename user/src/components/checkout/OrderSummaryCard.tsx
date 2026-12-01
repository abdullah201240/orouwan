import Link from "next/link";
import Image from "next/image";
import Price from "@/components/common/Price";
import type { RefObject } from "react";
import type {
  BuyNowItem,
  CartItem,
  CheckoutFormData,
  CouponMessage,
  AppliedDiscount,
  ShippingOption,
  ShippingSettings,
} from "./types";

type Props = {
  // Ref for IntersectionObserver
  bottomSummaryRef: RefObject<HTMLDivElement | null>;

  // Cart data
  items: CartItem[];
  isBuyNow: boolean;
  buyNowItem: BuyNowItem | null;
  appliedDiscounts: AppliedDiscount[];
  totalPrice: number;

  // Pricing
  shippingCost: number;
  totalWithShipping: number;
  selectedShipping: ShippingOption | undefined;

  // Free shipping flags
  isGlobalFreeShipping: boolean;
  isFirstOrderFreeShipping: boolean;
  isThresholdFreeShipping: boolean;
  freeShippingEligiblePrice: number;
  shippingSettings: ShippingSettings | null;

  // Coupon
  formData: CheckoutFormData;
  couponMessage: CouponMessage | null;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  handleCouponKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  handleApplyCoupon: (e?: React.FormEvent | React.MouseEvent) => void;
};

export default function OrderSummaryCard({
  bottomSummaryRef,
  items,
  isBuyNow,
  buyNowItem,
  appliedDiscounts,
  totalPrice,
  shippingCost,
  totalWithShipping,
  selectedShipping,
  isGlobalFreeShipping,
  isFirstOrderFreeShipping,
  isThresholdFreeShipping,
  freeShippingEligiblePrice,
  shippingSettings,
  formData,
  couponMessage,
  handleChange,
  handleCouponKeyDown,
  handleApplyCoupon,
}: Props) {
  return (
    <div
      ref={bottomSummaryRef}
      className="hidden lg:block lg:sticky lg:top-24 mt-8 lg:mt-0 pt-6 lg:pt-0 border-t lg:border-t-0 border-zinc-200"
    >
      <div className="bg-zinc-50/50 rounded-2xl p-5 lg:p-6 border border-zinc-100">
        <h2 className="text-sm font-bold tracking-[0.15em] uppercase mb-4 text-black border-b border-zinc-100 pb-2">
          Order Summary
        </h2>

        {/* Cart Items or Buy Now Item */}
        <div className="space-y-3 mb-5 max-h-80 overflow-y-auto pr-1 -mr-1">
          {isBuyNow && buyNowItem ? (
            <Link
              href={`/products/${buyNowItem.slug}`}
              className="flex gap-4 group cursor-pointer bg-white p-2.5 rounded-xl border border-zinc-100 hover:border-zinc-200 transition-all"
            >
              <div className="relative w-16 h-20 bg-zinc-100 shrink-0 overflow-hidden rounded-lg">
                <Image
                  src={buyNowItem.image}
                  alt={buyNowItem.productName || "Product"}
                  fill
                  sizes="64px"
                  className="object-cover transition-transform group-hover:scale-105"
                />
                <span className="absolute top-1 right-1 min-w-4.5 h-4.5 bg-primary text-white text-[10px] font-bold flex items-center justify-center px-1 rounded-md leading-none shadow-sm">
                  1
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold line-clamp-2 text-black leading-snug group-hover:text-zinc-600 transition-colors">
                  {buyNowItem.productName}
                </h3>
                <p className="text-sm text-zinc-500 mt-1">
                  Size: {buyNowItem.size}
                </p>
                <div className="text-sm font-bold mt-1 text-black">
                  <Price amount={buyNowItem.price} />
                </div>
              </div>
            </Link>
          ) : (
            items.map((item) => (
              <Link
                key={`${item.variantId}-${item.size}`}
                href={`/products/${item.slug}`}
                className="flex gap-4 group cursor-pointer bg-white p-2.5 rounded-xl border border-zinc-100 hover:border-zinc-200 transition-all"
              >
                <div className="relative w-16 h-20 bg-zinc-100 shrink-0 overflow-hidden rounded-lg">
                  <Image
                    src={item.image}
                    alt={item.productName || "Product"}
                    fill
                    sizes="64px"
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                  <span className="absolute top-1 right-1 min-w-4.5 h-4.5 bg-primary text-white text-[10px] font-bold flex items-center justify-center px-1 rounded-md leading-none shadow-sm">
                    {item.quantity}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold line-clamp-2 text-black leading-snug group-hover:text-zinc-600 transition-colors">
                    {item.productName}
                  </h3>
                  <p className="text-sm text-zinc-500 mt-1">
                    Size: {item.size}
                  </p>
                  <div className="text-sm font-bold mt-1 text-black">
                    <Price amount={item.price} />
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        {/* Coupon Code */}
        <div className="mb-4">
          <label className="block text-xs font-bold tracking-widest uppercase mb-2 text-zinc-600">
            Discount Code
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              name="couponCode"
              value={formData.couponCode}
              onChange={handleChange}
              onKeyDown={handleCouponKeyDown}
              className="flex-1 px-3 py-2 border border-zinc-200 text-sm focus:outline-none focus:border-black bg-white uppercase placeholder:normal-case rounded-lg transition-colors"
              placeholder="Enter code"
            />
            <button
              type="button"
              onClick={(e) => handleApplyCoupon(e)}
              className="px-5 bg-primary/5 text-primary text-xs font-bold tracking-widest uppercase hover:bg-primary/10 transition-colors rounded-lg whitespace-nowrap"
            >
              Apply
            </button>
          </div>
          {couponMessage && (
            <p
              className={`mt-2 text-xs font-medium ${
                couponMessage.type === "success"
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {couponMessage.text}
            </p>
          )}
        </div>

        {/* Free Shipping Callouts */}
        {isFirstOrderFreeShipping && (
          <div className="mb-4 p-3 bg-linear-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl">
            <p className="text-xs font-semibold text-green-800">
              ✨ First Order Special: FREE SHIPPING applied!
            </p>
          </div>
        )}

        {!isFirstOrderFreeShipping && isGlobalFreeShipping && (
          <div className="mb-4 p-3 bg-linear-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl">
            <p className="text-xs font-semibold text-green-800">
              🎉 Special Promotion: FREE SHIPPING applied (First{" "}
              {shippingSettings?.freeShippingOrderLimit} orders promo)!
            </p>
          </div>
        )}

        {!isFirstOrderFreeShipping &&
          !isGlobalFreeShipping &&
          shippingSettings?.isFreeShippingEnabled &&
          freeShippingEligiblePrice < shippingSettings.freeShippingThreshold && (
            <div className="mb-4 p-3 bg-linear-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl">
              <span className="text-xs font-semibold text-green-800 mb-2 flex items-center gap-0.5">
                🚚 Add{" "}
                <Price
                  amount={
                    shippingSettings.freeShippingThreshold - freeShippingEligiblePrice
                  }
                />{" "}
                more for FREE SHIPPING!
              </span>
              <div className="w-full bg-green-200/50 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-linear-to-r from-green-500 to-emerald-500 h-1.5 rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${Math.min(
                      (freeShippingEligiblePrice /
                        Number(shippingSettings.freeShippingThreshold)) *
                        100,
                      100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

        {!isFirstOrderFreeShipping &&
          !isGlobalFreeShipping &&
          shippingSettings?.isFreeShippingEnabled &&
          freeShippingEligiblePrice >= shippingSettings.freeShippingThreshold && (
            <div className="mb-4 p-3 bg-linear-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl">
              <p className="text-xs font-semibold text-green-800">
                ✅ Congratulations! You&apos;ve unlocked FREE SHIPPING!
              </p>
            </div>
          )}

        {/* Cost Breakdown */}
        <div className="space-y-2 mb-4 pt-4 border-t border-zinc-200">
          <div className="flex justify-between text-xs">
            <span className="text-zinc-500">Subtotal</span>
            <Price
              amount={isBuyNow && buyNowItem ? buyNowItem.price : totalPrice}
              className="font-semibold text-black"
            />
          </div>

          {!isBuyNow && appliedDiscounts?.length > 0 && (
            <div className="space-y-1.5">
              {appliedDiscounts.map((discount, index) => (
                <div
                  key={discount.discountId || index}
                  className="flex justify-between text-xs text-green-600 font-medium"
                >
                  <span className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span className="flex items-center gap-1">
                      Discount
                      {discount.value && (
                        <span className="text-xs font-normal text-zinc-500 flex items-center gap-0.5">
                          {discount.type === "percentage" ? (
                            `(${discount.value}%)`
                          ) : (
                            <>
                              <span>(</span>
                              <Price amount={discount.value} />
                              <span>)</span>
                            </>
                          )}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="font-semibold flex items-center gap-0.5">
                    <span>-</span>
                    <Price amount={discount.amount} />
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between text-xs">
            <span className="text-zinc-500">
              {shippingCost === 0
                ? "Shipping"
                : `Shipping (${selectedShipping?.label})`}
            </span>
            {shippingCost === 0 ? (
              <span className="font-semibold text-green-600">FREE</span>
            ) : (
              <Price amount={shippingCost} className="font-semibold text-zinc-900" />
            )}
          </div>
        </div>

        {/* Total */}
        <div className="flex justify-between text-base font-bold mb-4 pt-3 border-t border-zinc-200 text-black">
          <span>Total</span>
          <Price
            amount={
              isBuyNow && buyNowItem
                ? buyNowItem.price + shippingCost
                : totalWithShipping
            }
            className="font-bold text-black"
          />
        </div>


      </div>
    </div>
  );
}
