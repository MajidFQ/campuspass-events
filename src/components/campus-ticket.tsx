const navy = "#152343";
const blue = "#2f50e9";
const paper = "#fffdf3";
const orange = "#ff753d";

function Spark({ x, y, size, fill }: { x: number; y: number; size: number; fill: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size / 40})`}
      d="M0-22Q2-3 19 0Q2 2 0 22Q-2 2-19 0Q-2-3 0-22"
      fill={fill}
    />
  );
}

function Campus() {
  return (
    <g>
      <rect width="315" height="143" fill="#abcaff" />
      <circle cx="219" cy="59" r="46" fill="#ff8549" />
      <path
        fill={paper}
        d="M0 32h19c7-14 20-14 29-8 12-23 37-15 40 0 12-3 20 1 23 8Zm206 16h26c3-10 14-12 20-8 5-20 33-21 37 2 9-5 18-1 20 6h6v3H206z"
      />
      <path
        d="M103 16q4 0 6 4 2-5 7-5m5-6q3 0 5 3 2-4 5-4m120 15q4-1 6 3 2-5 6-5"
        fill="none"
        stroke={navy}
        strokeWidth="1.7"
      />
      <path fill="#779bfa" d="M0 74Q26 55 50 70L71 59L116 73L157 63L211 74L264 57L315 74V130H0Z" />
      <path fill={blue} d="M0 78H42V68H76V80H112V98H0ZM201 83H233V75H257V69H296V83H315V114H201Z" />
      <path d="M40 137V83H107V70H207V83H275V137" fill={paper} stroke={navy} strokeWidth="2" />
      <path
        d="M33 85H110V80H40ZM202 85H281L274 80H202Z"
        fill={blue}
        stroke={navy}
        strokeWidth="2"
      />
      {[49, 63, 77, 91, 216, 230, 244, 258].map((x) => (
        <g key={x} fill={navy}>
          <path d={`M${x} 107v-12a4 4 0 0 1 8 0v12z`} />
          <rect x={x} y="113" width="8" height="19" />
        </g>
      ))}
      <path fill={paper} stroke={navy} strokeWidth="2" d="M139 71V39H174V71" />
      <path fill={blue} stroke={navy} strokeWidth="2" d="M135 40L156.5 14L178 40Z" />
      <path d="M156.5 15V5" stroke={navy} strokeWidth="2" />
      <path d="M157 4l13 3-13 4z" fill={orange} />
      <circle cx="156.5" cy="52" r="8" stroke={navy} strokeWidth="2" fill="#ffd7a7" />
      <path d="M156.5 46V52L161 54" stroke={navy} strokeWidth="1.6" fill="none" />
      <path fill={navy} d="M105 87H208V138H105Z" />
      {[111, 128, 145, 162, 179, 196].map((x) => (
        <g key={x} fill={paper}>
          <rect x={x} y="89" width="6" height="42" />
          <rect x={x - 2} y="90" width="10" height="4" />
          <rect x={x - 2} y="126" width="10" height="4" />
        </g>
      ))}
      <path fill={paper} stroke={navy} strokeWidth="2.5" d="M98 88L156.5 61L215 88V91H98Z" />
      <path fill={blue} d="M116 85L156.5 67L197 85Z" />
      <Spark x={156.5} y={78} size={12} fill={paper} />
      <path fill={paper} d="M101 132H213L219 136H95ZM90 139H224L231 143H83Z" />
      {[11, 37, 69, 247, 275, 300].map((x, i) => (
        <g key={x}>
          <path fill={i % 2 ? blue : navy} d={`M${x - 18} 125q17 -${i % 2 ? 145 : 97} 36 0Z`} />
          <path d={`M${x} 97v40`} stroke={navy} strokeWidth="3" />
        </g>
      ))}
      <path
        fill={navy}
        d="M0 112Q19 100 27 121Q39 106 49 125Q67 109 84 129L96 143H0ZM315 103Q287 98 284 121Q274 112 259 126Q248 115 233 131L220 143H315Z"
      />
    </g>
  );
}

export default function CampusTicket() {
  const outline =
    "M12 0H340a12 12 0 0 0 24 0H432Q444 0 444 12V224Q444 236 432 236H364a12 12 0 0 0-24 0H12Q0 236 0 224V12Q0 0 12 0Z";
  return (
    <svg className="ticket-art" viewBox="0 0 590 434" aria-hidden="true">
      <defs>
        <pattern
          id="lines"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="2" height="6" fill={navy} opacity=".45" />
        </pattern>
        <pattern id="bars" width="24" height="40" patternUnits="userSpaceOnUse">
          <path
            fill={navy}
            d="M0 0h1v40H0zm3 0h3v40H3zm5 0h2v40H8zm4 0h1v40h-1zm3 0h5v40h-5zm7 0h1v40h-1z"
          />
        </pattern>
        <clipPath id="scene">
          <rect width="315" height="143" rx="5" />
        </clipPath>
      </defs>
      <g fill="none" stroke={navy} strokeWidth="1.8" strokeDasharray="6 7" strokeLinecap="round">
        <path d="M11 338C-1 376 48 389 66 367C84 341 39 325 44 369C52 415 174 410 245 345" />
        <path d="M383 142C444 138 489 86 462 65C437 45 408 98 467 96Q509 95 542 47" />
      </g>
      <g
        transform="translate(515 39) rotate(-24)"
        stroke={navy}
        strokeWidth="2.2"
        strokeLinejoin="round"
      >
        <path d="M0 0L62-1L22 35L21 16Z" fill={paper} />
        <path d="M21 16L62-1L28 22L22 35Z" fill="#80a7ff" />
      </g>
      <Spark x={55} y={76} size={46} fill={orange} />
      <Spark x={81} y={49} size={20} fill={navy} />
      <Spark x={546} y={340} size={55} fill={blue} />
      <Spark x={519} y={374} size={22} fill={orange} />
      <g transform="translate(90 86) rotate(13 222 118)" stroke={navy} strokeWidth="2.5">
        <path d={outline} fill={navy} transform="translate(3 5)" />
        <path d={outline} fill={orange} />
        <rect x="13" y="13" width="418" height="210" rx="5" fill="url(#lines)" strokeWidth="1.5" />
        <path d="M352 13V223" strokeDasharray="6 5" />
        <circle cx="396" cy="187" r="23" fill={orange} />
        <Spark x={396} y={187} size={35} fill={navy} />
      </g>
      <g transform="translate(55 103) rotate(-10 222 118)">
        <path d={outline} fill={navy} transform="translate(-1 7)" stroke={navy} strokeWidth="3" />
        <path d={outline} fill={paper} stroke={navy} strokeWidth="2.7" />
        <path d="M352 17V219" stroke={navy} strokeWidth="2" strokeDasharray="6 5" />
        <g transform="translate(18 49)">
          <g clipPath="url(#scene)">
            <Campus />
          </g>
          <rect width="315" height="143" rx="5" fill="none" stroke={navy} strokeWidth="2" />
        </g>
        <Spark x={30} y={26} size={25} fill={blue} />
        <g fill={navy} fontWeight="900">
          <text x="49" y="34" fontSize="22" letterSpacing="-.9">
            CampusPass
          </text>
          <text x="334" y="31" textAnchor="end" fontSize="11" letterSpacing="1.7">
            CUI • ISB
          </text>
          <text x="19" y="220" fontSize="14" letterSpacing="2.5">
            EVENT TICKET
          </text>
          <text
            x="333"
            y="220"
            textAnchor="end"
            fontFamily="monospace"
            fontSize="13"
            letterSpacing="2"
          >
            Nº 000045
          </text>
          <g transform="translate(372 215) rotate(-90)">
            <rect width="194" height="36" fill="url(#bars)" />
            <text x="97" y="55" textAnchor="middle" fontSize="13" letterSpacing="4">
              ADMIT ONE
            </text>
          </g>
        </g>
      </g>
      <path
        d="M11 158L32 167M25 138L40 154M7 184L27 182"
        fill="none"
        stroke={blue}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
