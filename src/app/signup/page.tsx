import type { Metadata } from "next";
import { Signup } from "@/components/onboarding/Signup";

export const metadata: Metadata = { title: "Sign up — Emolu" };

export default function SignupPage() {
  return <Signup />;
}
