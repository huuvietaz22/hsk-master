/** Tranh nền sơn thủy: các lớp núi, mặt hồ, rặng thông và tháp. */
export function InkLandscape() {
  return (
    <svg aria-hidden="true" viewBox="0 0 650 300" preserveAspectRatio="xMaxYMax slice"
      className="pointer-events-none absolute right-0 bottom-0 h-[68%] w-full text-[var(--landscape-ink)] min-[440px]:h-[82%] sm:h-full">
      <defs>
        <linearGradient id="mist" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".5" /><stop offset="1" stopColor="currentColor" stopOpacity=".02" />
        </linearGradient>
        <linearGradient id="wash" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".95" /><stop offset="1" stopColor="currentColor" stopOpacity=".38" />
        </linearGradient>
        <filter id="ink-edge" x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".055 .09" numOctaves="4" result="fiber" seed="7" />
          <feDisplacementMap in="SourceGraphic" in2="fiber" scale="13" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="paper-grain"><feTurbulence baseFrequency=".59" numOctaves="3" stitchTiles="stitch" /></filter>
        <path id="pine" d="M0 0l1-14-8 1 5-4-8 1 8-5-5 1 6-5-3 1 5-9 2 7 4 3-3 1 5 4-5-1 7 5-8-1L3 0Z" />
        <g id="copse">
          <use href="#pine" transform="translate(0 0) scale(.52)" />
          <use href="#pine" transform="translate(6 0) scale(.33 .7)" />
          <use href="#pine" transform="translate(13 -1) scale(.6 .95)" />
          <use href="#pine" transform="translate(19 -3) scale(.48 .55)" />
          <use href="#pine" transform="translate(24 0) scale(.38 .78)" />
        </g>
        <path id="roof" d="M-34-6Q-21 1-5-10H5Q21 1 34-6Q28 1 15 2H-15Q-28 1-34-6Z" />
      </defs>
      <circle cx="436" cy="89" r="41" fill="var(--landscape-sun)" opacity=".89" />
      <g filter="url(#ink-edge)" fill="url(#mist)">
        <path d="M50 244L250 142 300 147 366 99 394 108 402 124 451 142 494 118 526 125 566 85 601 64 665 115V229Z" opacity=".52" />
        <path d="M65 255L296 196 324 169 335 170 368 146 397 133 420 146 449 158 476 171 513 164 566 139 620 121 669 84V222Z" opacity=".73" />
        <path d="M310 229L395 193 436 188 456 170 470 172 483 161 498 168 532 157 568 163 644 96 670 93V222Z" />
        <path d="M10 258L250 193 295 170 326 191 353 194 403 223 422 229 171 261Z" opacity=".84" />
      </g>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.45" opacity=".8">
        <path d="M363 67q5-1 9 4 1-5 7-7m-34 18q3-1 6 2 0-3 5-5m17 9q2 0 5 3 1-4 4-5m88-36q3-1 5 2 2-4 6-4" />
      </g>
      <path d="M240 256h146m-67-14h52m-19-5h85m-54 10h24m60-11h32m-11 14h62m-129 11h71m-103 8h59m-85 14h148m-41-9h76" fill="none" stroke="currentColor" opacity=".18" />
      <g fill="currentColor" opacity=".9">
        <g transform="translate(544 198)">
          <path d="M-18 1v-18h36V1zm4-19v-14h28v14zm2-16v-14h24v14zm3-15v-15H9v15zM-2-71l2-17 2 17z" />
          <use href="#roof" y="-16" /><use href="#roof" transform="translate(0 -32) scale(.86 1)" />
          <use href="#roof" transform="translate(0 -48) scale(.72 1)" />
          <path d="M-20-68q11 4 20-10 9 14 20 10-6 6-20 6t-20-6" />
          <path d="M-13 -4v-7m6 7v-7M0-4v-7m7 7v-7m6 7v-7M-9-21v-5m6 5v-5m6 5v-5m6 5v-5M-6-37v-5m6 5v-5m6 5v-5M-3-53v-5m6 5v-5" stroke="var(--landscape-paper)" strokeWidth="2.5" opacity=".76" />
        </g>
        <use href="#copse" transform="translate(481 211) scale(.8)" />
        <use href="#copse" transform="translate(498 202) scale(.93 1.2)" />
        <use href="#copse" transform="translate(567 205) scale(1.3 1.7)" />
        <use href="#copse" transform="translate(601 197) scale(1.5 1.3)" />
        <path d="M432 228q49-21 62-23l15-8 39-3 12 4 14-4 27-4 72-53v86l-123-4-33 5Z" filter="url(#ink-edge)" fill="url(#wash)" />
        <path d="M396 252q20 5 43-1l-7 5-26 1zm20 0v-5h9l3 5zm-6 0 1-7 3 7z" />
        <circle cx="411" cy="244" r="1.6" />
        <path d="M413 247l-14 12" stroke="currentColor" strokeWidth=".85" />
        <use href="#copse" transform="translate(545 291) scale(1.65 1.9)" />
        <use href="#copse" transform="translate(588 264) scale(1.3 1.7)" />
        <use href="#copse" transform="translate(620 244) scale(1.7 2.65)" />
        <path d="M412 310l58-13 27-1 25-11 26 1 17-8 19-4 11-19 26-2 32-39 12 5v96Z" filter="url(#ink-edge)" />
      </g>
      <rect width="100%" height="100%" opacity=".09" filter="url(#paper-grain)" />
    </svg>
  );
}
