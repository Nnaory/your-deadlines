import { Loader } from "@/components/ui/loader";
import { getRandomQuote } from "@/lib/quotes";

/** A random English quote with its author. Server rendered, new on every page load. */
export async function QuoteCard() {
  const quote = await getRandomQuote();

  return (
    <figure className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-line bg-accent-soft p-6 sm:p-8">
      <span aria-hidden="true" className="pointer-events-none absolute -top-4 right-4 font-display text-[9rem] leading-none text-accent opacity-20 select-none">
        ”
      </span>
      <blockquote lang="en" className="relative font-display text-2xl leading-snug font-medium text-ink italic sm:text-[1.7rem]">
        {quote.text}
      </blockquote>
      {quote.author && (
        <figcaption className="relative mt-6 text-sm font-semibold tracking-wide text-ink-secondary">
          <span aria-hidden="true">— </span>
          {quote.author}
        </figcaption>
      )}
    </figure>
  );
}

export function QuoteSkeleton() {
  return (
    <div className="loader-delayed flex h-full min-h-48 items-center justify-center rounded-xl border border-line bg-accent-soft">
      <Loader size="md" />
    </div>
  );
}