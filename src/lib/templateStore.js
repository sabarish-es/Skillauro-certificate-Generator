// IndexedDB-backed template store so users can upload high-res PNG/JPG/PDF templates
// without hitting localStorage's 5MB cap. Pre-seeded with Skillauro's v4 Prestige
// Landscape Course Completion (1600x1131) & Portrait Internship (1131x1600) designs,
// featuring MSME Approved Reg. No. UDYAM-TN-21-0057427 and 2-3 line citation layout.

const DB_NAME = 'ska_certificate_templates_db';
const STORE_NAME = 'templates';
const DB_VERSION = 1;

export const SKILLAURO_LOGO_URL = '/assets/skillauro-logo-clean.png';
export const SKILLAURO_SIGNATURE_URL = '/assets/skillauro-signature.png';
export const SKILLAURO_ICON_URL = '/assets/skillauro-icon.png';
export const DEFAULT_MSME_REG_NO = 'UDYAM-TN-21-0057427';

function svgToDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// =========================================================================
// 1. v4 PRESTIGE LANDSCAPE COURSE COMPLETION (1600 x 1131 — A4 Landscape)
//    Distinct Royal Sapphire Architectural Columns + Champagne Gold Crest
// =========================================================================
function buildSkillauroLandscapeCourseSvg(msmeRegNo = DEFAULT_MSME_REG_NO) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1131" width="1600" height="1131">
  <defs>
    <linearGradient id="lBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF9"/>
      <stop offset="50%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#F3F7FD"/>
    </linearGradient>
    <linearGradient id="lSapphire" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#061634"/>
      <stop offset="50%" stop-color="#0B2E6E"/>
      <stop offset="100%" stop-color="#061A3E"/>
    </linearGradient>
    <linearGradient id="lGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#A67414"/>
      <stop offset="30%" stop-color="#F1C962"/>
      <stop offset="58%" stop-color="#FF9F1C"/>
      <stop offset="82%" stop-color="#D4A024"/>
      <stop offset="100%" stop-color="#8C5D08"/>
    </linearGradient>
    <linearGradient id="lGoldH" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#A67414" stop-opacity="0"/>
      <stop offset="22%" stop-color="#D4A024" stop-opacity="0.9"/>
      <stop offset="50%" stop-color="#FF8C00" stop-opacity="1"/>
      <stop offset="78%" stop-color="#0066FF" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#0066FF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="lRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#05132E"/>
      <stop offset="50%" stop-color="#0B3580"/>
      <stop offset="100%" stop-color="#05132E"/>
    </linearGradient>
    <radialGradient id="lHalo" cx="50%" cy="46%" r="52%">
      <stop offset="0%" stop-color="#0072FF" stop-opacity="0.05"/>
      <stop offset="55%" stop-color="#D4A024" stop-opacity="0.035"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="lSeal" cx="32%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#FFF2C2"/>
      <stop offset="38%" stop-color="#F2BA36"/>
      <stop offset="78%" stop-color="#BA7F0F"/>
      <stop offset="100%" stop-color="#7A4F04"/>
    </radialGradient>
    <pattern id="lLattice" width="44" height="44" patternUnits="userSpaceOnUse">
      <path d="M22,0 L44,22 L22,44 L0,22 Z" fill="none" stroke="#C99626" stroke-width="0.6" opacity="0.11"/>
    </pattern>
    <filter id="lShadow" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#061634" flood-opacity="0.12"/>
    </filter>
  </defs>

  <!-- Pearl canvas + luxury subtle diamond lattice -->
  <rect width="1600" height="1131" fill="url(#lBg)"/>
  <rect width="1600" height="1131" fill="url(#lLattice)"/>
  <rect width="1600" height="1131" fill="url(#lHalo)"/>

  <!-- Sculpted Architectural Royal Sapphire Side Pillars (brand-new v4 look!) -->
  <rect x="0" y="0" width="52" height="1131" fill="url(#lSapphire)"/>
  <rect x="52" y="0" width="9" height="1131" fill="url(#lGold)"/>
  <rect x="1548" y="0" width="52" height="1131" fill="url(#lSapphire)"/>
  <rect x="1539" y="0" width="9" height="1131" fill="url(#lGold)"/>

  <!-- Subtle vertical gold-blue decorative diamond dots inside side pillars -->
  <g fill="#F1C962" opacity="0.35">
    <circle cx="26" cy="140" r="3"/><circle cx="26" cy="240" r="2"/><circle cx="26" cy="890" r="2"/><circle cx="26" cy="990" r="3"/>
    <circle cx="1574" cy="140" r="3"/><circle cx="1574" cy="240" r="2"/><circle cx="1574" cy="890" r="2"/><circle cx="1574" cy="990" r="3"/>
  </g>

  <!-- Top & bottom luxury royal accent bars -->
  <rect x="61" y="0" width="1478" height="16" fill="url(#lSapphire)"/>
  <rect x="61" y="16" width="1478" height="4" fill="url(#lGold)"/>
  <rect x="61" y="1115" width="1478" height="16" fill="url(#lSapphire)"/>
  <rect x="61" y="1111" width="1478" height="4" fill="url(#lGold)"/>

  <!-- Ornate double inner border frame with corner medallions -->
  <rect x="92" y="42" width="1416" height="1047" rx="10" fill="none" stroke="url(#lGold)" stroke-width="3.2"/>
  <rect x="106" y="56" width="1388" height="1019" rx="6" fill="none" stroke="#0B2E6E" stroke-width="1.2" opacity="0.45"/>

  <!-- Ornate corner bracket clasps -->
  <g fill="none" stroke="url(#lGold)" stroke-width="3.5">
    <path d="M92,98 L92,42 L148,42"/>
    <path d="M1452,42 L1508,42 L1508,98"/>
    <path d="M92,1033 L92,1089 L148,1089"/>
    <path d="M1452,1089 L1508,1089 L1508,1033"/>
  </g>
  <g fill="#FF8C00" stroke="#061634" stroke-width="1">
    <polygon points="106,56 116,66 106,76 96,66"/>
    <polygon points="1494,56 1504,66 1494,76 1484,66"/>
    <polygon points="106,1055 116,1065 106,1075 96,1065"/>
    <polygon points="1494,1055 1504,1065 1494,1075 1484,1065"/>
  </g>

  <!-- Subtle giant ornamental crest watermark -->
  <g transform="translate(800, 520)" opacity="0.045" fill="none" stroke="#0B2E6E">
    <circle r="310" stroke-width="2"/>
    <circle r="272" stroke-width="1" stroke-dasharray="10 7"/>
    <circle r="228" stroke-width="1.5"/>
    <polygon points="0,-160 138,80 -138,80" stroke-width="1"/>
    <polygon points="0,160 138,-80 -138,-80" stroke-width="1"/>
  </g>

  <!-- Official MSME Approved Badge (top-right inside frame) -->
  <g transform="translate(1196, 78)" filter="url(#lShadow)">
    <rect x="0" y="0" width="272" height="54" rx="10" fill="#FFFDF5" stroke="url(#lGold)" stroke-width="2"/>
    <circle cx="28" cy="27" r="15" fill="url(#lSapphire)"/>
    <text x="28" y="31" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="800" fill="#F1C962">&#x2713;</text>
    <text x="54" y="21" font-family="Inter, sans-serif" font-size="9.5" font-weight="800" fill="#B45309" letter-spacing="1.4">MSME APPROVED &#x2022; GOVT. OF INDIA</text>
    <text x="54" y="39" font-family="JetBrains Mono, monospace" font-size="12.5" font-weight="700" fill="#061A3E">${msmeRegNo}</text>
  </g>

  <!-- Subtle Issued-Badge pill (top-left inside frame for symmetry) -->
  <g transform="translate(132, 78)" filter="url(#lShadow)">
    <rect x="0" y="0" width="248" height="54" rx="10" fill="#F4F8FF" stroke="#CBDBF5" stroke-width="1.6"/>
    <circle cx="27" cy="27" r="15" fill="#0066FF" opacity="0.14"/>
    <text x="27" y="32" text-anchor="middle" font-family="Inter, sans-serif" font-size="14" font-weight="800" fill="#0052CC">&#x2605;</text>
    <text x="52" y="21" font-family="Inter, sans-serif" font-size="9.5" font-weight="800" fill="#0052CC" letter-spacing="1.4">ISO STANDARD EXCELLENCE</text>
    <text x="52" y="39" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#061A3E">Verified Skill Credential</text>
  </g>

  <!-- Crisp soft halo behind centered Skillauro Logo -->
  <ellipse cx="800" cy="148" rx="158" ry="66" fill="#FFFFFF" opacity="0.92"/>
  <line x1="600" y1="226" x2="668" y2="226" stroke="url(#lGold)" stroke-width="1.6"/>
  <text x="800" y="230" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#0B2E6E" letter-spacing="4">LEARN &#x2022; INNOVATE &#x2022; SUCCEED</text>
  <line x1="932" y1="226" x2="1000" y2="226" stroke="url(#lGold)" stroke-width="1.6"/>

  <!-- Main Heading -->
  <text x="800" y="302" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="66" font-weight="700" fill="#061634" letter-spacing="5">CERTIFICATE</text>

  <!-- Classic Notched Royal Ribbon Banner -->
  <g filter="url(#lShadow)">
    <polygon points="502,326 530,326 516,348 530,370 502,370 516,348" fill="#B47A0E"/>
    <polygon points="1098,326 1070,326 1084,348 1070,370 1098,370 1084,348" fill="#B47A0E"/>
    <rect x="526" y="322" width="548" height="46" rx="6" fill="url(#lRibbon)"/>
    <rect x="532" y="327" width="536" height="36" rx="4" fill="none" stroke="url(#lGold)" stroke-width="1.5"/>
  </g>

  <text x="800" y="416" text-anchor="middle" font-family="Inter, sans-serif" font-size="15.5" font-weight="700" fill="#64748B" letter-spacing="5">THIS IS PROUDLY PRESENTED TO</text>

  <!-- Tapered golden-blue rule under Recipient Name -->
  <rect x="330" y="518" width="940" height="3" rx="1.5" fill="url(#lGoldH)"/>

  <!-- 2-3 Line Citation Paragraph sits cleanly between y=612 and y=710 (drawn dynamically by renderer!) -->

  <!-- Floating sleek 4-column Metadata Card -->
  <g filter="url(#lShadow)">
    <rect x="175" y="732" width="1250" height="90" rx="14" fill="#FFFFFF" stroke="#D7E3F4" stroke-width="1.5"/>
    <rect x="175" y="732" width="1250" height="4.5" rx="2.2" fill="url(#lGold)"/>
  </g>
  <line x1="510" y1="752" x2="510" y2="804" stroke="#E2E8F0" stroke-width="1.5"/>
  <line x1="835" y1="752" x2="835" y2="804" stroke="#E2E8F0" stroke-width="1.5"/>
  <line x1="1115" y1="752" x2="1115" y2="804" stroke="#E2E8F0" stroke-width="1.5"/>

  <text x="342" y="761" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#D97706" letter-spacing="2.2">DURATION</text>
  <text x="672" y="761" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#D97706" letter-spacing="2.2">PERFORMANCE</text>
  <text x="975" y="761" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#D97706" letter-spacing="2.2">GRADE</text>
  <text x="1270" y="761" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#D97706" letter-spacing="2.2">CERTIFICATE ID</text>

  <!-- Footer Left: Authorized Signatory (real ink PNG placed directly above line!) -->
  <line x1="210" y1="964" x2="520" y2="964" stroke="#061634" stroke-width="2"/>
  <rect x="315" y="962.5" width="100" height="3" fill="#FF8C00"/>
  <text x="365" y="990" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="15" font-weight="700" fill="#061634" letter-spacing="2">AUTHORIZED SIGNATORY</text>
  <text x="365" y="1013" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" font-weight="500" fill="#64748B">Director &#x2022; Skillauro</text>

  <!-- Footer Center: Embossed Gold & Sapphire Crest Seal -->
  <g transform="translate(800, 948)" filter="url(#lShadow)">
    <polygon points="-24,38 -42,102 -12,86 0,102 6,42" fill="#061A3E"/>
    <polygon points="24,38 42,102 12,86 0,102 -6,42" fill="#0B3580"/>
    <circle r="60" fill="url(#lSeal)"/>
    <circle r="53" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-dasharray="3 4"/>
    <circle r="48" fill="url(#lSapphire)" stroke="#F9DF8B" stroke-width="2"/>
    <circle r="41" fill="none" stroke="#F1C962" stroke-width="1" stroke-dasharray="4 3"/>
    <text y="-13" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="10.5" font-weight="700" fill="#F9DF8B" letter-spacing="2">SKILLAURO</text>
    <text y="6" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="13.5" font-weight="700" fill="#FFFFFF" letter-spacing="1.6">VERIFIED</text>
    <text y="22" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" font-weight="700" fill="#F1C962" letter-spacing="1.8">&#x2605; MSME REG. &#x2605;</text>
  </g>

  <!-- Subtle trust footer line inside bottom border -->
  <text x="800" y="1062" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#64748B" letter-spacing="1.2">Issued by Skillauro  &#x2022;  MSME Reg. No.: ${msmeRegNo}  &#x2022;  Scan QR code to verify authenticity online</text>
</svg>`;
}

// =========================================================================
// 2. v4 IMPERIAL PORTRAIT INTERNSHIP (1131 x 1600 — A4 Portrait)
//    Distinct Full-Border Midnight Frame + Gold Crest Arch + Sculpted Footer
// =========================================================================
function buildSkillauroPortraitInternshipSvg(msmeRegNo = DEFAULT_MSME_REG_NO) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1131 1600" width="1131" height="1600">
  <defs>
    <linearGradient id="pBg4" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFDF8"/>
      <stop offset="52%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#F2F6FC"/>
    </linearGradient>
    <linearGradient id="pNavy4" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#041028"/>
      <stop offset="55%" stop-color="#0A2B66"/>
      <stop offset="100%" stop-color="#051838"/>
    </linearGradient>
    <linearGradient id="pGold4" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#A67414"/>
      <stop offset="35%" stop-color="#F3CD68"/>
      <stop offset="65%" stop-color="#FF961C"/>
      <stop offset="100%" stop-color="#8C5D08"/>
    </linearGradient>
    <linearGradient id="pGoldH4" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0066FF" stop-opacity="0"/>
      <stop offset="22%" stop-color="#0066FF" stop-opacity="0.85"/>
      <stop offset="50%" stop-color="#FF8C00" stop-opacity="1"/>
      <stop offset="78%" stop-color="#D4A024" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#D4A024" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="pSeal4" cx="32%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#FFF2C2"/>
      <stop offset="38%" stop-color="#F2BA36"/>
      <stop offset="78%" stop-color="#BA7F0F"/>
      <stop offset="100%" stop-color="#7A4F04"/>
    </radialGradient>
    <pattern id="pLattice4" width="42" height="42" patternUnits="userSpaceOnUse">
      <path d="M21,0 L42,21 L21,42 L0,21 Z" fill="none" stroke="#C99626" stroke-width="0.6" opacity="0.10"/>
    </pattern>
    <filter id="pShadow4" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="8" stdDeviation="11" flood-color="#051838" flood-opacity="0.13"/>
    </filter>
  </defs>

  <rect width="1131" height="1600" fill="url(#pBg4)"/>
  <rect width="1131" height="1600" fill="url(#pLattice4)"/>

  <!-- Top & bottom executive framed bands (clean geometric arch — fresh v4 design!) -->
  <rect x="0" y="0" width="1131" height="175" fill="url(#pNavy4)"/>
  <path d="M0,175 Q565.5,245 1131,175 L1131,191 Q565.5,261 0,191 Z" fill="url(#pGold4)"/>
  <rect x="0" y="1560" width="1131" height="40" fill="url(#pNavy4)"/>
  <rect x="0" y="1552" width="1131" height="8" fill="url(#pGold4)"/>

  <!-- Outer full-perimeter prestige border -->
  <rect x="34" y="34" width="1063" height="1504" rx="12" fill="none" stroke="url(#pGold4)" stroke-width="3.6"/>
  <rect x="48" y="48" width="1035" height="1476" rx="8" fill="none" stroke="#0A2B66" stroke-width="1.2" opacity="0.4"/>

  <!-- Subtle diagonal corner gold line ornaments -->
  <g stroke="url(#pGold4)" stroke-width="3" fill="none">
    <path d="M34,110 L34,34 L110,34"/>
    <path d="M1021,34 L1097,34 L1097,110"/>
    <path d="M34,1462 L34,1538 L110,1538"/>
    <path d="M1021,1538 L1097,1538 L1097,1462"/>
  </g>

  <!-- Subtle center crest watermark -->
  <g transform="translate(565.5, 760)" opacity="0.04" fill="none" stroke="#0A2B66">
    <circle r="320" stroke-width="2"/>
    <circle r="275" stroke-width="1.2" stroke-dasharray="10 8"/>
    <circle r="228" stroke-width="1.5"/>
  </g>

  <!-- Top header subtle MSME micro-ribbon centered at very top inside dark band -->
  <g transform="translate(565.5, 62)">
    <rect x="-215" y="-16" width="430" height="32" rx="16" fill="#FFFFFF" fill-opacity="0.1" stroke="#F3CD68" stroke-width="1.2" stroke-opacity="0.7"/>
    <text y="4" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#F9DF8B" letter-spacing="1.6">MSME APPROVED (GOVT. OF INDIA)  &#x2022;  ${msmeRegNo}</text>
  </g>

  <!-- Floating Sculpted White Logo Shield straddling the top arch -->
  <g filter="url(#pShadow4)">
    <rect x="405" y="100" width="321" height="190" rx="26" fill="#FFFFFF" stroke="url(#pGold4)" stroke-width="3"/>
  </g>

  <line x1="355" y1="322" x2="430" y2="322" stroke="url(#pGold4)" stroke-width="1.8"/>
  <text x="565.5" y="327" text-anchor="middle" font-family="Inter, sans-serif" font-size="13.5" font-weight="700" fill="#0A2B66" letter-spacing="3.8">LEARN &#x2022; INNOVATE &#x2022; SUCCEED</text>
  <line x1="701" y1="322" x2="776" y2="322" stroke="url(#pGold4)" stroke-width="1.8"/>

  <!-- Main Heading -->
  <text x="565.5" y="424" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="70" font-weight="700" fill="#051838" letter-spacing="4">CERTIFICATE</text>

  <!-- Classic Notched Royal Ribbon Banner -->
  <g filter="url(#pShadow4)">
    <polygon points="274,454 304,454 290,478 304,502 274,502 288,478" fill="#B47A0E"/>
    <polygon points="857,454 827,454 841,478 827,502 857,502 843,478" fill="#B47A0E"/>
    <rect x="300" y="450" width="531" height="52" rx="8" fill="url(#pNavy4)"/>
    <rect x="306" y="456" width="519" height="40" rx="5" fill="none" stroke="url(#pGold4)" stroke-width="1.6"/>
  </g>

  <text x="565.5" y="566" text-anchor="middle" font-family="Inter, sans-serif" font-size="16.5" font-weight="700" fill="#64748B" letter-spacing="4.5">THIS IS PROUDLY AWARDED TO</text>

  <!-- Golden-blue tapered underline under Recipient Name -->
  <rect x="145" y="688" width="841" height="3.5" rx="1.75" fill="url(#pGoldH4)"/>

  <!-- 2-3 Line Citation Paragraph sits dynamically in open space between y=800 and y=975 -->

  <!-- Sleek 2x2 Portrait Metadata Grid -->
  <g filter="url(#pShadow4)">
    <rect x="115" y="1028" width="901" height="196" rx="16" fill="#FFFFFF" stroke="#D7E3F4" stroke-width="1.6"/>
    <rect x="115" y="1028" width="901" height="5.5" rx="2.75" fill="url(#pGold4)"/>
  </g>
  <line x1="145" y1="1126" x2="986" y2="1126" stroke="#E2E8F0" stroke-width="1.5"/>
  <line x1="595" y1="1048" x2="595" y2="1206" stroke="#E2E8F0" stroke-width="1.5"/>

  <text x="355" y="1062" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#D97706" letter-spacing="2.2">INTERNSHIP PERIOD</text>
  <text x="806" y="1062" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#D97706" letter-spacing="2.2">CERTIFICATE ID</text>
  <text x="355" y="1160" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#D97706" letter-spacing="2.2">PERFORMANCE RATING</text>
  <text x="806" y="1160" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#D97706" letter-spacing="2.2">FINAL GRADE</text>

  <!-- Signature Block (left — completely clear of bottom bar!) -->
  <line x1="125" y1="1408" x2="430" y2="1408" stroke="#051838" stroke-width="2"/>
  <rect x="222" y="1406.5" width="110" height="3" fill="#FF8C00"/>
  <text x="277" y="1437" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="14.5" font-weight="700" fill="#051838" letter-spacing="1.8">AUTHORIZED SIGNATORY</text>
  <text x="277" y="1461" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" font-weight="500" fill="#64748B">Program Director &#x2022; Skillauro</text>

  <!-- Metallic Official Seal Center -->
  <g transform="translate(565.5, 1384)" filter="url(#pShadow4)">
    <polygon points="-24,36 -42,98 -12,82 0,98 6,40" fill="#041028"/>
    <polygon points="24,36 42,98 12,82 0,98 -6,40" fill="#0B3580"/>
    <circle r="58" fill="url(#pSeal4)"/>
    <circle r="51" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-dasharray="3 4"/>
    <circle r="46" fill="url(#pNavy4)" stroke="#F9DF8B" stroke-width="2"/>
    <circle r="39" fill="none" stroke="#F1C962" stroke-width="1" stroke-dasharray="4 3"/>
    <text y="-12" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="10.2" font-weight="700" fill="#F9DF8B" letter-spacing="1.8">SKILLAURO</text>
    <text y="6" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="13" font-weight="700" fill="#FFFFFF" letter-spacing="1.5">VERIFIED</text>
    <text y="21" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.2" font-weight="700" fill="#F1C962" letter-spacing="1.5">&#x2605; MSME REG. &#x2605;</text>
  </g>

  <!-- Bottom navy footer strip text -->
  <text x="565.5" y="1584" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="#E2E8F0" letter-spacing="1.6">MSME Reg. No.: ${msmeRegNo}  &#x2022;  Scan QR code to verify student certificate online</text>
</svg>`;
}

export function createCourseLandscapeFields() {
  return {
    logo: {
      visible: true,
      x: 50,
      y: 12.2,
      width: 192,
      src: SKILLAURO_LOGO_URL,
    },
    signature: {
      visible: true,
      x: 22.8,
      y: 80.5,
      width: 190,
      src: SKILLAURO_SIGNATURE_URL,
    },
    certificateType: {
      visible: true,
      x: 50,
      y: 30.6,
      fontSize: 19,
      fontFamily: 'Cinzel',
      fontWeight: '700',
      color: '#F9DF8B',
      align: 'center',
      uppercase: true,
      letterSpacing: 4.5,
    },
    name: {
      visible: true,
      x: 50,
      y: 42.1,
      fontSize: 62,
      fontFamily: 'Playfair Display',
      fontWeight: '700',
      color: '#061634',
      align: 'center',
      uppercase: false,
      letterSpacing: 0.6,
    },
    course: {
      visible: true,
      x: 50,
      y: 50.6,
      fontSize: 32,
      fontFamily: 'Inter',
      fontWeight: '700',
      color: '#0052CC',
      align: 'center',
      uppercase: false,
      letterSpacing: 0.2,
    },
    citation: {
      visible: true,
      x: 50,
      y: 58.6,
      fontSize: 19,
      fontFamily: 'Inter',
      fontWeight: '400',
      color: '#334155',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    dateRange: {
      visible: true,
      x: 21.4,
      y: 70.3,
      fontSize: 17.5,
      fontFamily: 'Inter',
      fontWeight: '600',
      color: '#0A2861',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    startDate: {
      visible: false,
      x: 20,
      y: 80,
      fontSize: 18,
      fontFamily: 'Inter',
      fontWeight: '600',
      color: '#0A2861',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    endDate: {
      visible: false,
      x: 35,
      y: 80,
      fontSize: 18,
      fontFamily: 'Inter',
      fontWeight: '600',
      color: '#0A2861',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    performanceRating: {
      visible: true,
      x: 42.0,
      y: 70.3,
      fontSize: 18.5,
      fontFamily: 'Inter',
      fontWeight: '600',
      color: '#0A2861',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    grade: {
      visible: true,
      x: 60.9,
      y: 70.3,
      fontSize: 24,
      fontFamily: 'Inter',
      fontWeight: '700',
      color: '#D97706',
      align: 'center',
      uppercase: false,
      letterSpacing: 0.5,
    },
    certificateId: {
      visible: true,
      x: 79.4,
      y: 70.3,
      fontSize: 18.5,
      fontFamily: 'JetBrains Mono',
      fontWeight: '600',
      color: '#061634',
      align: 'center',
      uppercase: true,
      letterSpacing: 0.5,
    },
    qr: {
      visible: true,
      x: 77.2,
      y: 83.2,
      size: 118,
      color: '#061634',
      bgColor: '#FFFFFF',
      label: 'Scan to Verify',
      showLabel: true,
    },
  };
}

export function createInternshipPortraitFields() {
  return {
    logo: {
      visible: true,
      x: 50,
      y: 12.1,
      width: 222,
      src: SKILLAURO_LOGO_URL,
    },
    signature: {
      visible: true,
      x: 24.5,
      y: 83.6,
      width: 180,
      src: SKILLAURO_SIGNATURE_URL,
    },
    certificateType: {
      visible: true,
      x: 50,
      y: 29.8,
      fontSize: 21,
      fontFamily: 'Cinzel',
      fontWeight: '700',
      color: '#F9DF8B',
      align: 'center',
      uppercase: true,
      letterSpacing: 4.5,
    },
    name: {
      visible: true,
      x: 50,
      y: 39.8,
      fontSize: 64,
      fontFamily: 'Playfair Display',
      fontWeight: '700',
      color: '#051838',
      align: 'center',
      uppercase: false,
      letterSpacing: 0.5,
    },
    course: {
      visible: true,
      x: 50,
      y: 49.0,
      fontSize: 34,
      fontFamily: 'Inter',
      fontWeight: '700',
      color: '#0052CC',
      align: 'center',
      uppercase: false,
      letterSpacing: 0.2,
    },
    citation: {
      visible: true,
      x: 50,
      y: 57.6,
      fontSize: 21,
      fontFamily: 'Inter',
      fontWeight: '400',
      color: '#334155',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    dateRange: {
      visible: true,
      x: 31.4,
      y: 68.5,
      fontSize: 19.5,
      fontFamily: 'Inter',
      fontWeight: '600',
      color: '#0A2861',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    startDate: {
      visible: false,
      x: 25,
      y: 80,
      fontSize: 18,
      fontFamily: 'Inter',
      fontWeight: '600',
      color: '#0A2861',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    endDate: {
      visible: false,
      x: 75,
      y: 80,
      fontSize: 18,
      fontFamily: 'Inter',
      fontWeight: '600',
      color: '#0A2861',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    certificateId: {
      visible: true,
      x: 71.3,
      y: 68.5,
      fontSize: 21.5,
      fontFamily: 'JetBrains Mono',
      fontWeight: '700',
      color: '#051838',
      align: 'center',
      uppercase: true,
      letterSpacing: 0.6,
    },
    performanceRating: {
      visible: true,
      x: 31.4,
      y: 74.6,
      fontSize: 21.5,
      fontFamily: 'Inter',
      fontWeight: '600',
      color: '#0A2861',
      align: 'center',
      uppercase: false,
      letterSpacing: 0,
    },
    grade: {
      visible: true,
      x: 71.3,
      y: 74.6,
      fontSize: 28,
      fontFamily: 'Inter',
      fontWeight: '700',
      color: '#D97706',
      align: 'center',
      uppercase: false,
      letterSpacing: 0.5,
    },
    qr: {
      visible: true,
      x: 76.2,
      y: 85.4,
      size: 126,
      color: '#051838',
      bgColor: '#FFFFFF',
      label: 'Scan to Verify',
      showLabel: true,
    },
  };
}

export function createDefaultFieldLayout(accentColor = '#061634') {
  const layout = createCourseLandscapeFields();
  layout.name.color = accentColor;
  return layout;
}

export const FIELD_METADATA = [
  { key: 'certificateType', label: 'Certificate Type', sample: 'Course Completion' },
  { key: 'name', label: 'Student Name', sample: 'Aarav Sharma' },
  { key: 'course', label: 'Course / Program', sample: 'Full Stack Web Development' },
  { key: 'citation', label: 'Citation (2–3 Lines)', sample: 'Auto-generated 2–3 line paragraph' },
  { key: 'dateRange', label: 'Date Range (Start – End)', sample: '01 Sep 2026 – 30 Nov 2026' },
  { key: 'startDate', label: 'Start Date Only', sample: '01 Sep 2026' },
  { key: 'endDate', label: 'End Date Only', sample: '30 Nov 2026' },
  { key: 'performanceRating', label: 'Performance Rating', sample: 'Excellent (5/5)' },
  { key: 'grade', label: 'Grade', sample: 'A+' },
  { key: 'certificateId', label: 'Certificate ID', sample: 'SKA-CC-0001' },
];

export const ASSET_METADATA = [
  { key: 'logo', label: 'Skillauro Logo' },
  { key: 'signature', label: 'Signature' },
];

export const FONT_OPTIONS = [
  'Playfair Display',
  'Cinzel',
  'Great Vibes',
  'Inter',
  'JetBrains Mono',
  'Georgia',
];

export function getBuiltInTemplates() {
  return [
    {
      id: 'skillauro-course-landscape-v4',
      name: 'Skillauro Course Completion (Landscape · MSME)',
      certificateType: 'Course Completion',
      orientation: 'landscape',
      isBuiltIn: true,
      width: 1600,
      height: 1131,
      imageDataUrl: svgToDataUrl(buildSkillauroLandscapeCourseSvg(DEFAULT_MSME_REG_NO)),
      fields: createCourseLandscapeFields(),
      updatedAt: '2026-12-24T17:00:00.000Z',
    },
    {
      id: 'skillauro-internship-portrait-v4',
      name: 'Skillauro Internship (Portrait · MSME)',
      certificateType: 'Internship',
      orientation: 'portrait',
      isBuiltIn: true,
      width: 1131,
      height: 1600,
      imageDataUrl: svgToDataUrl(buildSkillauroPortraitInternshipSvg(DEFAULT_MSME_REG_NO)),
      fields: createInternshipPortraitFields(),
      updatedAt: '2026-12-24T17:00:00.000Z',
    },
  ];
}

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listTemplates() {
  const builtIns = getBuiltInTemplates();
  try {
    const db = await openDb();
    const saved = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    const savedMap = new Map(saved.map((t) => [t.id, t]));
    const mergedBuiltIns = builtIns.map((b) =>
      savedMap.has(b.id)
        ? { ...b, ...savedMap.get(b.id), imageDataUrl: b.imageDataUrl, isBuiltIn: true }
        : b,
    );
    const custom = saved.filter(
      (s) => !s.isBuiltIn && !builtIns.some((b) => b.id === s.id),
    );
    return [...custom.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')), ...mergedBuiltIns];
  } catch {
    return builtIns;
  }
}

export async function saveTemplate(template) {
  const toStore = {
    ...template,
    updatedAt: new Date().toISOString(),
  };
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(toStore);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return toStore;
}

export async function deleteTemplate(id) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function pickTemplateForRecord(templates, certificateType, explicitId) {
  if (explicitId) {
    const found = templates.find((t) => t.id === explicitId);
    if (found) return found;
  }
  const typeNorm = String(certificateType || '').toLowerCase();
  const customMatch = templates.find(
    (t) => !t.isBuiltIn && String(t.certificateType || '').toLowerCase() === typeNorm,
  );
  if (customMatch) return customMatch;
  const anyCustom = templates.find((t) => !t.isBuiltIn && t.certificateType === 'All');
  if (anyCustom) return anyCustom;
  const builtInMatch = templates.find(
    (t) => String(t.certificateType || '').toLowerCase() === typeNorm,
  );
  return builtInMatch || templates[0];
}
