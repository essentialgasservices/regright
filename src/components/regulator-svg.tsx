import type { SvgFamily } from "../data";

interface Props {
  family: SvgFamily;
  accent?: string;
  label?: string;
  className?: string;
}

/**
 * Clean, recognizable technical silhouette SVG for each regulator family
 * so field techs can identify the body/bonnet/vent style by sight.
 */
export function RegulatorSvg({ family, accent, label, className = "h-28 w-full" }: Props) {
  const navy = "#0a1f44";
  const bodyFill = "#e2e8f0";
  const bodyStroke = "#334155";
  const bonnetFill = accent || "#cbd5e1";
  const brass = "#d97706";

  return (
    <svg
      viewBox="0 0 220 130"
      role="img"
      aria-label={label ? `${label} regulator drawing` : `${family} regulator drawing`}
      className={className}
    >
      <rect x="2" y="2" width="216" height="126" rx="10" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />

      {family === "lever-line" && (
        <g>
          {/* Straight inline NPT body */}
          <rect x="28" y="76" width="164" height="24" rx="4" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
          {/* Inlet/Outlet pipe hex collars */}
          <rect x="22" y="72" width="16" height="32" rx="2" fill="#94a3b8" stroke={bodyStroke} strokeWidth="1.8" />
          <rect x="182" y="72" width="16" height="32" rx="2" fill="#94a3b8" stroke={bodyStroke} strokeWidth="1.8" />
          {/* Flow arrow */}
          <path d="M52 88 H82 M76 83 L83 88 L76 93" stroke={navy} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* Diaphragm flange */}
          <rect x="64" y="64" width="92" height="12" rx="3" fill="#cbd5e1" stroke={bodyStroke} strokeWidth="2" />
          {/* Compact upper bonnet */}
          <path d="M72 64 L82 40 H138 L148 64 Z" fill={bonnetFill} stroke={bodyStroke} strokeWidth="2" />
          {/* Adjusting screw cap */}
          <rect x="96" y="22" width="28" height="18" rx="3" fill={navy} stroke={bodyStroke} strokeWidth="1.5" />
          {/* Side vent limiter */}
          <rect x="144" y="45" width="22" height="10" rx="2" fill={brass} stroke={bodyStroke} strokeWidth="1.5" />
          <text x="110" y="118" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
            LEVER-ACTING LINE (VENT LIMITER)
          </text>
        </g>
      )}

      {family === "stf-appliance" && (
        <g>
          {/* Straight-Thru-Flow conical body */}
          <path d="M30 82 H64 L78 72 H142 L156 82 H190 V98 H156 L142 104 H78 L64 98 H30 Z" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
          <rect x="24" y="78" width="14" height="24" rx="2" fill="#94a3b8" stroke={bodyStroke} strokeWidth="1.8" />
          <rect x="182" y="78" width="14" height="24" rx="2" fill="#94a3b8" stroke={bodyStroke} strokeWidth="1.8" />
          {/* Tall narrow spring tower */}
          <rect x="86" y="24" width="48" height="48" rx="5" fill={bonnetFill} stroke={bodyStroke} strokeWidth="2" />
          <rect x="98" y="14" width="24" height="12" rx="2" fill={navy} />
          {/* Bottom plate */}
          <rect x="80" y="102" width="60" height="7" rx="2" fill="#64748b" />
          <text x="110" y="121" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
            STRAIGHT-THRU-FLOW APPLIANCE
          </text>
        </g>
      )}

      {family === "service-bell" && (
        <g>
          {/* Cast iron lower valve body */}
          <rect x="24" y="66" width="54" height="30" rx="4" fill="#94a3b8" stroke={bodyStroke} strokeWidth="2" />
          <rect x="18" y="62" width="14" height="38" rx="2" fill="#64748b" stroke={bodyStroke} strokeWidth="1.6" />
          {/* Large round diaphragm bell case */}
          <ellipse cx="132" cy="70" rx="54" ry="34" fill={bodyFill} stroke={bodyStroke} strokeWidth="2.2" />
          <line x1="78" y1="70" x2="186" y2="70" stroke={bodyStroke} strokeWidth="2" strokeDasharray="4 3" />
          {/* Spring tower */}
          <rect x="116" y="18" width="32" height="22" rx="4" fill={navy} stroke={bodyStroke} strokeWidth="1.6" />
          {/* Screened 1" vent pointing down */}
          <rect x="172" y="76" width="18" height="22" rx="3" fill={brass} stroke={bodyStroke} strokeWidth="1.6" />
          <line x1="176" y1="92" x2="186" y2="92" stroke="#fff" strokeWidth="1.5" />
          <text x="110" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
            SERVICE REGULATOR (BELL CASE + RELIEF VENT)
          </text>
        </g>
      )}

      {family === "flanged-balanced" && (
        <g>
          {/* Heavy ANSI Flanges */}
          <rect x="22" y="58" width="14" height="48" rx="2" fill="#64748b" stroke={bodyStroke} strokeWidth="2" />
          <rect x="184" y="58" width="14" height="48" rx="2" fill="#64748b" stroke={bodyStroke} strokeWidth="2" />
          {/* Bolted flanged ductile iron body */}
          <rect x="36" y="68" width="148" height="28" rx="3" fill="#94a3b8" stroke={bodyStroke} strokeWidth="2" />
          {/* Top-entry balanced housing */}
          <rect x="68" y="46" width="84" height="22" rx="4" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
          {/* Tall spring tower */}
          <rect x="94" y="16" width="32" height="32" rx="4" fill={navy} stroke={bodyStroke} strokeWidth="1.8" />
          {/* External sense line */}
          <path d="M152 56 H172 V82" fill="none" stroke={brass} strokeWidth="2.2" strokeLinecap="round" />
          <text x="110" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
            FLANGED BALANCED-VALVE (TOP ENTRY)
          </text>
        </g>
      )}

      {family === "lp-first-stage" && (
        <g>
          {/* Red LP First-Stage Pan */}
          <rect x="26" y="68" width="44" height="20" rx="3" fill={brass} stroke={bodyStroke} strokeWidth="1.8" />
          <rect x="150" y="68" width="44" height="20" rx="3" fill="#94a3b8" stroke={bodyStroke} strokeWidth="1.8" />
          <ellipse cx="110" cy="64" rx="48" ry="30" fill={accent || "#dc2626"} stroke="#7f1d1d" strokeWidth="2.2" />
          <ellipse cx="110" cy="64" rx="38" ry="20" fill="none" stroke="#fecaca" strokeWidth="1.2" strokeDasharray="3 3" />
          <rect x="98" y="22" width="24" height="16" rx="3" fill="#991b1b" stroke="#7f1d1d" strokeWidth="1.5" />
          {/* Drip-lip vent */}
          <path d="M148 78 L164 94 H150 L142 82 Z" fill="#fca5a5" stroke="#7f1d1d" strokeWidth="1.5" />
          <text x="110" y="119" textAnchor="middle" fontSize="10" fontWeight="700" fill="#991b1b">
            LP 1ST STAGE (RED • ~10 PSIG OUT)
          </text>
        </g>
      )}

      {family === "lp-second-stage" && (
        <g>
          {/* Classic large brown/green LP 2nd-stage pan */}
          <rect x="22" y="68" width="38" height="20" rx="3" fill="#94a3b8" stroke={bodyStroke} strokeWidth="1.8" />
          <rect x="160" y="68" width="38" height="20" rx="3" fill="#94a3b8" stroke={bodyStroke} strokeWidth="1.8" />
          <ellipse cx="110" cy="64" rx="58" ry="34" fill={accent || "#78350f"} stroke="#451a03" strokeWidth="2.2" />
          <ellipse cx="110" cy="64" rx="46" ry="24" fill="none" stroke="#fde68a" strokeWidth="1.2" strokeDasharray="4 3" />
          <rect x="98" y="18" width="24" height="16" rx="3" fill="#451a03" />
          {/* 3/4" vent over inlet */}
          <rect x="44" y="84" width="22" height="16" rx="3" fill={brass} stroke={bodyStroke} strokeWidth="1.5" />
          <text x="110" y="119" textAnchor="middle" fontSize="10" fontWeight="700" fill="#78350f">
            LP 2ND STAGE (11" W.C. • DRIP-LIP VENT)
          </text>
        </g>
      )}

      {family === "lp-twin-stage" && (
        <g>
          {/* Compact 1st stage bonnet on left + larger 2nd stage bonnet on right */}
          <rect x="18" y="68" width="24" height="18" rx="2" fill={brass} stroke={bodyStroke} strokeWidth="1.6" />
          <rect x="178" y="68" width="24" height="18" rx="2" fill="#94a3b8" stroke={bodyStroke} strokeWidth="1.6" />
          <circle cx="64" cy="66" r="24" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
          <rect x="82" y="62" width="16" height="12" fill="#64748b" />
          <ellipse cx="138" cy="64" rx="42" ry="30" fill="#64748b" stroke={bodyStroke} strokeWidth="2.2" />
          <rect x="128" y="22" width="20" height="14" rx="3" fill={navy} />
          <text x="110" y="119" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">
            INTEGRAL TWIN-STAGE LP (1ST + 2ND IN ONE)
          </text>
        </g>
      )}

      {family === "high-pressure-627" && (
        <g>
          {/* Heavy farm-tap cast body + long high-pressure spring barrel */}
          <rect x="26" y="72" width="60" height="28" rx="4" fill="#64748b" stroke={bodyStroke} strokeWidth="2" />
          <rect x="86" y="60" width="38" height="44" rx="6" fill={bodyFill} stroke={bodyStroke} strokeWidth="2.2" />
          {/* Long high-pressure spring barrel extending horizontally */}
          <rect x="124" y="68" width="68" height="24" rx="4" fill={navy} stroke={bodyStroke} strokeWidth="2" />
          <rect x="192" y="73" width="10" height="14" rx="2" fill={brass} />
          {/* Vent & relief indicator */}
          <rect x="98" y="34" width="14" height="26" rx="3" fill={brass} stroke={bodyStroke} strokeWidth="1.5" />
          <text x="110" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">
            HIGH-PRESSURE / FARM TAP (5–500 PSIG)
          </text>
        </g>
      )}

      {family === "governor-opd" && (
        <g>
          {/* Compact European aluminum Governor with dual Worker/Monitor OPD */}
          <rect x="24" y="74" width="172" height="24" rx="4" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
          {/* Inlet filter bulge */}
          <rect x="34" y="66" width="24" height="36" rx="4" fill="#cbd5e1" stroke={bodyStroke} strokeWidth="1.8" />
          {/* Dual OPD worker + monitor bonnets */}
          <rect x="66" y="36" width="42" height="38" rx="5" fill="#94a3b8" stroke={bodyStroke} strokeWidth="2" />
          <rect x="114" y="36" width="42" height="38" rx="5" fill={navy} stroke={bodyStroke} strokeWidth="2" />
          {/* Test ports */}
          <circle cx="52" cy="86" r="4" fill={brass} />
          <circle cx="174" cy="86" r="4" fill={brass} />
          <text x="110" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">
            BALANCED-PLUG GOVERNOR (OPD + FILTER)
          </text>
        </g>
      )}
    </svg>
  );
}
