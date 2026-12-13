const parcel = (
  <>
    <path fill="#F87C56" d="M4 10 18 3l14 7v16l-14 7-14-7z" />
    <path fill="#FFB397" d="m4 10 14-7 14 7-14 7z" />
    <path fill="#F36338" d="m18 17 14-7v16l-14 7z" />
    <path fill="#FFF0CF" d="m10 7 5-2.5 14 7v7l-5 2.5v-7z" />
    <path stroke="white" strokeWidth="2" d="m8 22 6 3" />
  </>
);
const vanBody = (
  <>
    <path fill="#F87C56" d="M2 10q0-2 2-2h17v19H2z" />
    <path fill="#FFAC8D" d="M21 14h7l6 8v5H21z" />
    <path fill="#fff" d="M24 16h3l4 6h-7z" />
    <g fill="#35363A">
      <circle cx="9" cy="27" r="4" />
      <circle cx="27" cy="27" r="4" />
    </g>
  </>
);
const symbols = {
    date: (
      <>
        <rect x="3" y="6" width="30" height="27" rx="4" fill="#E9EAEF" />
        <path fill="#F87C56" d="M3 10q0-4 4-4h22q4 0 4 4v5H3z" />
        <path stroke="#56585C" strokeWidth="3" strokeLinecap="round" d="M11 4v5m14-5v5" />
        <path stroke="#35363A" strokeWidth="3" d="m12 23 4 4 8-8" />
      </>
    ),
    cargo: parcel,
    포장이사: parcel,
    반포장이사: (
      <>
        <path fill="#50A698" d="M7 13h22v17H7z" />
        <path fill="#99D9C8" d="M7 13 2 6h12l4 7 5-7h11l-5 7z" />
        <path fill="#268777" d="M19 13h10v17H19z" />
        <path fill="white" d="M10 19h6v3h-6z" />
      </>
    ),
    일반이사: (
      <>
        <rect x="10" y="7" width="18" height="17" rx="2" fill="#89ABF6" />
        <path fill="#D4E1FD" d="M17 7h5v8h-5z" />
        <path fill="none" stroke="#4269AC" strokeWidth="3" d="M1 5h5l3 21h23" />
        <circle cx="12" cy="30" r="3" fill="#35363A" />
        <circle cx="27" cy="30" r="3" fill="#35363A" />
      </>
    ),
    '단순 운송': vanBody,
    보관이사: (
      <>
        <path fill="#EAA53D" d="M3 14 18 4l15 10v17H3z" />
        <path fill="#FFF2D4" d="M9 16h18v15H9z" />
        <path fill="#CC8123" d="M11 23h6v8h-6zm8-4h6v12h-6z" />
      </>
    ),
    '상담 후 결정': (
      <>
        <path fill="#8C94A3" d="M3 15C3 0 33 0 33 15c0 10-9 14-18 13l-8 5 1-9q-5-3-5-9" />
        <path stroke="white" strokeWidth="3.5" strokeLinecap="round" d="M11 16h.1m6.9 0h.1m6.9 0h.1" />
      </>
    ),
    phone: (
      <path fill="currentColor" d="M8 4q2-1 3 1l4 7-4 4q3 6 9 9l4-4 7 4q2 1 1 3l-3 4C17 34 0 17 4 7z" />
    ),
  };
function pictogram(key) {
  return (
    <svg className="pictogram sg:block sg:shrink-0" width="20" height="20" viewBox="0 0 36 36" aria-hidden="true">
      {symbols[key]}
    </svg>
  );
}

// Larger illustrations share the line work and apricot truck of the opening screen.
// The small pictograms remain legible in compact summaries.
const movingBox = (
  <>
    <rect width="22" height="19" rx="2" fill="#ffb17e" />
    <path d="M0 6h22" />
    <path fill="#fff0ca" stroke="none" d="M8 1h6v9l-3-1-3 1z" />
    <path d="M4 14h5" strokeWidth="1.6" />
  </>
);
const packedBox = (x, y, scale = 1) => (
  <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>{movingBox}</g>
);
const wheels = (
  <>
    <g fill="#34363a">
      <circle cx="21" cy="48" r="6" />
      <circle cx="59" cy="48" r="6" />
    </g>
    <g fill="white" stroke="none">
      <circle cx="21" cy="48" r="2" />
      <circle cx="59" cy="48" r="2" />
    </g>
  </>
);
const truckBase = (
  <>
    <path fill="#f87c56" d="M8 38h37V25h14l11 13v10H8z" />
    <path fill="#e0f5ff" d="M51 29h6l7 9H51z" />
    <path d="M45 38v10m21-5h4" />
    {wheels}
  </>
);
const stepsScene = (
  <>
    <path fill="#bfd5f6" d="M7 53V42h16V31h16V20h15v33z" />
    <path d="M14 42h9V31h16V20h14" />
    {packedBox(16, 12, 0.86)}
  </>
);
const houseScene = (
  <>
    <path fill="#fff0df" d="M13 26 38 6l25 20v26H13z" />
    <path fill="#f87c56" d="M6 27 38 2l32 25-5 5L38 11 11 32z" />
    <path fill="#96d2c4" d="M28 52V32h17v20z" />
    <path d="M39 42h1" />
  </>
);
const illustrations = {
  에어컨: (
    <>
      <rect x="8" y="12" width="64" height="28" rx="7" fill="#e0eff5" />
      <path d="M14 31h52l-3 7H17z" fill="#9bc8cf" />
      <path d="M23 44q-3 4-2 8m17-8v9m14-9q3 4 2 8" stroke="#569ca8" />
      <path d="M56 21h6" />
    </>
  ),
  냉장고: (
    <>
      <rect x="23" y="3" width="34" height="50" rx="5" fill="#a6ded0" />
      <path d="M23 24h34M30 14v5m0 11v8M28 53v2m24-2v2" />
      <path d="m43 10 8 2-2 8-8-2z" fill="#fff0c9" />
    </>
  ),
  세탁기: (
    <>
      <rect x="20" y="6" width="40" height="47" rx="4" fill="#c0d9f7" />
      <path d="M20 18h40M26 12h8m17 0h3" />
      <circle cx="43" cy="12" r="2" fill="white" />
      <circle cx="40" cy="35" r="13" fill="white" />
      <path d="M31 35q4-5 9 0t9 0a9 9 0 0 1-18 0Z" fill="#87b8ed" />
    </>
  ),
  침대: (
    <>
      <rect x="12" y="10" width="56" height="31" rx="6" fill="#ffa284" />
      <rect x="18" y="19" width="20" height="13" rx="4" fill="#fff5e8" />
      <rect x="42" y="19" width="20" height="13" rx="4" fill="#fff5e8" />
      <path d="M12 30h56l5 10v9H7v-9z" fill="#ffce78" />
      <path d="M7 40h66M13 49v5m54-5v5" />
    </>
  ),
  소파: (
    <>
      <rect x="13" y="12" width="54" height="32" rx="8" fill="#ffa284" />
      <path d="M40 13v22" />
      <path d="M14 36h52v-5a5 5 0 0 1 10 0v17H4V31a5 5 0 0 1 10 0z" fill="#f87c56" />
      <path d="M12 49v5m56-5v5" />
      <path fill="#fff0c9" d="m20 22 12 2-2 11H18z" />
    </>
  ),
  liftRide: (
    <>
      <rect x="12" y="4" width="50" height="49" rx="4" fill="#94d3c4" />
      <path fill="#ecfaf7" d="M19 18h36v35H19z" />
      <path d="M37 18v35m-9-40 4-5 4 5m3-5 4 5 4-5" />
      <path d="M58 27v5" />
      {packedBox(43, 34)}
    </>
  ),
  ladder: (
    <>
      <path d="M12 37 65 4m-45 34L69 9" strokeWidth="3" />
      <path d="m24 30 3 4m6-10 3 4m6-10 3 4m6-10 3 4m6-10 3 4" />
      <path d="m24 26 21-13" strokeWidth="5" stroke="#f2ae45" />
      {packedBox(23, 7, 0.76)}
      <path d="M19 22h24v4H19z" fill="#ffcf74" />
      {truckBase}
    </>
  ),
  sky: (
    <>
      <path d="M21 38 10 12l42 15 9-12" strokeWidth="8" />
      <path d="M21 38 10 12l42 15 9-12" stroke="#83ace5" strokeWidth="4" />
      <circle cx="10" cy="12" r="4" fill="#fff" />
      <circle cx="52" cy="27" r="3" fill="#fff" />
      <path fill="#ffca68" d="M51 6h22l-3 13H54z" />
      <path d="M58 8v7m7-7v7" />
      {truckBase}
    </>
  ),
  stairsOnly: (
    <>
      {stepsScene}
      <path d="m45 12 8-7m-7 0h7v7" stroke="#45699c" strokeWidth="3" />
    </>
  ),
  '상담 후 결정': (
    <>
      <path fill="#b4dbd1" d="M29 24h35q7 0 7 7v10q0 6-6 6h-2v7l-10-7H29z" />
      <path fill="#ffe2c9" d="M17 6h30q10 0 10 10v13q0 9-10 9H30L17 48V38q-9 0-9-9V15q0-9 9-9z" />
      <path d="M26 17c0-9 15-9 13 0-1 5-7 4-7 9m0 5v.1" strokeWidth="3.5" />
    </>
  ),
  포장이사: (
    <>
      <rect x="9" y="14" width="47" height="29" rx="8" fill="#ffa284" />
      <path fill="#f87c56" d="M9 26q5 0 5 6v4h37v-4q0-6 5-6t5 6v16H4V32q0-6 5-6z" />
      <path d="M12 49v4m41-4v4M32 18v15" />
      <path fill="#fff3cf" d="m16 22 12 2-2 11H15z" />
      {packedBox(49, 34)}
      <path d="M62 6v10m-5-5h10m3 8v5m-3-2h6" />
    </>
  ),
  반포장이사: (
    <>
      <path d="M27 23V10h19v13" fill="#ffad86" />
      <path d="m22 24-3-10 10-4 5 14m8 0 7-16 10 5-5 13" fill="#fff0c9" />
      <path d="M17 23h44v29H17z" fill="#97d7c4" />
      <path d="M17 23h44l10 12H48L39 23l-9 12H7z" fill="#c6ecdd" />
      <path d="M24 44h9" stroke="white" strokeWidth="4" />
    </>
  ),
  일반이사: (
    <>
      <path d="M6 9h10l8 34h45" strokeWidth="4" />
      {packedBox(25, 22)}
      {packedBox(27, 6, 0.8)}
      {packedBox(48, 26, 0.84)}
      <path fill="#95b7ea" d="M21 41h49v6H21z" />
      <circle cx="29" cy="51" r="4" fill="#444" />
      <circle cx="61" cy="51" r="4" fill="#444" />
    </>
  ),
  '단순 운송': (
    <>
      {packedBox(9, 18)}
      {packedBox(29, 24, 0.68)}
      {truckBase}
      <path d="M9 11h13M4 28h8M2 34h6" />
    </>
  ),
  보관이사: (
    <>
      <path d="M10 22 40 5l30 17v31H10z" fill="#ffcf77" />
      <path d="M6 22 40 3l34 19M20 53V23h40v30" fill="#fff7e5" />
      <path d="M20 28h40m-40 5h40" />
      {packedBox(22, 37, 0.8)}
      {packedBox(42, 39, 0.7)}
    </>
  ),
  packing: (
    <>
      <path d="M32 16q-2-5 3-7c4-7-7-10-7-3M32 16 9 24h46z" fill="#ffe8cc" />
      <path d="m21 19-13 7 5 12 7-3v17h26V35l6 3 5-12-14-7q-10 13-22 0z" fill="#9cd8ca" />
      {packedBox(46, 33)}
      <path d="M49 33q6-15 15 0" fill="#fff" />
    </>
  ),
  cargo: (
    <>
      {packedBox(13, 26, 1.38)}
      <rect x="34" y="23" width="37" height="28" rx="5" fill="#9cbdef" />
      <path d="M42 23l3-5h12l4 5" fill="#9cbdef" />
      <circle cx="53" cy="37" r="9" fill="white" />
      <circle cx="53" cy="37" r="4" fill="#495c72" />
      <path d="M62 28h3" />
    </>
  ),
  date: (
    <>
      <rect x="13" y="10" width="50" height="42" rx="6" fill="#fff" />
      <path d="M13 23v-7q0-6 6-6h38q6 0 6 6v7z" fill="#f87c56" />
      <path d="M25 5v10M51 5v10" strokeWidth="4" />
      <path d="M23 31h4m8 0h4m8 0h4m-28 9h4m8 0h4" strokeWidth="3" />
      <circle cx="58" cy="43" r="12" fill="#a1ddca" />
      <path d="m52 43 4 4 7-8" strokeWidth="3" />
    </>
  ),
  책상: (
    <>
      <rect x="12" y="24" width="56" height="7" rx="2" fill="#f7c897" />
      <path d="M16 31v21m48-21v21M47 31v21" />
      <path fill="#fff6f4" d="M47 31h17v16H47z" />
      <path d="M47 39h17m-11-4h5m-5 8h5" />
      <rect x="21" y="9" width="23" height="12" rx="2" fill="#9cbdef" />
      <path d="M32 21v3m-5 0h11" />
      <path fill="#f87c56" d="M51 16h8l-1 8h-6z" />
    </>
  ),
  origin: (
    <>
      {houseScene}
      {packedBox(48, 34)}
    </>
  ),
  destination: (
    <>
      {houseScene}
      <path d="M61 40Q47 23 47 16a14 14 0 1 1 28 0q0 7-14 24z" fill="#f87c56" />
      <circle cx="61" cy="16" r="5" fill="white" />
    </>
  ),
};
function movingIllustration(key) {
  return (
    <svg
      className="moving-illustration sg:block sg:shrink-0"
      width="76"
      height="57"
      viewBox="0 0 80 60"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="#35363a"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="40" cy="54" rx="32" ry="3" fill="#35363a" opacity=".08" stroke="none" />
      {illustrations[key]}
    </svg>
  );
}
export { pictogram, illustrations, movingIllustration };
