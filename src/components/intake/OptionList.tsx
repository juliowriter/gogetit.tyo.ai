"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Locale } from "@/domain/types";
import type { Option } from "@/content/types";
import { Icon } from "@/components/ui/Icon";

export function OptionList({
  options, locale, value, multi, onPick,
}: {
  options: Option[];
  locale: Locale;
  value: string | string[] | undefined;
  multi?: boolean;
  onPick: (id: string) => void;
}) {
  const selected = (id: string) => (Array.isArray(value) ? value.includes(id) : value === id);
  return (
    <ul className="flex flex-col gap-2.5" role={multi ? "group" : "radiogroup"}>
      {options.map((o) => {
        const on = selected(o.id);
        return (
          <li key={o.id}>
            <button
              type="button"
              role={multi ? "checkbox" : "radio"}
              aria-checked={on}
              onClick={() => onPick(o.id)}
              className={cn(
                "flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 bg-white px-4 py-3 text-left text-[17px] font-medium shadow-sm transition-[transform,border-color,background-color] duration-150 active:scale-[0.985]",
                on ? "border-brand-500 bg-brand-50" : "border-transparent ring-1 ring-ink/10 hover:ring-ink/20",
              )}
            >
              {o.icon && <span className="grid size-10 place-items-center rounded-xl bg-brand-50"><Icon id={o.icon} size={22} /></span>}
              <span className="flex-1">
                {o.label[locale]}
                {o.hint && <span className="block text-sm font-normal text-ink/50">{o.hint[locale]}</span>}
              </span>
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors",
                  multi && "rounded-md",
                  on ? "border-brand-500 bg-brand-500 text-white" : "border-ink/15",
                )}
                aria-hidden
              >
                {on && <Check className="size-4" strokeWidth={3} />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
