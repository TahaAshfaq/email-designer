import type { Metadata } from "next";
import { ResetAccount } from "@/components/onboarding/ResetAccount";

export const metadata: Metadata = { title: "Start over — Emolu", robots: { index: false } };

export default function ResetPage() {
  return <ResetAccount />;
}
