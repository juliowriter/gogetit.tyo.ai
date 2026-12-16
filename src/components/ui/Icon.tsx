import {
  AlarmClock, AudioLines, Bot, Globe, KeyRound, BatteryLow, Briefcase, BriefcaseBusiness, CalendarSync, ChartNoAxesCombined, Cloud, CloudLightning, CloudRain,
  CloudSun, Coins, Compass, FilePen, FileUser, Gift, GraduationCap, HandHeart, HeartPulse, House, IdCard, Languages, Laptop,
  Ellipsis, MessageCircleHeart, MessagesSquare, TrendingUp, Mountain, Palmtree, PiggyBank, Rocket, Search, Sparkles, Store, Sun, Sunrise, Target, Users,
  Wallet, type LucideIcon,
} from "lucide-react";

/**
 * Icons by id (Lucide). The generated Recraft set is kept in public/icons/{id}.svg (scripts/icons) in case we go back:
 * to switch, render <img src={`/icons/${id}.svg`}> here instead.
 */
const MAP: Record<string, LucideIcon> = {
  "track-job": Briefcase,
  "track-start_business": Rocket,
  "track-grow_business": ChartNoAxesCombined,
  "track-debt": Wallet,
  "track-home": House,
  "track-health": HeartPulse,
  "track-english": Languages,
  "track-family": Users,
  "track-faith": Sunrise,
  "track-other": Sparkles,
  "situation-employed": IdCard,
  "situation-self_employed": Laptop,
  "situation-business_owner": Store,
  "situation-unemployed": Search,
  "situation-student": GraduationCap,
  "situation-home": House,
  "situation-retired": Palmtree,
  "year2026-1": CloudLightning,
  "year2026-2": CloudRain,
  "year2026-3": Cloud,
  "year2026-4": CloudSun,
  "year2026-5": Sun,
  "blocker-time": AlarmClock,
  "blocker-money": Coins,
  "blocker-focus": Target,
  "blocker-know_how": Compass,
  "blocker-health": BatteryLow,
  "blocker-family": Users,
  "blocker-fear": Mountain,
  "blocker-none": TrendingUp,
  "blocker-other": Ellipsis,
  "benefit-coach": MessageCircleHeart,
  "benefit-voice": AudioLines,
  "benefit-replan": CalendarSync,
  "benefit-job_assistant": FileUser,
  "benefit-resume": FilePen,
  "benefit-business_site": BriefcaseBusiness,
  "benefit-english": MessagesSquare,
  "benefit-money_playbook": PiggyBank,
  "benefit-accountability": HandHeart,
  "benefit-founding": Gift,
  "benefit-job_us": FileUser,
  "benefit-job_br": FilePen,
  "benefit-business_online": Globe,
  "benefit-business_ai": Bot,
  "benefit-debt": PiggyBank,
  "benefit-home": KeyRound,
};

/** Decorative icon in the brand blue. `eager` is kept for API compatibility with the image-based version. */
export function Icon({ id, size = 32, className = "" }: { id: string; size?: number; className?: string; eager?: boolean }) {
  const C = MAP[id] ?? Sparkles;
  return <C aria-hidden size={size} strokeWidth={size >= 40 ? 1.6 : 1.9} className={`shrink-0 text-brand-500 ${className}`} />;
}
