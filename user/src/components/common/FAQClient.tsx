"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import Price from "@/components/common/Price";
import { generateFAQSchema } from "@/lib/seo-schema";

interface FAQ {
  question: string;
  answer: React.ReactNode;
}

export default function FAQClient() {
  const [openIndices, setOpenIndices] = useState<Record<number, boolean>>({});

  const faqs: FAQ[] = [
    {
      question: "What makes Orouwan bedsheets and home textiles premium?",
      answer:
        "We curate the finest quality materials, focusing on 100% long-staple cotton, organic cotton blends, and traditional artisanal techniques like handblock printing. Our products offer refined comfort, exceptional durability, and colorfastness.",
    },
    {
      question: "How do I verify the sizes of your bedsheets?",
      answer:
        "Our bedsheets are available in standard sizes: King, Queen, Semi-Double, and Single. For exact measurements, check our detailed Size Guide on each product page or visit our dedicated Size Guide page.",
    },
    {
      question: "What is the delivery timeline and shipping fee?",
      answer: (
        <span>
          We offer free delivery on all orders over <Price amount={3000} />! For orders under <Price amount={3000} />, shipping is <Price amount={80} /> inside Dhaka and <Price amount={150} /> outside Dhaka. Delivery takes 1-2 business days within Dhaka and 3-5 business days nationwide.
        </span>
      ),
    },
    {
      question: "How should I wash and care for handblock printed bedding?",
      answer:
        "Wash separately in cold water on a gentle cycle using mild detergent. Do not bleach or soak. Line dry in shade to preserve color vibrancy. Iron on medium heat if needed.",
    },
    {
      question: "Do you accept Cash on Delivery (COD) and mobile banking?",
      answer:
        "Yes, we accept Cash on Delivery (COD) nationwide. We also accept secure online payments via bKash, Nagad, Visa, Mastercard, and other digital wallets.",
    },
    {
      question: "What is your return and exchange policy?",
      answer:
        "We offer a hassle-free 7-day exchange policy from the date of delivery. Items must be unused, unwashed, and in original packaging with tags attached. For hygiene reasons, opened bedding cannot be exchanged unless defective.",
    },
    {
      question: "Can I customize bedding sizes or order in bulk?",
      answer:
        "Yes, we support custom sizing for institutional orders or bulk requirements. Please reach out to our support team at info@orouwan.com or call +880 1636-009035 to discuss customization options.",
    },
    {
      question: "What should I do if I receive a defective or wrong item?",
      answer:
        "If you receive a damaged or incorrect product, contact us within 24 hours of delivery. We will arrange a replacement or full refund immediately at no extra cost to you.",
    },
  ];

  const toggleIndex = (index: number) => {
    setOpenIndices((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // Generate FAQ Schema using helper function
  const schemaFaqs = faqs.map(faq => ({
    question: faq.question,
    answer: typeof faq.answer === 'string' 
      ? faq.answer 
      : "We offer free delivery on all orders over 3000 BDT! For orders under 3000 BDT, shipping is 80 BDT inside Dhaka and 150 BDT outside Dhaka. Delivery takes 1-2 business days within Dhaka and 3-5 business days nationwide."
  }));

  const faqSchema = generateFAQSchema(schemaFaqs);

  return (
    <div className="min-h-screen bg-white pt-15">
      {/* FAQ Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="w-full px-4 md:px-8 py-8 md:py-16">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
            <h1 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight text-black">
              Frequently Asked Questions
            </h1>
            <p className="text-zinc-500 text-sm md:text-base">
              Find answers to common questions about Orouwan&apos;s premium bedsheets, ordering process, care instructions, and store policies.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {faqs.map((faq, index) => {
              const isOpen = !!openIndices[index];
              return (
                <div
                  key={`faq-${faq.question.substring(0, 20)}-${index}`}
                  className="border border-zinc-200 rounded-lg overflow-hidden bg-white transition-all duration-300 hover:shadow-xs"
                >
                  <button
                    onClick={() => toggleIndex(index)}
                    className="w-full flex items-center justify-between p-5 text-left hover:bg-zinc-50/50 transition-colors"
                  >
                    <span className="font-semibold text-zinc-900 pr-4 text-sm md:text-base">
                      {faq.question}
                    </span>
                    {isOpen ? (
                      <ChevronUp size={18} className="text-zinc-500 shrink-0" />
                    ) : (
                      <ChevronDown
                        size={18}
                        className="text-zinc-500 shrink-0"
                      />
                    )}
                  </button>
                  <div
                    className={`grid overflow-hidden transition-all duration-300 ease-in-out ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="min-h-0">
                      <div className="px-5 pb-5 text-sm text-zinc-600 border-t border-zinc-100 pt-4 leading-relaxed">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-16 bg-[#FAF9F6] border border-zinc-200/50 p-8 rounded-xl text-center max-w-2xl mx-auto">
            <h2 className="text-xl font-bold mb-3 text-black">Still have questions?</h2>
            <p className="text-sm text-zinc-600 mb-6">
              Can&apos;t find what you&apos;re looking for? Reach out to our customer care team at any time.
            </p>
            <a
              href="/contact"
              className="inline-block bg-primary text-white px-8 py-3 text-sm font-bold tracking-wider uppercase hover:bg-primary/90 transition-colors"
            >
              Contact Us
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
