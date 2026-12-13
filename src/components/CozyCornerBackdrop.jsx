/**
 * Original Cozy Corner illustration: arched sage bookcase on warm plaster with oak shelves and botanical accents.
 * Authored specifically for Readora using CSS design tokens.
 */
export function CozyCornerBackdrop({ compact = false }) {
  const height = compact ? 132 : 180;

  return (
    <svg
      viewBox="0 0 360 180"
      role="img"
      aria-label="Cozy Corner arched sage bookcase with oak shelves and potted plants"
      style={{
        width: '100%',
        maxWidth: '360px',
        height: `${height}px`,
        display: 'block',
        borderRadius: '12px',
      }}
    >
      {/* Cream plaster wall */}
      <rect x="0" y="0" width="360" height="180" rx="12" fill="var(--color-plaster)" />

      {/* Subtle plaster wainscot trim */}
      <line x1="0" y1="154" x2="360" y2="154" stroke="var(--color-oak)" strokeWidth="4" />
      <rect x="0" y="156" width="360" height="24" fill="var(--color-sage-soft)" />

      {/* Arched Sage Bookcase */}
      <path
        d="M110 154 L110 74 A70 64 0 0 1 250 74 L250 154 Z"
        fill="var(--color-sage)"
        stroke="var(--color-forest)"
        strokeWidth="3"
      />
      <path
        d="M122 154 L122 76 A58 52 0 0 1 238 76 L238 154 Z"
        fill="#263D30"
        opacity="0.16"
      />

      {/* Oak shelves */}
      <rect x="122" y="76" width="116" height="6" rx="2" fill="var(--color-oak)" />
      <rect x="122" y="114" width="116" height="6" rx="2" fill="var(--color-oak)" />

      {/* Top shelf books & brass accent */}
      <rect x="134" y="48" width="12" height="28" rx="2" fill="#2D5140" />
      <rect x="148" y="52" width="10" height="24" rx="2" fill="#D8C18A" />
      <rect x="160" y="45" width="13" height="31" rx="2" fill="#8C6239" />
      <rect x="176" y="54" width="10" height="22" rx="2" fill="#F6F3EB" />
      <circle cx="212" cy="64" r="9" fill="#D8C18A" />

      {/* Middle shelf books */}
      <rect x="132" y="88" width="11" height="26" rx="2" fill="#D8C18A" />
      <rect x="145" y="92" width="11" height="22" rx="2" fill="#2D5140" />
      <rect x="158" y="86" width="12" height="28" rx="2" fill="#BBC2B8" />
      <rect x="184" y="102" width="38" height="12" rx="2" fill="#8C6239" />
      <rect x="188" y="92" width="30" height="10" rx="2" fill="#2D5140" />

      {/* Bottom shelf books */}
      <rect x="134" y="126" width="12" height="28" rx="2" fill="#8C6239" />
      <rect x="148" y="130" width="11" height="24" rx="2" fill="#F6F3EB" />
      <rect x="161" y="124" width="13" height="30" rx="2" fill="#2D5140" />
      <rect x="176" y="132" width="10" height="22" rx="2" fill="#D8C18A" />

      {/* Optional botanical plants flanking the bookcase */}
      <path d="M56 154 L76 154 L72 134 L60 134 Z" fill="var(--color-oak)" />
      <path d="M66 134 Q54 116 48 122 Q56 132 66 134 Z" fill="#2D5140" />
      <path d="M66 134 Q66 108 70 112 Q72 124 66 134 Z" fill="#3D6B55" />
      <path d="M66 134 Q82 116 84 124 Q74 132 66 134 Z" fill="#2D5140" />

      <path d="M284 154 L304 154 L300 136 L288 136 Z" fill="var(--color-gold)" />
      <path d="M294 136 Q282 120 278 126 Q286 134 294 136 Z" fill="#2D5140" />
      <path d="M294 136 Q296 112 302 118 Q300 128 294 136 Z" fill="#3D6B55" />
    </svg>
  );
}
