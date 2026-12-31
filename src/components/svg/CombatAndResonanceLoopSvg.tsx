interface SchematicProps {
  className?: string;
}

export function CombatAndResonanceLoopSvg({ className = '' }: SchematicProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 840 280"
      className={`res-svg-shell ${className}`.trim()}
      role="img"
      aria-labelledby="res-combat-loop-title res-combat-loop-desc"
    >
      <title id="res-combat-loop-title">
        Conceptual Schematic: Turn Timeline, Stagger, and Resonance Loop
      </title>
      <desc id="res-combat-loop-desc">
        Shows the Top Turn Timeline with Blue Allies and Red Foes leading into hitting weaknesses
        for 1.5x damage and 3x stagger, triggering Stagger and Bonus Phase, Sweeping Stagger across
        all enemies, the Diamond Select Resonance Wheel, and the bottom Result Multipliers strip
        for No Damage, Overkill, and Stagger Finish.
      </desc>

      <rect x="4" y="4" width="832" height="272" rx="14" className="res-svg-canvas" />

      <text x="20" y="22" className="res-svg-title">
        CONCEPTUAL SCHEMATIC · TURN TIMELINE, STAGGER &amp; RESONANCE LOOP
      </text>

      {/* Top Row: Turn Timeline Strip */}
      <rect x="18" y="32" width="804" height="44" rx="10" className="res-svg-strip" />
      <text x="32" y="58" className="res-svg-kicker-azure">
        TURN TIMELINE
      </text>

      <rect x="148" y="42" width="96" height="24" rx="12" className="res-svg-pill-ally" />
      <text x="196" y="58" textAnchor="middle" className="res-svg-label-sm">
        Blue · Ally 1
      </text>

      <rect x="256" y="42" width="96" height="24" rx="12" className="res-svg-pill-ally" />
      <text x="304" y="58" textAnchor="middle" className="res-svg-label-sm">
        Blue · Ally 2
      </text>

      <rect x="364" y="42" width="96" height="24" rx="12" className="res-svg-pill-foe" />
      <text x="412" y="58" textAnchor="middle" className="res-svg-label-sm">
        Red · Foe 1
      </text>

      <rect x="472" y="42" width="96" height="24" rx="12" className="res-svg-pill-ally" />
      <text x="520" y="58" textAnchor="middle" className="res-svg-label-sm">
        Blue · Ally 3
      </text>

      <rect x="580" y="42" width="96" height="24" rx="12" className="res-svg-pill-foe" />
      <text x="628" y="58" textAnchor="middle" className="res-svg-label-sm">
        Red · Foe 2
      </text>

      <rect x="688" y="42" width="120" height="24" rx="12" className="res-svg-pill-gold" />
      <text x="748" y="58" textAnchor="middle" className="res-svg-label-sm">
        Bonus Phase
      </text>

      {/* Step 1: Hit Weakness */}
      <rect x="18" y="92" width="178" height="106" rx="10" className="res-svg-node-azure" />
      <text x="32" y="114" className="res-svg-kicker-azure">
        1. HIT WEAKNESS
      </text>
      <text x="32" y="138" className="res-svg-label">
        1.5× Damage
      </text>
      <text x="32" y="158" className="res-svg-label">
        3× Stagger Gauge
      </text>
      <text x="32" y="180" className="res-svg-sub">
        Match enemy element icons
      </text>

      {/* Arrow 1 -> 2 */}
      <line x1="196" y1="145" x2="213" y2="145" className="res-svg-line" />
      <polygon points="218,145 210,140 210,150" className="res-svg-arrow" />

      {/* Step 2: Stagger & Bonus Phase */}
      <rect x="218" y="92" width="180" height="106" rx="10" className="res-svg-node-gold" />
      <text x="232" y="114" className="res-svg-kicker-gold">
        2. STAGGER &amp; BONUS
      </text>
      <text x="232" y="138" className="res-svg-label">
        Foe Loses Next Turn
      </text>
      <text x="232" y="158" className="res-svg-sub">
        Breaker gets an extra turn
      </text>
      <text x="232" y="178" className="res-svg-sub">
        in Bonus Phase at round end
      </text>

      {/* Arrow 2 -> 3 */}
      <line x1="398" y1="145" x2="415" y2="145" className="res-svg-line" />
      <polygon points="420,145 412,140 412,150" className="res-svg-arrow" />

      {/* Step 3: Sweeping Stagger */}
      <rect x="420" y="92" width="178" height="106" rx="10" className="res-svg-node-azure" />
      <text x="434" y="114" className="res-svg-kicker-azure">
        3. SWEEPING STAGGER
      </text>
      <text x="434" y="138" className="res-svg-label">
        Stagger Every Enemy
      </text>
      <text x="434" y="158" className="res-svg-sub">
        Whole party acts together
      </text>
      <text x="434" y="178" className="res-svg-sub">
        Unlocks Vision Resonance
      </text>

      {/* Arrow 3 -> 4 */}
      <line x1="598" y1="145" x2="615" y2="145" className="res-svg-line" />
      <polygon points="620,145 612,140 612,150" className="res-svg-arrow" />

      {/* Step 4: Diamond SELECT RESONANCE Wheel */}
      <rect x="620" y="92" width="202" height="106" rx="10" className="res-svg-node-azure" />
      <circle cx="721" cy="145" r="45" className="res-svg-diamond-ring" />
      <polygon points="721,104 771,145 721,186 671,145" className="res-svg-diamond-fill" />
      <circle cx="721" cy="104" r="3" className="res-svg-pip-gold" />
      <circle cx="771" cy="145" r="3" className="res-svg-pip-gold" />
      <circle cx="721" cy="186" r="3" className="res-svg-pip-gold" />
      <circle cx="671" cy="145" r="3" className="res-svg-pip-gold" />
      <text x="721" y="142" textAnchor="middle" className="res-svg-kicker-azure">
        SELECT
      </text>
      <text x="721" y="158" textAnchor="middle" className="res-svg-kicker-gold">
        RESONANCE
      </text>

      {/* Bottom Row: Result Multipliers Strip */}
      <rect x="18" y="214" width="804" height="50" rx="10" className="res-svg-strip" />
      <text x="32" y="243" className="res-svg-kicker-gold">
        RESULT BONUSES
      </text>

      <rect x="158" y="222" width="208" height="34" rx="8" className="res-svg-node" />
      <text x="262" y="243" textAnchor="middle" className="res-svg-label-sm">
        No Damage · 1.2× EXP
      </text>

      <rect x="380" y="222" width="208" height="34" rx="8" className="res-svg-node" />
      <text x="484" y="243" textAnchor="middle" className="res-svg-label-sm">
        Overkill · 1.3× Gil
      </text>

      <rect x="602" y="222" width="208" height="34" rx="8" className="res-svg-node" />
      <text x="706" y="243" textAnchor="middle" className="res-svg-label-sm">
        Stagger Finish · 1.3× MRP
      </text>
    </svg>
  );
}
