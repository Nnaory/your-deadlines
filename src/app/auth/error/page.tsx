import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function AuthErrorPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-8">
        <h1 className="mb-3 font-display text-3xl font-semibold tracking-tight">
          This link didn’t work
        </h1>
        <p className="mb-6 text-sm text-ink-secondary">
          The confirmation link is invalid or has expired. If you signed up in a
          different browser, open the link there, or log in to request a new
          one.
        </p>
        <Link href="/login" className={buttonClasses("secondary")}>
          Back to log in
        </Link>
      </div>
    </main>
  );
}
