import { cn } from "@/lib/utils";

type AssumptionInputProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  step?: number;
  note?: string;
  className?: string;
};

export function AssumptionInput({
  label,
  value,
  onChange,
  prefix,
  suffix,
  step = 1,
  note,
  className,
}: AssumptionInputProps) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-xs font-medium text-[#c8d8d3]">{label}</span>
      <div className="flex h-10 items-center rounded-lg border border-line/80 bg-black/35 px-3 shadow-inset focus-within:border-brand/70">
        {prefix ? <span className="mr-1 text-xs text-muted">{prefix}</span> : null}
        <input
          type="number"
          value={Number.isFinite(value) ? value : ""}
          step={step}
          onChange={(event) => onChange(Number(event.target.value))}
          className="min-w-0 flex-1 bg-transparent font-mono text-sm text-ink outline-none"
        />
        {suffix ? <span className="ml-1 text-xs text-muted">{suffix}</span> : null}
      </div>
      {note ? <span className="block text-[10px] leading-relaxed text-[#78938c]">{note}</span> : null}
    </label>
  );
}
