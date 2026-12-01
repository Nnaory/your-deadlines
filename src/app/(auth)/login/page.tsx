import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgetLocalData } from "@/components/account/forget-local-data";
import { signIn } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in · Your Deadlines" };

export default function LoginPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  return (
    <Suspense fallback={<AuthForm mode="login" action={signIn} />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

/** `?deleted=1` is added after an account was deleted, to show a short confirmation. */
async function LoginContent({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  if (deleted !== "1") return <AuthForm mode="login" action={signIn} />;
  return (
    <>
      <ForgetLocalData />
      <AuthForm mode="login" action={signIn} notice="del.deletedNotice" />
    </>
  );
}