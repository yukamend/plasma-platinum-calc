"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;
export function TooltipContent({ children, ...props }: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={8}
        className="z-50 max-w-[260px] rounded-lg border border-line bg-panel px-3 py-2 text-xs leading-relaxed text-ink shadow-2xl"
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="fill-panel" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}
