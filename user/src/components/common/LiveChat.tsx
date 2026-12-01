"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  MessageSquare, 
  X, 
  Send, 
  Sparkles, 
  ShoppingBag, 
  Check, 
  Truck, 
  HelpCircle, 
  ExternalLink,
  ChevronRight,
  ThumbsUp,
  ThumbsDown,
  AlertCircle
} from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { cn } from "@/lib/utils";
import DOMPurify from "dompurify";
import { pushToDataLayer, trackAddToCart } from "@/components/seo/DataLayer";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  rating?: "helpful" | "not-helpful";
  products?: Array<{
    id: string;
    name: string;
    slug: string;
    price: string | number;
    discountedPrice?: string | number;
    discountValue?: string | number;
    discountType?: string;
    tiers?: Array<{ min: number; value: number }>;
    image?: string;
    imageUrl?: string;
    variants?: Array<{
      id: string;
      color?: { name: string };
      images?: Array<{ imageUrl: string }>;
      inventory?: Array<{ size: string }>;
    }>;
  }>;
  actionDraft?: {
    type: "ADD_TO_CART" | "PLACE_ORDER";
    payload: any;
  };
}

const renderFormattedContent = (content: string) => {
  if (!content) return null;

  // Strip plain-text [CALL: ...] tags so they are hidden from the customer
  const cleanContent = content.replace(/\[CALL:\s*\w+\(.*?\x29\]/g, "").trim();
  
  // Convert standard markdown bolding/italics/code tags/links to styled HTML
  const formatted = cleanContent
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-zinc-800">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="italic text-zinc-650">$1</em>')
    .replace(/`(.*?)`/g, '<code class="bg-zinc-200 px-1.5 py-0.5 rounded text-xs font-mono font-medium text-primary">$1</code>')
    .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="underline text-primary hover:opacity-80 transition-colors font-medium">$1</a>');

  // Issue 2: Sanitize HTML output to block XSS payloads (allowing anchor tags and secure properties)
  const sanitized = DOMPurify.sanitize(formatted, {
    ALLOWED_TAGS: ["strong", "em", "code", "br", "p", "span", "ul", "li", "ol", "a"],
    ALLOWED_ATTR: ["class", "href", "target", "rel"]
  });

  return (
    <div 
      className="whitespace-pre-line font-light leading-relaxed text-inherit text-sm animate-fade-in"
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
};

// Max chars a user can type in the input box
const MAX_INPUT_CHARS = 1500;

export default function LiveChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! I am your Orouwan Concierge. How may I assist you with our premium bedsheets and home decor today? ✨\n\nআসসালামু আলাইকুম! আমি আপনার ওরুয়ান কনসিয়ার্জ। বাংলায় বা Banglish-এ প্রশ্ন করতে পারেন! 🙏",
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "faq">("chat");
  const [shippingInfo, setShippingInfo] = useState<any>(null);
  const [showProactive, setShowProactive] = useState(false);
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  // Order state tracker — remembers which fields the AI has already collected
  const [pendingOrder, setPendingOrder] = useState<Record<string, string>>({});
  // Stores the last user message text for the retry feature
  const lastUserMessageRef = useRef<string>("");

  const { items, addItem, refreshCart, setCartOpen, sessionId, clearCart } = useCart();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const chatWindowRef = useRef<HTMLDivElement>(null);

  // Issue 5: Restore Chat History on Mount
  useEffect(() => {
    if (sessionId) {
      const saved = localStorage.getItem(`chat_history_${sessionId}`);
      if (saved) {
        try {
          setMessages(JSON.parse(saved));
        } catch {
          console.error("Failed to restore chat history");
        }
      }
    }
  }, [sessionId]);

  // Issue 5: Save Chat History on Change
  useEffect(() => {
    if (sessionId && messages.length > 1) {
      localStorage.setItem(`chat_history_${sessionId}`, JSON.stringify(messages));
    }
  }, [messages, sessionId]);

  // Issue 8: Fetch Shipping Settings – deferred until chat is opened
  const hasFetchedShipping = useRef(false);
  useEffect(() => {
    if (!isOpen || hasFetchedShipping.current) return;
    hasFetchedShipping.current = true;
    const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    fetch(`${apiBaseUrl}/shipping-settings`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setShippingInfo(data);
      })
      .catch((e) => console.error("Error fetching shipping settings FAQ:", e));
  }, [isOpen]);

  // Fetch active discounts & products to display inside welcome message dynamically
  const fetchWelcomeDeals = () => {
    const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    
    Promise.all([
      fetch(`${apiBaseUrl}/discounts?isActive=true`).then(res => res.ok ? res.json() : []),
      fetch(`${apiBaseUrl}/products?status=active&limit=100`).then(res => res.ok ? res.json() : { data: [] })
    ]).then(([discounts, productsData]) => {
      const allProducts = Array.isArray(productsData) ? productsData : (productsData.data || productsData.items || []);
      const activeDiscounts = Array.isArray(discounts) ? discounts : [];

      // Filter and map products with active discounts
      const discountedProducts: any[] = [];
      
      allProducts.forEach((productObj: any) => {
        const matchedDiscount = activeDiscounts.find((d: any) => {
          return d.products && d.products.some((dp: any) => dp.id === productObj.id);
        });

        if (matchedDiscount) {
          productObj.discountValue = Number(matchedDiscount.value);
          productObj.discountType = matchedDiscount.type;
          
          if (matchedDiscount.type === "percentage" && matchedDiscount.value) {
            productObj.discountedPrice = Math.round(productObj.price * (1 - Number(matchedDiscount.value) / 100));
          } else if (matchedDiscount.type === "fixed" && matchedDiscount.value) {
            productObj.discountedPrice = Math.max(0, productObj.price - Number(matchedDiscount.value));
          }
          discountedProducts.push(productObj);
        } else if (productObj.tiers && productObj.tiers.length > 0) {
          discountedProducts.push(productObj);
        }
      });

      const productsToDisplay = discountedProducts.length > 0 ? discountedProducts.slice(0, 5) : allProducts.slice(0, 4);

      let welcomeContent = "Hello! I am your Orouwan Concierge. How may I assist you with our premium bedsheets and home decor today? ✨\n\nআসসালামু আলাইকুম! আমি আপনার ওরুয়ান কনসিয়ার্জ। বাংলায় বা Banglish-এ প্রশ্ন করতে পারেন! 🙏\n\n";
      
      if (activeDiscounts.length > 0) {
        welcomeContent += "**📢 Currently Active Special Offers & Deals:**\n";
        activeDiscounts.forEach((d: any) => {
          welcomeContent += `• **${d.name}**: `;
          if (d.description) welcomeContent += `${d.description} `;
          if (d.code) welcomeContent += `(Use code: \`${d.code}\`) `;
          welcomeContent += "\n";
        });
      } else {
        welcomeContent += "**📢 Special Offer:** Enjoy **FREE standard shipping** across Bangladesh on all orders above 3,000 BDT! 🚚";
      }

      setMessages(prev => {
        if (prev.length <= 1) {
          return [
            {
              id: "welcome",
              role: "assistant",
              content: welcomeContent,
              products: productsToDisplay
            }
          ];
        }
        return prev;
      });
    }).catch(err => {
      console.error("Error setting welcome deals:", err);
    });
  };

  // Deferred: only fetch welcome deals when chat is first opened
  const hasFetchedDeals = useRef(false);
  useEffect(() => {
    if (!isOpen || hasFetchedDeals.current) return;
    hasFetchedDeals.current = true;
    // Skip if there is a restored message history
    const saved = sessionId ? localStorage.getItem(`chat_history_${sessionId}`) : null;
    if (!saved) {
      fetchWelcomeDeals();
    }
  }, [isOpen, sessionId]);

  // Issue 6: Accessibility Keyboard Handler (Close on Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  const presetQuestions = [
    { label: "🛍️ View Best Sellers", text: "Suggest some of your best selling premium bedsheets." },
    { label: "📏 Bedsheet Sizes", text: "What are the standard sizes for your King and Queen bedsheets?" },
    { label: "🚚 Shipping Costs", text: "How much is the shipping cost and do you offer Cash on Delivery?" },
    { label: "📦 Track Order", text: "I'd like to track my order." },
    { label: "🛍️ সেরা প্রোডাক্ট দেখুন", text: "আমাকে আপনার সেরা বিছানার চাদর দেখান।" },
    { label: "🚚 ডেলিভারি চার্জ কত?", text: "ডেলিভারি চার্জ কত এবং ক্যাশ অন ডেলিভারি আছে?" },
  ];

  const handleSendMessage = async (textToSend: string, isRetry = false) => {
    if (!textToSend.trim() || isLoading) return;

    // Cart-aware instant check: warn user immediately if they try to order with empty cart
    const lowerText = textToSend.toLowerCase();
    const isOrderIntent = lowerText.includes("order") || lowerText.includes("place") || lowerText.includes("buy") || lowerText.includes("purchase") || lowerText.includes("কিনতে") || lowerText.includes("অর্ডার");
    if (isOrderIntent && items.length === 0 && !lowerText.includes("how") && !lowerText.includes("ki") && !lowerText.includes("কিভাবে")) {
      const cartWarning: ChatMessage = {
        id: `cart-warn-${Date.now()}`,
        role: "assistant",
        content: "🛒 Your cart is currently **empty**. Please add at least one product to your cart before placing an order!\n\nআপনার কার্ট এখন খালি। অর্ডার দেওয়ার আগে অনুগ্রহ করে একটি পণ্য কার্টে যোগ করুন! 🙏\n\nYou can browse our collection below and click **Add** on any product card, or ask me to search for something specific.",
      };
      const userMsg: ChatMessage = { id: `user-${Date.now()}`, role: "user", content: textToSend };
      setMessages((prev) => [...prev, userMsg, cartWarning]);
      setInputValue("");
      return;
    }

    // Extract any order fields mentioned in this message for state tracking
    const orderFieldPatterns: Array<{ key: string; regex: RegExp }> = [
      { key: "customerPhone", regex: /\b(01[3-9]\d{8})\b/ },
      { key: "customerEmail", regex: /\b([\w.-]+@[\w.-]+\.[a-z]{2,})\b/i },
    ];
    const newOrderFields: Record<string, string> = {};
    for (const { key, regex } of orderFieldPatterns) {
      const m = textToSend.match(regex);
      if (m) newOrderFields[key] = m[1];
    }
    if (Object.keys(newOrderFields).length > 0) {
      setPendingOrder(prev => ({ ...prev, ...newOrderFields }));
    }

    const startTime = Date.now();

    // Build user message — inject compact order context if in order flow
    let finalText = textToSend;
    const hasOrderContext = Object.keys(pendingOrder).length > 0 || Object.keys(newOrderFields).length > 0;
    if (hasOrderContext) {
      const mergedOrder = { ...pendingOrder, ...newOrderFields };
      const ctx = Object.entries(mergedOrder).map(([k, v]) => `${k}=${v}`).join(", ");
      finalText = `${textToSend}
[ORDER_CONTEXT: ${ctx}]`;
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: textToSend, // display original text, not injected context
    };

    if (!isRetry) {
      lastUserMessageRef.current = textToSend;
    }

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsLoading(true);
    setShowProactive(false);

    try {
      // Build API messages using the context-injected final text for the last message
      const apiMessages = messages
        .concat({ ...userMsg, content: finalText })
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          sessionId,
          cartItems: items,
        }),
      });

      if (!response.ok) {
        let errMsg = "Chat service encountered an error.";
        try {
          const errData = await response.json();
          errMsg = errData.error || errMsg;
        } catch {
          try {
            errMsg = await response.text() || errMsg;
          } catch {
            // Both JSON and text parsing failed — use default error message
          }
        }
        throw new Error(errMsg);
      }

      const responseData = await response.json();

      let suggestedProducts: any[] = [];
      if (responseData.toolResult) {
        try {
          const parsed = typeof responseData.toolResult === "string"
            ? JSON.parse(responseData.toolResult)
            : responseData.toolResult;
          if (parsed && Array.isArray(parsed)) {
            suggestedProducts = parsed;
          } else if (parsed && parsed.products && Array.isArray(parsed.products)) {
            suggestedProducts = parsed.products;
          } else if (parsed && parsed.items && Array.isArray(parsed.items)) {
            suggestedProducts = parsed.items;
          }
        } catch {
          // Fail silently
        }
      }

      // Update order state from action draft if present
      if (responseData.action?.type === "PLACE_ORDER") {
        const p = responseData.action.payload;
        setPendingOrder({
          customerName: p.customerName || "",
          customerPhone: p.customerPhone || "",
          customerEmail: p.customerEmail || "",
          address: p.shippingAddress?.address || "",
          shippingZone: p.shippingAddress?.shippingZone || "",
        });
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: responseData.message || "I'm here to assist, but did not receive a clear response.",
        products: suggestedProducts.slice(0, 5),
        actionDraft: responseData.action ? responseData.action : undefined,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Chat GA4/GTM Interaction Event Analytics Tracking
      pushToDataLayer({
        event: "chat_interaction",
        chat_action: "message_sent",
        chat_has_products: !!suggestedProducts.length,
        chat_has_action: !!responseData.action,
        chat_response_time: Date.now() - startTime,
      });

      // Handle add to cart client action
      if (responseData.action && responseData.action.type === "ADD_TO_CART") {
        const payload = responseData.action.payload;
        if (payload.variantId) {
          await addItem(payload.variantId, payload.quantity || 1, payload.size);

          // Fire GTM add_to_cart event with whatever data the AI payload includes
          trackAddToCart({
            item_id: payload.variantId,
            item_name: payload.productName || payload.name || 'Unknown Product',
            price: Number(payload.price) || 0,
            quantity: payload.quantity || 1,
            item_category: payload.category || payload.categoryName || undefined,
            item_variant: payload.colorName || payload.size || undefined,
          });

          await refreshCart();
          setTimeout(() => {
            setCartOpen(true);
          }, 1500);
        }
      }

    } catch (error: any) {
      const errId = `error-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: errId,
          role: "assistant",
          content: "__RETRY_ERROR__", // sentinel value — rendered specially below
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmAction = async (msgId: string, action: any) => {
    if (action.type === "PLACE_ORDER") {
      const payload = action.payload;
      try {
        setIsLoading(true);
        if (items.length === 0) {
          throw new Error("Your cart is empty. Please add items to your cart first.");
        }

        const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
        const orderRes = await fetch(`${apiBaseUrl}/orders`, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "x-session-id": sessionId || ""
          },
          body: JSON.stringify({
            items: items.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
              size: item.size,
            })),
            shippingAddress: {
              address: payload.shippingAddress.address,
              shippingZone: payload.shippingAddress.shippingZone,
            },
            customerName: payload.customerName,
            customerEmail: payload.customerEmail,
            customerPhone: payload.customerPhone,
            paymentMethod: "cod",
            notes: payload.notes || "Placed via AI Support Assistant",
          }),
        });

        if (orderRes.ok) {
          const resJson = await orderRes.json();
          await clearCart();
          setMessages((prev) => 
            prev.map(m => m.id === msgId ? { ...m, actionDraft: undefined } : m).concat({
              id: `success-${Date.now()}`,
              role: "assistant",
              content: `🎉 **Order Placed Successfully!**\n\nThank you, **${payload.customerName}**. Your Cash on Delivery order has been successfully placed!\n- **Order Number**: ${resJson.orderNumber || resJson.id || "Confirmed"}\n- **Delivery Address**: ${payload.shippingAddress.address}\n\nWe will contact you shortly to confirm the delivery!`,
            })
          );

          // Track order analytics placement
          pushToDataLayer({
            event: "chat_interaction",
            chat_action: "order_placed",
            chat_order_number: resJson.orderNumber || resJson.id,
          });
        } else {
          const errData = await orderRes.json();
          throw new Error(errData.message || "Could not place order.");
        }
      } catch (e: any) {
        setMessages((prev) => [...prev, {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: `I encountered an error placing your order: ${e.message}. Please complete your checkout using the standard cart page.`,
        }]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Issue 11: Feedback Rating Mechanism
  const rateMessage = (msgId: string, ratingType: "helpful" | "not-helpful") => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === msgId ? { ...msg, rating: ratingType } : msg
      )
    );
    // Track feedback in GTM
    pushToDataLayer({
      event: "chat_interaction",
      chat_action: "message_rated",
      chat_rating: ratingType,
      chat_message_id: msgId,
    });
  };

  const handleConfirmClear = () => {
    const welcomeMsg: ChatMessage = {
      id: "welcome",
      role: "assistant",
      content: "Hello! I am your Orouwan Concierge. How may I assist you today? ✨\n\nআসসালামু আলাইকুম! আমি আপনার ওরুয়ান কনসিয়ার্জ। বাংলায় বা Banglish-এ প্রশ্ন করতে পারেন! 🙏",
    };
    setMessages([welcomeMsg]);
    setPendingOrder({});
    lastUserMessageRef.current = "";
    if (sessionId) {
      localStorage.removeItem(`chat_history_${sessionId}`);
    }
    setShowConfirmClear(false);
    fetchWelcomeDeals();
  };

  return (
    <>

      {/* Floating Chat Trigger Button */}
      <button
        ref={triggerRef}
        onClick={() => {
          setIsOpen(!isOpen);
          setShowProactive(false);
        }}
        className={cn(
          "fixed bottom-6 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg transition-transform duration-300 hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary",
          isOpen && "rotate-90 bg-primary max-md:hidden"
        )}
        style={{
          boxShadow: "0 8px 30px rgba(0, 0, 0, 0.15), 0 0 15px var(--primary)",
        }}
        aria-label="Toggle Orouwan virtual chat Concierge"
        aria-expanded={isOpen}
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
          <span className="relative inline-flex h-4 w-4 rounded-full bg-primary"></span>
        </span>
      </button>

      {/* Chat Window - Issue 12: Mobile-First Responsive layouts */}
      {isOpen && (
        <div
          ref={chatWindowRef}
          role="dialog"
          aria-modal="true"
          aria-label="Orouwan AI support Concierge widget"
          aria-describedby="chat-description"
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden bg-white text-zinc-900 border border-zinc-200 shadow-2xl transition-all duration-300 animate-fade-in-up",
            // Mobile: true full bottom-sheet reaching top of viewport, safe area aware
            "bottom-0 left-0 right-0 rounded-t-3xl",
            "h-[92dvh] max-h-[92dvh]",
            // Desktop styling
            "md:bottom-24 md:right-6 md:left-auto md:h-155 md:max-h-[calc(100vh-7rem)] md:w-110 md:rounded-2xl md:max-w-[calc(100vw-2rem)]"
          )}
          style={{
            boxShadow: "0 -4px 30px rgba(0,0,0,0.08), 0 12px 40px rgba(0, 0, 0, 0.12)",
          }}
        >
          <span id="chat-description" className="sr-only">
            Interactive Customer Support Assistant widget. Check FAQs, ask about bedsheets dimensions, query shipping, or place orders.
          </span>

          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 bg-primary px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-serif text-base font-semibold tracking-wide">Orouwan Concierge</h3>
                <div className="flex items-center gap-1.5 text-xs text-zinc-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse"></span>
                  Automated Support Agent
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setActiveTab("chat")} 
                className={cn("rounded-md px-2 py-1 text-xs transition-colors", activeTab === "chat" ? "bg-white/25 text-white" : "text-white/60 hover:text-white")}
              >
                Chat
              </button>
              <button 
                onClick={() => setActiveTab("faq")} 
                className={cn("rounded-md px-2 py-1 text-xs transition-colors", activeTab === "faq" ? "bg-white/25 text-white" : "text-white/60 hover:text-white")}
              >
                FAQs
              </button>
              <button 
                onClick={() => setShowConfirmClear(true)}
                className="text-[11px] text-white/70 hover:text-white ml-1 border border-white/20 rounded px-1.5 py-0.5 transition-colors"
                title="Clear conversation"
              >
                Clear
              </button>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-white/80 hover:text-white transition-colors p-1.5 hover:bg-white/10 rounded-full ml-1"
                aria-label="Close chat window"
                title="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Main Body */}
          {activeTab === "chat" ? (
            <>
              {/* Message History */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 no-scrollbar overscroll-contain">
                {messages.map((msg) => (
                  <div key={msg.id} className="space-y-1">
                    <div
                      className={cn(
                        "flex flex-col max-w-[85%] rounded-2xl px-4 py-3 border border-transparent shadow-xs transition-all duration-300",
                        msg.role === "user"
                          ? "ml-auto bg-primary text-white rounded-br-none"
                          : "bg-zinc-100 text-zinc-700 rounded-bl-none border-zinc-200/50"
                      )}
                    >
                      {msg.content === "__RETRY_ERROR__" ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-red-500">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span className="text-xs font-medium">Something went wrong</span>
                          </div>
                          <p className="text-xs font-light text-zinc-500 leading-relaxed">
                            I&apos;m having trouble responding right now. / দুঃখিত, এই মুহূর্তে সমস্যা হচ্ছে।
                          </p>
                          {lastUserMessageRef.current && (
                            <button
                              onClick={() => {
                                setMessages(prev => prev.filter(m => m.id !== msg.id));
                                handleSendMessage(lastUserMessageRef.current, true);
                              }}
                              className="flex items-center gap-1.5 text-[11px] bg-primary/10 hover:bg-primary/20 text-primary font-medium px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                            >
                              <Send className="h-3 w-3" /> Try Again
                            </button>
                          )}
                        </div>
                      ) : renderFormattedContent(msg.content)}

                      {/* Rendering Product Recommendations */}
                      {msg.products && msg.products.length > 0 && (
                        <div className="mt-3 space-y-2 pt-2 border-t border-zinc-200/60 max-w-full">
                          <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">✨ Recommended for You:</span>
                          <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 no-scrollbar scroll-smooth snap-x snap-mandatory -mx-1 px-1">
                            {msg.products.map((prod) => {
                              const rawImgUrl = prod.image || prod.variants?.[0]?.images?.[0]?.imageUrl || prod.imageUrl;
                              let imgUrl = "/Logo-01.png";
                              if (rawImgUrl) {
                                if (rawImgUrl.startsWith("http://") || rawImgUrl.startsWith("https://") || rawImgUrl.startsWith("data:")) {
                                  imgUrl = rawImgUrl;
                                } else {
                                  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
                                  const separator = rawImgUrl.startsWith("/") ? "" : "/";
                                  imgUrl = `${apiBaseUrl}${separator}${rawImgUrl}`;
                                }
                              }
                              const hasDiscount = prod.discountedPrice && Number(prod.discountedPrice) < Number(prod.price);
                              const displayPrice = hasDiscount ? prod.discountedPrice : prod.price;

                              return (
                                <div key={prod.id} className="w-36.25 shrink-0 flex flex-col snap-start bg-zinc-50 rounded-xl overflow-hidden transition-all duration-300 p-0">
                                  <div className="relative aspect-4/3 w-full bg-zinc-100 overflow-hidden">
                                    {imgUrl && (
                                      <img 
                                        src={imgUrl} 
                                        alt={prod.name} 
                                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                                        onError={(e) => {
                                          (e.target as HTMLImageElement).src = "/Logo-01.png";
                                        }}
                                      />
                                    )}
                                    {hasDiscount && prod.discountValue && (
                                      <div className="absolute top-1 left-1 bg-red-600 text-white text-[8px] font-bold px-1.5 py-0.5 tracking-wider uppercase rounded-sm">
                                        Save {prod.discountValue}%
                                      </div>
                                    )}
                                  </div>
                                  
                                  <div className="flex flex-col flex-1 px-2 py-2">
                                    <h4 className="text-[11px] font-medium text-zinc-900 line-clamp-2 leading-snug mb-1">
                                      {prod.name}
                                    </h4>

                                    {/* Pricing */}
                                    <div className="flex items-center gap-1 mb-1.5 flex-wrap">
                                      {hasDiscount ? (
                                        <>
                                          <span className="text-red-600 font-bold text-[11px]">৳{displayPrice}</span>
                                          <span className="text-[10px] text-zinc-400 line-through">৳{prod.price}</span>
                                        </>
                                      ) : (
                                        <span className="text-zinc-800 font-bold text-[11px]">৳{prod.price}</span>
                                      )}
                                    </div>
                                    
                                    {/* Tiered discounts list display */}
                                    {prod.tiers && prod.tiers.length > 0 && (
                                      <div className="mb-2 bg-primary/5 border border-primary/10 rounded px-1.5 py-1">
                                        {prod.tiers
                                          .sort((a, b) => a.min - b.min)
                                          .map((tier) => (
                                            <div key={tier.min} className="text-[10px] text-primary font-medium leading-tight">
                                              Buy {tier.min}+ save {tier.value}%
                                            </div>
                                          ))}
                                      </div>
                                    )}
                                    
                                    <div className="flex flex-col gap-1 mt-auto">
                                      {prod.variants && prod.variants.length > 0 && (
                                        <button
                                          onClick={() => {
                                            const defaultVar = prod.variants?.[0];
                                            const size = defaultVar?.inventory?.[0]?.size || "King";
                                            if (defaultVar?.id) {
                                              addItem(defaultVar.id, 1, size);

                                              // Fire GTM add_to_cart event from chat product card
                                              trackAddToCart({
                                                item_id: defaultVar.id,
                                                item_name: prod.name || 'Unknown Product',
                                                price: Number(prod.discountedPrice || prod.price) || 0,
                                                quantity: 1,
                                                item_category: (prod as any).category?.name || (prod as any).categoryName || undefined,
                                                item_variant: defaultVar.color?.name || size,
                                              });
                                            }
                                          }}
                                          className="w-full bg-primary active:bg-primary/90 hover:opacity-90 text-white text-[11px] py-2 rounded-lg font-semibold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1"
                                        >
                                          <ShoppingBag className="h-3 w-3" /> Add
                                        </button>
                                      )}
                                      <a 
                                        href={`/products/${prod.slug}`} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="w-full bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-600 text-[11px] py-1.5 rounded-lg font-semibold text-center uppercase transition-colors block"
                                      >
                                        View
                                      </a>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Rendering action confirmation prompts */}
                      {msg.actionDraft && msg.actionDraft.type === "PLACE_ORDER" && (
                        <div className="mt-3 bg-primary/5 border border-primary/20 p-3 rounded-lg text-xs space-y-2">
                          <div className="font-medium text-primary flex items-center gap-1.5">
                            <ShoppingBag className="h-3.5 w-3.5" /> Draft Order Review:
                          </div>
                          <ul className="space-y-1 text-zinc-700 font-light">
                            <li>• **Name**: {msg.actionDraft.payload.customerName}</li>
                            <li>• **Phone**: {msg.actionDraft.payload.customerPhone}</li>
                            <li>• **Email**: {msg.actionDraft.payload.customerEmail}</li>
                            <li>• **Address**: {msg.actionDraft.payload.shippingAddress.address}</li>
                            <li>• **Zone**: {msg.actionDraft.payload.shippingAddress.shippingZone}</li>
                          </ul>
                          <button
                            onClick={() => handleConfirmAction(msg.id, msg.actionDraft)}
                            className="w-full bg-primary hover:opacity-95 text-white font-medium py-1 px-3 rounded shadow-sm transition-colors flex items-center justify-center gap-1 mt-1 cursor-pointer"
                          >
                            <Check className="h-3 w-3" /> Confirm & Place COD Order
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Issue 11: Feedback Rating Buttons (under AI responses only) */}
                    {msg.role === "assistant" && msg.id !== "welcome" && !msg.id.startsWith("error") && (
                      <div className="flex gap-2.5 px-3 py-1 items-center justify-end text-[11px]">
                        <span className="text-zinc-400">Was this response helpful?</span>
                        <button
                          onClick={() => rateMessage(msg.id, "helpful")}
                          className={cn(
                            "flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors hover:text-primary hover:bg-primary/10 cursor-pointer",
                            msg.rating === "helpful" ? "text-primary font-semibold bg-primary/10" : "text-zinc-400"
                          )}
                          aria-label="Thumps up: Helpful"
                        >
                          <ThumbsUp className="h-2.5 w-2.5" /> Yes
                        </button>
                        <button
                          onClick={() => rateMessage(msg.id, "not-helpful")}
                          className={cn(
                            "flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors hover:text-red-500 hover:bg-red-50/60 cursor-pointer",
                            msg.rating === "not-helpful" ? "text-red-500 font-semibold bg-red-50" : "text-zinc-400"
                          )}
                          aria-label="Thumbs down: Not helpful"
                        >
                          <ThumbsDown className="h-2.5 w-2.5" /> No
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {isLoading && (
                  <div className="flex max-w-[85%] rounded-2xl px-4 py-3 bg-zinc-100 text-zinc-500 rounded-bl-none border border-zinc-200/50 items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                    <span className="text-xs font-light text-zinc-400">Concierge is typing...</span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Preset suggestion chips */}
              {messages.length === 1 && (
                <div className="border-t border-zinc-100/60 bg-zinc-50/50">
                  <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-2.5 scroll-smooth">
                    {presetQuestions.map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(q.text)}
                        className="whitespace-nowrap shrink-0 text-[11px] border border-zinc-200 bg-white active:bg-primary/10 hover:border-primary hover:bg-primary/5 text-zinc-600 hover:text-primary py-2 px-3 rounded-full transition-all duration-200 cursor-pointer"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage(inputValue);
                }}
                className="border-t border-zinc-100 bg-white px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value.slice(0, MAX_INPUT_CHARS))}
                    placeholder="Ask anything in English, বাংলা, or Banglish..."
                    className="flex-1 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm focus:border-primary focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary transition-all font-light"
                    disabled={isLoading}
                    maxLength={MAX_INPUT_CHARS}
                    aria-label="Send message text input"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !inputValue.trim()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:opacity-90 active:opacity-80 disabled:bg-zinc-100 disabled:text-zinc-400 cursor-pointer"
                    aria-label="Submit message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
                {/* Character counter — only show when getting close to limit */}
                {inputValue.length > MAX_INPUT_CHARS * 0.8 && (
                  <p className={cn(
                    "text-right text-[11px] mt-1 pr-1 transition-colors",
                    inputValue.length >= MAX_INPUT_CHARS ? "text-red-500 font-medium" : "text-zinc-400"
                  )}>
                    {inputValue.length}/{MAX_INPUT_CHARS}
                  </p>
                )}
              </form>
            </>
          ) : (
            /* FAQs tab view - Issue 8: Load shipping rates dynamically */
            <div className="flex-1 overflow-y-auto px-5 py-6 space-y-4 no-scrollbar">
              <h4 className="font-serif text-lg font-medium border-b border-zinc-100 pb-2">Quick Information & FAQs</h4>
              
              <div className="space-y-4 text-sm font-light text-zinc-700">
                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                  <h5 className="font-medium text-zinc-900 flex items-center gap-1.5 mb-1.5">
                    <Truck className="h-4 w-4 text-primary" /> Shipping & Delivery (Live Rates)
                  </h5>
                  {shippingInfo ? (
                    <div className="text-xs leading-relaxed">
                      {renderFormattedContent(
                        `We offer Cash on Delivery standard shipping across Bangladesh:\n` +
                        `• Dhaka City: **${shippingInfo.dhakaRate} BDT** (1-2 days)\n` +
                        `• Sub-Dhaka: **${shippingInfo.subDhakaRate} BDT** (2-3 days)\n` +
                        `• Outside Dhaka: **${shippingInfo.outsideDhakaRate} BDT** (3-5 days)\n` +
                        (shippingInfo.isFreeShippingEnabled ? `• **Free Shipping Threshold**: Orders above **${shippingInfo.freeShippingThreshold} BDT** ship free!` : "")
                      )}
                    </div>
                  ) : (
                    <div className="text-xs leading-relaxed">
                      {renderFormattedContent(
                        `Standard shipping across Bangladesh:\n` +
                        `• Dhaka City: **80 BDT** (1-2 days)\n` +
                        `• Sub-Dhaka: **100 BDT** (2-3 days)\n` +
                        `• Outside Dhaka: **130 BDT** (3-5 days)`
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                  <h5 className="font-medium text-zinc-900 flex items-center gap-1.5 mb-1.5">
                    <HelpCircle className="h-4 w-4 text-primary" /> Premium Sizing Guide
                  </h5>
                  <div className="text-xs leading-relaxed">
                    {renderFormattedContent(
                      `Our premium bedsheets sizes:\n` +
                      `• **King Size**: 8.5 ft × 9.5 ft (102" × 114") — Perfect for spacious beds.\n` +
                      `• **Queen Size**: 7.5 ft × 8.5 ft (90" × 102") — Perfect for standard double beds.`
                    )}
                  </div>
                </div>

                <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                  <h5 className="font-medium text-zinc-900 flex items-center gap-1.5 mb-1.5">
                    🛡️ Return & Refund Guarantee
                  </h5>
                  <div className="text-xs leading-relaxed">
                    {renderFormattedContent(
                      `Every product is backed by a 7-day hassle-free replacement or refund for manufacturing defects. Keep it in original, unused packaging to claim.`
                    )}
                  </div>
                </div>

                <div className="bg-primary/5 p-3 rounded-xl border border-primary/20">
                  <h5 className="font-medium text-primary flex items-center gap-1.5 mb-2">
                    🇧🇩 বাংলায় তথ্য (Bengali Information)
                  </h5>
                  <div className="text-xs leading-relaxed space-y-2 text-zinc-700">
                    <div>
                      {renderFormattedContent(
                        `**ডেলিভারি চার্জ:**\n` +
                        `• ঢাকার ভিতরে: **৮০ টাকা** (১-২ দিন)\n` +
                        `• সাব-ঢাকা: **১০০ টাকা** (২-৩ দিন)\n` +
                        `• ঢাকার বাইরে: **১৩০ টাকা** (৩-৫ দিন)\n` +
                        `• ৩,০০০ টাকার উপরে অর্ডারে **ফ্রি ডেলিভারি**!`
                      )}
                    </div>
                    <div>
                      {renderFormattedContent(
                        `**সাইজ গাইড:**\n` +
                        `• **কিং সাইজ:** ৮.৫ ফুট × ৯.৫ ফুট (১০২" × ১১৪")\n` +
                        `• **কুইন সাইজ:** ৭.৫ ফুট × ৮.৫ ফুট (৯০" × ১০২")`
                      )}
                    </div>
                    <div>
                      {renderFormattedContent(
                        `**রিটার্ন পলিসি:** ডেলিভারির ৭ দিনের মধ্যে ফ্রি রিটার্ন/এক্সচেঞ্জ। পণ্য অব্যবহৃত ও অরিজিনাল প্যাকেজিং-এ থাকতে হবে।`
                      )}
                    </div>
                    <div>
                      {renderFormattedContent(
                        `**পেমেন্ট:** ক্যাশ অন ডেলিভারি (COD) — পণ্য হাতে পেয়ে টাকা দিন! 💰`
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setActiveTab("chat")} 
                className="w-full mt-4 bg-primary hover:opacity-90 text-white font-medium py-2 rounded-xl text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                Back to Chat Concierge <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Custom Confirmation Modal Overlay */}
          {showConfirmClear && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-zinc-600/30 backdrop-blur-xs p-6 animate-fade-in">
              <div className="bg-white rounded-2xl p-6 w-full max-w-70 border border-zinc-150 shadow-2xl flex flex-col items-center text-center animate-scale-in">
                <div className="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center text-red-600 mb-4 animate-pulse">
                  <AlertCircle className="h-6 w-6 text-red-600" />
                </div>
                <h4 className="font-serif text-zinc-800 font-semibold text-base mb-2">Clear Conversation?</h4>
                <p className="text-zinc-500 text-xs leading-relaxed mb-6">
                  This will permanently delete your chat history with Orouwan Concierge. This action cannot be undone.
                </p>
                <div className="flex w-full gap-3">
                  <button
                    onClick={() => setShowConfirmClear(false)}
                    className="flex-1 py-2 px-3 border border-zinc-200 rounded-xl text-zinc-700 font-medium text-xs hover:bg-zinc-50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmClear}
                    className="flex-1 py-2 px-3 bg-red-600 text-white rounded-xl font-medium text-xs hover:bg-red-700 transition-colors shadow-xs cursor-pointer"
                  >
                    Clear Chat
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
