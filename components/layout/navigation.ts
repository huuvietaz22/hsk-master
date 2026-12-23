import { BookOpen, BriefcaseBusiness, ClipboardList, LayoutGrid, BookOpenText } from "lucide-react";

export const navigation = [
  { href: "/", label: "Tổng quan", short: "Tổng quan", icon: LayoutGrid },
  { href: "/hsk", label: "Lộ trình HSK", short: "Lộ trình", icon: BookOpen },
  { href: "/exam", label: "Phòng thi", short: "Phòng thi", icon: ClipboardList },
  { href: "/office", label: "Văn phòng", short: "Văn phòng", icon: BriefcaseBusiness },
  { href: "/toolbox", label: "Tra cứu", short: "Tra cứu", icon: BookOpenText },
];
