"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { type ProjectSummary, deleteProject, editedAgo, listProjects, syncAccount } from "@/lib/account/client";
import { fetchMe } from "@/lib/onboarding/profile";

type State =
  | { kind: "loading" }
  | { kind: "local" } // preview mode or no database: emails live in this browser only
  | { kind: "error" }
  | { kind: "ready"; projects: ProjectSummary[] };

/** The projects page (FR-002 spec §5), deliberately minimal: list, open, new, delete. */
export function Projects() {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [deleting, setDeleting] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setState({ kind: "loading" });
    const list = await listProjects();
    setState(list === "error" ? { kind: "error" } : { kind: "ready", projects: list });
  };

  // Same checks as the editor: signed in and onboarded, or off to sign-up / onboarding.
  useEffect(() => {
    let live = true;
    (async () => {
      const me = await fetchMe();
      if (!live) return;
      if (!me.user) { router.replace("/signup"); return; }
      const synced = await syncAccount(me.user.sub, { preview: me.user.preview });
      if (!live) return;
      if (!synced.onboarded) { router.replace("/onboarding"); return; }
      if (!synced.account.available) { setState({ kind: "local" }); return; }
      const list = await listProjects();
      if (live) setState(list === "error" ? { kind: "error" } : { kind: "ready", projects: list });
    })();
    return () => { live = false; };
  }, [router]);

  const remove = async (p: ProjectSummary) => {
    if (!confirm(`Delete “${p.name || "Untitled"}”? This can't be undone.`)) return;
    setDeleting(p.id);
    setNotice(null);
    const ok = await deleteProject(p.id);
    setDeleting(null);
    if (!ok) { setNotice("Couldn't delete that email. Please try again."); return; }
    setState((s) => (s.kind === "ready" ? { kind: "ready", projects: s.projects.filter((x) => x.id !== p.id) } : s));
  };

  const newEmail = (
    <a href="/app?start=new" className="pill-copy pill-solo inline-flex h-10 items-center gap-1.5 rounded-full px-5 font-fun text-[15px] font-semibold text-ink">
      <Plus size={16} /> New email
    </a>
  );

  return (
    <div className="scrollbar-thin h-full overflow-y-auto bg-[linear-gradient(180deg,#FFF4FE_0%,#FFFFFF_60%,#F1FDFF_100%)] text-ink">
      <div className="mx-auto max-w-[720px] px-5 pb-20 pt-12">
        <a href="/app" className="text-[14px] font-medium text-ink/60 hover:text-ink">← Back to the editor</a>
        <div className="mt-4 flex items-center justify-between gap-4">
          <h1 className="font-fun text-[36px] font-semibold leading-tight">Projects</h1>
          {state.kind === "ready" && state.projects.length > 0 && newEmail}
        </div>

        {notice && (
          <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-2 text-[13px] text-red-700">
            <span>{notice}</span>
            <button onClick={() => setNotice(null)} className="font-medium underline">Dismiss</button>
          </div>
        )}

        <div className="mt-6">
          {state.kind === "loading" && <p className="text-[15px] text-ink/50">Loading your emails…</p>}

          {state.kind === "local" && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center">
              <p className="text-[15px] text-ink/70">Your email is saved in this browser only, so there&apos;s no project list here.</p>
              <a href="/app" className="mt-3 inline-block font-fun text-[15px] font-semibold text-candy-700 hover:underline">Open the editor →</a>
            </div>
          )}

          {state.kind === "error" && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center">
              <p className="text-[15px] text-ink/70">Couldn&apos;t load your emails.</p>
              <button onClick={load} className="mt-3 font-fun text-[15px] font-semibold text-candy-700 hover:underline">Try again</button>
            </div>
          )}

          {state.kind === "ready" && state.projects.length === 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center">
              <p className="font-fun text-[20px] font-semibold">No emails yet</p>
              <div className="mt-4">{newEmail}</div>
            </div>
          )}

          {state.kind === "ready" && state.projects.length > 0 && (
            <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              {state.projects.map((p) => (
                <li key={p.id} className="flex items-center gap-2 pr-2 hover:bg-candy-50">
                  <a href={`/app?project=${encodeURIComponent(p.id)}`} className="min-w-0 flex-1 px-4 py-3">
                    <span className={p.name ? "block truncate text-[15px] font-medium" : "block truncate text-[15px] font-medium text-ink/50"}>{p.name || "Untitled"}</span>
                    <span className="block text-[13px] text-ink/50">{editedAgo(p.updatedAt)}</span>
                  </a>
                  <button
                    onClick={() => remove(p)}
                    disabled={deleting === p.id}
                    aria-label={`Delete ${p.name || "Untitled"}`}
                    title="Delete"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink/40 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
