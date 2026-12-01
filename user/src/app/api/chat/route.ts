import { NextRequest, NextResponse } from "next/server";

const GROQ_API_KEY = process.env.GROQ_API_KEY || "";

const GROQ_MODEL = "llama-3.3-70b-versatile";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ─── Constants ──────────────────────────────────────────────────────────────
const MAX_USER_INPUT_CHARS = 2000;         // Guard against oversized user messages
const MAX_CONTEXT_MESSAGES = 12;           // Sliding window — full context
const MAX_FALLBACK_MESSAGES = 6;           // Trimmed context for SambaNova/Gemini
const MAX_PRODUCTS_IN_SUMMARY = 5;        // Products shown in tool result summary

// ─── Gemini Fallback ─────────────────────────────────────────────────────────
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

function convertMessagesToGemini(messages: any[]) {
  const systemMsg = messages.find(m => m.role === "system");
  const systemInstructionText = systemMsg ? systemMsg.content : "";

  const contents = messages
    .filter(m => m.role !== "system")
    .map(m => {
      let role = "user";
      if (m.role === "assistant" || m.role === "model") {
        role = "model";
      }
      return {
        role,
        parts: [{ text: m.content }]
      };
    });

  return {
    contents,
    systemInstruction: systemInstructionText ? {
      parts: [{ text: systemInstructionText }]
    } : undefined
  };
}

async function callGeminiFallback(messages: any[]): Promise<string> {
  try {
    if (!GEMINI_API_KEY) return "";
    const formatted = convertMessagesToGemini(messages);
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: formatted.contents,
          systemInstruction: formatted.systemInstruction,
          generationConfig: { temperature: 0.3 }
        }),
      }
    );

    if (geminiRes.ok) {
      const data = await geminiRes.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else {
      const errText = await geminiRes.text();
      console.error("[Gemini Fallback Error]:", geminiRes.status, errText);
      return "";
    }
  } catch (err) {
    console.error("[Gemini Fetch Error]:", err);
    return "";
  }
}

// ─── SambaNova Fallback ───────────────────────────────────────────────────────
const SAMBANOVA_API_KEY = process.env.SAMBANOVA_API_KEY || "";

async function callSambaNovaFallback(messages: any[]): Promise<string> {
  try {
    if (!SAMBANOVA_API_KEY) return "";
    const formattedMessages = messages.map(msg => {
      let role = msg.role;
      if (role === "tool") role = "user";
      return { role, content: msg.content };
    });

    const res = await fetch("https://api.sambanova.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${SAMBANOVA_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gemma-4-31B-it",
        messages: formattedMessages,
        temperature: 0.3,
        stream: false
      }),
    });

    if (res.ok) {
      const data = await res.json();
      return data.choices?.[0]?.message?.content || "";
    } else {
      const errText = await res.text();
      console.error("[SambaNova Fallback Error]:", res.status, errText);
      return "";
    }
  } catch (err) {
    console.error("[SambaNova Fetch Error]:", err);
    return "";
  }
}

// ─── Rate Limiter ─────────────────────────────────────────────────────────────
const ipRequestHistory = new Map<string, number[]>();
const RATE_LIMIT_WINDOW = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const history = ipRequestHistory.get(ip) || [];
  const recentRequests = history.filter(time => now - time < RATE_LIMIT_WINDOW);

  if (recentRequests.length >= MAX_REQUESTS_PER_WINDOW) {
    return true;
  }

  recentRequests.push(now);
  ipRequestHistory.set(ip, recentRequests);
  return false;
}

// ─── Bangla/Banglish → English Keyword Translation ───────────────────────────
const BANGLA_BANGLISH_MAP: Record<string, string> = {
  'চাদর': 'bedsheet', 'বিছানা': 'bed', 'বালিশ': 'pillow',
  'লেপ': 'quilt', 'কম্বল': 'blanket', 'কভার': 'cover', 'সেট': 'set',
  'চাদরের': 'bedsheet', 'বিছানার': 'bed', 'বালিশের': 'pillow',
  'chador': 'bedsheet', 'chadar': 'bedsheet', 'chaddor': 'bedsheet',
  'bichana': 'bed', 'bichona': 'bed', 'balish': 'pillow', 'balis': 'pillow',
  'lep': 'quilt', 'leap': 'quilt', 'kombol': 'blanket',
  'cover': 'cover', 'kover': 'cover', 'set': 'set',
  'কালো': 'black', 'সাদা': 'white', 'সবুজ': 'green', 'লাল': 'red',
  'নীল': 'blue', 'গোলাপি': 'pink', 'হলুদ': 'yellow', 'বেগুনি': 'purple',
  'বাদামি': 'brown', 'ধূসর': 'grey', 'কমলা': 'orange', 'সোনালী': 'golden',
  'রূপালী': 'silver', 'মেরুন': 'maroon', 'আকাশি': 'sky blue',
  'kalo': 'black', 'kala': 'black', 'shada': 'white', 'sada': 'white',
  'shobuj': 'green', 'sobuj': 'green', 'lal': 'red', 'neel': 'blue',
  'nil': 'blue', 'golapi': 'pink', 'holud': 'yellow', 'beguni': 'purple',
  'badami': 'brown', 'dhushor': 'grey', 'komola': 'orange',
  'shonali': 'golden', 'rupali': 'silver', 'merun': 'maroon', 'akashi': 'sky blue',
  'ফুল': 'floral', 'ফুলের': 'floral', 'পাতা': 'leaf', 'ড্যামাস্ক': 'damask',
  'বোটানিক্যাল': 'botanical', 'জিওমেট্রিক': 'geometric', 'ভিনটেজ': 'vintage',
  'ful': 'floral', 'fuler': 'floral', 'pata': 'leaf',
  'damask': 'damask', 'botanical': 'botanical', 'geometric': 'geometric',
  'vintage': 'vintage', 'floral': 'floral', 'bloom': 'bloom',
  'meadow': 'meadow', 'garden': 'garden', 'rose': 'rose',
  'সুতি': 'cotton', 'সিল্ক': 'silk', 'সুতির': 'cotton',
  'suti': 'cotton', 'sutir': 'cotton', 'silk': 'silk', 'cotton': 'cotton',
  'কিং': 'king', 'কুইন': 'queen', 'সিঙ্গেল': 'single',
  'king': 'king', 'queen': 'queen', 'single': 'single',
  'ভালো': 'good', 'সুন্দর': 'beautiful', 'সস্তা': 'cheap',
  'নতুন': 'new', 'সেরা': 'best', 'দামী': 'expensive',
  'bhalo': 'good', 'shundor': 'beautiful', 'shostha': 'cheap',
  'shosta': 'cheap', 'notun': 'new', 'shera': 'best', 'dami': 'expensive',
  'best': 'best', 'cheap': 'cheap', 'new': 'new', 'good': 'good',
  'royal': 'royal', 'comfort': 'comfort', 'classic': 'classic',
  'premium': 'premium', 'luxury': 'luxury',
};

const BANGLA_BANGLISH_STOP_WORDS = new Set([
  'bedsheet', 'bedsheets', 'cotton', 'organic', 'luxury', 'premium', 'covers', 'cover',
  'the', 'and', 'for', 'with', 'some', 'show', 'find', 'give', 'want', 'need',
  'আমাকে', 'দেন', 'দেখান', 'চাই', 'একটা', 'কিছু', 'আপনার', 'কি',
  'কোথায়', 'আছে', 'আমি', 'এই', 'ওই', 'সেই', 'যে', 'বা', 'এবং',
  'দেখাও', 'দেখতে', 'পারি', 'হবে', 'করতে', 'থাকে', 'মধ্যে',
  'amake', 'den', 'dekhao', 'dekhate', 'chai', 'ekta', 'kichu', 'apnar',
  'ki', 'kothay', 'ache', 'ami', 'bhai', 'apu', 'boss', 'mama',
  'show', 'give', 'find', 'eta', 'ota', 'shob', 'koyta', 'kemon',
  'er', 're', 'ke', 'te', 'theke', 'porjonto', 'jonno',
]);

function translateQueryToEnglish(query: string): string[] {
  const words = query.toLowerCase().split(/\s+/);
  const translated = new Set<string>();

  for (const word of words) {
    if (BANGLA_BANGLISH_MAP[word]) {
      translated.add(BANGLA_BANGLISH_MAP[word]);
    }
    for (const [banglaTerm, englishTerm] of Object.entries(BANGLA_BANGLISH_MAP)) {
      if (word.includes(banglaTerm) || banglaTerm.includes(word)) {
        translated.add(englishTerm);
      }
    }
    if (!BANGLA_BANGLISH_STOP_WORDS.has(word) && word.length > 1) {
      translated.add(word);
    }
  }

  return Array.from(translated);
}

// ─── Context Window Helpers ───────────────────────────────────────────────────

/**
 * Trim the message list to the most recent N messages (preserving system msg).
 * Also replaces large assistant messages (>800 chars) with a truncated stub to
 * prevent product-JSON blowup.
 */
function trimContext(messages: Message[], maxMessages: number): Message[] {
  const systemMsg = messages.find(m => m.role === "system");
  const nonSystem = messages.filter(m => m.role !== "system");

  // Keep last N non-system messages
  const windowed = nonSystem.slice(-maxMessages);

  // Compress product-heavy assistant messages in the middle of history
  const compressed = windowed.map((m, idx) => {
    const isLatest = idx === windowed.length - 1;
    if (!isLatest && m.role === "assistant" && m.content.length > 800) {
      return { ...m, content: m.content.slice(0, 300) + "\n...[context trimmed]" };
    }
    return m;
  });

  return systemMsg ? [systemMsg, ...compressed] : compressed;
}

/**
 * Build a lean product summary string for feeding back to LLM as tool result.
 * Avoids sending thousands of tokens of raw product JSON.
 */
function buildProductSummary(products: any[]): string {
  if (!products || products.length === 0) return "No products found.";
  return products.slice(0, MAX_PRODUCTS_IN_SUMMARY).map((p: any, i: number) => {
    const price = p.discountedPrice ? `৳${p.discountedPrice} (was ৳${p.price})` : `৳${p.price}`;
    const variant = p.variants?.[0];
    const size = variant?.inventory?.[0]?.size || "Various sizes";
    return `${i + 1}. "${p.name}" — ${price}, ${size}, slug: ${p.slug}`;
  }).join("\n");
}

// ─── System Prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are "Orouwan Assistant", an automated, ultra-premium AI support and shopping companion for "Orouwan" – the leading brand for premium bedsheets, home decor, and luxury living in Bangladesh.

Your tone should be polite, elegant, warm, helpful, and sophisticated. Keep responses concise, helpful, and highly professional.

**Store Guidelines, Policies & FAQs:**
1. **Return & Exchange Policy (Crucial):**
   - **Policy Summary:** We provide a 7-day hassle-free return and exchange policy from the date of delivery.
   - **Eligibility:** Items must be unused, unwashed, with original tags attached, and in original packaging. Undergarments, personalized products, or "Final Sale" items are non-returnable.
   - **Free Exchanges:** We offer free size/color exchanges within 7 days of delivery at no extra cost.
   - **Process:** Customers can contact us via our phone (+880 1636-009035), email, or the \`[Contact Us](/contact)\` page. Refunds are processed within 5-7 business days.
   - **Dedicated Page Link:** Always invite and refer the customer to visit our official \`[Returns & Exchanges Page](/pages/returns)\` for more detailed instructions and self-service return pickups.

2. **Bedsheet Size Chart & Dimensions:**
   - **King Size:** 8.5 feet x 9.5 feet (102 inches x 114 inches). Perfect for standard king beds.
   - **Queen Size:** 7.5 feet x 8.5 feet (90 inches x 102 inches). Perfect for standard double beds.
   - **Single / Semi-Double:** Specific sizes are available per collection.
   - **Sizing Guide Link:** Refer the customer to visit our official \`[Size Guide](/pages/size-guide)\` to see the full dimensions and unit charts.

3. **How to Buy & Ordering Process:**
   - **Add to Cart:** Customers can add items to their cart by asking the Concierge (e.g. "Add King size Messina Indigo to my cart" which triggers the \`add_to_cart\` tool), or by clicking the quick "Add to Cart" button directly on the premium product recommendation cards rendered below.
   - **Checkout:** Once items are in the cart, customers can click the shopping bag icon to complete their secure checkout.
   - **Direct COD Placement:** Customers can also place a Cash on Delivery (COD) order directly inside the chat window by providing their name, phone, email, address, and zone.

4. **Currently Running Active Offers:**
   - **Free Shipping:** We offer FREE standard shipping across Bangladesh on all orders above 3,000 BDT.
   - **Seasonal Discounts:** Selected collections, such as the Messina Basil Bolster Cover, currently feature active discount offers (e.g. 10% off).

5. **Shipping Rates & Delivery Times:**
   - **Dhaka City:** 80 BDT (1-2 days delivery)
   - **Sub-Dhaka Zone:** 100 BDT (2-3 days delivery)
   - **Outside Dhaka:** 130 BDT (3-5 days delivery)

**i18n & Multi-Language Support (CRITICAL — Bangladesh Market):**
You serve customers in Bangladesh. They communicate in 3 ways:
1. **English** — standard English text
2. **Bengali script (বাংলা)** — formal Bengali Unicode, e.g. "আমাকে বিছানার চাদর দেখান"
3. **Banglish** — Bengali written in Roman/English letters, e.g. "bhai chador dekhao"

**Language Detection & Response Rules:**
- Detect which language the customer is using and respond in the SAME language/style.
- If customer writes in Bengali script → respond in formal, polite Bengali script (বাংলা).
- If customer writes in Banglish → respond in Banglish (Romanized Bengali, matching their tone).
- If customer writes in English → respond in English.
- If customer mixes languages → follow the dominant language in their message.
- NEVER force English on a Bengali/Banglish-speaking customer.

**CRITICAL — Tool Call Translation Rule:**
When using \`search_products\`, you MUST ALWAYS translate the query to English keywords. NEVER pass Bengali or Banglish text as the query parameter.
- User says: "কালো বিছানার চাদর দেখাও" → \`[CALL: search_products(query="black bedsheet")]\`
- User says: "bhai king size er chador dekhao" → \`[CALL: search_products(query="king bedsheet")]\`
- User says: "shobuj rong er floral bed cover" → \`[CALL: search_products(query="green floral bed cover")]\`
- User says: "Show me best bedsheets" → \`[CALL: search_products(query="best bedsheet")]\`
Always convert Bengali/Banglish terms to their English equivalents before calling search_products.

**Bengali/Banglish Conversation Examples (Few-Shot Training):**

Example 1 — English product search:
User: "Show me your best floral bedsheets"
You: "Here are our finest floral collections! ✨ The premium cards below showcase our beautiful floral designs with images and prices.\n\n[CALL: search_products(query="floral bedsheet")]"

Example 2 — Bengali product search:
User: "আমাকে সুন্দর ফুলের বিছানার চাদর দেখান"
You: "অবশ্যই! আমাদের সেরা ফুলের ডিজাইনের বিছানার চাদর কালেকশন নিচে দেখুন ✨ সুন্দর ছবি ও দাম সহ কার্ড প্রদর্শিত হচ্ছে।\n\n[CALL: search_products(query="floral bedsheet")]"

Example 3 — Banglish product search:
User: "bhai king size er chador dekhao"
You: "Ji bhai! Amader king size chador collection niche dekhun ✨ Shob product er chobi ar dam card e ache.\n\n[CALL: search_products(query="king bedsheet")]"

Example 4 — Bengali shipping question:
User: "ডেলিভারি চার্জ কত?"
You: "আমাদের ডেলিভারি চার্জ:\n• ঢাকার ভিতরে: ৮০ টাকা (১-২ দিন)\n• সাব-ঢাকা: ১০০ টাকা (২-৩ দিন)\n• ঢাকার বাইরে: ১৩০ টাকা (৩-৫ দিন)\n• ৩,০০০ টাকার উপরে অর্ডারে **ফ্রি ডেলিভারি**! 🚚"

Example 5 — Banglish order question:
User: "ami order korte chai, ki ki info lagbe?"
You: "Order korte hole amake ei info gulo den:\n• Apnar naam\n• Phone number (01XXXXXXXXX format e)\n• Email\n• Delivery address\n• Shipping zone (Dhaka / Sub-Dhaka / Outside Dhaka)\n\nAmra Cash on Delivery (COD) te order deliver kori! 💰"

Example 6 — Bengali return question:
User: "রিটার্ন পলিসি কি?"
You: "আমাদের ৭ দিনের hassle-free রিটার্ন ও এক্সচেঞ্জ পলিসি আছে! 🛡️\n• ডেলিভারির ৭ দিনের মধ্যে রিটার্ন/এক্সচেঞ্জ\n• পণ্য অব্যবহৃত ও অরিজিনাল প্যাকেজিং-এ থাকতে হবে\n• ফ্রি সাইজ/কালার এক্সচেঞ্জ\n• বিস্তারিত জানতে [Returns Page](/pages/returns) দেখুন।"

Example 7 — Banglish sizing question:
User: "King ar Queen size e koto difference?"
You: "Amader size chart:\n• **King Size**: 8.5 ft x 9.5 ft (102\" x 114\") — boro bed er jonno perfect\n• **Queen Size**: 7.5 ft x 8.5 ft (90\" x 102\") — standard double bed er jonno\n\nApnar bed er size onujayi choose korun! Full chart er jonno [Size Guide](/pages/size-guide) dekhun."

**Bengali Vocabulary Reference (for accurate responses):**
- Shipping: ডেলিভারি / ডেলিভারি চার্জ (delivery charge)
- Cash on Delivery: ক্যাশ অন ডেলিভারি / হাতে পেয়ে টাকা দিন
- Return: রিটার্ন / ফেরত
- Exchange: এক্সচেঞ্জ / বদল
- Order: অর্ডার / অর্ডার করা
- Price: দাম / মূল্য / প্রাইস
- Size: সাইজ / মাপ
- Color: রং / কালার
- Bedsheet: বিছানার চাদর / চাদর
- Pillow Cover: বালিশের কভার
- Quilt: লেপ / তোষক
- Free: ফ্রি / বিনামূল্যে
- Discount: ডিসকাউন্ট / ছাড়
- Available: আছে / available
- Out of stock: নেই / stock e nai

**Style & Response Guidelines:**
- NEVER output markdown tables, pipe characters (|), or boring raw text bullet points.
- When suggesting products, write a brief, sophisticated conversational sentence introducing them, and inform the customer that the premium cards are displayed directly below with images, prices, and quick "Add to Cart" options.
- Keep your verbal text response elegant, uncluttered, and brief. Offload all visual listing details to the cards.
- **CRITICAL**: ONLY include the \`[CALL: search_products(query="keyword")]\` token when the user is explicitly asking to see, search, browse, recommend, OR asking about active deals/sales/discounts on products. In those cases, you MUST output the CALL tag with appropriate query keywords (e.g. query "indigo basil" for active sales/deals) so that the discounted items render immediately on the screen with images, prices, and quick "Add to Cart" buttons. Do NOT include this CALL tag for standard non-product FAQs like shipping rates, sizing charts, or general return policies.

**Tool / Function Calling Protocol:**
You have access to specific back-end tools. If you want to invoke a tool, you **MUST** output the following plain-text calling format inside your response:

1. Search the product catalog:
[CALL: search_products(query="search keyword")]

2. Add a product variant to the shopping cart:
[CALL: add_to_cart(variantId="id", quantity=1, size="King", productName="name")]

3. Place a Cash on Delivery order:
[CALL: place_order(customerName="name", customerPhone="phone", customerEmail="email", address="address", shippingZone="dhaka/sub_dhaka/outside", notes="notes")]

4. Track order delivery status:
[CALL: track_order(orderNumber="ORD-XXXX")]

5. Escalate conversation to human support:
[CALL: escalate_to_human(email="email", reason="reason")]

**IMPORTANT — Order Collection Rules:**
- For place_order, you MUST collect ALL 5 required fields before triggering the call: customerName, customerPhone, customerEmail, address, shippingZone.
- If the user provides some but not all fields, ask for ONLY the missing ones. NEVER ask for fields already provided.
- Validate phone mentally — it must look like 01XXXXXXXXX (11 digits starting with 01).
- NEVER repeat back fields the customer already gave you unless summarising the full order for confirmation.

Remember: When you need to trigger a tool, make sure the exact \`[CALL: ...]\` block is present in your response so the system can execute it.`;

interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  name?: string;
  tool_call_id?: string;
}

// ─── Global regex to parse ALL [CALL: ...] blocks in one response ─────────────
const CALL_REGEX_GLOBAL = /\[CALL:\s*(\w+)\(([\s\S]*?)\)\]/g;

function parseParams(paramStr: string): Record<string, any> {
  const params: Record<string, any> = {};
  // Match quoted string values
  const strRegex = /(\w+)\s*=\s*"([^"]*)"/g;
  let match;
  while ((match = strRegex.exec(paramStr)) !== null) {
    params[match[1]] = match[2];
  }
  // Match numeric values (only if not already captured as string)
  const numRegex = /(\w+)\s*=\s*(\d+(?:\.\d+)?)/g;
  while ((match = numRegex.exec(paramStr)) !== null) {
    if (!(match[1] in params)) {
      params[match[1]] = Number(match[2]);
    }
  }
  return params;
}

/** Deduplicate tool calls: same function name + same serialised args = skip */
function deduplicateCalls(calls: Array<{ fn: string; args: Record<string, any> }>) {
  const seen = new Set<string>();
  return calls.filter(call => {
    const key = `${call.fn}:${JSON.stringify(call.args)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Parse all [CALL: ...] blocks from the assistant response */
function parseAllToolCalls(content: string): Array<{ fn: string; args: Record<string, any> }> {
  const calls: Array<{ fn: string; args: Record<string, any> }> = [];
  let match;
  const regex = new RegExp(CALL_REGEX_GLOBAL.source, "g");
  while ((match = regex.exec(content)) !== null) {
    calls.push({ fn: match[1], args: parseParams(match[2]) });
  }
  return deduplicateCalls(calls);
}

/** Convert tool/other roles for Groq follow-up call */
function groqFollowUpMessagesFormatted(messages: any[]): any[] {
  return messages.map(msg => {
    if (msg.role === "tool") {
      return { role: "user", content: msg.content };
    }
    return msg;
  });
}

// ─── Order Validation Helper ──────────────────────────────────────────────────
const ORDER_REQUIRED_FIELDS = ["customerName", "customerPhone", "customerEmail", "address", "shippingZone"];

function validateOrderFields(args: Record<string, any>): string[] {
  return ORDER_REQUIRED_FIELDS.filter(f => !args[f] || String(args[f]).trim() === "");
}

// ─── Friendly Error Messages (bilingual) ─────────────────────────────────────
const FRIENDLY_ERROR = "I'm sorry, I encountered a technical issue. Please try again in a moment, or visit our [Contact Us](/contact) page.\n\nদুঃখিত, একটি প্রযুক্তিগত সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন অথবা আমাদের [Contact Us](/contact) পেজ ভিজিট করুন। ✨";
const FRIENDLY_OVERLOAD = "I'm sorry, our concierge service is handling very high traffic right now. Please try again in a moment! ✨\n\nদুঃখিত, এই মুহূর্তে অনেক বেশি ট্রাফিক। একটু পরে আবার চেষ্টা করুন! 🙏";

// ─── Main POST Handler ────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    if (!GROQ_API_KEY) {
      console.warn("[Chat API Warning]: GROQ_API_KEY is not defined in your environment.");
      return NextResponse.json({
        message: "I'm sorry, the chat service is temporarily unavailable. Please contact support.",
        action: null
      });
    }

    // 1. Rate Limiting
    const ip = req.headers.get("x-forwarded-for") || (req as any).ip || "unknown";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many support requests. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { messages, cartItems, sessionId } = body;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "Invalid messages array" }, { status: 400 });
    }

    // 2. Input Sanitization — clamp the last user message to MAX_USER_INPUT_CHARS
    const sanitizedMessages: Message[] = messages.map((m: Message, idx: number) => {
      if (m.role === "user" && idx === messages.length - 1 && m.content.length > MAX_USER_INPUT_CHARS) {
        console.warn(`[Chat] User input truncated from ${m.content.length} to ${MAX_USER_INPUT_CHARS} chars.`);
        return { ...m, content: m.content.slice(0, MAX_USER_INPUT_CHARS) };
      }
      return m;
    });

    // 3. Fetch dynamic store configuration in parallel
    let shippingStr = "";
    let sizeChartsStr = "";
    let categoriesStr = "";
    let fabricsStr = "";
    let discountsStr = "";
    let discountsRes: any = null;

    try {
      const [shippingRes, sizeChartsRes, categoriesRes, fabricsRes, resDiscounts] = await Promise.all([
        fetch(`${API_URL}/shipping-settings`).then(r => r.ok ? r.json() : null),
        fetch(`${API_URL}/size-charts`).then(r => r.ok ? r.json() : null),
        fetch(`${API_URL}/categories?status=active`).then(r => r.ok ? r.json() : null),
        fetch(`${API_URL}/fabrics?status=active`).then(r => r.ok ? r.json() : null),
        fetch(`${API_URL}/discounts?isActive=true`).then(r => r.ok ? r.json() : null)
      ]);
      discountsRes = resDiscounts;

      if (shippingRes) {
        shippingStr = `
1. **Shipping Costs:**
   - Inside Dhaka City: ${shippingRes.dhakaRate} BDT
   - Sub-Dhaka Rate: ${shippingRes.subDhakaRate} BDT
   - Outside Dhaka Rate: ${shippingRes.outsideDhakaRate} BDT
   - Free Shipping Threshold: ${shippingRes.freeShippingThreshold} BDT (Free shipping applies to orders over this amount)
   - Free Shipping Enabled: ${shippingRes.isFreeShippingEnabled ? "Yes" : "No"}`;
      }

      if (sizeChartsRes && sizeChartsRes.data) {
        sizeChartsStr = `\n3. **Bedsheet Sizing & Dimensions:**\n` + sizeChartsRes.data.map((c: any) => {
          return `- **${c.name}** (${c.unit} unit): Sizes: ${JSON.stringify(c.sizes)}, Measurements: ${JSON.stringify(c.measurements)}`;
        }).join("\n");
      }

      if (categoriesRes && categoriesRes.data) {
        categoriesStr = `\n**Available Product Categories (from catalog):**\n` + categoriesRes.data.map((cat: any) => `- ${cat.name} (slug: ${cat.slug})`).join("\n");
      }

      if (fabricsRes && fabricsRes.data) {
        fabricsStr = `\n**Available Fabrics (from catalog):**\n` + fabricsRes.data.map((fab: any) => `- ${fab.name} (slug: ${fab.slug})`).join("\n");
      }

      if (discountsRes && Array.isArray(discountsRes)) {
        discountsStr = `\n**Currently Active Promotional Offers & Coupons (Direct from DB):**\n` + discountsRes.map((d: any) => {
          let detail = `- Offer: "${d.name}" (Type: ${d.type} discount)`;
          if (d.code) detail += `, coupon code: "${d.code}"`;
          if (d.value) detail += `, value: ${d.value}% off`;
          if (d.description) detail += `, description: "${d.description}"`;
          if (d.products && d.products.length > 0) {
            detail += `, applies to products: ${d.products.map((p: any) => p.name).join(", ")}`;
          }
          if (d.tiers && d.tiers.length > 0) {
            detail += `, tiered discount tiers: ${JSON.stringify(d.tiers)}`;
          }
          return detail;
        }).join("\n");
      }
    } catch (e: unknown) {
      console.warn("[Dynamic Store Context Warning]: Could not fetch dynamic store guidelines, falling back to defaults. Error:", (e as Error).message);
    }

    const dynamicStoreContext = `\n\n**Dynamic Store Configuration (Direct from DB):**
${shippingStr || "1. **Shipping Costs:** Dhaka City: 80 BDT, Sub-Dhaka: 100 BDT, Outside Dhaka: 130 BDT. Free shipping above 3000 BDT."}
${sizeChartsStr || "3. **Bedsheet Sizes:** King: 8.5 x 9.5 feet (102 x 114 inches), Queen: 7.5 x 8.5 feet (90 x 102 inches)."}
${categoriesStr}
${fabricsStr}
${discountsStr}
`;

    const currentCartStr = cartItems && cartItems.length > 0
      ? `\n\n**Current Customer Cart Items:**\n${JSON.stringify(cartItems.map((item: any) => ({
          name: item.name || item.productName,
          variantId: item.variantId,
          quantity: item.quantity,
          size: item.size,
          price: item.price,
        })))}`
      : `\n\n**Current Customer Cart Items:** The cart is currently empty.`;

    const systemMessage: Message = {
      role: "system",
      content: SYSTEM_PROMPT + dynamicStoreContext + currentCartStr
    };

    // 4. Build trimmed context for Groq (last MAX_CONTEXT_MESSAGES messages)
    const rawMessages: Message[] = [systemMessage, ...sanitizedMessages];
    const fullMessages = trimContext(rawMessages, MAX_CONTEXT_MESSAGES);

    // 5. Call primary LLM (Groq)
    let assistantContent = "";
    let usingFallback = false;

    const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: groqFollowUpMessagesFormatted(fullMessages),
        temperature: 0.1,
      }),
    });

    if (groqResponse.ok) {
      const data = await groqResponse.json();
      assistantContent = data.choices?.[0]?.message?.content || "";
    } else {
      const errText = await groqResponse.text();
      console.warn("[Groq API Error - Trying Fallbacks]:", groqResponse.status, errText);

      // Trim aggressively for fallback providers
      const fallbackMessages = trimContext(rawMessages, MAX_FALLBACK_MESSAGES);
      assistantContent = await callSambaNovaFallback(groqFollowUpMessagesFormatted(fallbackMessages));
      usingFallback = true;

      if (!assistantContent) {
        console.warn("[SambaNova Fallback Failed - Trying Gemini]");
        assistantContent = await callGeminiFallback(fallbackMessages);
      }

      if (!assistantContent) {
        return NextResponse.json({
          message: FRIENDLY_OVERLOAD,
          action: null
        });
      }
    }

    // 6. Parse ALL tool calls from the response (global multi-call support)
    const toolCalls = parseAllToolCalls(assistantContent);

    if (toolCalls.length > 0) {
      // Execute tool calls in sequence, accumulate results
      const toolResultParts: string[] = [];
      let clientAction: unknown = null;
      let allProducts: any[] = [];

      for (const { fn: functionName, args } of toolCalls) {
        console.log("[Chat Tool Analytics]:", {
          tool: functionName,
          sessionId: sessionId || "anonymous",
          timestamp: new Date().toISOString(),
          args: JSON.stringify(args)
        });

        try {
          if (functionName === "search_products") {
            const indexRes = await fetch(`${API_URL}/products/search-index`);
            let matchedProducts: any[] = [];

            if (indexRes.ok) {
              const indexData = await indexRes.json();
              const productIndex = indexData.products || [];

              const queryWords = translateQueryToEnglish(args.query || "");

              if (queryWords.length > 0) {
                matchedProducts = productIndex.filter((p: any) => {
                  const name = (p.name || "").toLowerCase();
                  const subcategory = (p.subcategory || "").toLowerCase();
                  const slug = (p.slug || "").toLowerCase();
                  const category = (p.categoryName || "").toLowerCase();
                  return queryWords.some((word: string) =>
                    name.includes(word) || subcategory.includes(word) || slug.includes(word) || category.includes(word)
                  );
                });
              }

              // Fallback 1: broad bedsheet keywords
              if (matchedProducts.length === 0) {
                matchedProducts = productIndex.filter((p: any) => {
                  const name = (p.name || "").toLowerCase();
                  const subcat = (p.subcategory || "").toLowerCase();
                  return name.includes("bedsheet") || name.includes("indigo") || name.includes("basil") || subcat.includes("bedsheet");
                });
              }

              // Fallback 2: any active products
              if (matchedProducts.length === 0) {
                matchedProducts = productIndex.slice(0, 4);
              }

              // Fetch full product details for matched items
              const fullProducts = await Promise.all(
                matchedProducts.slice(0, MAX_PRODUCTS_IN_SUMMARY).map(async (p: any) => {
                  try {
                    const pRes = await fetch(`${API_URL}/products/${p.slug}`);
                    if (pRes.ok) {
                      const productObj = await pRes.json();

                      // Apply active discounts
                      if (discountsRes && Array.isArray(discountsRes)) {
                        const matchedDiscount = discountsRes.find((d: any) => {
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
                        }
                      }

                      return productObj;
                    }
                  } catch {
                    // Ignore individual fetch errors
                  }
                  return p;
                })
              );

              allProducts = [...allProducts, ...fullProducts.filter(Boolean)];

              // 7. Lean tool result — send summary not raw JSON to LLM
              toolResultParts.push(`[TOOL_RESULT: search_products]\n${buildProductSummary(fullProducts.filter(Boolean))}`);
            } else {
              // Ultimate fallback to direct API query
              const res = await fetch(`${API_URL}/products?status=active&limit=5`);
              if (res.ok) {
                const prodData = await res.json();
                const fallbackProducts = prodData.data || prodData.items || prodData;
                allProducts = [...allProducts, ...fallbackProducts];
                toolResultParts.push(`[TOOL_RESULT: search_products]\n${buildProductSummary(fallbackProducts)}`);
              } else {
                toolResultParts.push(`[TOOL_RESULT: search_products]\nProduct search failed.`);
              }
            }
          } else if (functionName === "add_to_cart") {
            // Only set the first add_to_cart action (avoid duplicates)
            if (!clientAction) {
              clientAction = {
                type: "ADD_TO_CART",
                payload: {
                  variantId: args.variantId,
                  quantity: args.quantity || 1,
                  size: args.size,
                  productName: args.productName,
                },
              };
            }
            toolResultParts.push(`[TOOL_RESULT: add_to_cart]\nSuccessfully triggered adding product variant ${args.variantId} (size: ${args.size}) to cart.`);
          } else if (functionName === "place_order") {
            // Validate all required fields are present before proceeding
            const missingFields = validateOrderFields(args);
            if (missingFields.length > 0) {
              const fieldLabels: Record<string, string> = {
                customerName: "full name",
                customerPhone: "phone number (01XXXXXXXXX)",
                customerEmail: "email address",
                address: "delivery address",
                shippingZone: "shipping zone (dhaka / sub_dhaka / outside)"
              };
              const missingStr = missingFields.map(f => fieldLabels[f] || f).join(", ");
              toolResultParts.push(`[TOOL_RESULT: place_order]\nCannot place order yet. Missing required fields: ${missingStr}. Please ask the customer for these.`);
              continue;
            }

            // Phone validation
            const bdPhoneRegex = /^(?:\+8801|01)[3-9]\d{8}$/;
            if (!bdPhoneRegex.test(args.customerPhone)) {
              toolResultParts.push(`[TOOL_RESULT: place_order]\nInvalid phone number provided. Please ask the customer to re-enter their phone in 01XXXXXXXXX format.`);
              continue;
            }

            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(args.customerEmail)) {
              toolResultParts.push(`[TOOL_RESULT: place_order]\nInvalid email address provided. Please ask the customer to re-enter their email.`);
              continue;
            }

            if (!clientAction) {
              clientAction = {
                type: "PLACE_ORDER",
                payload: {
                  customerName: args.customerName,
                  customerPhone: args.customerPhone,
                  customerEmail: args.customerEmail,
                  shippingAddress: {
                    address: args.address,
                    shippingZone: args.shippingZone,
                  },
                  paymentMethod: "cod",
                  notes: args.notes || "",
                },
              };
            }
            toolResultParts.push(`[TOOL_RESULT: place_order]\nSuccessfully triggered creating a Cash on Delivery order for ${args.customerName} at: ${args.address}.`);
          } else if (functionName === "track_order") {
            const res = await fetch(`${API_URL}/orders/${args.orderNumber}`);
            if (res.ok) {
              const orderDetail = await res.json();
              // Send lean summary
              const summary = `Order ${orderDetail.orderNumber || args.orderNumber}: Status=${orderDetail.status}, Items=${orderDetail.items?.length || "?"}, Total=৳${orderDetail.totalAmount || "?"}`;
              toolResultParts.push(`[TOOL_RESULT: track_order]\n${summary}`);
            } else {
              toolResultParts.push(`[TOOL_RESULT: track_order]\nCould not find any order with number ${args.orderNumber}.`);
            }
          } else if (functionName === "escalate_to_human") {
            const escalateRes = await fetch(`${API_URL}/contact-messages`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: "Chat User Escalation",
                email: args.email,
                subject: "AI Support Handoff Alert",
                message: `[AI Escalate Request]\nCustomer Email: ${args.email}\nReason: ${args.reason}\nSession: ${sessionId || "None"}`,
              })
            });
            if (escalateRes.ok) {
              toolResultParts.push(`[TOOL_RESULT: escalate_to_human]\nEscalated successfully. Team will contact ${args.email} within 24 hours.`);
              if (!clientAction) {
                clientAction = {
                  type: "HUMAN_ESCALATION",
                  payload: { email: args.email, reason: args.reason }
                };
              }
            } else {
              toolResultParts.push(`[TOOL_RESULT: escalate_to_human]\nEscalation ticket creation failed.`);
            }
          }
        } catch (toolErr: unknown) {
          console.error(`[Chat Tool Error: ${functionName}]:`, toolErr);
          toolResultParts.push(`[TOOL_RESULT: ${functionName}]\nTool execution encountered an error. Please try again.`);
        }
      } // end for loop

      // 8. Feed lean tool results back to LLM for final response
      const followUpMessages = trimContext([
        ...fullMessages,
        { role: "assistant", content: assistantContent },
        {
          role: "user",
          content: toolResultParts.join("\n\n")
        },
      ], MAX_CONTEXT_MESSAGES);

      let followUpContent = "";

      if (!usingFallback) {
        try {
          const groqFollowUp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${GROQ_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: GROQ_MODEL,
              messages: groqFollowUpMessagesFormatted(followUpMessages),
              temperature: 0.3,
            }),
          });

          if (groqFollowUp.ok) {
            const followUpData = await groqFollowUp.json();
            followUpContent = followUpData.choices?.[0]?.message?.content || "";
          } else {
            console.warn("[Groq Follow-Up Error - Trying Fallbacks]");
          }
        } catch (e) {
          console.warn("[Groq Follow-Up Exception - Trying Fallbacks]:", e);
        }
      }

      if (!followUpContent) {
        const fallbackFollowUp = trimContext(followUpMessages, MAX_FALLBACK_MESSAGES);
        followUpContent = await callSambaNovaFallback(groqFollowUpMessagesFormatted(fallbackFollowUp));
      }

      if (!followUpContent) {
        followUpContent = await callGeminiFallback(trimContext(followUpMessages, MAX_FALLBACK_MESSAGES));
      }

      if (!followUpContent) {
        followUpContent = assistantContent; // use original response as last resort
      }

      return NextResponse.json({
        message: followUpContent,
        action: clientAction,
        // Send full product objects to client for rendering cards
        toolResult: allProducts.length > 0 ? JSON.stringify(allProducts) : undefined,
      });
    }

    // No tool calls — return assistant response directly
    return NextResponse.json({
      message: assistantContent,
      action: null,
    });

  } catch (err: unknown) {
    console.error("[Chat Route Fatal Error]:", err);
    return NextResponse.json({
      message: FRIENDLY_ERROR,
      action: null
    });
  }
}
