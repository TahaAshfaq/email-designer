import type { Metadata } from "next";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = { title: "Editor — Emolu" };

export default function EditorPage() {
  return <Studio />;
}
