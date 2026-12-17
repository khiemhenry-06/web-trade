import {
  Award,
  BookOpen,
  ChartNoAxesCombined,
  CheckCheck,
  ClipboardCheck,
  Crown,
  Flame,
  Gem,
  Goal,
  GraduationCap,
  LibraryBig,
  LineChart,
  PencilRuler,
  ScrollText,
  ShieldCheck,
  Sparkle,
  Target,
  Telescope,
  Trophy,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { Local } from "@/engine/core/types";

type Progress = {
  progress: Record<string, number>;
  lessons: string[];
  xp: number;
  streak: number;
};
type Badge = {
  title: Local;
  task: Local;
  icon: LucideIcon;
  goal: number;
  key: string;
  count: (s: Progress) => number;
  href: string;
};
const L = (vi: string, en: string): Local => ({ vi, en });
const events = (event: string) => (state: Progress) => state.progress[event] ?? 0;
const studied = (slug: string) => (state: Progress) => Number(state.lessons.includes(slug));
const lessons = (s: Progress) => s.lessons.length;
const longest = (s: Progress) => Math.max(s.progress.longestStreak || 0, s.streak);
const xp = (s: Progress) => s.xp;

export const badges: Badge[] = [
  {
    key: "first",
    title: L("Mở trang mới", "First page"),
    task: L("Hoàn thành bài đầu tiên", "Complete one lesson"),
    goal: 1,
    count: lessons,
    icon: BookOpen,
    href: "/learn",
  },
  {
    key: "zones",
    title: L("Đọc vùng giá", "Zone reader"),
    task: L("Học hỗ trợ và kháng cự", "Complete support and resistance"),
    goal: 1,
    count: studied("support-resistance"),
    icon: Telescope,
    href: "/learn/support-resistance",
  },
  {
    key: "risk",
    title: L("Khiên bảo vệ", "Safety shield"),
    task: L("Học quản lý vốn", "Complete risk and position size"),
    goal: 1,
    count: studied("risk"),
    icon: ShieldCheck,
    href: "/learn/risk",
  },
  {
    key: "chapter",
    title: L("Vững nền tảng", "Steady start"),
    task: L("Hoàn thành 4 bài", "Finish 4 lessons"),
    goal: 4,
    count: lessons,
    icon: GraduationCap,
    href: "/learn",
  },
  {
    key: "half",
    title: L("Nửa chặng đường", "Halfway there"),
    task: L("Hoàn thành 8 bài", "Finish 8 lessons"),
    goal: 8,
    count: lessons,
    icon: LibraryBig,
    href: "/learn",
  },
  {
    key: "all",
    title: L("Tốt nghiệp", "Graduate"),
    task: L("Hoàn thành 16 bài", "Finish all 16 lessons"),
    goal: 16,
    count: lessons,
    icon: Crown,
    href: "/learn",
  },
  {
    key: "quiz",
    title: L("Thử sức", "First challenge"),
    task: L("Làm 1 quiz trên biểu đồ", "Take a chart quiz"),
    goal: 1,
    count: events("quiz"),
    icon: Target,
    href: "/trade?quiz=trend&method=marketStructure",
  },
  {
    key: "quiz5",
    title: L("Tập trung", "In focus"),
    task: L("Làm 5 quiz trên biểu đồ", "Take 5 chart quizzes"),
    goal: 5,
    count: events("quiz"),
    icon: Goal,
    href: "/trade?quiz=entry&method=supportResistance",
  },
  {
    key: "draw",
    title: L("Nét vẽ đầu", "First mark"),
    task: L("Thực hành vẽ vùng", "Practice drawing zones"),
    goal: 1,
    count: events("draw"),
    icon: PencilRuler,
    href: "/trade",
  },
  {
    key: "strategy",
    title: L("Tự lập quy tắc", "Rule maker"),
    task: L("Lưu một chiến lược", "Save a strategy"),
    goal: 1,
    count: events("strategy"),
    icon: Workflow,
    href: "/builder",
  },
  {
    key: "backtest",
    title: L("Nhà thực nghiệm", "Experimenter"),
    task: L("Chạy một backtest", "Run a backtest"),
    goal: 1,
    count: events("backtest"),
    icon: ChartNoAxesCombined,
    href: "/backtest",
  },
  {
    key: "compare",
    title: L("Đối chiếu", "Cross-check"),
    task: L("Chạy 5 backtest", "Run 5 backtests"),
    goal: 5,
    count: events("backtest"),
    icon: ClipboardCheck,
    href: "/backtest",
  },
  {
    key: "trade",
    title: L("Lệnh đầu tiên", "First simulation"),
    task: L("Thực hành 1 lệnh mô phỏng", "Practice with one demo trade"),
    goal: 1,
    count: events("trade"),
    icon: ScrollText,
    href: "/trade",
  },
  {
    key: "practice",
    title: L("Luyện tay", "Hands on"),
    task: L("Thực hành 10 lệnh mô phỏng", "Practice with 10 demo trades"),
    goal: 10,
    count: events("trade"),
    icon: LineChart,
    href: "/trade",
  },
  {
    key: "win",
    title: L("Kết quả dương", "Positive finish"),
    task: L("Có 1 lệnh mô phỏng có lời", "Close 1 profitable demo trade"),
    goal: 1,
    count: events("win"),
    icon: Award,
    href: "/trade",
  },
  {
    key: "streak2",
    title: L("Trở lại", "Welcome back"),
    task: L("Học 2 ngày liên tiếp", "Learn 2 days in a row"),
    goal: 2,
    count: longest,
    icon: CheckCheck,
    href: "/learn",
  },
  {
    key: "streak7",
    title: L("Không ngắt nhịp", "Seven in a row"),
    task: L("Học 7 ngày liên tiếp", "Learn 7 days in a row"),
    goal: 7,
    count: longest,
    icon: Flame,
    href: "/learn",
  },
  {
    key: "xp50",
    title: L("Khởi động", "Warming up"),
    task: L("Tích lũy 50 XP", "Earn 50 XP"),
    goal: 50,
    count: xp,
    icon: Sparkle,
    href: "/learn",
  },
  {
    key: "xp200",
    title: L("Chăm chỉ", "Dedicated"),
    task: L("Tích lũy 200 XP", "Earn 200 XP"),
    goal: 200,
    count: xp,
    icon: Gem,
    href: "/learn",
  },
  {
    key: "xp500",
    title: L("Người dẫn đường", "Trailblazer"),
    task: L("Tích lũy 500 XP", "Earn 500 XP"),
    goal: 500,
    count: xp,
    icon: Trophy,
    href: "/learn",
  },
];

export function levelOf(total: number) {
  return {
    level: 1 + Math.floor(total / 100),
    progress: total % 100,
    left: 100 - (total % 100),
  };
}
