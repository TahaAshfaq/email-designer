import type { Metadata } from "next";
import { Onboarding } from "@/components/onboarding/Onboarding";

export const metadata: Metadata = { title: "Welcome — Emolu" };

export default function OnboardingPage() {
  return <Onboarding />;
}
