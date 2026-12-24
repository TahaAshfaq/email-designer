"use client";
/* eslint-disable @next/next/no-img-element -- static brand SVGs */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { Plane } from "@/components/landing/Plane";
import { fetchMe } from "@/lib/onboarding/profile";

const ERRORS: Record<string, string> = {
  cancelled: "Sign-in was cancelled. Try again whenever you're ready.",
  state: "That sign-in link expired. Please try again.",
  token: "Google didn't accept the sign-in. Please try again.",
  profile: "We couldn't read your Google profile. Please try again.",
  network: "Couldn't reach Google. Check your connection and try again.",
  "google-not-configured": "Google sign-in isn't set up on this server yet.",
  expired: "Your session ended. Please sign in again.",
};

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function Signup() {
  const [state, setState] = useState<{ ready: boolean; google: boolean; email: boolean }>({ ready: false, google: false, email: false });
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const e = new URLSearchParams(location.search).get("error");
    fetchMe().then((me) => {
      if (me.user) { location.replace("/onboarding"); return; }
      setState({ ready: true, google: me.googleConfigured, email: !!me.emailSignIn });
      if (e) setError(ERRORS[e] ?? "Something went wrong. Please try again.");
    });
  }, []);

  const preview = async () => {
    setBusy(true);
    const r = await fetch("/api/auth/preview", { method: "POST" });
    if (r.ok) router.push("/onboarding");
    else { setBusy(false); setError("Preview sign-in isn't available."); }
  };

  const sendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/auth/email", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (r.ok) setSentTo(email.trim());
      else setError(j.error ?? "We couldn't send the email. Please try again.");
    } catch {
      setError("We couldn't send the email. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <div className="relative grid min-h-full place-items-center overflow-hidden bg-[linear-gradient(180deg,#FFF4FE_0%,#FFFFFF_60%,#F1FDFF_100%)] px-5 py-16 text-ink">
      {/* the plane, mid-flight */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <path d="M -20 620 C 240 520, 300 300, 620 300 S 1100 120, 1500 160" fill="none" stroke="#FF9BF8" strokeWidth="3" strokeLinecap="round" className="trail" />
      </svg>
      <Plane size={64} className="bob absolute left-[12%] top-[20%] hidden -scale-x-100 md:block" />

      <div className="ob-step relative w-full max-w-[440px] rounded-[32px] border-2 border-b-[8px] border-[#EFE3F3] bg-white p-9 text-center">
        <img src="/brand/emolu-logo.svg" alt="Emolu" width={98} height={40} className="mx-auto h-10 w-auto" />
        <h1 className="mt-7 font-fun text-[34px] font-semibold leading-tight">Let&apos;s make your emails un-boring</h1>
        <p className="mt-3 text-[16px] text-ink/60">Create your free account to start designing.</p>

        {!state.ready ? (
          <div className="mt-9 grid h-14 place-items-center"><Loader2 className="animate-spin text-candy-600" /></div>
        ) : sentTo ? (
          <div className="mt-9 rounded-2xl bg-ocean-50 px-5 py-5 text-left">
            <div className="flex items-center gap-2 font-fun text-[18px] font-semibold"><MailCheck size={20} className="text-ocean-700" /> Check your inbox</div>
            <p className="mt-2 text-[14.5px] text-ink/70">We sent a sign-in link to <strong className="break-all">{sentTo}</strong>. Open it in this browser to continue.</p>
            <button type="button" onClick={() => { setSentTo(null); setError(null); }} className="mt-3 text-[13.5px] font-medium text-candy-600 hover:underline">Use a different email</button>
          </div>
        ) : state.google ? (
          <>
            <a href="/api/auth/google" className="btn3d btn3d-white mt-9 h-14 w-full gap-3 text-[17px]">
              <GoogleG /> Continue with Google
            </a>
            {state.email && (
              <form onSubmit={sendLink} className="mt-6">
                <div className="mb-4 flex items-center gap-3 text-[13px] text-ink/40"><span className="h-px flex-1 bg-[#EFE3F3]" />or<span className="h-px flex-1 bg-[#EFE3F3]" /></div>
                <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" aria-label="Email address"
                  className="h-14 w-full rounded-2xl border-2 border-[#EFE3F3] bg-white px-5 font-display text-[17px] text-ink outline-none transition placeholder:text-ink/30 focus:border-candy-400 focus:ring-4 focus:ring-candy-100" />
                <button type="submit" disabled={busy || !email.trim()} className="btn3d btn3d-pink mt-3 h-12 w-full text-[16px] disabled:opacity-60">
                  {busy ? <Loader2 size={17} className="animate-spin" /> : "Email me a sign-in link"}
                </button>
              </form>
            )}
          </>
        ) : (
          <>
            <button type="button" disabled className="btn3d btn3d-white mt-9 h-14 w-full cursor-not-allowed gap-3 text-[17px] opacity-50">
              <GoogleG /> Continue with Google
            </button>
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-800">Google sign-in isn&apos;t connected yet.</p>
            <button type="button" onClick={preview} disabled={busy} className="btn3d btn3d-pink mt-4 h-12 w-full text-[16px]">
              {busy ? <Loader2 size={17} className="animate-spin" /> : "Continue without Google (preview)"}
            </button>
          </>
        )}
        {error && <p className="mt-4 text-[14px] text-red-600">{error}</p>}
        <p className="mt-8 text-[12.5px] text-ink/40">By continuing you agree to Emolu&apos;s terms and privacy policy.</p>
      </div>
    </div>
  );
}
