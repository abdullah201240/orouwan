import Image from "next/image";
import { ChevronDown, ChevronUp, Tag } from "lucide-react";
import Price from "@/components/common/Price";
import type { RefObject } from "react";
import type {
  BuyNowItem,
  CartItem,
  CheckoutFormData,
  CouponMessage,
  AppliedDiscount,
  ShippingOption,
} from "./types";

type Props = {
  // Visibility
  dropdownBarRef: RefObject<HTMLDivElement | null>;
  headerHeight: number;
  isMounted: boolean;
  mobileOrderOpen: boolean;
  setMobileOrderOpen: (v: boolean | ((prev: boolean) => boolean)) => void;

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

  // Coupon
  formData: CheckoutFormData;
  couponMessage: CouponMessage | null;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  handleCouponKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  handleApplyCoupon: (e?: React.FormEvent | React.MouseEvent) => void;
};

export default function MobileOrderDropdown({
  dropdownBarRef,
  headerHeight,
  isMounted,
  mobileOrderOpen,
  setMobileOrderOpen,
  items,
  isBuyNow,
  buyNowItem,
  appliedDiscounts,
  totalPrice,
  shippingCost,
  totalWithShipping,
  selectedShipping,
  formData,
  couponMessage,
  handleChange,
  handleCouponKeyDown,
  handleApplyCoupon,
}: Props) {
  return (
    <div
      ref={dropdownBarRef}
      className="lg:hidden fixed z-49 left-0 right-0 border-b border-zinc-200 bg-zinc-50"
      style={{ top: `${headerHeight}px` }}
    >
      {/* Toggle Row */}
      <button
        type="button"
        onClick={() => setMobileOrderOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3.5"
        aria-expanded={mobileOrderOpen}
      >
        <span className="flex items-center gap-1.5 text-primary text-sm font-semibold">
          <Tag size={14} className="shrink-0" />
          Order summary
          {mobileOrderOpen ? (
            <ChevronUp size={14} className="shrink-0" />
          ) : (
            <ChevronDown size={14} className="shrink-0" />
          )}
        </span>
        <span className="text-sm font-bold text-black">
          {isMounted ? (
            <Price
              amount={
                isBuyNow && buyNowItem
                  ? buyNowItem.price + shippingCost
                  : totalWithShipping
              }
            />
          ) : null}
        </span>
      </button>

      {/* Expandable Body */}
      {mobileOrderOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-4 space-y-4">
          {/* Items */}
          <div className="space-y-3">
            {isBuyNow && buyNowItem ? (
              <div className="flex gap-3">
                <div className="relative w-14 h-18 bg-zinc-100 shrink-0 overflow-hidden rounded-lg">
                  <Image
                    src={buyNowItem.image}
                    alt={buyNowItem.productName || "Product"}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                  <span className="absolute top-0.5 right-0.5 min-w-4 h-4 bg-primary text-white text-[10px] font-bold flex items-center justify-center px-0.5 rounded-md leading-none">
                    1
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-black leading-snug line-clamp-2">
                    {buyNowItem.productName}
                  </p>
                  <p className="text-sm text-zinc-500 mt-0.5">Size: {buyNowItem.size}</p>
                  <p className="text-sm font-bold text-black mt-1">
                    <Price amount={buyNowItem.price} />
                  </p>
                </div>
              </div>
            ) : (
              items.map((item) => (
                <div key={`mob-${item.variantId}-${item.size}`} className="flex gap-3">
                  <div className="relative w-14 h-18 bg-zinc-100 shrink-0 overflow-hidden rounded-lg">
                    <Image
                      src={item.image}
                      alt={item.productName || "Product"}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                    <span className="absolute top-0.5 right-0.5 min-w-4 h-4 bg-primary text-white text-[10px] font-bold flex items-center justify-center px-0.5 rounded-md leading-none">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-black leading-snug line-clamp-2">
                      {item.productName}
                    </p>
                    <p className="text-sm text-zinc-500 mt-0.5">Size: {item.size}</p>
                    <p className="text-sm font-bold text-black mt-1">
                      <Price amount={item.price} />
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Coupon Input */}
          <div>
            <div className="flex gap-2">
              <input
                type="text"
                name="couponCode"
                value={formData.couponCode}
                onChange={handleChange}
                onKeyDown={handleCouponKeyDown}
                className="flex-1 px-3 py-2 border border-zinc-200 text-sm focus:outline-none focus:border-black bg-white uppercase placeholder:normal-case rounded-lg transition-colors"
                placeholder="Discount code"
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
                className={`mt-1.5 text-xs font-medium ${
                  couponMessage.type === "success" ? "text-green-600" : "text-red-600"
                }`}
              >
                {couponMessage.text}
              </p>
            )}
          </div>

          {/* Cost Breakdown */}
          <div className="space-y-2 pt-3 border-t border-zinc-100">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-500">Subtotal</span>
              <Price
                amount={isBuyNow && buyNowItem ? buyNowItem.price : totalPrice}
                className="font-semibold text-black"
              />
            </div>
            {!isBuyNow &&
              appliedDiscounts?.length > 0 &&
              appliedDiscounts.map((discount, index) => (
                <div
                  key={discount.discountId || index}
                  className="flex justify-between text-xs text-green-600 font-medium"
                >
                  <span>Discount</span>
                  <span className="flex items-center gap-0.5">
                    -<Price amount={discount.amount} />
                  </span>
                </div>
              ))}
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
          <div className="flex justify-between text-sm font-bold pt-3 border-t border-zinc-200 text-black">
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
      )}
    </div>
  );
}
