import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type SliderInputProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  inputMax?: number | null;
  step: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  hint?: string;
  displayValue?: string;
  disabled?: boolean;
};

function getStepPrecision(step: number) {
  const stepText = step.toString().toLowerCase();
  if (stepText.includes("e-")) return Number(stepText.split("e-")[1]);
  return stepText.split(".")[1]?.length ?? 0;
}

export function SliderInput({
  label,
  value,
  min,
  max,
  inputMax,
  step,
  onChange,
  prefix = "",
  suffix = "",
  hint,
  displayValue,
  disabled,
}: SliderInputProps) {
  const progress = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const exactValue = Number.isFinite(value)
    ? Number(value.toFixed(getStepPrecision(step)))
    : "";
  return (
    <div className={cn("space-y-3", disabled && "opacity-45")}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-sm font-medium text-[#dcefea]">
          <span>{label}</span>
          {hint ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" aria-label={`About ${label}`} className="text-muted hover:text-ink">
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{hint}</TooltipContent>
            </Tooltip>
          ) : null}
        </div>
        <div className="flex h-9 min-w-[106px] items-center justify-end rounded-lg border border-line/80 bg-black/35 px-3 font-mono text-sm font-semibold text-ink shadow-inset">
          {displayValue ?? (
            <>
              {prefix}
              <input
                aria-label={`${label} exact value`}
                type="number"
                value={exactValue}
                min={min}
                max={inputMax === null ? undefined : inputMax ?? max}
                step={step}
                disabled={disabled}
                onChange={(event) => onChange(Number(event.target.value))}
                className="w-20 bg-transparent text-right outline-none"
              />
              {suffix}
            </>
          )}
        </div>
      </div>
      <input
        aria-label={label}
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="block w-full disabled:cursor-not-allowed"
        style={{ "--range-progress": `${progress}%` } as React.CSSProperties}
      />
      <div className="flex justify-between font-mono text-[10px] uppercase tracking-wide text-[#78938c]">
        <span>{prefix}{min.toLocaleString()}{suffix}</span>
        <span>{prefix}{max.toLocaleString()}{suffix}</span>
      </div>
    </div>
  );
}
