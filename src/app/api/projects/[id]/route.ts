import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require";
import { withDb } from "@/lib/db/client";
import { ProjectInput, cleanDoc, deleteProject, getProject, saveProject } from "@/lib/db/projects";

const notFound = () => NextResponse.json({ error: "Project not found." }, { status: 404 });

/** One project with its email. Someone else's project is a plain 404 (row-level security). */
export async function GET(req: Request, ctx: RouteContext<"/api/projects/[id]">) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  return withDb(req, async (db) => {
    const project = await getProject(db, id);
    return project ? NextResponse.json({ project }, { headers: { "cache-control": "no-store" } }) : notFound();
  });
}

/** Saves `{name, doc}` (autosave). Last save wins (D-023). */
export async function PUT(req: Request, ctx: RouteContext<"/api/projects/[id]">) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  const parsed = ProjectInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid project." }, { status: 400 });
  const { name, doc } = parsed.data;
  return withDb(req, async (db) => {
    const project = await saveProject(db, id, name, cleanDoc(doc));
    return project ? NextResponse.json({ project }) : notFound();
  });
}

/** Deletes a project (D-027). */
export async function DELETE(req: Request, ctx: RouteContext<"/api/projects/[id]">) {
  const user = await requireUser(req);
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  return withDb(req, async (db) => ((await deleteProject(db, id)) ? NextResponse.json({ ok: true }) : notFound()));
}
