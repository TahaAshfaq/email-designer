"use client";
/* eslint-disable @next/next/no-img-element -- logos from the user's website */

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Globe, Loader2, User } from "lucide-react";
import { DEFAULT_BRAND, normalizeBrand } from "@/lib/email/defaults";
import { Brand } from "@/lib/email/schema";
import { getFont } from "@/lib/email/fonts";
import { LS_BRAND, Profile, fetchMe, loadProfile, saveProfile } from "@/lib/onboarding/profile";
import { BrandDialog } from "@/components/studio/BrandDialog";
import { Plane } from "@/components/landing/Plane";
import { BLUE_CLOUDS } from "@/components/landing/skyArt";
import { StartChooser } from "./StartChooser";
import { FontPicker } from "@/components/FontPicker";

type Step = "kind" | "company" | "website" | "brand" | "address" | "start";
const STOPS: { key: Step[]; label: string }[] = [
  { key: ["kind"], label: "You" },
  { key: ["company", "website"], label: "Website" },
  { key: ["brand"], label: "Brand" },
  { key: ["address"], label: "Address" },
  { key: ["start"], label: "Start" },
];

interface Extracted {
  name: string | null; website: string | null; logoUrl: string | null;
  primaryColor: string | null; secondaryColor: string | null; accentColor: string | null; inkColor: string | null; canvasColor: string | null;
  dark: { primaryColor: string | null; secondaryColor: string | null; accentColor: string | null; inkColor: string | null; canvasColor: string | null; surfaceColor: string | null } | null;
  headingFont: string | null; bodyFont: string | null;
  fontNames: { heading: string | null; body: string | null };
  palette: string[];
}

const normalizeSite = (s: string) => {
  const t = s.trim();
  if (!t) return null;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
};

// ---------- small pieces ----------

function Clouds() {
  // A few blue clouds from the landing sky, drifting behind the steps.
  const spots = [
    { left: "4%", top: "18%", w: 150, i: 0 },
    { left: "82%", top: "12%", w: 190, i: 1 },
    { left: "88%", top: "62%", w: 140, i: 2 },
    { left: "2%", top: "70%", w: 170, i: 3 },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {spots.map((c) => (
        <svg key={c.i} viewBox="200 140 1400 300" className="sky-cloud absolute opacity-80" style={{ left: c.left, top: c.top, width: c.w * 3, animationDelay: `${-c.i * 3}s` }}>
          <path d={BLUE_CLOUDS[c.i]![0]} fill="#C8E3FF" />
          <path d={BLUE_CLOUDS[c.i]![1]} fill="#DCEDFE" />
        </svg>
      ))}
    </div>
  );
}

/** Progress: a dotted flight path with the plane flying to the current stop. */
function FlightPath({ step }: { step: Step }) {
  const at = STOPS.findIndex((s) => s.key.includes(step));
  return (
    <div className="relative mx-auto w-full max-w-[560px] px-6 pt-2">
      <div className="relative h-14">
        <div className="absolute inset-x-0 top-[22px] border-t-[3px] border-dashed border-candy-300" />
        {STOPS.map((s, i) => (
          <div key={s.label} className="absolute top-[13px] -translate-x-1/2 text-center" style={{ left: `${(i / (STOPS.length - 1)) * 100}%` }}>
            <span className={`block h-5 w-5 rounded-full border-[3px] transition-colors duration-500 ${i <= at ? "border-candy-500 bg-candy-500" : "border-candy-300 bg-white"}`} />
            <span className={`mt-1.5 block whitespace-nowrap font-fun text-[12.5px] font-semibold ${i === at ? "text-candy-700" : "text-ink/40"}`}>{s.label}</span>
          </div>
        ))}
        <div className="ob-plane absolute -top-3 -translate-x-1/2" style={{ left: `${(at / (STOPS.length - 1)) * 100}%` }}>
          <Plane size={34} className="-scale-x-100 drop-shadow-[0_4px_4px_rgba(197,13,191,.25)]" />
        </div>
      </div>
    </div>
  );
}

function Title({ emoji, children, sub }: { emoji: string; children: React.ReactNode; sub?: string }) {
  return (
    <div className="text-center">
      <div className="ob-pop mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-white text-[32px] shadow-[0_6px_0_0_#EFE3F3] ring-2 ring-[#EFE3F3]">{emoji}</div>
      <h1 className="font-fun text-[34px] font-semibold leading-tight text-ink sm:text-[42px]">{children}</h1>
      {sub && <p className="mx-auto mt-3 max-w-md text-[16.5px] leading-relaxed text-ink/60">{sub}</p>}
    </div>
  );
}

const inputCls = "h-14 w-full rounded-2xl border-2 border-[#EFE3F3] bg-white px-5 font-display text-[17px] text-ink outline-none transition placeholder:text-ink/30 focus:border-candy-400 focus:ring-4 focus:ring-candy-100";

function Actions({ onBack, onNext, nextLabel = "Continue", nextDisabled, skip }: { onBack?: () => void; onNext: () => void; nextLabel?: string; nextDisabled?: boolean; skip?: { label: string; onClick: () => void } }) {
  return (
    <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
      {onBack && (
        <button type="button" onClick={onBack} className="flex h-12 items-center gap-1.5 rounded-2xl px-4 font-fun text-[16px] font-semibold text-ink/50 transition hover:bg-white hover:text-ink">
          <ArrowLeft size={17} /> Back
        </button>
      )}
      {skip && (
        <button type="button" onClick={skip.onClick} className="btn3d btn3d-white h-12 px-6 text-[16px]">{skip.label}</button>
      )}
      <button type="button" onClick={onNext} disabled={nextDisabled} className="btn3d btn3d-pink h-12 px-7 text-[16px] disabled:pointer-events-none disabled:opacity-40">
        {nextLabel} <ArrowRight size={17} strokeWidth={2.6} />
      </button>
    </div>
  );
}

function Confetti() {
  const colors = ["#F555EA", "#42A7FF", "#FFD500", "#FF9BF8", "#A3E4FF", "#C50DBF"];
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {Array.from({ length: 42 }, (_, i) => (
        <span key={i} className="confetti" style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i % 7) * 0.09}s`, transform: `rotate(${i * 23}deg)` }} />
      ))}
    </div>
  );
}

// ---------- the flow ----------

export function Onboarding() {
  const [ready, setReady] = useState(false);
  const [sub, setSub] = useState("");
  const [step, setStep] = useState<Step>("kind");
  const [kind, setKind] = useState<Profile["kind"]>(null);
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const [brand, setBrand] = useState<Brand>(DEFAULT_BRAND);
  const [extract, setExtract] = useState<{ status: "idle" | "loading" | "done" | "error"; data?: Extracted; error?: string }>({ status: "idle" });
  const [brandOpen, setBrandOpen] = useState(false);
  const [address, setAddress] = useState("");
  const lookupId = useRef(0);

  // Signed in? Already onboarded? Otherwise start.
  useEffect(() => {
    fetchMe().then((me) => {
      if (!me.user) { location.replace("/signup"); return; }
      const p = loadProfile();
      if (p?.onboarded && p.user === me.user.sub) { location.replace("/app"); return; }
      setSub(me.user.sub);
      try { const b = localStorage.getItem(LS_BRAND); if (b) setBrand(normalizeBrand(JSON.parse(b))); } catch {}
      setReady(true);
    });
  }, []);

  // Company name → find its website and logo (debounced).
  useEffect(() => {
    if (step !== "company" || company.trim().length < 2) return;
    const id = ++lookupId.current;
    const t = setTimeout(async () => {
      setLooking(true);
      try {
        const r = await (await fetch(`/api/company/lookup?name=${encodeURIComponent(company.trim())}`)).json();
        if (id !== lookupId.current) return;
        if (r.website) { setWebsite(r.website); setLogoUrl(r.logoUrl); }
      } catch {}
      if (id === lookupId.current) setLooking(false);
    }, 700);
    return () => clearTimeout(t);
  }, [company, step]);

  // Entering the brand step with a website: read its branding.
  useEffect(() => {
    if (step !== "brand" || !website.trim() || extract.status !== "idle") return;
    // Deferred so the loading state renders on the next tick, not inside this effect.
    const t = setTimeout(async () => {
      setExtract({ status: "loading" });
      try {
        const res = await fetch(`/api/brand/extract?url=${encodeURIComponent(normalizeSite(website)!)}`);
        const r = await res.json();
        if (!res.ok) throw new Error(r.error ?? "We couldn't read that website.");
        setExtract({ status: "done", data: r });
        setBrand((b) => normalizeBrand({
          ...b,
          name: kind === "company" && company.trim() ? company.trim() : r.name ?? b.name,
          website: normalizeSite(website),
          logoUrl: logoUrl ?? r.logoUrl ?? b.logoUrl,
          primaryColor: r.primaryColor ?? b.primaryColor,
          secondaryColor: r.secondaryColor ?? b.secondaryColor,
          accentColor: r.accentColor ?? b.accentColor,
          inkColor: r.inkColor ?? b.inkColor,
          canvasColor: r.canvasColor ?? b.canvasColor,
          headingFont: r.headingFont ?? b.headingFont,
          bodyFont: r.bodyFont ?? b.bodyFont,
          // The site's dark theme becomes the brand's dark mode.
          darkEnabled: !!r.dark || b.darkEnabled,
          dark: r.dark ? {
            primaryColor: r.dark.primaryColor ?? b.dark.primaryColor,
            secondaryColor: r.dark.secondaryColor ?? b.dark.secondaryColor,
            accentColor: r.dark.accentColor ?? b.dark.accentColor,
            inkColor: r.dark.inkColor ?? b.dark.inkColor,
            canvasColor: r.dark.canvasColor ?? b.dark.canvasColor,
            surfaceColor: r.dark.surfaceColor ?? b.dark.surfaceColor,
          } : b.dark,
        }));
      } catch (e) {
        setExtract({ status: "error", error: (e as Error).message });
      }
    }, 0);
    return () => clearTimeout(t);
  }, [step, website, extract.status, kind, company, logoUrl]);

  const persistBrand = (b: Brand) => { setBrand(b); localStorage.setItem(LS_BRAND, JSON.stringify(b)); };
  const profile = (onboarded: boolean): Profile => ({ user: sub, kind, companyName: kind === "company" ? company.trim() || null : null, website: normalizeSite(website), onboarded });

  const goBrand = () => {
    const site = normalizeSite(website);
    // Even before brand setup, keep the basics: name, website, logo.
    persistBrand(normalizeBrand({ ...brand, name: kind === "company" && company.trim() ? company.trim() : brand.name, website: site, logoUrl: logoUrl ?? brand.logoUrl }));
    saveProfile(profile(false));
    setExtract({ status: "idle" });
    setStep("brand");
  };
  const finish = () => {
    persistBrand(normalizeBrand({ ...brand, address: address.trim() || null }));
    saveProfile(profile(true));
    setStep("start");
  };

  if (!ready) return <div className="grid h-full place-items-center"><Plane size={56} className="bob" /></div>;

  return (
    <div className="relative min-h-full overflow-x-hidden bg-[linear-gradient(180deg,#FFF4FE_0%,#FFFFFF_55%,#F1FDFF_100%)] pb-20 text-ink">
      <Clouds />
      {step === "start" && <Confetti />}
      <header className="relative z-10 flex items-center justify-between px-6 py-5">
        <img src="/brand/emolu-logo.svg" alt="Emolu" width={88} height={36} className="h-9 w-auto" />
        {step !== "start" && <span className="font-fun text-[14px] font-semibold text-ink/40">Takes about a minute</span>}
      </header>
      <FlightPath step={step} />

      <main className={`relative z-10 mx-auto mt-10 px-5 ${step === "start" ? "max-w-[1040px]" : "max-w-[680px]"}`}>
        {/* 1 · company or individual */}
        {step === "kind" && (
          <section key="kind" className="ob-step">
            <Title emoji="👋" sub="This helps us set things up the right way.">Hi! Who&apos;s sending the emails?</Title>
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {([["company", Building2, "A company", "A team, startup, shop or organisation"], ["individual", User, "Just me", "A creator, freelancer or individual"]] as const).map(([k, Icon, title, body], i) => (
                <button key={k} type="button" onClick={() => { setKind(k); setStep(k === "company" ? "company" : "website"); }}
                  className={`ob-pop ob-wiggle group flex flex-col items-center rounded-[28px] border-2 border-b-[6px] p-8 text-center transition hover:-translate-y-1 ${k === "company" ? "border-candy-300 bg-candy-50" : "border-ocean-300 bg-ocean-50"}`}
                  style={{ animationDelay: `${120 + i * 100}ms` }}>
                  <span className={`grid h-16 w-16 place-items-center rounded-2xl ${k === "company" ? "bg-candy-500" : "bg-ocean-500"} text-white transition group-hover:scale-110`}><Icon size={30} /></span>
                  <span className="mt-5 font-fun text-[24px] font-semibold">{title}</span>
                  <span className="mt-1 text-[15px] text-ink/60">{body}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 2a · company: name → website + logo found automatically */}
        {step === "company" && (
          <section key="company" className="ob-step">
            <Title emoji="🏢" sub="We'll look up your website and logo for you.">What&apos;s your company called?</Title>
            <div className="mt-10 space-y-4">
              <input autoFocus className={inputCls} placeholder="e.g. Northwind" value={company} onChange={(e) => setCompany(e.target.value)} aria-label="Company name" />
              <div className={`rounded-[24px] border-2 border-[#EFE3F3] bg-white p-4 transition ${company.trim().length >= 2 ? "opacity-100" : "opacity-50"}`}>
                <div className="flex items-center gap-2 px-1 pb-3 font-fun text-[14px] font-semibold text-ink/50">
                  {looking ? <><Loader2 size={15} className="animate-spin text-candy-600" /> Looking for your website…</> : website ? <>✨ Found it. Fix it if it&apos;s not right:</> : <>Your website</>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-[#EFE3F3] bg-white">
                    {logoUrl ? <img src={logoUrl} alt="Your logo" className="h-10 w-10 object-contain" onError={() => setLogoUrl(null)} /> : <Globe size={22} className="text-ink/30" />}
                  </span>
                  <input className={inputCls} placeholder="yourcompany.com" value={website} onChange={(e) => setWebsite(e.target.value)} aria-label="Company website" />
                </div>
                {logoUrl && (
                  <div className="mt-3 flex items-center gap-2 px-1 text-[13px] text-ink/50">
                    Logo found on your site.
                    <button type="button" onClick={() => setLogoUrl(null)} className="font-semibold text-candy-700 hover:underline">Remove</button>
                    <span>· you can upload a better one in Branding later</span>
                  </div>
                )}
              </div>
            </div>
            <Actions onBack={() => setStep("kind")} onNext={goBrand} nextDisabled={company.trim().length < 2} />
          </section>
        )}

        {/* 2b · individual: website, or skip */}
        {step === "website" && (
          <section key="website" className="ob-step">
            <Title emoji="🌐" sub="If you have one, we'll borrow its colors and fonts for your emails.">Do you have a website?</Title>
            <div className="mt-10">
              <input autoFocus className={inputCls} placeholder="yourname.com" value={website} onChange={(e) => setWebsite(e.target.value)} aria-label="Your website" />
            </div>
            <Actions onBack={() => setStep("kind")} onNext={goBrand} nextDisabled={!website.trim()} skip={{ label: "I don't have one", onClick: () => { setWebsite(""); goBrand(); } }} />
          </section>
        )}

        {/* 3 · brand: auto-extracted from the website, or set up by hand */}
        {step === "brand" && (
          <section key="brand" className="ob-step">
            {website.trim() ? (
              <>
                <Title emoji="🎨" sub={extract.status === "done" ? "Here's what we found on your website. Tweak anything, then confirm." : undefined}>
                  {extract.status === "done" ? "Your brand, ready to go" : extract.status === "error" ? "Let's set up your brand" : "Reading your website…"}
                </Title>
                {extract.status === "loading" || extract.status === "idle" ? (
                  <div className="relative mx-auto mt-10 h-48 max-w-md overflow-hidden rounded-[28px] border-2 border-b-[6px] border-[#EFE3F3] bg-white p-6">
                    {[80, 60, 90, 45].map((w, i) => <div key={i} className="skeleton mb-4 h-4 rounded-full" style={{ width: `${w}%` }} />)}
                    <div className="ob-scan absolute inset-x-0 h-[3px] bg-gradient-to-r from-candy-500 via-[#C084FC] to-ocean-500 shadow-[0_0_14px_3px_rgba(245,85,234,.5)]" />
                    <p className="absolute inset-x-0 bottom-4 text-center font-fun text-[15px] font-semibold text-candy-700">Grabbing colors, fonts and your logo</p>
                  </div>
                ) : extract.status === "done" ? (
                  <BrandCard brand={brand} found={extract.data!} onChange={setBrand} onEditAll={() => setBrandOpen(true)} />
                ) : (
                  <p className="mx-auto mt-6 max-w-md rounded-2xl bg-amber-50 px-4 py-3 text-center text-[15px] text-amber-800">{extract.error} You can set it up yourself instead.</p>
                )}
                <Actions onBack={() => setStep(kind === "company" ? "company" : "website")}
                  onNext={() => { if (extract.status === "error") setBrandOpen(true); else { persistBrand(brand); setStep("address"); } }}
                  nextLabel={extract.status === "error" ? "Set up my brand" : "Confirm brand"} nextDisabled={extract.status === "loading" || extract.status === "idle"}
                  skip={{ label: "Do it later", onClick: () => setStep("address") }} />
              </>
            ) : (
              <>
                <Title emoji="🎨" sub="Add your logo, colors and fonts once. Every email will use them.">Set up your brand</Title>
                <div className="mt-10 grid gap-5 sm:grid-cols-2">
                  <button type="button" onClick={() => setBrandOpen(true)} className="ob-pop ob-wiggle rounded-[28px] border-2 border-b-[6px] border-candy-300 bg-candy-50 p-7 text-left transition hover:-translate-y-1">
                    <span className="text-[34px]">🖌️</span>
                    <span className="mt-3 block font-fun text-[22px] font-semibold">Set up brand guidelines</span>
                    <span className="mt-1 block text-[15px] text-ink/60">Logo, colors, fonts and voice. Takes two minutes.</span>
                  </button>
                  <button type="button" onClick={() => setStep("address")} className="ob-pop ob-wiggle rounded-[28px] border-2 border-b-[6px] border-[#EFE3F3] bg-white p-7 text-left transition hover:-translate-y-1" style={{ animationDelay: "100ms" }}>
                    <span className="text-[34px]">⏰</span>
                    <span className="mt-3 block font-fun text-[22px] font-semibold">Do it later</span>
                    <span className="mt-1 block text-[15px] text-ink/60">Start with a tasteful default. Change it anytime in Branding.</span>
                  </button>
                </div>
                <div className="mt-6 text-center"><button type="button" onClick={() => setStep(kind === "company" ? "company" : "website")} className="font-fun text-[15px] font-semibold text-ink/50 hover:text-ink">← Back</button></div>
              </>
            )}
          </section>
        )}

        {/* 4 · address (shown in email footers) */}
        {step === "address" && (
          <section key="address" className="ob-step">
            <Title emoji="📮" sub="It's normally shown in the footer of your emails (marketing emails need one by law in many countries).">What&apos;s your mailing address?</Title>
            <div className="mt-10">
              <textarea autoFocus rows={3} className={`${inputCls} h-auto py-4`} placeholder={"Northwind Inc.\n100 Market St, San Francisco, CA 94105"} value={address} onChange={(e) => setAddress(e.target.value)} aria-label="Mailing address" />
            </div>
            <Actions onBack={() => setStep("brand")} onNext={finish} nextLabel="Save and continue" nextDisabled={!address.trim()} skip={{ label: "Skip", onClick: finish }} />
          </section>
        )}

        {/* 5 · how to start */}
        {step === "start" && (
          <section key="start" className="ob-step">
            <Title emoji="🎉" sub="How do you want to make your first email?">You&apos;re all set!</Title>
            <div className="mt-10"><StartChooser /></div>
          </section>
        )}
      </main>

      {brandOpen && (
        <BrandDialog brand={brand} onClose={() => setBrandOpen(false)}
          onSave={(b) => { persistBrand(b); setBrandOpen(false); setStep("address"); }} />
      )}
    </div>
  );
}

/** One colour: click for the other colours found on the site, or any colour. */
function Swatch({ value, label, palette, onChange, delay }: { value: string; label: string; palette: string[]; onChange: (c: string) => void; delay: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div ref={ref} className={`ob-pop relative text-center ${open ? "z-30" : ""}`} style={{ animationDelay: `${delay}ms` }}>
      <button type="button" onClick={() => setOpen(!open)} aria-label={`${label} color`} aria-expanded={open}
        className={`block h-14 w-full rounded-2xl ring-2 transition hover:scale-105 ${open ? "ring-candy-500" : "ring-black/5"}`} style={{ background: value }} />
      <span className="mt-1.5 block text-[12px] font-medium text-ink/55">{label}</span>
      {open && (
        <div className="absolute left-1/2 top-[64px] z-20 w-[196px] -translate-x-1/2 rounded-2xl border-2 border-b-4 border-[#EFE3F3] bg-white p-3 text-left shadow-xl">
          {palette.length > 0 && <div className="mb-1.5 font-fun text-[12.5px] font-semibold text-ink/50">From your site</div>}
          <div className="grid grid-cols-5 gap-1.5">
            {palette.map((c) => (
              <button key={c} type="button" title={c} onClick={() => { onChange(c); setOpen(false); }}
                className={`h-7 rounded-lg ring-2 transition hover:scale-110 ${c.toLowerCase() === value.toLowerCase() ? "ring-candy-500" : "ring-black/5"}`} style={{ background: c }} />
            ))}
          </div>
          <label className="mt-2.5 flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-[13px] font-medium text-ink/70 hover:bg-candy-50">
            <span className="relative h-6 w-6 overflow-hidden rounded-md ring-1 ring-black/10" style={{ background: "conic-gradient(#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f472b6,#f87171)" }}>
              <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`Custom ${label.toLowerCase()} color`} />
            </span>
            Any color…
          </label>
        </div>
      )}
    </div>
  );
}

/** The extracted brand, editable in place: logo, name, colours (light and dark), fonts. */
function BrandCard({ brand, found, onChange, onEditAll }: { brand: Brand; found: Extracted; onChange: (b: Brand) => void; onEditAll: () => void }) {
  const LIGHT: [keyof Brand & string, string][] = [["primaryColor", "Primary"], ["secondaryColor", "Secondary"], ["accentColor", "Accent"], ["inkColor", "Text"], ["canvasColor", "Background"]];
  const DARK: [keyof Brand["dark"] & string, string][] = [["primaryColor", "Primary"], ["accentColor", "Accent"], ["inkColor", "Text"], ["canvasColor", "Page"], ["surfaceColor", "Card"]];
  const palette = found.palette ?? [];
  const note = (raw: string | null, id: string) => raw && getFont(id).name.toLowerCase() !== raw.toLowerCase() ? `Your site uses ${raw}; closest match` : null;
  return (
    <div className="ob-pop mx-auto mt-10 max-w-[560px] rounded-[28px] border-2 border-b-[6px] border-[#EFE3F3] bg-white p-6">
      <div className="flex items-center gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-[#EFE3F3]">
          {brand.logoUrl ? <img src={brand.logoUrl} alt="Logo" className="h-12 w-12 object-contain" /> : <span className="font-fun text-[26px] font-bold" style={{ color: brand.primaryColor }}>{brand.name.slice(0, 1)}</span>}
        </span>
        <input className="min-w-0 flex-1 rounded-xl px-2 py-1 font-fun text-[24px] font-semibold outline-none hover:bg-candy-50 focus:bg-candy-50" value={brand.name} onChange={(e) => onChange({ ...brand, name: e.target.value })} aria-label="Brand name" />
      </div>

      <div className="mt-6 grid grid-cols-5 gap-2">
        {LIGHT.map(([k, label], i) => (
          <Swatch key={k} value={brand[k] as string} label={label} palette={palette} delay={200 + i * 70} onChange={(c) => onChange({ ...brand, [k]: c })} />
        ))}
      </div>
      <p className="mt-2 text-center text-[12.5px] text-ink/40">Click a color to swap it for another one from your site.</p>

      {/* dark mode, when the site has one */}
      {found.dark ? (
        <div className="mt-5 rounded-2xl bg-[#14121C] p-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <span className="font-fun text-[15px] font-semibold">🌙 Dark mode found on your site</span>
            <button type="button" role="switch" aria-checked={brand.darkEnabled} aria-label="Use dark mode" onClick={() => onChange({ ...brand, darkEnabled: !brand.darkEnabled })}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${brand.darkEnabled ? "bg-candy-500" : "bg-white/25"}`}>
              <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${brand.darkEnabled ? "left-6" : "left-1"}`} />
            </button>
          </div>
          {brand.darkEnabled && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {DARK.map(([k, label], i) => (
                <label key={k} className="ob-pop cursor-pointer text-center" style={{ animationDelay: `${i * 60}ms` }}>
                  <span className="relative block h-10 overflow-hidden rounded-xl ring-2 ring-white/15" style={{ background: brand.dark[k] }}>
                    <input type="color" value={brand.dark[k]} onChange={(e) => onChange({ ...brand, dark: { ...brand.dark, [k]: e.target.value } })} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`Dark ${label.toLowerCase()} color`} />
                  </span>
                  <span className="mt-1 block text-[11.5px] text-white/60">{label}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="mt-5 rounded-2xl bg-zinc-50 px-4 py-3 text-[13.5px] text-ink/55">No dark theme on your site. You can add dark mode colors later in Branding.</p>
      )}

      {/* fonts */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {([["headingFont", "Headings", found.fontNames?.heading], ["bodyFont", "Body text", found.fontNames?.body]] as const).map(([k, label, raw]) => (
          <div key={k}>
            <div className="mb-1.5 text-[12.5px] font-semibold text-ink/55">{label}</div>
            <FontPicker label={`${label} font`} value={brand[k]} nullLabel="Default" onChange={(id) => id && onChange({ ...brand, [k]: id })} />
            {note(raw ?? null, brand[k]) && <div className="mt-1 text-[11.5px] text-ink/45">{note(raw ?? null, brand[k])}</div>}
          </div>
        ))}
      </div>

      <div className="mt-4 text-right">
        <button type="button" onClick={onEditAll} className="font-fun text-[14px] font-semibold text-candy-700 hover:underline">Edit everything</button>
      </div>
    </div>
  );
}
