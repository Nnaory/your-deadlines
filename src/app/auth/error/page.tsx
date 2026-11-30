import Link from "next/link";

export default function AuthErrorPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-sm">
        <h1 className="mb-3 text-2xl font-semibold">This link didn’t work</h1>
        <p className="mb-6 text-sm">
          The confirmation link is invalid or has expired. If you signed up in a
          different browser, open the link there, or log in to request a new
          one.
        </p>
        <Link href="/login" className="underline">
          Back to log in
        </Link>
      </div>
    </main>
  );
}
