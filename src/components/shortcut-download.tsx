import { SHORTCUT_URL } from "@/lib/site";
import { btnPrimary } from "@/components/ui";

// A "get the ready-made shortcut" box. Shows nothing until a tested link is set in lib/site.ts.
export function ShortcutDownload({ className = "" }: { className?: string }) {
  if (!SHORTCUT_URL) return null;
  return (
    <div className={`rounded-3xl border border-line bg-card p-6 sm:p-7 ${className}`}>
      <p className="font-semibold tracking-tight">Want a head start? Add our shortcut.</p>
      <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-muted">
        Open this page on your iPhone and tap the button to add the ready-made shortcut. Then open it, paste your private address (made in step B) into the
        Get Contents of URL step, switch it on, and send a test text. If anything doesn&apos;t match, the steps below always work.
      </p>
      <a href={SHORTCUT_URL} className={`${btnPrimary} mt-4`}>
        Add the shortcut
      </a>
    </div>
  );
}
