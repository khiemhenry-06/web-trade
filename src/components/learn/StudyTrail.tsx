export function StudyTrail() {
  return (
    <svg width="300" height="176" viewBox="0 0 300 176" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="trailPeak" x1="0" y1="0" x2=".3" y2="1">
          <stop stopColor="#BDABFF" />
          <stop offset="1" stopColor="#6846D9" />
        </linearGradient>
        <linearGradient id="trailMap" x1=".3" y1=".2" x2=".5" y2="1">
          <stop stopColor="#65E7DF" />
          <stop offset="1" stopColor="#228FC2" />
        </linearGradient>
        <linearGradient id="trailFlag" x1=".2" y1=".2" x2=".7" y2=".8">
          <stop stopColor="#FFF096" />
          <stop offset="1" stopColor="#FFB223" />
        </linearGradient>
      </defs>
      <circle cx="158" cy="95" r="78" fill="#9273F7" fillOpacity=".18" />
      <circle cx="158" cy="95" r="64" fill="#9273F7" fillOpacity=".17" />
      <path d="M44 138 181 96 266 123 131 171Z" fill="#372685" fillOpacity=".38" />
      <path d="m35 118 151-37 83 27v9l-135 43-99-32z" fill="#4630A5" />
      <path d="m35 118 144-36 90 26-135 43z" fill="url(#trailPeak)" />
      <path d="m150 102 49-67 48 69-54 16z" fill="#5C41CA" />
      <path d="M199 35 193 120 150 102Z" fill="url(#trailPeak)" />
      <path d="m184 56 15-21 16 23-12-3-7 6-3-7z" fill="#F6F1FF" />
      <path d="M199 35V7" stroke="#FBF5FF" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M201 7q13-6 25 0-3 4 0 12-10-5-25 0z" fill="url(#trailFlag)" />
      <path d="m61 114 55-49 48 49-47 15z" fill="#2571AF" />
      <path d="m61 114 55-49 1 64z" fill="url(#trailMap)" />
      <path d="m98 81 18-16 16 17-11-4-5 7-7-6z" fill="white" />
      <path
        d="M135 143c30-10 75-8 45-22-19-9-43-16-20-28l24-14 4-7"
        stroke="#F7EDFF"
        strokeWidth="3"
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
      <g transform="rotate(-10 83 80)">
        <ellipse cx="83" cy="116" rx="28" ry="5" fill="#281E80" fillOpacity=".3" />
        <rect x="65" y="97" width="13" height="16" rx="6.5" fill="#A9B9F8" />
        <rect x="86" y="97" width="13" height="16" rx="6.5" fill="#A9B9F8" />
        <rect x="60" y="72" width="45" height="31" rx="14" fill="white" />
        <path d="M82 52V40" stroke="#C2CDFF" strokeWidth="4" />
        <circle cx="82" cy="37" r="6" fill="url(#trailFlag)" />
        <rect x="50" y="49" width="65" height="40" rx="16" fill="#AFBEF4" />
        <rect x="50" y="45" width="65" height="40" rx="16" fill="#F0F7FF" />
        <rect x="57" y="52" width="51" height="26" rx="11" fill="#242350" />
        <path d="M68 65q4-8 8 0m14 0q4-8 8 0" stroke="#50FADC" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M79 69q4 5 8 0" stroke="#9FFAFF" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M49 84Q36 88 42 96M114 84q14-2 14-13"
          stroke="white"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path d="m77 94 4-3 3 2 5-4" stroke="#815FFF" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <path
        d="m145 21 3 8 8 3-8 3-3 8-3-8-8-3 8-3zM248 49l3 6 6 3-6 3-3 6-3-6-6-3 6-3zM37 37l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
        fill="url(#trailFlag)"
      />
      <circle cx="116" cy="19" r="3" fill="#5ADFD5" />
      <circle cx="262" cy="85" r="3" fill="#AC97FF" />
    </svg>
  );
}
