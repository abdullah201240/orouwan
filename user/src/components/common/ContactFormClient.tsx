"use client";

import { useState, useLayoutEffect } from "react";
import { Mail, Phone, MapPin, Clock, Send } from "lucide-react";
import { submitContactMessage } from "@/services/contact.service";

export default function ContactFormClient() {
  const [isMounted, setIsMounted] = useState(false);

  // Prevent hydration mismatch by only rendering content after mount
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await submitContactMessage(formData);
      setFormSubmitted(true);

      // Reset form
      setFormData({
        name: "",
        email: "",
        subject: "",
        message: "",
      });

      // Scroll to top
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Failed to submit contact form:", error);
      setSubmitError(
        "Failed to send message. Please try again or contact us directly."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading state during SSR to prevent hydration mismatch
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-white pt-15 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto"></div>
        </div>
      </div>
    );
  }

  if (formSubmitted) {
    return (
      <div className="min-h-screen bg-white py-16 pt-24">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Send size={40} className="text-green-600" strokeWidth={2.5} />
            </div>
            <h1 className="text-3xl font-bold mb-3">Message Sent!</h1>
            <p className="text-gray-600 mb-8">
              Thank you for contacting us. We&apos;ll get back to you within
              24 hours.
            </p>

            <button
              onClick={() => setFormSubmitted(false)}
              className="bg-primary text-white px-8 py-3 text-sm font-bold tracking-wider uppercase hover:bg-primary/90 transition-colors"
            >
              Send Another Message
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pt-15">
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">
              Contact Us
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Have a question about our home decor products or need assistance with your order? We&apos;re here to help.
              Reach out to us using any of the methods below.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8 lg:gap-16">
            {/* Left: Contact Form */}
            <div>
              <h2 className="text-sm font-bold tracking-[0.15em] uppercase mb-6 text-black">
                Send us a Message
              </h2>

              <form onSubmit={handleSubmit}>
                {submitError && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-800">{submitError}</p>
                  </div>
                )}

                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold mb-2 text-zinc-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white"
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-2 text-zinc-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white"
                      placeholder="your@email.com"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-2 text-zinc-700">
                      Subject
                    </label>
                    <select
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white"
                    >
                      <option value="">Select a subject</option>
                      <option value="order">Order Inquiry</option>
                      <option value="product">Product Question (Bedsheets, Decor)</option>
                      <option value="return">Return/Exchange</option>
                      <option value="shipping">Shipping & Delivery</option>
                      <option value="custom">Custom Order Request</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-2 text-zinc-700">
                      Message
                    </label>
                    <textarea
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      required
                      rows={6}
                      className="w-full px-4 py-3.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white resize-none"
                      placeholder="How can we help you?"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-primary text-white h-14 text-xs font-bold tracking-[0.2em] uppercase hover:bg-primary/90 transition-all active:scale-[0.98] mt-8 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      Send Message
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right: Contact Information */}
            <div className="lg:border-l lg:border-zinc-100 lg:pl-12">
              <h2 className="text-sm font-bold tracking-[0.15em] uppercase mb-6 text-black">
                Contact Information
              </h2>

              <div className="space-y-6">
                {/* Email */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center shrink-0">
                    <Mail size={18} className="text-zinc-900" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-black mb-1">
                      Email
                    </h3>
                    <a href="mailto:info@orouwan.com" className="text-sm text-zinc-600 hover:text-black transition-colors">
                      info@orouwan.com
                    </a>
                    <p className="text-xs text-zinc-500 mt-1">
                      We typically respond within 24 hours
                    </p>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center shrink-0">
                    <Phone size={18} className="text-zinc-900" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-black mb-1">
                      Phone
                    </h3>
                    <a href="tel:+8801636009035" className="text-sm text-zinc-600 hover:text-black transition-colors">
                      +880 1636-009035
                    </a>
                    <p className="text-xs text-zinc-500 mt-1">
                      Sat-Thu, 10am-7pm BST (Friday Closed)
                    </p>
                  </div>
                </div>

                {/* Address */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center shrink-0">
                    <MapPin size={18} className="text-zinc-900" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-black mb-1">
                      Address
                    </h3>
                    <p className="text-sm text-zinc-600">
                      Dhaka, Bangladesh
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Visit us by appointment only
                    </p>
                  </div>
                </div>

                {/* Business Hours */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center shrink-0">
                    <Clock size={18} className="text-zinc-900" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-black mb-1">
                      Business Hours
                    </h3>
                    <div className="text-sm text-zinc-600 space-y-1">
                      <p>Saturday - Thursday: 10:00 AM - 7:00 PM</p>
                      <p>Friday: Closed</p>
                      <p className="text-xs text-zinc-500 mt-2">Online orders accepted 24/7</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-zinc-100 my-8"></div>

              {/* Quick Help */}
              <div className="bg-zinc-50 p-5">
                <h3 className="font-semibold text-sm text-black mb-3">
                  Quick Help
                </h3>
                <ul className="space-y-2 text-sm text-zinc-600">
                  <li>• Order tracking & delivery status</li>
                  <li>• Bedsheet size & material inquiries</li>
                  <li>• Returns & exchanges for home decor</li>
                  <li>• Payment options (COD, bKash, Nagad)</li>
                  <li>• Shipping rates & delivery times</li>
                  <li>• Product care instructions</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
