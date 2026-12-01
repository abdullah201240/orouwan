import { Wallet, MapPin, Mail, User } from "lucide-react";
import Price from "@/components/common/Price";
import type {
  CheckoutFormData,
  ShippingOption,
} from "./types";

type Props = {
  formData: CheckoutFormData;
  errors: Record<string, string>;
  shippingOptions: ShippingOption[];
  phoneFocus: boolean;
  isLoading: boolean;
  totalWithShipping: number;
  error: string;

  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  handleSubmit: (e: React.FormEvent) => void;
  setFormData: React.Dispatch<React.SetStateAction<CheckoutFormData>>;
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setPhoneFocus: (v: boolean) => void;
};

/* ── Reusable input class helper ── */
const inputCls = (hasError: boolean) =>
  `w-full px-3.5 py-2.5 border text-sm transition-colors bg-white rounded-lg focus:outline-none focus:ring-2 ${
    hasError
      ? "border-red-400 focus:ring-red-200 focus:border-red-500"
      : "border-zinc-200 focus:ring-primary/20 focus:border-primary"
  }`;

export default function CheckoutFormFields({
  formData,
  errors,
  shippingOptions,
  phoneFocus,
  isLoading,
  totalWithShipping,
  error,
  handleChange,
  handleSubmit,
  setFormData,
  setErrors,
  setPhoneFocus,
}: Props) {
  const isBdPhone =
    !formData.phone ||
    formData.phone.startsWith("0") ||
    formData.phone.startsWith("1") ||
    formData.phone.startsWith("+880") ||
    formData.phone.startsWith("+88") ||
    formData.phone.startsWith("880");

  return (
    <div>
      <h1 className="text-lg md:text-2xl font-bold mb-4 md:mb-6 tracking-tight">
        Checkout
      </h1>

      <form onSubmit={handleSubmit}>
        {/* ── Global Error ── */}
        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            SHIPPING ADDRESS & CONTACT
           ══════════════════════════════════════════════════════════════════ */}
        <section className="mb-5 md:mb-7">
          <div className="space-y-3 md:space-y-4">
            {/* Full Name */}
            <div>
              <label htmlFor="checkout-name" className="block text-xs font-medium mb-1.5 text-zinc-600">
                Full Name
              </label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                <input
                  id="checkout-name"
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      fullName: val,
                    }));
                    if (errors.fullName)
                      setErrors((prev) => {
                        const n = { ...prev };
                        delete n.fullName;
                        return n;
                      });
                  }}
                  className={`${inputCls(!!errors.fullName)} pl-10`}
                  placeholder="e.g. Rahman Ali"
                  autoComplete="name"
                />
              </div>
              {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName}</p>}
            </div>

            {/* Full Address */}
            <div>
              <label htmlFor="checkout-address" className="block text-xs font-medium mb-1.5 text-zinc-600">
                Full Address
              </label>
              <div className="relative">
                <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                <input
                  id="checkout-address"
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className={`${inputCls(!!errors.address)} pl-10`}
                  placeholder="House no, Road, Area, City"
                  autoComplete="street-address"
                />
              </div>
              {errors.address && <p className="mt-1 text-xs text-red-500">{errors.address}</p>}
            </div>

            {/* Phone & Email — side by side on desktop */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
              {/* Phone */}
              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-medium mb-1.5 text-zinc-600">
                  Phone Number
                </label>
                <div className="relative">
                  <div
                    className={`absolute left-0 top-0 bottom-0 flex items-center pl-3 pr-2.5 border-r ${
                      errors.phone
                        ? "border-red-300"
                        : phoneFocus
                        ? "border-primary"
                        : "border-zinc-200"
                    } rounded-l-lg bg-zinc-50`}
                  >
                    {isBdPhone ? (
                      <>
                        <span className="text-sm mr-1">🇧🇩</span>
                        <span className="text-xs font-semibold text-zinc-600">+880</span>
                      </>
                    ) : (
                      <span className="text-sm mr-1">🌐</span>
                    )}
                  </div>
                  <input
                    id="checkout-phone"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    onFocus={() => setPhoneFocus(true)}
                    onBlur={() => setPhoneFocus(false)}
                    className={`${inputCls(!!errors.phone)} ${isBdPhone ? "pl-22" : "pl-12"}`}
                    placeholder={isBdPhone ? "1XXXXXXXXX" : "+1XXXXXXXXXX"}
                    maxLength={15}
                    autoComplete="tel"
                  />
                </div>
                {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="checkout-email" className="block text-xs font-medium mb-1.5 text-zinc-600">
                  Email <span className="text-zinc-400">(optional)</span>
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                  <input
                    id="checkout-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={`${inputCls(!!errors.email)} pl-10`}
                    placeholder="your@email.com"
                    autoComplete="email"
                  />
                </div>
                {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
              </div>
            </div>
          </div>
        </section>

        {/* ── Shipping Method ── */}
        <section className="mb-5 md:mb-7">
          <h2 className="text-sm font-semibold text-zinc-900 mb-3 md:mb-4">Shipping Method</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {shippingOptions.map((option) => {
              const isSelected = formData.shippingZone === option.value;
              return (
                <label
                  key={option.value}
                  className={`relative flex items-center gap-3 px-4 py-3 border-2 cursor-pointer transition-all rounded-lg ${
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-zinc-200 bg-white hover:border-zinc-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="shippingZone"
                    value={option.value}
                    checked={isSelected}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      isSelected ? "border-primary" : "border-zinc-300"
                    }`}
                  >
                    {isSelected && <div className="w-2 h-2 rounded-full bg-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${isSelected ? "text-primary" : "text-zinc-700"}`}>
                      {option.label}
                    </p>
                  </div>
                  <span className={`text-sm font-semibold ${isSelected ? "text-primary" : "text-zinc-500"}`}>
                    {option.cost === 0 ? (
                      <span className="text-green-600">Free</span>
                    ) : (
                      <Price amount={option.cost} />
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        {/* ── Payment Method ── */}
        <section className="mb-5 md:mb-7">
          <h2 className="text-sm font-semibold text-zinc-900 mb-3 md:mb-4">Payment Method</h2>

          <label
            className={`flex items-center gap-3 px-4 py-3.5 border-2 cursor-pointer transition-all rounded-lg ${
              formData.paymentMethod === "cod"
                ? "border-primary bg-primary/5"
                : "border-zinc-200 bg-white hover:border-zinc-300"
            }`}
          >
            <input
              type="radio"
              name="paymentMethod"
              value="cod"
              checked={formData.paymentMethod === "cod"}
              onChange={handleChange}
              className="sr-only"
            />
            <Wallet size={18} className="text-zinc-700 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-zinc-900">Cash on Delivery</p>
              <p className="text-xs text-zinc-500 mt-0.5">Pay when you receive your order</p>
            </div>
            <div
              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                formData.paymentMethod === "cod" ? "border-primary" : "border-zinc-300"
              }`}
            >
              {formData.paymentMethod === "cod" && <div className="w-2 h-2 rounded-full bg-primary" />}
            </div>
          </label>
        </section>

        {/* ══════════════════════════════════════════════════════════════════
            PLACE ORDER
           ══════════════════════════════════════════════════════════════════ */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-primary text-white h-12 text-sm font-semibold tracking-wide hover:bg-primary/90 transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Processing...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-1.5">
              Place Order — <Price amount={totalWithShipping} />
            </span>
          )}
        </button>
      </form>
    </div>
  );
}
