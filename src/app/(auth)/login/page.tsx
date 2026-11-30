import type { Metadata } from "next";
import { signIn } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in · Your Deadlines" };

export default function LoginPage() {
  return <AuthForm mode="login" action={signIn} />;
}
