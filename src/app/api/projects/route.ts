import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require";
import { withDb } from "@/lib/db/client";
import { ProjectInput, cleanDoc, createProject, listProjects } from "@/lib/db/projects";

/** The caller's projects, newest first, without their emails. */
export async function GET(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  return withDb(req, async (db) => NextResponse.json({ projects: await listProjects(db) }, { headers: { "cache-control": "no-store" } }));
}

/** Creates a project `{name, doc}` → 201 `{project: {id, name, updatedAt}}`; 409 at 100 projects. */
export async function POST(req: Request) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const parsed = ProjectInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid project." }, { status: 400 });
  const { name, doc } = parsed.data;
  return withDb(req, async (db) => NextResponse.json({ project: await createProject(db, user.id, name, cleanDoc(doc)) }, { status: 201 }));
}
