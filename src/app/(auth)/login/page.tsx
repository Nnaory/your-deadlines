import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgetLocalData } from "@/components/account/forget-local-data";
import { signIn } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in · Your Deadlines" };

export default function LoginPage({ searchParams }: { searchParams: Promise<{ deleted?: string; expired?: string; reset?: string; linkblocked?: string }> }) {
  return (
    <Suspense fallback={<AuthForm mode="login" action={signIn} />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

/**
 * `?deleted=1` is added after an account was deleted, to show a short confirmation.
 * `?reset=1` is added after an account was reset (data deleted, account kept).
 * `?expired=1` is added when the proxy ended an old session. The data kept in this browser stays.
 * `?linkblocked=1` is added by /auth/callback when a Google sign-in was refused because the email already has a password account.
 */
async function LoginContent({ searchParams }: { searchParams: Promise<{ deleted?: string; expired?: string; reset?: string; linkblocked?: string }> }) {
  const { deleted, expired, reset, linkblocked } = await searchParams;
  if (linkblocked === "1") return <AuthForm mode="login" action={signIn} notice="auth.googleLinkBlocked" />;
  if (expired === "1") return <AuthForm mode="login" action={signIn} notice="auth.expiredNotice" />;
  if (reset === "1")
    return (
      <>
        <ForgetLocalData />
        <AuthForm mode="login" action={signIn} notice="rst.resetNotice" />
      </>
    );
  if (deleted !== "1") return <AuthForm mode="login" action={signIn} />;
  return (
    <>
      <ForgetLocalData />
      <AuthForm mode="login" action={signIn} notice="del.deletedNotice" />
    </>
  );
}