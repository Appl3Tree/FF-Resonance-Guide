interface SchematicProps {
  className?: string;
}

export function LapisProgressionAndCutoffsSvg({ className = '' }: SchematicProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 840 310"
      className={`res-svg-shell ${className}`.trim()}
      role="img"
      aria-labelledby="res-lapis-cutoff-title res-lapis-cutoff-desc"
    >
      <title id="res-lapis-cutoff-title">
        Conceptual Schematic: Lapis Story Progression and Permanent Cutoffs
      </title>
      <desc id="res-lapis-cutoff-desc">
        Traces story progression from Prologue through Chapter 1 burning castle chests, Chapter 2
        15-minute escape, Chapter 3 Old Town chests, Chapter 4 Colosseum and Castle lock-in,
        Chapter 5 Airship 7 gear and Tower lock-in, Chapter 6 11 gear and Forge, Chapter 7 11 gear,
        Chapter 8 Final Portal, and Clear Save Free-Roam.
      </desc>

      <rect x="4" y="4" width="832" height="302" rx="14" className="res-svg-canvas" />

      <text x="20" y="22" className="res-svg-title">
        CONCEPTUAL SCHEMATIC · LAPIS PROGRESSION &amp; PERMANENT CUTOFFS
      </text>

      {/* ROW 1: Prologue -> Ch. 1 -> Ch. 2 -> Ch. 3 -> Ch. 4 */}
      <rect x="18" y="34" width="148" height="84" rx="10" className="res-svg-node-azure" />
      <text x="30" y="54" className="res-svg-kicker-azure">
        PROLOGUE
      </text>
      <text x="30" y="75" className="res-svg-label">
        Battlefield Intro
      </text>
      <text x="30" y="94" className="res-svg-sub">
        Zero chests to miss
      </text>
      <text x="30" y="107" className="res-svg-sub">
        Learn Stagger basics
      </text>

      <line x1="166" y1="76" x2="177" y2="76" className="res-svg-line" />
      <polygon points="182,76 174,71 174,81" className="res-svg-arrow" />

      <rect x="182" y="34" width="148" height="84" rx="10" className="res-svg-node-crimson" />
      <text x="194" y="54" className="res-svg-kicker-crimson">
        CH. 1 · CUTOFF
      </text>
      <text x="194" y="75" className="res-svg-label">
        2 Castle Chests
      </text>
      <text x="194" y="94" className="res-svg-sub">
        Burning Grandshelt
      </text>
      <text x="194" y="107" className="res-svg-sub">
        before Throne event
      </text>

      <line x1="330" y1="76" x2="341" y2="76" className="res-svg-line" />
      <polygon points="346,76 338,71 338,81" className="res-svg-arrow" />

      <rect x="346" y="34" width="148" height="84" rx="10" className="res-svg-node-gold" />
      <text x="358" y="54" className="res-svg-kicker-gold">
        CH. 2 · TIMED
      </text>
      <text x="358" y="75" className="res-svg-label">
        15-Min Escape
      </text>
      <text x="358" y="94" className="res-svg-sub">
        Mobliz rush + Lid
      </text>
      <text x="358" y="107" className="res-svg-sub">
        &amp; Mechabo unlocked
      </text>

      <line x1="494" y1="76" x2="505" y2="76" className="res-svg-line" />
      <polygon points="510,76 502,71 502,81" className="res-svg-arrow" />

      <rect x="510" y="34" width="148" height="84" rx="10" className="res-svg-node-crimson" />
      <text x="522" y="54" className="res-svg-kicker-crimson">
        CH. 3 · CUTOFF
      </text>
      <text x="522" y="75" className="res-svg-label">
        3 Old Town Chests
      </text>
      <text x="522" y="94" className="res-svg-sub">
        Closes forever after
      </text>
      <text x="522" y="107" className="res-svg-sub">
        Water Dragon falls
      </text>

      <line x1="658" y1="76" x2="669" y2="76" className="res-svg-line" />
      <polygon points="674,76 666,71 666,81" className="res-svg-arrow" />

      <rect x="674" y="34" width="148" height="84" rx="10" className="res-svg-node-gold" />
      <text x="686" y="54" className="res-svg-kicker-gold">
        CH. 4 · LOCK-IN
      </text>
      <text x="686" y="75" className="res-svg-label">
        Colosseum · Castle
      </text>
      <text x="686" y="94" className="res-svg-sub">
        Unwarned lock-in
      </text>
      <text x="686" y="107" className="res-svg-sub">
        inside Zoldaad
      </text>

      {/* Connector Row 1 (Ch. 4) -> Row 2 (Ch. 5) */}
      <polyline points="748,118 748,138 92,138 92,153" className="res-svg-line" />
      <polygon points="92,158 87,150 97,150" className="res-svg-arrow" />

      {/* ROW 2: Ch. 5 -> Ch. 6 -> Ch. 7 -> Ch. 8 -> Clear Save */}
      <rect x="18" y="158" width="148" height="84" rx="10" className="res-svg-node-crimson" />
      <text x="30" y="178" className="res-svg-kicker-crimson">
        CH. 5 · CUTOFF
      </text>
      <text x="30" y="199" className="res-svg-label">
        Airship · 7 Gear
      </text>
      <text x="30" y="218" className="res-svg-sub">
        99,000 Gil stock +
      </text>
      <text x="30" y="231" className="res-svg-sub">
        Tower lock-in
      </text>

      <line x1="166" y1="200" x2="177" y2="200" className="res-svg-line" />
      <polygon points="182,200 174,195 174,205" className="res-svg-arrow" />

      <rect x="182" y="158" width="148" height="84" rx="10" className="res-svg-node-crimson" />
      <text x="194" y="178" className="res-svg-kicker-crimson">
        CH. 6 · CUTOFF
      </text>
      <text x="194" y="199" className="res-svg-label">
        11 Gear &amp; Forge
      </text>
      <text x="194" y="218" className="res-svg-sub">
        318,000 Gil stock +
      </text>
      <text x="194" y="231" className="res-svg-sub">
        Aileen’s Forge opens
      </text>

      <line x1="330" y1="200" x2="341" y2="200" className="res-svg-line" />
      <polygon points="346,200 338,195 338,205" className="res-svg-arrow" />

      <rect x="346" y="158" width="148" height="84" rx="10" className="res-svg-node-crimson" />
      <text x="358" y="178" className="res-svg-kicker-crimson">
        CH. 7 · CUTOFF
      </text>
      <text x="358" y="199" className="res-svg-label">
        Airship · 11 Gear
      </text>
      <text x="358" y="218" className="res-svg-sub">
        420,000 Gil stock
      </text>
      <text x="358" y="231" className="res-svg-sub">
        before Ch. 8 tower
      </text>

      <line x1="494" y1="200" x2="505" y2="200" className="res-svg-line" />
      <polygon points="510,200 502,195 502,205" className="res-svg-arrow" />

      <rect x="510" y="158" width="148" height="84" rx="10" className="res-svg-node-gold" />
      <text x="522" y="178" className="res-svg-kicker-gold">
        CH. 8 · FINALE
      </text>
      <text x="522" y="199" className="res-svg-label">
        Final Portal
      </text>
      <text x="522" y="218" className="res-svg-sub">
        Point of No Return
      </text>
      <text x="522" y="231" className="res-svg-sub">
        ending gauntlet
      </text>

      <line x1="658" y1="200" x2="669" y2="200" className="res-svg-line" />
      <polygon points="674,200 666,195 666,205" className="res-svg-arrow" />

      <rect x="674" y="158" width="148" height="84" rx="10" className="res-svg-node-emerald" />
      <text x="686" y="178" className="res-svg-kicker-emerald">
        CLEAR SAVE
      </text>
      <text x="686" y="199" className="res-svg-label">
        Free-Roam Open
      </text>
      <text x="686" y="218" className="res-svg-sub">
        All 40 Trophies &amp;
      </text>
      <text x="686" y="231" className="res-svg-sub">
        postgame unlocked
      </text>

      {/* Bottom Legend */}
      <rect x="18" y="260" width="804" height="34" rx="8" className="res-svg-strip" />

      <circle cx="36" cy="277" r="5" className="res-svg-pip-crimson" />
      <text x="48" y="281" className="res-svg-sub">
        Permanent Cutoff (cannot revisit)
      </text>

      <circle cx="272" cy="277" r="5" className="res-svg-pip-gold" />
      <text x="284" y="281" className="res-svg-sub">
        Story Lock-In / Timed Segment
      </text>

      <circle cx="496" cy="277" r="5" className="res-svg-pip-azure" />
      <text x="508" y="281" className="res-svg-sub">
        Safe Story Intro
      </text>

      <circle cx="644" cy="277" r="5" className="res-svg-pip-emerald" />
      <text x="656" y="281" className="res-svg-sub">
        Postgame Free-Roam
      </text>
    </svg>
  );
}
