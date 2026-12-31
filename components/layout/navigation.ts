import { BookOpen, BriefcaseBusiness, ClipboardList, LayoutGrid, BookOpenText, MessagesSquare, ShieldCheck, Trophy, UserRound } from "lucide-react";

export const profileLink = { href: "/profile", label: "Hồ sơ cá nhân", icon: UserRound };
export const adminLink = { href: "/admin", label: "Quản trị", icon: ShieldCheck };

export const navigation = [
  { href: "/", label: "Tổng quan", short: "Tổng quan", icon: LayoutGrid },
  { href: "/hsk", label: "Lộ trình HSK", short: "Lộ trình", icon: BookOpen },
  { href: "/exam", label: "Phòng thi", short: "Phòng thi", icon: ClipboardList },
  { href: "/office", label: "Văn phòng", short: "Văn phòng", icon: BriefcaseBusiness },
  { href: "/interview", label: "Phỏng vấn AI", short: "Phỏng vấn", icon: MessagesSquare },
  { href: "/toolbox", label: "Tra cứu", short: "Tra cứu", icon: BookOpenText },
  { href: "/leaderboard", label: "Xếp hạng", short: "Xếp hạng", icon: Trophy },
];
