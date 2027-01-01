import type { Metadata } from "next";
import { Projects } from "@/components/projects/Projects";

export const metadata: Metadata = { title: "Projects — Emolu", robots: { index: false } };

export default function ProjectsPage() {
  return <Projects />;
}
