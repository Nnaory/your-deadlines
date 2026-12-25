import { Loader } from "@/components/ui/loader";
import { getRandomQuote } from "@/lib/quotes";

/**
 * A random English quote with its author. Server rendered, new on every page load.
 * No frame, centered, at most 640 px wide (docs/DESIGN_NEW.md section 6.5).
 */
export async function QuoteCard() {
  const quote = await getRandomQuote();

  return (
    <figure className="mx-auto w-full max-w-160 px-4 py-2 text-center">
      <blockquote lang="en" className="font-quote text-quote text-ink italic">
        <span aria-hidden="true">“</span>
        {quote.text}
        <span aria-hidden="true">”</span>
      </blockquote>
      {quote.author && (
        <figcaption className="mt-2 text-small text-ink-secondary">
          <span aria-hidden="true">— </span>
          {quote.author}
        </figcaption>
      )}
    </figure>
  );
}

export function QuoteSkeleton() {
  return (
    <div className="loader-delayed flex min-h-24 items-center justify-center">
      <Loader size="md" />
    </div>
  );
}