import React from 'react'

export default function Horn() {
  const tubes = [
    'M44 76 L255 76 C282 76 281 111 255 111 L104 111 C75 111 74 148 105 148 L214 148 C249 148 249 119 219 119 L159 119',
    'M161 81 V129 Q161 139 172 139 H182 Q192 139 192 127 V86',
    'M186 78 V120 Q186 129 196 129 H206 Q217 129 217 118 V78',
    'M100 97 L245 97'
  ]
  return <svg className="horn" aria-hidden="true" viewBox="0 0 430 185" fill="none">
    <defs>
      <linearGradient id="metal" x2=".28" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#79501d"/><stop offset=".23" stopColor="#edc072"/><stop offset=".44" stopColor="#996020"/><stop offset=".67" stopColor="#ffde91"/><stop offset="1" stopColor="#80501b"/></linearGradient>
      <linearGradient id="bell" x1="0" x2=".15" y2="1"><stop stopColor="#eed299"/><stop offset=".28" stopColor="#c3974a"/><stop offset=".46" stopColor="#ffdc8d"/><stop offset=".57" stopColor="#f4bc60"/><stop offset=".75" stopColor="#ad702b"/><stop offset="1" stopColor="#795020"/></linearGradient>
    </defs>
    <g transform="rotate(-8 215 92)" strokeLinejoin="round">
      {tubes.map(d => <g key={d}><path d={d} stroke="#7d572c" strokeWidth="10"/><path d={d} stroke="url(#metal)" strokeWidth="8"/><path d={d} stroke="#ffe0a0" opacity=".58" strokeWidth="1.4" transform="translate(0 -2)"/></g>)}
      <path d="M92 93 C253 90 303 92 368 37 Q378 75 368 132 C298 95 241 100 92 101Z" fill="url(#bell)" stroke="#d7a653"/>
      <ellipse cx="369" cy="84" rx="9" ry="48" fill="#946329" stroke="#f6d08a" strokeWidth="3"/>
      {[146,174,202].map(x => <g key={x}><path d={`M${x} 61V45`} stroke="#d2c8a9" strokeWidth="5"/><rect x={x-9} y="61" width="18" height="62" rx="5" fill="url(#metal)" stroke="#e3b564"/><rect x={x-10} y="58" width="20" height="7" rx="2" fill="#d9b367"/><rect x={x-10} y="40" width="20" height="6" rx="3" fill="#f2d59b"/></g>)}
      <path d="M28 66 Q40 66 44 72 L62 73 V79 L44 80 Q38 85 28 85Z" fill="url(#metal)"/><rect x="25" y="65" width="6" height="21" rx="3" fill="#ddd1ae"/>
    </g>
  </svg>
}
