import "server-only";

export type Quote = { text: string; author: string | null };

const ENDPOINT = "https://dummyjson.com/quotes/random";
const TIMEOUT_MS = 2500;
const MAX_ATTEMPTS = 3;
const MAX_LENGTH = 180;

/**
 * The free API has no topic filter. A study dashboard should stay neutral, so
 * quotes about religion, war, violence, death, or sex are skipped, and so are long ones.
 */
const BLOCKED = /\b(jihad|muslim|islam|allah|christ|jesus|church|bible|religio\w*|god|gods|devil|hell|war|wars|kill\w*|murder\w*|weapon\w*|sex\w*|hate|terror\w*|slave\w*|enemy|enemies|death|die|dies|dead|dying|suicide|blood)\b/i;

export function isSuitable(text: string): boolean {
  return text.length <= MAX_LENGTH && !BLOCKED.test(text);
}

/** Used when the API is slow, down, or answers with something unexpected. */
export const FALLBACK_QUOTES: Quote[] = [
  { text: "It always seems impossible until it’s done.", author: "Nelson Mandela" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Well begun is half done.", author: "Aristotle" },
  { text: "What we learn with pleasure we never forget.", author: "Alfred Mercier" },
  { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
  { text: "Small steps every day add up to big results.", author: null },
  { text: "You don’t have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "Quality is not an act, it is a habit.", author: "Aristotle" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
];

/**
 * The API returns some quotes In Title Case Like This. Turn those into normal
 * sentences. Quotes that already read normally are left alone.
 */
export function normalizeQuote(text: string): string {
  const words = text.split(/\s+/).filter((word) => word.length > 3);
  const capitalized = words.filter((word) => /^[A-Z]/.test(word)).length;
  if (words.length < 3 || capitalized / words.length < 0.6) return text.trim();
  const lower = text.toLowerCase().replace(/\bi\b/g, "I").replace(/\bi'(m|ll|ve|d)\b/g, "I'$1");
  return lower.charAt(0).toUpperCase() + lower.slice(1).trim();
}

function pickFallback(): Quote {
  return FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
}

/**
 * A random English quote with its author, from DummyJSON (free, no key).
 * A new quote on every request: the response is never cached.
 * Falls back to a built-in list instead of failing the page.
 */
async function fetchOne(): Promise<Quote | null> {
  try {
    const response = await fetch(ENDPOINT, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null) return null;
    const { quote, author } = data as { quote?: unknown; author?: unknown };
    if (typeof quote !== "string" || quote.trim().length === 0) return null;
    const text = normalizeQuote(quote);
    if (!isSuitable(text)) return null;
    return {
      text,
      author: typeof author === "string" && author.trim().length > 0 && author.length <= 100 ? author.trim() : null,
    };
  } catch {
    return null;
  }
}

/**
 * A random English quote with its author, from DummyJSON (free, no key).
 * A new quote on every request: the response is never cached.
 * Unsuitable quotes are skipped (up to a few tries), then a built-in list is
 * used, so the page never fails because of the quote.
 */
export async function getRandomQuote(): Promise<Quote> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const quote = await fetchOne();
    if (quote) return quote;
  }
  return pickFallback();
}