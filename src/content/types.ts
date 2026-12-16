import type { Edition, Locale } from "@/domain/types";

export type T = { en: string; pt: string };
export const tr = (t: T, l: Locale) => t[l];

export interface Option {
  id: string;
  label: T;
  icon?: string; // public/icons/{icon}.svg
  hint?: T;
  editions?: Edition[];
}

export type QuestionKind = "single" | "multi" | "text" | "voice" | "month";

export interface Question {
  id: string;
  kind: QuestionKind;
  prompt: T;
  help?: T;
  options?: Option[];
  /** Edition-specific options (money ranges etc). */
  optionsByEdition?: Partial<Record<Edition, Option[]>>;
  optional?: boolean;
  placeholder?: T;
  max?: number; // multi max picks
  /** Sensitive (money, debt, family): shows "Private. Only you see this." and never leaves the plan. */
  private?: boolean;
}
