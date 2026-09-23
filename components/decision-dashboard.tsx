"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as Collapsible from "@radix-ui/react-collapsible";
import { Check, ChevronDown, Copy, ExternalLink, RefreshCcw } from "lucide-react";
import { AssumptionInput } from "@/components/assumption-input";
import { ExportSummaryButton } from "@/components/export-summary-button";
import { RiskNote } from "@/components/risk-note";
import { ScenarioTable } from "@/components/scenario-table";
import { SensitivityTable } from "@/components/sensitivity-table";
import { SliderInput } from "@/components/slider-input";
import { TokenomicsChart } from "@/components/tokenomics-chart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  calculateResults,
  getAdoptionScenarios,
  getSensitivityScenarios,
} from "@/lib/calculations";
import {
  DEFAULTS,
  PRICE_CHANGE_SCENARIOS,
  PRICE_SCENARIOS,
  RALLY_SCENARIOS,
  USER_SCENARIOS,
} from "@/lib/defaults";
import { formatNumber, formatPercent, formatUsd, formatUsdPrecise, formatXpl } from "@/lib/format";
import {
  PLATINUM_LOCK_HELP_URL,
  PLATINUM_TERMS_URL,
  PROMOTIONAL_LOCK_AMOUNT_XPL,
  STANDARD_LOCK_AMOUNT_XPL,
  TERMS_VERIFIED_DATE,
} from "@/lib/lock-policy";
import { LOCK_ADDRESS, LOCK_ADDRESS_URL } from "@/lib/onchain";
import { cn } from "@/lib/utils";
import type { Assumptions, Verdict } from "@/types";

type InputView = "spend" | "lock" | "hedge";
type DetailView = "value" | "risk" | "supply";
type LockedXplSource = {
  totalXpl: number;
  blockNumber: number;
  fetchedAt: string;
  sourceUrl: string;
};
type XplPriceSource = {
  usdPrice: number;
  lastUpdatedAt: string;
  fetchedAt: string;
  source: string;
  sourceUrl: string;
};

const verdictTone: Record<Verdict, string> = {
  "Likely not worth it": "border-danger/30 bg-danger/10 text-danger",
  Borderline: "border-warning/30 bg-warning/10 text-warning",
  Interesting: "border-success/30 bg-success/10 text-success",
  "Strong setup": "border-success/30 bg-success/10 text-success",
};

const plasmaOneAccessCodes = [
  "MM8956",
  "MN4TMR",
  "XN584G",
  "D2V5GE",
  "ADWTDN",
  "TDRXEM",
  "JH3KC7",
  "5Q2RVG",
  "Y4GLJM",
  "X3LNCN",
];

const PLASMA_ONE_APP_STORE_URL = "https://apps.apple.com/us/app/plasma-one-stablecoin-card/id6759033493";

const formatSignedUsd = (value: number) => value > 0 ? `+${formatUsd(value)}` : formatUsd(value);

function PanelHeading({ step, title, body, value, label }: {
  step: string;
  title: string;
  body: string;
  value: string;
  label: string;
}) {
  return (
    <div className="mb-7 flex items-start justify-between gap-4 border-b border-line/70 pb-5">
      <div>
        <div className="mb-1 font-mono text-[9px] uppercase tracking-[0.16em] text-brand">{step}</div>
        <h2 className="text-lg font-semibold tracking-[-0.025em] text-white">{title}</h2>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{body}</p>
      </div>
      <div className="shrink-0 text-right">
        <div className="font-mono text-lg font-semibold text-white">{value}</div>
        <div className="text-[9px] uppercase tracking-[0.12em] text-[#78938c]">{label}</div>
      </div>
    </div>
  );
}

function Disclosure({ title, open, onOpenChange, children }: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <Collapsible.Root open={open} onOpenChange={onOpenChange} className="mt-6 border-t border-line/70 pt-3">
      <Collapsible.Trigger asChild>
        <button className="flex w-full items-center justify-between py-2 text-xs font-medium text-[#a9beb8] hover:text-white">
          {title}
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      </Collapsible.Trigger>
      <Collapsible.Content className="pt-3">{children}</Collapsible.Content>
    </Collapsible.Root>
  );
}

function BenefitLine({ label, note, value, total }: { label: string; note: string; value: number; total: number }) {
  const width = total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;
  return (
    <div className="border-b border-line/60 py-4 last:border-0">
      <div className="mb-2 flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-medium text-[#dcefea]">{label}</div>
          <div className="mt-0.5 text-[10px] text-[#78938c]">{note}</div>
        </div>
        <div className="font-mono text-sm font-semibold text-white">{formatUsd(value)}</div>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-[#0f211c]">
        <div className="h-full rounded-full bg-brand-strong" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function SourceStatus({ status, source }: {
  status: "loading" | "live" | "fallback";
  source: LockedXplSource | null;
}) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-line/60 pt-2 text-[9px]">
      <span className="flex items-center gap-1.5 text-muted">
        <span className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "live" ? "bg-success" : status === "loading" ? "animate-pulse bg-warning" : "bg-danger",
        )} />
        {status === "live" && source
          ? `Live · block ${formatNumber(source.blockNumber)}`
          : status === "loading"
            ? "Reading on-chain…"
            : "Fallback snapshot"}
      </span>
      <a
        href={source?.sourceUrl ?? LOCK_ADDRESS_URL}
        target="_blank"
        rel="noreferrer"
        aria-label={`View lock address ${LOCK_ADDRESS} on PlasmaScan`}
        className="flex items-center gap-1 font-mono uppercase tracking-wide text-brand hover:text-white"
      >
        Explorer
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
}

function PriceStatus({ status, source }: {
  status: "loading" | "live" | "fallback";
  source: XplPriceSource | null;
}) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[9px]">
      <span className="flex items-center gap-1.5 text-muted">
        <span className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "live" ? "bg-success" : status === "loading" ? "animate-pulse bg-warning" : "bg-danger",
        )} />
        {status === "live" && source
          ? `Live default · ${source.source}`
          : status === "loading"
            ? "Reading current price…"
            : `Fallback default · ${formatUsdPrecise(DEFAULTS.currentXplPrice)}`}
      </span>
      <a
        href={source?.sourceUrl ?? "https://www.coingecko.com/en/coins/plasma"}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-1 font-mono uppercase tracking-wide text-brand hover:text-white"
      >
        Price source
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
}

function getExposureReasoning(a: Assumptions, priceChangePct: number) {
  if (!a.hedgeEnabled || a.hedgePercent === 0) {
    if (priceChangePct > 0) return "The rating is helped by your bullish XPL target and depends on the locked tokens remaining fully exposed.";
    if (priceChangePct < 0) return "The weaker result reflects losses on the unhedged XPL lock offsetting some or all of the card value.";
    return "With no hedge and a flat target, the rating is driven by card value alone; any XPL move will flow directly into the outcome.";
  }

  if (a.hedgePercent === 100) {
    return "The full hedge removes most price-target sensitivity, so the rating is driven mainly by card value and the cost of carrying the hedge.";
  }

  if (priceChangePct > 0) return "The unhedged portion benefits from your bullish XPL target, while the short gives up some upside in exchange for downside protection.";
  if (priceChangePct < 0) return "The short cushions part of the XPL decline, but the remaining unhedged portion still weighs on the result.";
  return "The partial hedge limits future price swings, while its carrying cost reduces the value generated by the card.";
}

export function DecisionDashboard() {
  const [assumptions, setAssumptions] = useState<Assumptions>(DEFAULTS);
  const [inputView, setInputView] = useState<InputView>("spend");
  const [detailView, setDetailView] = useState<DetailView>("value");
  const [copiedAccessCode, setCopiedAccessCode] = useState<string | null>(null);
  const [accessCodesOpen, setAccessCodesOpen] = useState(true);
  const [spendAdvanced, setSpendAdvanced] = useState(false);
  const [lockAdvanced, setLockAdvanced] = useState(false);
  const [hedgeAdvanced, setHedgeAdvanced] = useState(false);
  const [scenarioExplanationOpen, setScenarioExplanationOpen] = useState(false);
  const [useFutureSupplyLock, setUseFutureSupplyLock] = useState(false);
  const [lockPriceHighlight, setLockPriceHighlight] = useState(false);
  const lockPriceRef = useRef<HTMLDivElement>(null);
  const lockPriceEditedRef = useRef(false);
  const [lockedXplSource, setLockedXplSource] = useState<LockedXplSource | null>(null);
  const [sourceStatus, setSourceStatus] = useState<"loading" | "live" | "fallback">("loading");
  const [xplPriceSource, setXplPriceSource] = useState<XplPriceSource | null>(null);
  const [priceStatus, setPriceStatus] = useState<"loading" | "live" | "fallback">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/locked-xpl", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load on-chain balance");
        return (await response.json()) as LockedXplSource;
      })
      .then((source) => {
        setLockedXplSource(source);
        setAssumptions((current) => ({ ...current, currentLockedXpl: source.totalXpl }));
        setSourceStatus("live");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setSourceStatus("fallback");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/xpl-price", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load the current XPL price");
        return (await response.json()) as XplPriceSource;
      })
      .then((source) => {
        if (!Number.isFinite(source.usdPrice) || source.usdPrice <= 0) {
          throw new Error("Invalid XPL price");
        }
        setXplPriceSource(source);
        if (!lockPriceEditedRef.current) {
          setAssumptions((current) => ({
            ...current,
            currentXplPrice: source.usdPrice,
            futureXplPrice: source.usdPrice,
          }));
        }
        setPriceStatus("live");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setPriceStatus("fallback");
      });
    return () => controller.abort();
  }, []);

  const results = useMemo(() => calculateResults(assumptions), [assumptions]);
  const supplyLockAmountXpl = useFutureSupplyLock ? STANDARD_LOCK_AMOUNT_XPL : PROMOTIONAL_LOCK_AMOUNT_XPL;
  const currentEquivalentUsers = assumptions.currentLockedXpl / supplyLockAmountXpl;
  const supplyScenarios = useMemo(
    () => getAdoptionScenarios(
      { ...assumptions, lockAmountXpl: supplyLockAmountXpl },
      USER_SCENARIOS,
    ),
    [assumptions, supplyLockAmountXpl],
  );
  const sensitivity = useMemo(
    () => getSensitivityScenarios(assumptions, results.grossAnnualValue, PRICE_SCENARIOS),
    [assumptions, results.grossAnnualValue],
  );
  const update = <K extends keyof Assumptions>(key: K, value: Assumptions[K]) =>
    setAssumptions((current) => ({ ...current, [key]: value }));
  const updateLockPrice = (value: number) => {
    lockPriceEditedRef.current = true;
    setAssumptions((current) => ({
      ...current,
      currentXplPrice: value,
      futureXplPrice: value,
    }));
  };
  const selectLockAmount = (lockAmountXpl: number) => {
    update("lockAmountXpl", lockAmountXpl);
    setUseFutureSupplyLock(lockAmountXpl === STANDARD_LOCK_AMOUNT_XPL);
  };
  const editLockPrice = () => {
    setInputView("lock");
    setLockPriceHighlight(false);
    window.requestAnimationFrame(() => {
      setLockPriceHighlight(true);
      window.setTimeout(() => setLockPriceHighlight(false), 1_200);
    });
    window.setTimeout(() => {
      lockPriceRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };
  const copyAccessCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedAccessCode(code);
      window.setTimeout(() => setCopiedAccessCode((current) => current === code ? null : current), 1_600);
    } catch {
      setCopiedAccessCode(null);
    }
  };
  const netValue = assumptions.hedgeEnabled ? results.netAnnualValueHedged : results.grossAnnualValue;
  const hedgeShare = results.grossAnnualValue > 0 ? results.totalHedgeCost / results.grossAnnualValue : 0;
  const exposureReasoning = getExposureReasoning(assumptions, results.xplPriceChangePct);

  const reset = () => {
    lockPriceEditedRef.current = false;
    setUseFutureSupplyLock(false);
    const currentXplPrice = xplPriceSource?.usdPrice ?? DEFAULTS.currentXplPrice;
    setAssumptions({
      ...DEFAULTS,
      currentXplPrice,
      futureXplPrice: currentXplPrice,
      currentLockedXpl: lockedXplSource?.totalXpl ?? DEFAULTS.currentLockedXpl,
    });
  };

  const summary = `Platinum scenario:
XPL price: ${formatUsdPrecise(assumptions.currentXplPrice)}
Future XPL price: ${formatUsdPrecise(assumptions.futureXplPrice)}
Lock notional: ${formatUsd(results.lockNotionalUsd)}
Monthly eligible spend: ${formatUsd(assumptions.monthlyEligibleSpend)}
Eligible airline spend: ${formatUsd(assumptions.airlineSpendFirstHalf + assumptions.airlineSpendSecondHalf)}
Gross annual card value: ${formatUsd(results.grossAnnualValue)}
Hedge: ${assumptions.hedgeEnabled ? `${assumptions.hedgePercent}%` : "Off"}
Estimated annual hedge cost: ${formatUsd(results.totalHedgeCost)}
Net annual value: ${formatUsd(netValue)}
Token price P&L: ${formatSignedUsd(results.netTokenPnl)}
Total scenario outcome: ${formatSignedUsd(results.totalScenarioOutcome)}
Verdict: ${results.verdict}`;

  const inputTabs: { id: InputView; label: string; value: string }[] = [
    { id: "spend", label: "Spend & perks", value: `${formatUsd(results.grossAnnualValue)} value` },
    { id: "lock", label: "XPL lock", value: `${formatUsd(results.lockNotionalUsd)} locked` },
    { id: "hedge", label: "Hedge", value: assumptions.hedgeEnabled ? `${formatUsd(results.totalHedgeCost)} cost` : "Off · unhedged" },
  ];

  return (
    <TooltipProvider delayDuration={250}>
      <main className="noise min-h-screen pb-14">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <header className="flex flex-col gap-5 border-b border-line/80 py-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-2 font-mono text-[9px] uppercase tracking-[0.16em] text-brand">Plasma One</div>
              <h1 className="text-3xl font-semibold tracking-[-0.045em] text-white sm:text-4xl">Platinum Worth It?</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted">Model the card value, cost of the lock, and optional hedge in one annual outcome.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={reset}>
                <RefreshCcw className="h-3.5 w-3.5" /> Reset
              </Button>
              <ExportSummaryButton summary={summary} />
            </div>
          </header>

          <Collapsible.Root
            open={accessCodesOpen}
            onOpenChange={setAccessCodesOpen}
            className="mt-5 overflow-hidden rounded-xl border border-brand/35 bg-[#081b16] shadow-depth"
          >
            <div className={cn(
              "bg-gradient-to-r from-plasma/20 via-brand-strong/10 to-transparent px-4 py-4 sm:px-5",
              accessCodesOpen && "border-b border-brand/15",
            )}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-brand">Plasma One access</div>
                  <h2 id="plasma-one-access-codes" className="mt-1 text-xl font-semibold tracking-[-0.03em] text-white">
                    One-time invite codes
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#b8cbc5]">
                    Share these Plasma One access codes individually. Each code can be redeemed once.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={PLASMA_ONE_APP_STORE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-8 items-center gap-1.5 rounded-full border border-brand/20 bg-black/15 px-3 text-[11px] font-medium text-[#a9beb8] transition-colors hover:border-brand/45 hover:bg-brand/[0.08] hover:text-white"
                    aria-label="Download Plasma One on the App Store"
                  >
                    App Store
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <div className="rounded-full border border-warning/35 bg-warning/10 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-warning">
                    One-time use only
                  </div>
                  <Collapsible.Trigger asChild>
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-brand/25 bg-black/20 text-brand transition-colors hover:border-brand/45 hover:bg-brand/[0.08] hover:text-white"
                      aria-label={accessCodesOpen ? "Collapse invite codes" : "Expand invite codes"}
                    >
                      <ChevronDown className={cn("h-4 w-4 transition-transform", accessCodesOpen && "rotate-180")} />
                    </button>
                  </Collapsible.Trigger>
                </div>
              </div>
            </div>
            <Collapsible.Content>
              <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5 md:grid-cols-5">
                {plasmaOneAccessCodes.map((code) => {
                  const copied = copiedAccessCode === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => copyAccessCode(code)}
                      className={cn(
                        "group flex min-h-12 items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                        copied
                          ? "border-success/45 bg-success/15 text-success"
                          : "border-line/80 bg-black/25 text-white hover:border-brand/45 hover:bg-brand/[0.08]",
                      )}
                      aria-label={`Copy Plasma One access code ${code}`}
                    >
                      <span className="font-mono text-lg font-semibold tracking-[0.14em]">{code}</span>
                      {copied ? (
                        <Check className="h-4 w-4 shrink-0" />
                      ) : (
                        <Copy className="h-4 w-4 shrink-0 text-brand opacity-80 group-hover:opacity-100" />
                      )}
                    </button>
                  );
                })}
              </div>
            </Collapsible.Content>
          </Collapsible.Root>

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(420px,.98fr)]">
            <section className="min-w-0">
              <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-line/80 bg-panel p-1.5 shadow-inset">
                {inputTabs.map((tab) => tab.id === "hedge" ? (
                  <div
                    key={tab.id}
                    className={cn(
                      "flex items-center rounded-lg pr-2 transition-colors",
                      inputView === tab.id ? "bg-brand/[0.14] text-white shadow-sm" : "text-[#78938c]",
                    )}
                  >
                    <button
                      data-testid="input-tab-hedge"
                      onClick={() => setInputView("hedge")}
                      className="min-w-0 flex-1 px-2 py-2.5 text-left hover:text-[#dcefea] sm:px-3"
                    >
                      <span className="block text-[11px] font-medium sm:text-xs">{tab.label}</span>
                      <span className={cn("mt-0.5 block truncate font-mono text-[9px]", inputView === tab.id ? "text-brand" : "text-[#607c74]")}>{tab.value}</span>
                    </button>
                    <Switch
                      aria-label="Enable hedge"
                      checked={assumptions.hedgeEnabled}
                      onCheckedChange={(value) => {
                        update("hedgeEnabled", value);
                        setInputView("hedge");
                      }}
                      className="scale-90"
                    />
                  </div>
                ) : (
                  <button
                    key={tab.id}
                    data-testid={`input-tab-${tab.id}`}
                    onClick={() => setInputView(tab.id)}
                    className={cn(
                      "rounded-lg px-2 py-2.5 text-left transition-colors sm:px-3",
                      inputView === tab.id ? "bg-brand/[0.14] text-white shadow-sm" : "text-[#78938c] hover:text-[#dcefea]",
                    )}
                  >
                    <span className="block text-[11px] font-medium sm:text-xs">{tab.label}</span>
                    <span className={cn("mt-0.5 block truncate font-mono text-[9px]", inputView === tab.id ? "text-brand" : "text-[#607c74]")}>{tab.value}</span>
                  </button>
                ))}
              </div>

              <Card className="p-5 sm:p-6">
                {inputView === "spend" ? (
                  <div>
                    <PanelHeading
                      step="1 · Card value"
                      title="What will you actually use?"
                      body="Count only eligible spend and benefits that replace money you already pay."
                      value={formatUsd(results.grossAnnualValue)}
                      label="gross / year"
                    />
                    <div className="space-y-7">
                      <div className="space-y-3">
                        <SliderInput
                          label="Base-category spend / month"
                          value={assumptions.monthlyEligibleSpend}
                          min={0}
                          max={100_000}
                          inputMax={null}
                          step={250}
                          prefix="$"
                          hint="Eligible spend outside boosted AI purchases and the first $3,000 of eligible airline spend in each half-year. Category rates replace base cashback."
                          onChange={(value) => update("monthlyEligibleSpend", value)}
                        />
                        <div className="flex items-center justify-between gap-3 border-t border-line/60 pt-3 text-[10px]">
                          <div className="font-medium uppercase tracking-[0.1em] text-[#78938c]">Platinum FX</div>
                          <div className="font-mono font-semibold text-success">0% added fee</div>
                        </div>
                      </div>
                      <div className="rounded-xl border border-line/80 bg-black/25 p-4 shadow-inset">
                        <div className="mb-3 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-semibold text-[#dcefea]">Category cashback &amp; benefits</div>
                            <div className="mt-0.5 text-[10px] text-[#78938c]">Enter direct, eligible purchases only. Category rates replace base cashback.</div>
                          </div>
                          <div className="font-mono text-xs text-brand">{formatUsd(results.aiCashbackAnnual + results.airlineCashbackAnnual + results.subscriptionAnnual)}/yr</div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <AssumptionInput label="Other AI / month" value={assumptions.monthlyAiSpend} prefix="$" step={25} onChange={(value) => update("monthlyAiSpend", value)} />
                          <AssumptionInput label="Flights · Jan–Jun" value={assumptions.airlineSpendFirstHalf} prefix="$" step={100} onChange={(value) => update("airlineSpendFirstHalf", value)} />
                          <AssumptionInput label="Flights · Jul–Dec" value={assumptions.airlineSpendSecondHalf} prefix="$" step={100} onChange={(value) => update("airlineSpendSecondHalf", value)} />
                        </div>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-line px-3 py-2.5 text-xs text-[#c8d8d3]">
                            ChatGPT Plus · up to $20/mo <Switch checked={assumptions.userUsesChatGPT} onCheckedChange={(value) => update("userUsesChatGPT", value)} />
                          </label>
                          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-line px-3 py-2.5 text-xs text-[#c8d8d3]">
                            Claude Pro · up to $20/mo <Switch checked={assumptions.userUsesClaude} onCheckedChange={(value) => update("userUsesClaude", value)} />
                          </label>
                        </div>
                      </div>
                    </div>

                    <Disclosure title="Benefit tiers, values & fees" open={spendAdvanced} onOpenChange={setSpendAdvanced}>
                      <div className="mb-4 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-lg border border-line/80 bg-black/20 p-3 text-[10px] leading-relaxed text-muted">
                          <div className="mb-1 font-semibold uppercase tracking-wide text-ink">Base · monthly</div>
                          4% first $3K · 3% to $10K · 2% to $15K · 1% above
                        </div>
                        <div className="rounded-lg border border-line/80 bg-black/20 p-3 text-[10px] leading-relaxed text-muted">
                          <div className="mb-1 font-semibold uppercase tracking-wide text-ink">AI · monthly</div>
                          10% first $500 · 5% next $500 · 1% above
                        </div>
                        <div className="rounded-lg border border-line/80 bg-black/20 p-3 text-[10px] leading-relaxed text-muted">
                          <div className="mb-1 font-semibold uppercase tracking-wide text-ink">Airline · semiannual</div>
                          10% on up to $3K each half-year · $600/year maximum
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <AssumptionInput label="ChatGPT cost / month" value={assumptions.chatgptMonthlyCost} prefix="$" onChange={(value) => update("chatgptMonthlyCost", value)} />
                        <AssumptionInput label="Claude cost / month" value={assumptions.claudeMonthlyCost} prefix="$" onChange={(value) => update("claudeMonthlyCost", value)} />
                        <AssumptionInput label="Standard referral spend" value={assumptions.standardReferralSpend} prefix="$" onChange={(value) => update("standardReferralSpend", value)} />
                        <AssumptionInput label="Boosted referral spend" value={assumptions.boostedReferralSpend} prefix="$" onChange={(value) => update("boostedReferralSpend", value)} />
                        <AssumptionInput label="Travel & Visa perks" value={assumptions.perksAnnualValue} prefix="$" onChange={(value) => update("perksAnnualValue", value)} />
                        <AssumptionInput label="Other value" value={assumptions.otherAnnualValue} prefix="$" onChange={(value) => update("otherAnnualValue", value)} />
                      </div>
                      <p className="mt-3 text-[10px] leading-relaxed text-muted">Subscription benefits use the higher of the monthly USD rebate or estimated AI cashback, never both. Referral spend means your referred users’ eligible spend; the boost is capped at $300 per qualifying referral.</p>
                    </Disclosure>
                  </div>
                ) : null}

                {inputView === "lock" ? (
                  <div>
                    <PanelHeading
                      step="2 · Lock cost"
                      title={`What does ${formatXpl(assumptions.lockAmountXpl)} XPL cost you?`}
                      body="Benefits are mostly fixed in USD. The capital committed to unlock them moves with XPL."
                      value={formatUsd(results.lockNotionalUsd)}
                      label="locked capital"
                    />
                    <div className="mb-6 rounded-xl border border-warning/30 bg-warning/[0.07] px-4 py-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-warning">Choose the applicable lock</div>
                          <p className="mt-1 text-xs leading-relaxed text-[#d4c99a]">Official pages currently show a 100,000 XPL promotional lock. The published standard and renewal requirement is 150,000 XPL; no supported calendar cutoff is stated.</p>
                        </div>
                        <div className="flex shrink-0 rounded-lg border border-warning/25 bg-black/20 p-1">
                          {([
                            [PROMOTIONAL_LOCK_AMOUNT_XPL, "Promo · 100k"],
                            [STANDARD_LOCK_AMOUNT_XPL, "Standard · 150k"],
                          ] as const).map(([amount, label]) => (
                            <button
                              key={amount}
                              type="button"
                              onClick={() => selectLockAmount(amount)}
                              className={cn(
                                "rounded-md px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-wide",
                                assumptions.lockAmountXpl === amount ? "bg-warning/20 text-warning" : "text-[#9c956f] hover:text-white",
                              )}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-warning/15 pt-2 text-[9px] text-[#9c956f]">
                        <span>Verified {TERMS_VERIFIED_DATE}</span>
                        <a href={PLATINUM_TERMS_URL} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-warning hover:text-white">Platinum terms <ExternalLink className="h-3 w-3" /></a>
                        <a href={PLATINUM_LOCK_HELP_URL} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-warning hover:text-white">Lock guidance <ExternalLink className="h-3 w-3" /></a>
                      </div>
                    </div>
                    <div
                      ref={lockPriceRef}
                      data-testid="lock-price-control"
                      className={cn(
                        "-m-1 rounded-xl p-1 transition-shadow",
                        lockPriceHighlight && "ring-2 ring-brand/70 ring-offset-4 ring-offset-panel animate-pulse",
                      )}
                    >
                      <SliderInput
                        label="XPL price"
                        value={assumptions.currentXplPrice}
                        min={0.01}
                        max={1}
                        step={0.0001}
                        prefix="$"
                        hint="Defaults to the current XPL/USD market price. Editing it also resets the 12-month price to the same value."
                        onChange={updateLockPrice}
                      />
                      <PriceStatus status={priceStatus} source={xplPriceSource} />
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-line/80 bg-black/25 p-4 shadow-inset">
                        <div className="text-[9px] uppercase tracking-[0.13em] text-muted">Gross yield</div>
                        <div className="mt-2 font-mono text-xl font-semibold text-brand">{formatPercent(results.benefitYield)}</div>
                        <div className="mt-1 text-[10px] text-[#78938c]">Card value ÷ lock cost</div>
                      </div>
                      <div className="rounded-xl border border-line/80 bg-black/25 p-4 shadow-inset">
                        <div className="text-[9px] uppercase tracking-[0.13em] text-muted">Lock term</div>
                        <div className="mt-2 font-mono text-xl font-semibold text-white">{assumptions.lockMonths} months</div>
                        <div className="mt-1 text-[10px] text-[#78938c]">Capital is not liquid</div>
                      </div>
                    </div>
                    <div className="mt-4"><SourceStatus status={sourceStatus} source={lockedXplSource} /></div>

                    <Disclosure title="Lock & supply assumptions" open={lockAdvanced} onOpenChange={setLockAdvanced}>
                      <div className="grid grid-cols-2 gap-3">
                        <AssumptionInput label="Lock amount" value={assumptions.lockAmountXpl} suffix="XPL" onChange={selectLockAmount} />
                        <AssumptionInput label="Lock term" value={assumptions.lockMonths} suffix="mo" onChange={(value) => update("lockMonths", value)} />
                        <AssumptionInput label="Currently locked" value={assumptions.currentLockedXpl} suffix="XPL" onChange={(value) => update("currentLockedXpl", value)} />
                        <AssumptionInput label="Monthly unlock" value={assumptions.monthlyEcosystemUnlockXpl} suffix="XPL" onChange={(value) => update("monthlyEcosystemUnlockXpl", value)} />
                        <AssumptionInput label="September cliff" value={assumptions.septemberCliffXpl} suffix="XPL" onChange={(value) => update("septemberCliffXpl", value)} />
                        <AssumptionInput label="Total supply" value={assumptions.totalSupplyXpl} suffix="XPL" onChange={(value) => update("totalSupplyXpl", value)} />
                      </div>
                    </Disclosure>
                  </div>
                ) : null}

                {inputView === "hedge" ? (
                  <div>
                    <PanelHeading
                      step="3 · Optional hedge"
                      title="Is price protection worth the carry?"
                      body="A short reduces XPL price exposure, but funding and margin risk can consume the card value."
                      value={assumptions.hedgeEnabled ? formatUsd(results.totalHedgeCost) : "Off"}
                      label="estimated cost / year"
                    />
                    <div className="space-y-7">
                      <SliderInput
                        label="Hedge size"
                        value={assumptions.hedgePercent}
                        min={0}
                        max={100}
                        step={5}
                        suffix="%"
                        disabled={!assumptions.hedgeEnabled}
                        onChange={(value) => update("hedgePercent", value)}
                      />
                      <SliderInput
                        label="Funding APR paid by short"
                        value={assumptions.fundingAprPaidByShort * 100}
                        min={-25}
                        max={50}
                        step={1}
                        suffix="%"
                        disabled={!assumptions.hedgeEnabled}
                        hint="Positive means the short pays. Negative means it receives funding."
                        onChange={(value) => update("fundingAprPaidByShort", value / 100)}
                      />
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-line/80 bg-black/25 p-4 shadow-inset">
                      <div>
                        <div className="text-[9px] uppercase tracking-[0.13em] text-muted">Hedged notional</div>
                        <div className="mt-1.5 font-mono text-base font-semibold">{formatUsd(results.hedgedNotionalUsd)}</div>
                      </div>
                      <div>
                        <div className="text-[9px] uppercase tracking-[0.13em] text-muted">Benefit consumed</div>
                        <div className={cn("mt-1.5 font-mono text-base font-semibold", hedgeShare > 0.5 ? "text-danger" : "text-warning")}>{formatPercent(hedgeShare)}</div>
                      </div>
                    </div>

                    <Disclosure title="Execution, leverage & risk buffer" open={hedgeAdvanced} onOpenChange={setHedgeAdvanced}>
                      <div className="grid grid-cols-2 gap-3">
                        <AssumptionInput label="Round-trip fee" value={assumptions.tradingFeeRateRoundTrip * 100} suffix="%" step={0.01} onChange={(value) => update("tradingFeeRateRoundTrip", value / 100)} />
                        <AssumptionInput label="Hedge leverage" value={assumptions.hedgeLeverage} suffix="×" step={0.1} onChange={(value) => update("hedgeLeverage", value)} />
                        <AssumptionInput label="Margin APR" value={assumptions.marginAprCost * 100} suffix="%" step={0.1} onChange={(value) => update("marginAprCost", value / 100)} />
                        <AssumptionInput label="Risk buffer" value={assumptions.extraRiskBuffer} prefix="$" onChange={(value) => update("extraRiskBuffer", value)} />
                      </div>
                    </Disclosure>
                  </div>
                ) : null}
              </Card>
            </section>

            <aside className="min-w-0 lg:sticky lg:top-5">
              <Card className="overflow-hidden">
                <Collapsible.Root
                  open={scenarioExplanationOpen}
                  onOpenChange={setScenarioExplanationOpen}
                  className="border-b border-line bg-gradient-to-br from-brand/[0.16] via-surface/70 to-panel p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">12-month scenario outcome</div>
                    <div className="flex items-center gap-2">
                      {!assumptions.hedgeEnabled ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              className="cursor-help rounded-full border border-danger/35 bg-danger/10 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/60"
                            >
                              Full XPL exposure
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            The full price change on {formatXpl(assumptions.lockAmountXpl)} XPL flows into this outcome. A 50% move changes the locked spot value by approximately ±{formatUsd(results.lockNotionalUsd * 0.5)}.
                          </TooltipContent>
                        </Tooltip>
                      ) : null}
                      <Collapsible.Trigger asChild>
                          <button
                            type="button"
                            className={cn(
                              "flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
                              verdictTone[results.verdict],
                            )}
                          >
                            12-month scenario · {results.verdict}
                            <ChevronDown aria-hidden="true" className={cn("h-3 w-3 shrink-0 transition-transform", scenarioExplanationOpen && "rotate-180")} />
                          </button>
                      </Collapsible.Trigger>
                    </div>
                  </div>
                  <Collapsible.Content>
                    <div className="mt-3 rounded-lg border border-line/80 bg-black/35 px-3 py-2.5 text-[11px] leading-relaxed text-[#c8d8d3] shadow-inset">
                      <p>{results.verdictCopy}</p>
                      <p className="mt-1.5 text-muted">{exposureReasoning}</p>
                    </div>
                  </Collapsible.Content>
                  <div className={cn("mt-5 font-mono text-4xl font-semibold tracking-[-0.055em] sm:text-5xl", results.totalScenarioOutcome >= 0 ? "text-success" : "text-danger")}>{formatSignedUsd(results.totalScenarioOutcome)}</div>
                  <p className="mt-2 text-sm text-[#a9beb8]">Card value after carry, plus spot and short-hedge price P&amp;L</p>
                </Collapsible.Root>

                <div className="p-5 sm:p-6">
                  <div className="rounded-xl border border-brand-deep/80 bg-black/25 p-4 shadow-inset">
                    <SliderInput
                      label="XPL price after 12 months"
                      value={assumptions.futureXplPrice}
                      min={0.01}
                      max={2}
                      step={0.0001}
                      prefix="$"
                      hint="This is separate from the price when you lock. It marks both the locked spot and short hedge at the end of the scenario."
                      onChange={(value) => update("futureXplPrice", value)}
                    />
                    <button
                      type="button"
                      onClick={editLockPrice}
                      aria-label="Edit lock-in XPL price"
                      className="mt-2 flex w-full items-center justify-between rounded-md border-t border-line/60 px-1 py-3 text-left text-[10px] transition-colors hover:bg-white/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                    >
                      <span className="text-muted">Lock-in price <span className="font-mono text-white">{formatUsdPrecise(assumptions.currentXplPrice)}</span></span>
                      <span className={cn("font-mono font-semibold", results.xplPriceChangePct > 0 ? "text-success" : results.xplPriceChangePct < 0 ? "text-danger" : "text-muted")}>{results.xplPriceChangePct > 0 ? "+" : ""}{formatPercent(results.xplPriceChangePct)}</span>
                    </button>
                  </div>

                  <div className="mt-4 overflow-hidden rounded-xl border border-line/80 bg-black/28 shadow-inset">
                    <div className="flex items-center justify-between border-b border-line/70 px-4 py-3 text-xs">
                      <div><span className="text-[#c8d8d3]">Card value after carry</span><span className="ml-2 text-[9px] text-muted">benefits − funding &amp; fees</span></div>
                      <span className={cn("font-mono font-semibold", netValue >= 0 ? "text-success" : "text-danger")}>{formatSignedUsd(netValue)}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-line/70 px-4 py-3 text-xs">
                      <div><span className="text-[#c8d8d3]">Locked spot P&amp;L</span><span className="ml-2 text-[9px] text-muted">{formatXpl(assumptions.lockAmountXpl)} XPL</span></div>
                      <span className={cn("font-mono font-semibold", results.spotTokenPnl > 0 ? "text-success" : results.spotTokenPnl < 0 ? "text-danger" : "text-white")}>{formatSignedUsd(results.spotTokenPnl)}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-line/70 px-4 py-3 text-xs">
                      <div><span className="text-[#c8d8d3]">Short hedge P&amp;L</span><span className="ml-2 text-[9px] text-muted">{assumptions.hedgeEnabled ? `${assumptions.hedgePercent}% hedge` : "hedge off"}</span></div>
                      <span className={cn("font-mono font-semibold", results.shortHedgePnl > 0 ? "text-success" : results.shortHedgePnl < 0 ? "text-danger" : "text-white")}>{formatSignedUsd(results.shortHedgePnl)}</span>
                    </div>
                    <div className="flex items-center justify-between bg-raised/55 px-4 py-3.5">
                      <span className="text-xs font-semibold text-white">Total scenario outcome</span>
                      <span className={cn("font-mono text-base font-semibold", results.totalScenarioOutcome >= 0 ? "text-success" : "text-danger")}>{formatSignedUsd(results.totalScenarioOutcome)}</span>
                    </div>
                  </div>

                  {assumptions.hedgeEnabled ? (
                    <div className="mt-4 rounded-lg border border-brand-strong/45 bg-brand-deep/20 px-4 py-3 text-[10px] leading-relaxed text-[#c7daf3]">
                      At {assumptions.hedgePercent}% hedge, spot and short price P&amp;L {assumptions.hedgePercent === 100 ? "offset before carry and execution costs" : `leave ${100 - assumptions.hedgePercent}% net XPL exposure`}.
                    </div>
                  ) : null}

                  <div className="mt-4 grid grid-cols-2 divide-x divide-line rounded-xl border border-line/80 bg-black/15 shadow-inset">
                    <div className="p-4">
                      <div className="text-[9px] uppercase tracking-[0.13em] text-muted">Capital locked</div>
                      <div className="mt-1.5 font-mono text-lg font-semibold">{formatUsd(results.lockNotionalUsd)}</div>
                      <div className="mt-1 text-[10px] text-[#78938c]">{formatXpl(assumptions.lockAmountXpl)} XPL</div>
                    </div>
                    <div className="p-4">
                      <div className="text-[9px] uppercase tracking-[0.13em] text-muted">{assumptions.hedgeEnabled ? "Net yield" : "Card yield only"}</div>
                      <div className={cn("mt-1.5 font-mono text-lg font-semibold", results.netYieldOnLockHedged >= 0 ? "text-success" : "text-danger")}>{formatPercent(assumptions.hedgeEnabled ? results.netYieldOnLockHedged : results.benefitYield)}</div>
                      <div className="mt-1 text-[10px] text-[#78938c]">On lock notional</div>
                    </div>
                  </div>

                  <p className="mt-4 text-[10px] leading-relaxed text-[#78938c]">Price P&amp;L is marked at the end of 12 months. Funding remains estimated from entry notional; actual funding and margin requirements vary over time.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={() => setInputView("spend")} className="rounded-lg border border-line px-3 py-2 text-[10px] font-medium text-[#a9beb8] hover:bg-white/[0.04] hover:text-white">Adjust card value</button>
                    <button onClick={() => setInputView("hedge")} className="rounded-lg border border-line px-3 py-2 text-[10px] font-medium text-[#a9beb8] hover:bg-white/[0.04] hover:text-white">Adjust hedge cost</button>
                  </div>
                </div>
              </Card>
              <p className="mt-3 px-1 text-[10px] leading-relaxed text-[#607c74]">Scenario tool, not financial advice. Terms verified {TERMS_VERIFIED_DATE}; rates, eligibility, and market conditions can change.</p>
            </aside>
          </div>

          <section className="mt-12 border-t border-line/80 pt-8">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-brand">Deeper analysis</div>
                <h2 className="mt-1 text-xl font-semibold tracking-[-0.03em] text-white">Pressure-test the result</h2>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-line/80 bg-panel p-1 shadow-inset">
                {([
                  ["value", "Value breakdown"],
                  ["risk", "Price & hedge risk"],
                  ["supply", "Supply impact"],
                ] as [DetailView, string][]).map(([id, label]) => (
                  <button key={id} onClick={() => setDetailView(id)} className={cn("rounded-md px-3 py-2 text-[10px] font-medium", detailView === id ? "bg-brand/[0.14] text-white shadow-sm" : "text-[#78938c] hover:text-white")}>{label}</button>
                ))}
              </div>
            </div>

            {detailView === "value" ? (
              <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
                <Card className="px-5 py-2 sm:px-6">
                  <BenefitLine label="Base cashback" note={`Marginal monthly tiers from 4% to 1% on ${formatUsd(results.annualBaseSpend)} base-category spend`} value={results.baseCashbackAnnual} total={results.grossAnnualValue} />
                  <BenefitLine label="AI cashback" note="10% first $500 · 5% next $500 · 1% above, replacing base" value={results.aiCashbackAnnual} total={results.grossAnnualValue} />
                  <BenefitLine label="Airline cashback" note="10% on up to $3K each half-year · $600/year maximum" value={results.airlineCashbackAnnual} total={results.grossAnnualValue} />
                  <BenefitLine label="AI subscriptions" note="Higher of the monthly USD rebate or AI cashback" value={results.subscriptionAnnual} total={results.grossAnnualValue} />
                  <BenefitLine label="Referral cashback" note="1% standard · promotional 3% capped at $300 per qualifying referral" value={results.referralAnnualValue} total={results.grossAnnualValue} />
                  <BenefitLine label="Other perks" note="User-valued travel, Visa, and other benefits" value={assumptions.perksAnnualValue + assumptions.otherAnnualValue} total={results.grossAnnualValue} />
                </Card>
                <div className="space-y-3">
                  <RiskNote tone="info">AI and airline rates replace base cashback; they do not stack. Put airline spend beyond each $3,000 half-year allowance into base-category spend.</RiskNote>
                  <RiskNote tone="info">Cashback is currently paid weekly in XPL. Its realized value can change before you sell or spend it.</RiskNote>
                </div>
              </div>
            ) : null}

            {detailView === "risk" ? (
              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Card className="p-4"><div className="text-[9px] uppercase tracking-[0.13em] text-muted">Funding / year</div><div className={cn("mt-2 font-mono text-xl font-semibold", results.annualFundingCost < 0 ? "text-success" : "text-white")}>{formatUsd(results.annualFundingCost)}</div></Card>
                  <Card className="p-4"><div className="text-[9px] uppercase tracking-[0.13em] text-muted">Hedged notional</div><div className="mt-2 font-mono text-xl font-semibold">{formatUsd(results.hedgedNotionalUsd)}</div></Card>
                  <Card className="p-4"><div className="text-[9px] uppercase tracking-[0.13em] text-muted">Margin sensitivity</div><div className="mt-2 text-sm font-semibold text-warning">{results.liquidationSensitivity.replace(" liquidation sensitivity", "")}</div></Card>
                </div>
                <Card className="overflow-hidden">
                  <div className="p-5 pb-3 sm:p-6 sm:pb-3"><h3 className="text-sm font-semibold">Lock cost as XPL moves</h3><p className="mt-1 text-xs text-muted">Card value stays fixed while the XPL-denominated lock and funding notional increase.</p></div>
                  <SensitivityTable rows={sensitivity} currentPrice={assumptions.currentXplPrice} />
                </Card>
                <div className="grid gap-5 lg:grid-cols-2">
                  <Card className="overflow-hidden">
                    <div className="px-5 pb-3 pt-5"><h3 className="text-sm font-semibold">Unhedged outcomes</h3><p className="mt-1 text-xs text-muted">Card value plus the change in locked XPL.</p></div>
                    <div className="grid grid-cols-4 border-t border-line">
                      {PRICE_CHANGE_SCENARIOS.map((change) => {
                        const outcome = results.grossAnnualValue + results.lockNotionalUsd * change;
                        return <div key={change} className="border-b border-r border-line p-3"><div className="font-mono text-[9px] text-muted">{change > 0 ? "+" : ""}{formatPercent(change)}</div><div className={cn("mt-1 font-mono text-xs font-semibold", outcome >= 0 ? "text-success" : "text-danger")}>{formatUsd(outcome)}</div></div>;
                      })}
                    </div>
                  </Card>
                  <Card className="overflow-hidden">
                    <div className="px-5 pb-3 pt-5"><h3 className="text-sm font-semibold">Short-side rally stress</h3><p className="mt-1 text-xs text-muted">Perp loss before funding and venue margin rules.</p></div>
                    <div className="grid grid-cols-2 border-t border-line">
                      {RALLY_SCENARIOS.map((rally) => <div key={rally} className="border-b border-r border-line p-3"><div className="font-mono text-[9px] text-muted">XPL +{formatPercent(rally)}</div><div className="mt-1 font-mono text-xs font-semibold text-danger">−{formatUsd(results.hedgedNotionalUsd * rally)}</div></div>)}
                    </div>
                  </Card>
                </div>
                <div className="grid gap-3 lg:grid-cols-3">
                  <RiskNote>Funding can change quickly.</RiskNote>
                  <RiskNote>Perp hedges can be liquidated while spot XPL remains locked.</RiskNote>
                  <RiskNote>No early or partial unlock is supported. Upgrading restarts a 12-month lock, and the vault carries smart-contract risk.</RiskNote>
                </div>
              </div>
            ) : null}

            {detailView === "supply" ? (
              <div className="space-y-5">
                <Card className="p-5 sm:p-6">
                  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div><h3 className="text-sm font-semibold">Platinum as a supply sink</h3><p className="mt-1 text-xs text-muted">Each user removes {formatXpl(supplyLockAmountXpl)} XPL for {assumptions.lockMonths} months.</p></div>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line/80 bg-black/30 px-3 py-2 text-[10px] font-medium text-[#a9beb8] shadow-inset">
                        <span>150k lock</span>
                        <Switch
                          aria-label="Use 150k XPL lock in supply model"
                          checked={useFutureSupplyLock}
                          onCheckedChange={(checked) => {
                            setUseFutureSupplyLock(checked);
                            update("lockAmountXpl", checked ? STANDARD_LOCK_AMOUNT_XPL : PROMOTIONAL_LOCK_AMOUNT_XPL);
                          }}
                          className="scale-75"
                        />
                      </label>
                    </div>
                  </div>
                  <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div className="rounded-lg border border-line/80 bg-black/20 p-3 shadow-inset">
                      <div className="text-[9px] uppercase text-muted">Current locked</div>
                      <div className="mt-1 font-mono text-base font-semibold">{formatXpl(assumptions.currentLockedXpl)}</div>
                      <SourceStatus status={sourceStatus} source={lockedXplSource} />
                    </div>
                    <div className="rounded-lg border border-line/80 bg-black/20 p-3 shadow-inset">
                      <div className="text-[9px] uppercase text-muted">Equivalent users</div>
                      <div className="mt-1 font-mono text-base font-semibold text-warning">≈{formatNumber(Math.round(currentEquivalentUsers))}</div>
                      <div className="mt-1 text-[9px] leading-tight text-muted">At {formatXpl(supplyLockAmountXpl)} XPL per user</div>
                    </div>
                    <div className="rounded-lg border border-line/80 bg-black/20 p-3 shadow-inset">
                      <div className="text-[9px] uppercase leading-tight text-muted">Monthly unlock coverage</div>
                      <div className="mt-1 font-mono text-base font-semibold text-brand">{formatPercent(results.percentOfMonthlyUnlockAbsorbed)}</div>
                      <div className="mt-1 text-[9px] leading-tight text-muted">{formatXpl(assumptions.currentLockedXpl)} ÷ {formatXpl(assumptions.monthlyEcosystemUnlockXpl)} recurring monthly</div>
                    </div>
                    <div className="rounded-lg border border-line/80 bg-black/20 p-3 shadow-inset">
                      <div className="text-[9px] uppercase leading-tight text-muted">September cliff coverage</div>
                      <div className="mt-1 font-mono text-base font-semibold">{formatPercent(results.percentOfSeptemberCliffAbsorbed)}</div>
                      <div className="mt-1 text-[9px] leading-tight text-muted">{formatXpl(assumptions.currentLockedXpl)} ÷ {formatXpl(assumptions.septemberCliffXpl)} one-time cliff</div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-line/80 bg-black/25 p-2 shadow-inset sm:p-4">
                    <TokenomicsChart
                      data={supplyScenarios}
                      monthlyUnlock={assumptions.monthlyEcosystemUnlockXpl}
                      septemberCliff={assumptions.septemberCliffXpl}
                      currentEquivalentUsers={currentEquivalentUsers}
                      currentLockedXpl={assumptions.currentLockedXpl}
                    />
                  </div>
                </Card>
                <Card className="overflow-hidden"><div className="px-5 pb-2 pt-5"><h3 className="text-sm font-semibold">Adoption scenarios</h3></div><ScenarioTable rows={supplyScenarios} /></Card>
                <div className="grid gap-3 lg:grid-cols-2">
                  <RiskNote tone="info">Treasury purchases for cashback are modeled as an assumption, not a formal buyback commitment.</RiskNote>
                  <RiskNote>The US public sale unlock amount is not publicly broken out.</RiskNote>
                </div>
              </div>
            ) : null}
          </section>

          <footer className="mt-12 flex justify-center border-t border-line pt-6">
            <a href="https://x.com/bimxbb" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-[#78938c] hover:text-white">Tool made by <span className="font-medium text-brand">@bimxbb</span><ExternalLink className="h-3 w-3" /></a>
          </footer>
        </div>
      </main>
    </TooltipProvider>
  );
}
