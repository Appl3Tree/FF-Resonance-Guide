interface SchematicProps {
  className?: string;
}

export function EndgameArmsAndAdamantiteSvg({ className = '' }: SchematicProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 840 290"
      className={`res-svg-shell ${className}`.trim()}
      role="img"
      aria-labelledby="res-endgame-arms-title res-endgame-arms-desc"
    >
      <title id="res-endgame-arms-title">
        Conceptual Schematic: Twelve Legendary Arms and 8 Adamantite Forge Weapons
      </title>
      <desc id="res-endgame-arms-desc">
        Top track shows turning a 1 Atk/Def Ancient Piece into a Restored Arm at the Lv. 50
        Guardian Trial for the trophy, then raising the hero to Lv. 70 to clear the Lv. 75
        Ultimate Trial for the + Form with 99,999 damage cap. Bottom track shows all 8 Adamantite
        sources feeding Aileen&apos;s Forge to craft 8 endgame weapons.
      </desc>

      <rect x="4" y="4" width="832" height="282" rx="14" className="res-svg-canvas" />

      <text x="20" y="22" className="res-svg-title">
        CONCEPTUAL SCHEMATIC · LEGENDARY ARMS &amp; ADAMANTITE FORGE
      </text>

      {/* TOP TRACK: Twelve Legendary Arms */}
      <rect x="18" y="34" width="804" height="112" rx="10" className="res-svg-strip" />
      <text x="30" y="53" className="res-svg-kicker-azure">
        TRACK 1 · CHAMBER OF ARMS (12 LEGENDARY ARMS)
      </text>

      <rect x="30" y="62" width="177" height="72" rx="8" className="res-svg-node" />
      <text x="42" y="81" className="res-svg-kicker-azure">
        1. ANCIENT PIECE
      </text>
      <text x="42" y="101" className="res-svg-label">
        1 Atk / 1 Def
      </text>
      <text x="42" y="120" className="res-svg-sub">
        Chests, Arena &amp; Ships
      </text>

      <line x1="207" y1="98" x2="225" y2="98" className="res-svg-line" />
      <polygon points="231,98 223,93 223,103" className="res-svg-arrow" />

      <rect x="231" y="62" width="177" height="72" rx="8" className="res-svg-node-emerald" />
      <text x="243" y="81" className="res-svg-kicker-emerald">
        2. LV. 50 GUARDIAN
      </text>
      <text x="243" y="101" className="res-svg-label">
        Restored Arm
      </text>
      <text x="243" y="120" className="res-svg-sub">
        Trophy unlocked (12/12)
      </text>

      <line x1="408" y1="98" x2="426" y2="98" className="res-svg-line" />
      <polygon points="432,98 424,93 424,103" className="res-svg-arrow" />

      <rect x="432" y="62" width="177" height="72" rx="8" className="res-svg-node-azure" />
      <text x="444" y="81" className="res-svg-kicker-azure">
        3. HERO LV. 70
      </text>
      <text x="444" y="101" className="res-svg-label">
        Unlock Tier 2 Trial
      </text>
      <text x="444" y="120" className="res-svg-sub">
        Cactuar Island EXP farm
      </text>

      <line x1="609" y1="98" x2="627" y2="98" className="res-svg-line" />
      <polygon points="633,98 625,93 625,103" className="res-svg-arrow" />

      <rect x="633" y="62" width="177" height="72" rx="8" className="res-svg-node-gold" />
      <text x="645" y="81" className="res-svg-kicker-gold">
        4. LV. 75 ULTIMATE
      </text>
      <text x="645" y="101" className="res-svg-label">
        + Form · 99,999 Cap
      </text>
      <text x="645" y="120" className="res-svg-sub">
        Optional True 100% power
      </text>

      {/* BOTTOM TRACK: 8 Adamantite Sources -> Aileen's Forge -> 8 Weapons */}
      <rect x="18" y="160" width="804" height="114" rx="10" className="res-svg-strip" />
      <text x="30" y="179" className="res-svg-kicker-gold">
        TRACK 2 · 8 ADAMANTITE SOURCES → AILEEN’S FORGE (CH. 6+)
      </text>

      {/* 8 Adamantite Sources Grouped Panel */}
      <rect x="30" y="188" width="420" height="74" rx="8" className="res-svg-node" />

      <rect x="40" y="196" width="118" height="26" rx="6" className="res-svg-pill-gold" />
      <text x="99" y="213" textAnchor="middle" className="res-svg-label-sm">
        3 Colosseum
      </text>

      <rect x="166" y="196" width="142" height="26" rx="6" className="res-svg-pill-gold" />
      <text x="237" y="213" textAnchor="middle" className="res-svg-label-sm">
        2 Oblivion Palace
      </text>

      <rect x="316" y="196" width="124" height="26" rx="6" className="res-svg-pill-gold" />
      <text x="378" y="213" textAnchor="middle" className="res-svg-label-sm">
        1 Merchant Ship
      </text>

      <rect x="40" y="228" width="144" height="26" rx="6" className="res-svg-pill-ally" />
      <text x="112" y="245" textAnchor="middle" className="res-svg-label-sm">
        1 Radar #1 (Ch. 6)
      </text>

      <rect x="192" y="228" width="248" height="26" rx="6" className="res-svg-pill-ally" />
      <text x="316" y="245" textAnchor="middle" className="res-svg-label-sm">
        1 Rugged Mountain Path (Ch. 6)
      </text>

      {/* Arrow Sources -> Forge */}
      <line x1="450" y1="225" x2="468" y2="225" className="res-svg-line" />
      <polygon points="474,225 466,220 466,230" className="res-svg-arrow" />

      {/* Aileen's Forge */}
      <rect x="474" y="188" width="156" height="74" rx="8" className="res-svg-node-gold" />
      <text x="486" y="208" className="res-svg-kicker-gold">
        AILEEN’S FORGE
      </text>
      <text x="486" y="229" className="res-svg-label">
        Enterprise (Ch. 6+)
      </text>
      <text x="486" y="248" className="res-svg-sub">
        1 Ore crafts 1 weapon
      </text>

      {/* Arrow Forge -> 8 Weapons */}
      <line x1="630" y1="225" x2="648" y2="225" className="res-svg-line" />
      <polygon points="654,225 646,220 646,230" className="res-svg-arrow" />

      {/* 8 Weapons */}
      <rect x="654" y="188" width="156" height="74" rx="8" className="res-svg-node-emerald" />
      <text x="666" y="208" className="res-svg-kicker-emerald">
        8 WEAPONS
      </text>
      <text x="666" y="229" className="res-svg-label">
        1 per Party Hero
      </text>
      <text x="666" y="248" className="res-svg-sub">
        The Weaponsmith
      </text>
    </svg>
  );
}
