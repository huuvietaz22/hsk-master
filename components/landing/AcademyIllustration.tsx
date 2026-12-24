import { useId } from "react";

/** Bầu trời Thượng Hải mở ra từ những trang sách. */
export function AcademyIllustration() {
  const id = useId().replaceAll(":", "");
  const paint = (key: string) => `url(#${id}-${key})`;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 550 418" fill="none" className="block h-auto w-full select-none">
      <defs>
        <linearGradient id={`${id}-sky`} x1=".15" y1="0" x2=".7" y2="1">
          <stop stopColor="#4338CA" /><stop offset=".48" stopColor="#797AF5" /><stop offset="1" stopColor="#D4D5FF" />
        </linearGradient>
        <linearGradient id={`${id}-cover`} x1="0" x2="1" y1="0" y2=".4">
          <stop stopColor="#312E81" /><stop offset=".46" stopColor="#4F46E5" /><stop offset="1" stopColor="#3730A3" />
        </linearGradient>
        <linearGradient id={`${id}-leaf`} x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="#EFF3FF" /><stop offset=".55" stopColor="#fff" /><stop offset="1" stopColor="#D6DCFF" />
        </linearGradient>
        <pattern id={`${id}-windows`} width="11" height="14" patternUnits="userSpaceOnUse"><rect width="5" height="7" rx="1" fill="#E0E7FF" opacity=".62" /></pattern>
        <clipPath id={`${id}-arch`}><path d="M90 333V203a185 185 0 1 1 370 0v130Z" /></clipPath>
        <filter id={`${id}-shadow`} x="-30%" y="-35%" width="170%" height="200%"><feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#312E81" floodOpacity=".18" /></filter>
        <g id={`${id}-page`}>
          <path d="M275 364Q194 327 42 353L87 258Q184 233 275 291Z" fill="#ABB5F9" />
          <path d="M275 356Q194 317 47 345L89 252Q184 226 275 291Z" fill="#E0E7FF" />
          <path d="M275 350Q184 308 54 337L91 249Q201 215 275 289Z" fill="#B9C4FF" />
          <path d="M275 347Q197 302 57 330L93 242Q205 218 275 285Z" fill={paint("leaf")} />
          <path d="M275 347Q207 285 78 305l29-80q106-3 168 60Z" fill={paint("leaf")} stroke="#E0E7FF" />
          <path d="M124 246q79-1 129 41m-135-27q80-3 129 37m-135-23q65-2 99 14" stroke="#C7D2FE" strokeWidth="4" strokeLinecap="round" />
        </g>
        <path id={`${id}-spark`} d="M0-12Q1 0 11 0Q1 1 0 12Q-1 1-11 0Q-1-1 0-12" />
      </defs>
      <ellipse cx="275" cy="377" rx="218" ry="21" fill="#6366F1" opacity=".13" />
      <path d="M79 214a196 196 0 0 1 392-17" stroke="var(--brand)" opacity=".3" strokeDasharray="3 7" strokeWidth="2" />
      <g clipPath={paint("arch")}>
        <rect x="88" y="13" width="380" height="322" fill={paint("sky")} />
        <circle cx="337" cy="145" r="64" fill="#FFF" opacity=".13" />
        <circle cx="337" cy="145" r="48" fill="#FDE68A" />
        <path d="M264 164h62c0-9-8-15-18-14-5-18-32-19-38 0-14-6-29 2-30 14Z M95 133h114a18 18 0 0 0-20-13c-8-28-47-29-57-3q-24-4-37 16" fill="#E0E7FF" opacity=".85" />
        <path d="M85 312v-94h40v-24h45v-28h28v50h45v-28h33v9h13v-19h35v48h25v-56h34v25h28v-39h35v33h22v123Z" fill="#B2B9FF" />
        <path d="M116 275v-73l32-20 21 12v81m97 0V163l27-12v124m91 0v-75l42-25v100" fill="#777BE5" />
        <path d="M122 205h34v66h-34zm151-39h15v104h-15zm121 39h27v60h-27z" fill={paint("windows")} />
        <path d="m304 277 13-145 35-25 10 170" fill="#4F46C6" />
        <path d="m325 142 19-14 2 30h-22z" fill="#FEE79E" />
        <path d="M317 168h31v101h-31z" fill={paint("windows")} />
        <path d="M366 265q14-112 10-178l16 11q23 83 7 167" fill="#3730A3" />
        <path d="M382 108q13 58 3 137m6-105q7 47 1 100" stroke="#9DA8FF" strokeWidth="3" />
        <g stroke="#3730A3" strokeLinecap="round">
          <path d="M222 271V66m-12 198 12-142 13 146m-35-4 22-59 27 62" strokeWidth="7" />
          <path d="M222 85V43" strokeWidth="2.5" />
          <path d="M212 94h20m-26 80h32" strokeWidth="5" />
        </g>
        <circle cx="222" cy="109" r="13" fill="#FBBF24" stroke="#3730A3" strokeWidth="5" />
        <circle cx="222" cy="205" r="28" fill="#A5B4FC" stroke="#3730A3" strokeWidth="6" />
        <path d="M194 205h56m-51-12h46m-46 24h46" stroke="#3730A3" strokeWidth="4" />
        <path d="M218 183q-15 22 0 44" stroke="#FFFFFF" strokeWidth="4" opacity=".8" />
        <path d="M70 292v-56l35-17 15 38 14-21 20 22 42-15 20 11 55-24 14 17 32-10 38 18 48-24 23 15 27-19 13 20v45" fill="#3730A3" />
        <use href={`#${id}-spark`} x="274" y="79" fill="white" />
        <use href={`#${id}-spark`} x="160" y="166" fill="white" />
        <path d="M260 107c8-2 13 0 16 5 3-7 8-10 13-11M299 75q8-1 12 5 4-8 14-9" stroke="#E0E7FF" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g filter={paint("shadow")}>
        <path d="M20 355 72 250q113-28 203 41 102-67 203-41l52 105v9q0 8-9 7-121-20-217 7-27 19-58 0-98-26-216-7-10 1-10-8Z" fill={paint("cover")} />
        <path d="M27 356q133-24 229 10 20 11 38 0 103-33 227-10" stroke="#818CF8" strokeWidth="4" />
        <use href={`#${id}-page`} /><use href={`#${id}-page`} transform="translate(550 0) scale(-1 1)" />
        <path d="M344 304q13-6 26-7l41 89-22-5-13 17Z" fill="#10B981" />
        <path d="M344 304q13-6 26-7l12 26-27 5Z" fill="#059669" />
      </g>
      <g transform="rotate(-7 105 157)" filter={paint("shadow")}>
        <path d="M51 100h92q19 0 19 19v61q0 18-19 18h-7l4 21-31-21H51q-19 0-19-18v-61q0-19 19-19" fill="white" />
        <text x="97" y="134" textAnchor="middle" fontSize="16" fontWeight="600" fill="#4F46E5">nǐ hǎo</text>
        <text x="97" y="178" textAnchor="middle" lang="zh-CN" fontSize="41" fontWeight="700" fill="#1E1B4B">你好</text>
      </g>
      <g transform="rotate(8 445 210)" filter={paint("shadow")}>
        <rect x="406" y="182" width="103" height="64" rx="23" fill="#059669" />
        <path d="M425 211v6m11-15v24m11-29v34m11-25v16m11-25v34m11-28v22m11-14v6" stroke="white" strokeWidth="5" strokeLinecap="round" />
      </g>
      <path d="M452 153q68-33 43-57c-22-20-33 21-9 19q26-2 24-32" stroke="#818CF8" strokeWidth="2.5" strokeDasharray="5 6" strokeLinecap="round" />
      <g transform="rotate(-12 480 53)">
        <path d="m431 50 99-24-47 64-14-23Z" fill="#FBBF24" /><path d="m469 67 61-41-49 47-16 14Z" fill="#D97706" /><path d="m530 26-47 64-9-20Z" fill="#FDE68A" />
      </g>
      <use href={`#${id}-spark`} x="64" y="232" fill="#F59E0B" />
      <use href={`#${id}-spark`} x="474" y="277" fill="#818CF8" />
      <use href={`#${id}-spark`} x="127" y="68" fill="#10B981" />
    </svg>
  );
}
