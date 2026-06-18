import { cn } from "@/lib/utils";

export function InputCard({
  title,
  eyebrow,
  children,
  className,
}: {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-line/80 bg-black/20 p-4 shadow-inset", className)}>
      {eyebrow ? <div className="mb-1 font-mono text-[9px] uppercase tracking-[0.16em] text-plasma">{eyebrow}</div> : null}
      <h3 className="mb-5 text-sm font-semibold tracking-[-0.01em] text-white">{title}</h3>
      {children}
    </section>
  );
}
