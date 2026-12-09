/* eslint-disable @next/next/no-img-element -- static WebP thumbnail */
import { Plane } from "./Plane";

/**
 * Hero animation: a plain-text email gets scanned, and the designed, on-brand version is
 * revealed behind the scanner. Pure CSS (see .ba-* in globals.css); loops every 9s.
 */
export function BeforeAfter() {
  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      {/* labels */}
      <div className="relative mb-4 h-10">
        <span className="ba-before absolute left-1/2 top-0 whitespace-nowrap rounded-2xl border-2 border-b-4 border-zinc-300 bg-white px-4 py-1.5 font-fun text-[16px] font-semibold text-zinc-500">
          Your emails before Emolu 😴
        </span>
        <span className="ba-after absolute left-1/2 top-0 whitespace-nowrap rounded-2xl border-2 border-b-4 border-candy-300 bg-candy-100 px-4 py-1.5 font-fun text-[16px] font-semibold text-candy-700">
          Your email with Emolu ✨
        </span>
      </div>

      <div className="card3d relative overflow-hidden shadow-[0_40px_80px_-40px_rgba(197,13,191,.55)]">
        {/* email client chrome */}
        <div className="flex items-center gap-1.5 border-b-2 border-[#EFE3F3] bg-white px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
          <span className="ml-3 truncate text-[12.5px] text-zinc-400">Workflows is here · Northwind</span>
        </div>

        <div className="relative aspect-[640/700] overflow-hidden bg-white [container-type:inline-size]">
          {/* after: the designed email (a real Emolu render) */}
          <img src="/showcase/launch-bold-northwind.webp" alt="The same email designed by Emolu in the Northwind brand" width={640} height={900}
            className="absolute inset-x-0 top-0 block h-auto w-full" />

          {/* before: the plain-text email, wiped away by the scanner */}
          <div className="ba-plain absolute inset-0 bg-white px-[7%] py-[6%] text-left font-[Arial,Helvetica,sans-serif] text-[2.85cqw] leading-[1.55] text-[#222]" aria-label="A plain-text email">
            <div className="space-y-[0.6cqw] border-b border-zinc-200 pb-[2.4cqw] text-[2.55cqw] text-zinc-500">
              <div><b className="font-semibold text-zinc-700">From:</b> Northwind &lt;team@northwind.com&gt;</div>
              <div><b className="font-semibold text-zinc-700">Subject:</b> Workflows is here</div>
            </div>
            <p className="mt-[3.2cqw]">Hi there,</p>
            <p className="mt-[2.4cqw]">Workflows is now live! It turns the steps your team repeats every day into automations that run on their own.</p>
            <p className="mt-[2.4cqw]">What you get:</p>
            <p>- Triggers: start a workflow from a form, a deal stage or a schedule<br />- 40+ actions: send emails, update records, post to Slack<br />- Guardrails: approvals and audit logs on every run</p>
            <p className="mt-[2.4cqw]">It saves about 6 hours per person every week.</p>
            <p className="mt-[2.4cqw]">Try it free: <span className="text-[#1a0dab] underline">https://northwind.com/workflows</span><br />Or watch the 2-minute demo: <span className="text-[#1a0dab] underline">https://northwind.com/demo</span></p>
            <p className="mt-[2.4cqw]">Thanks,<br />The Northwind team</p>
          </div>

          {/* the scanner */}
          <div className="ba-scan pointer-events-none absolute inset-x-0 top-0" aria-hidden>
            <div className="absolute inset-x-0 -top-24 h-24 bg-gradient-to-b from-transparent to-candy-300/25" />
            <div className="h-[3px] w-full bg-gradient-to-r from-candy-500 via-[#C084FC] to-ocean-500 shadow-[0_0_16px_4px_rgba(245,85,234,.55),0_0_32px_8px_rgba(66,167,255,.35)]" />
            <div className="absolute right-3 top-[-17px]"><Plane size={34} className="-scale-x-100 drop-shadow-[0_4px_6px_rgba(197,13,191,.35)]" /></div>
          </div>
        </div>
      </div>

      {/* brand applied */}
      <div className="ba-brand absolute -left-8 bottom-10 hidden items-center gap-2.5 rounded-2xl border-2 border-b-4 border-[#EFE3F3] bg-white px-3.5 py-2.5 shadow-xl sm:flex">
        <span className="flex -space-x-1">{["#4F46E5", "#8B5CF6", "#F59E0B"].map((c) => <span key={c} className="h-5 w-5 rounded-full ring-2 ring-white" style={{ background: c }} />)}</span>
        <span className="font-fun text-[15px] font-semibold text-ink">Northwind brand applied</span>
      </div>
    </div>
  );
}
