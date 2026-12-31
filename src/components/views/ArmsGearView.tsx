import { useEffect, useMemo, useState } from 'react';
import type { ViewId } from '../../types/guide';
import {
  ADAMANTITE_SOURCES,
  AIRSHIP_MISSABLE_BATCHES,
  LEGENDARY_ARMS,
  TOWN_SHOPS,
  ULTIMATE_ARMOR_ACCESSORIES,
} from '../../data/armsGearData';
import { formatSpoilerText } from '../../lib/spoilerText';
import { EndgameArmsAndAdamantiteSvg } from '../svg/EndgameArmsAndAdamantiteSvg';
import { SpoilerText } from '../ui/SpoilerText';

export interface ArmsGearViewProps {
  checked: Record<string, boolean>;
  onToggle: (id: string) => void;
  spoilerSafe: boolean;
  onNavigate?: (view: ViewId, stopId?: string, query?: string) => void;
  initialQuery?: { query: string; seq: number } | null;
}

const ULTIMATE_GEAR_BESTIARY_QUERY: Record<string, string> = {
  'Tatenashi Armor+': 'Sadalsuud',
  'Genji Armor': 'Gilgamesh',
  'Mirage Vest+': 'Vindemiatrix',
  'Lordly Robes+': 'Shaula',
  'Gold Hairpin+': 'Brachium',
  'Super Ribbon': 'Malboro Queen',
  Ribbon: 'Ribbon',
  'Genji Gloves': 'Gilgamesh',
  'Ultima Reactor': 'Ultima Reactor',
};

function getUltimateGearBestiaryQuery(name: string): string | null {
  if (ULTIMATE_GEAR_BESTIARY_QUERY[name]) return ULTIMATE_GEAR_BESTIARY_QUERY[name];
  if (name.includes('Champion Final Badge')) return 'Champion Battle 5';
  return null;
}

function matchesGearQuery(raw: string, lowerQuery: string): boolean {
  return (
    formatSpoilerText(raw, true).toLowerCase().includes(lowerQuery) ||
    formatSpoilerText(raw, false).toLowerCase().includes(lowerQuery)
  );
}

export function ArmsGearView({
  checked,
  onToggle,
  spoilerSafe,
  onNavigate,
  initialQuery,
}: ArmsGearViewProps) {
  const [highlightQuery, setHighlightQuery] = useState<string | null>(
    () => initialQuery?.query ?? null,
  );

  useEffect(() => {
    if (!initialQuery?.query) return;
    const term = initialQuery.query.trim();
    setHighlightQuery(term);
    const lower = term.toLowerCase();
    const frameId = window.requestAnimationFrame(() => {
      let targetId: string | null = null;
      const matchingArm = LEGENDARY_ARMS.find((arm) =>
        matchesGearQuery(`${arm.restoredForm} ${arm.ancientItem} ${arm.guardian}`, lower),
      );
      if (matchingArm) {
        targetId = `res-arm-${matchingArm.id}`;
      } else if (lower.includes('adamantite')) {
        targetId = 'res-adamantite-heading';
      } else {
        const gearIndex = ULTIMATE_ARMOR_ACCESSORIES.findIndex((gear) =>
          matchesGearQuery(`${gear.name} ${gear.source}`, lower),
        );
        if (gearIndex >= 0) {
          targetId = `res-ultimate-gear-${gearIndex}`;
        }
      }
      if (targetId) {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [initialQuery]);

  const armsDone = useMemo(
    () => LEGENDARY_ARMS.filter((arm) => Boolean(checked[arm.trackableId])).length,
    [checked],
  );
  const adamantiteDone = useMemo(
    () => ADAMANTITE_SOURCES.filter((entry) => Boolean(checked[entry.trackableId])).length,
    [checked],
  );
  const airshipDone = useMemo(
    () => AIRSHIP_MISSABLE_BATCHES.filter((batch) => Boolean(checked[batch.trackableId])).length,
    [checked],
  );

  return (
    <div className="space-y-8">
      {highlightQuery && (
        <div
          className="res-callout-azure px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
          role="status"
        >
          <span className="text-[var(--ink-primary)]">
            Showing linked drop / gear reference for{' '}
            <strong className="text-[var(--accent-azure)]">{highlightQuery}</strong>.
          </span>
          <button
            type="button"
            onClick={() => setHighlightQuery(null)}
            className="res-btn res-btn-secondary min-h-8 px-2.5 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Endgame Arms & Adamantite Schematic */}
      <section className="res-card p-4 sm:p-5 space-y-2.5" aria-labelledby="res-arms-diagram-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="res-arms-diagram-heading"
            className="font-display text-base font-bold text-[var(--ink-primary)]"
          >
            Legendary Arms &amp; Adamantite Forge Path
          </h2>
          <span className="res-badge res-badge-gold">Endgame Weapons</span>
        </div>
        <div className="res-svg-scroll">
          <EndgameArmsAndAdamantiteSvg />
        </div>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          Win the Lv. 50 Guardian Trial for each Ancient piece to restore its Legendary Arm (counts
          for the trophy). Raising the hero to Lv. 70 unlocks the optional Lv. 75 Ultimate Trial
          for the + form with a 99,999 damage cap.
        </p>
      </section>

      {/* Twelve Legendary Arms */}
      <section className="space-y-4" aria-labelledby="res-legendary-arms-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-legendary-arms-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Twelve Legendary Arms (Chamber of Arms)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Bring each Ancient piece to the Chamber of Arms on the island northwest of Dirnado
              (Airship Chapter 5+). Every piece is permanent and never missable.
            </p>
          </div>
          <span className="res-badge res-badge-azure font-mono">
            Restored {armsDone} / {LEGENDARY_ARMS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {LEGENDARY_ARMS.map((arm) => {
            const isDone = Boolean(checked[arm.trackableId]);
            const guardianQuery = arm.guardian.split(' (')[0];
            const isHighlighted =
              Boolean(highlightQuery) &&
              matchesGearQuery(
                `${arm.restoredForm} ${arm.ancientItem} ${arm.guardian}`,
                highlightQuery!.toLowerCase(),
              );
            return (
              <article
                key={arm.id}
                id={`res-arm-${arm.id}`}
                className={`scroll-mt-20 p-4 sm:p-5 space-y-3 ${
                  isHighlighted ? 'res-moment-card' : 'res-card'
                }`}
              >
                <div className="flex items-start gap-3">
                  <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => onToggle(arm.trackableId)}
                      aria-label={`Mark Legendary Arm ${formatSpoilerText(arm.restoredForm, spoilerSafe)} restored`}
                      className="h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer"
                    />
                  </label>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3
                        className={`text-base font-bold ${
                          isDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        <SpoilerText text={arm.restoredForm} spoilerSafe={spoilerSafe} />
                      </h3>
                      <span className="res-badge res-badge-azure">
                        <SpoilerText text={arm.hero} spoilerSafe={spoilerSafe} />
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)]">
                      <strong className="text-[var(--ink-secondary)]">{arm.ancientItem}: </strong>
                      <SpoilerText text={arm.ancientSource} spoilerSafe={spoilerSafe} />
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg bg-[var(--surface-elevated)] px-2.5 py-2">
                    <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Guardian</p>
                    <p className="font-semibold text-[var(--ink-primary)]">{arm.guardian}</p>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-elevated)] px-2.5 py-2">
                    <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                      Lv. 50 Trial HP
                    </p>
                    <p className="font-mono font-medium text-[var(--ink-primary)]">{arm.lv50Hp}</p>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-elevated)] px-2.5 py-2">
                    <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                      Lv. 75 + Trial HP
                    </p>
                    <p className="font-mono font-medium text-[var(--accent-gold)]">{arm.lv75Hp}</p>
                  </div>
                </div>

                <p className="rounded-lg bg-[var(--surface-elevated)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <strong className="text-[var(--accent-gold)]">Ultimate + Form (99,999 Cap): </strong>
                  <SpoilerText text={arm.ultimatePlusForm} spoilerSafe={spoilerSafe} />
                </p>

                {onNavigate && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onNavigate('bestiary', undefined, guardianQuery)}
                      className="res-btn res-btn-ghost min-h-8 px-2.5 py-1 text-[var(--accent-azure)]"
                    >
                      View {guardianQuery} in Bestiary →
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* 8 Adamantite Sources & Aileen's Forge */}
      <section className="space-y-4" aria-labelledby="res-adamantite-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-adamantite-heading"
              className="scroll-mt-20 font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Adamantite Sources &amp; Aileen’s Weapon Forge (8 Total)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Finish Sub Quest <em>Forger of Wills</em> in Dilmagia (Chapter 5) to open Aileen’s
              Forge on Enterprise starting in Chapter 6. All 8 weapons unlock{' '}
              <em>The Weaponsmith</em> trophy.
            </p>
          </div>
          <span className="res-badge res-badge-gold font-mono">
            Collected {adamantiteDone} / {ADAMANTITE_SOURCES.length}
          </span>
        </div>

        <div className="res-callout-gold p-4 text-xs leading-relaxed text-[var(--ink-primary)]">
          <strong className="text-[var(--accent-gold)]">Update v1.0.2.0 Colosseum Recovery: </strong>
          Patch v1.0.2.0 fixed an early Colosseum bug where backing out of a new match and winning an
          outside fight could skip the first-clear Adamantite or Ancient reward. If you missed a
          reward before updating, inspect the shining spot in front of the Colosseum reception desk
          to reclaim it.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {ADAMANTITE_SOURCES.map((entry) => {
            const isDone = Boolean(checked[entry.trackableId]);
            const colosseumQuery = entry.source.includes('Brawler League')
              ? 'Brawler League'
              : entry.source.includes('Colosseum')
                ? 'Colosseum'
                : null;
            return (
              <article key={entry.id} className="res-card p-4 space-y-2">
                <div className="flex items-start gap-2.5">
                  <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => onToggle(entry.trackableId)}
                      aria-label={`Mark Adamantite #${entry.number} collected`}
                      className="h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer"
                    />
                  </label>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3
                        className={`text-sm font-bold ${
                          isDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        Adamantite #{entry.number} → {entry.forgedWeapon}
                      </h3>
                      <div className="flex items-center gap-1">
                        <span className="res-badge res-badge-azure">
                          <SpoilerText text={entry.hero} spoilerSafe={spoilerSafe} />
                        </span>
                        <span className="res-badge">{entry.chapter}</span>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      <strong className="text-[var(--ink-primary)]">Where to get it: </strong>
                      <SpoilerText text={entry.source} spoilerSafe={spoilerSafe} />
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      <SpoilerText text={entry.weaponStats} spoilerSafe={spoilerSafe} />
                    </p>
                    {onNavigate && colosseumQuery && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => onNavigate('bestiary', undefined, colosseumQuery)}
                          className="res-btn res-btn-ghost min-h-8 px-2 py-1 text-[var(--accent-azure)]"
                        >
                          Colosseum Boss Tactics →
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Rotating Airship Shop Missable Batches */}
      <section className="space-y-4" aria-labelledby="res-airship-missables-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-airship-missables-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Rotating Airship Shop — Permanent Missable Batches
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Not required for any trophy, but the Airship vendor replaces its weapons and armors
              when Chapters 5, 6, and 7 end — older batches never return. Chapter 8 stock stays
              forever.
            </p>
          </div>
          <span className="res-badge res-badge-crimson font-mono">
            Cleared {airshipDone} / {AIRSHIP_MISSABLE_BATCHES.length}
          </span>
        </div>

        <div className="space-y-4">
          {AIRSHIP_MISSABLE_BATCHES.map((batch) => {
            const isDone = Boolean(checked[batch.trackableId]);
            const inputId = `res-airship-${batch.trackableId}`;
            return (
              <article key={batch.trackableId} className="res-cutoff-card p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <label
                      htmlFor={inputId}
                      className="-m-1.5 p-1.5 flex items-center cursor-pointer shrink-0"
                    >
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={isDone}
                        onChange={() => onToggle(batch.trackableId)}
                        aria-label={`Mark ${batch.chapter} Airship Exclusive Batch complete`}
                        className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-crimson)] cursor-pointer shrink-0"
                      />
                    </label>
                    <div className="space-y-1">
                      <h3
                        className={`font-display text-base font-bold ${
                          isDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        <label htmlFor={inputId} className="cursor-pointer">
                          {batch.chapter} Airship Exclusive Batch
                        </label>
                      </h3>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        <strong className="text-[var(--accent-crimson)]">Cutoff: </strong>
                        <SpoilerText text={batch.cutoff} spoilerSafe={spoilerSafe} />
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="res-badge res-badge-crimson">
                      {batch.exclusiveCount} Exclusives
                    </span>
                    <span className="res-badge res-badge-gold font-mono">{batch.totalGil}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-x-auto p-3">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                        <th className="py-1.5 pr-3 font-semibold">Item</th>
                        <th className="py-1.5 px-3 font-semibold whitespace-nowrap">Price</th>
                        <th className="py-1.5 pl-3 font-semibold">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {batch.items.map((item) => (
                        <tr key={item.name}>
                          <td className="py-1.5 pr-3 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                            {item.name}
                          </td>
                          <td className="py-1.5 px-3 font-mono text-[var(--accent-gold)] whitespace-nowrap">
                            {item.price}
                          </td>
                          <td className="py-1.5 pl-3 text-[var(--ink-secondary)]">
                            {item.note ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Ultimate Armor & Accessories */}
      <section className="space-y-3.5" aria-labelledby="res-ultimate-gear-heading">
        <div>
          <h2
            id="res-ultimate-gear-heading"
            className="font-display text-xl font-bold text-[var(--ink-primary)]"
          >
            Best Endgame Armor, Accessories &amp; Situational Weapons
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Key defensive pieces and utility accessories for late bosses, farming, and Lv. 75–99
            superbosses.
          </p>
        </div>

        <div className="res-card overflow-x-auto p-3 sm:p-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                <th className="py-2 pr-3 font-semibold whitespace-nowrap">Slot</th>
                <th className="py-2 px-3 font-semibold whitespace-nowrap">Gear</th>
                <th className="py-2 px-3 font-semibold">Where to Get It</th>
                <th className="py-2 pl-3 font-semibold">Effect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {ULTIMATE_ARMOR_ACCESSORIES.map((gear, index) => {
                const bestiaryTerm = getUltimateGearBestiaryQuery(gear.name);
                const isRowHighlighted =
                  Boolean(highlightQuery) &&
                  matchesGearQuery(`${gear.name} ${gear.source}`, highlightQuery!.toLowerCase());
                return (
                  <tr
                    key={`${gear.slot}-${gear.name}`}
                    id={`res-ultimate-gear-${index}`}
                    className={isRowHighlighted ? 'bg-[var(--accent-azure-soft)]' : undefined}
                  >
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span className="res-badge">{gear.slot}</span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                      <SpoilerText text={gear.name} spoilerSafe={spoilerSafe} />
                    </td>
                    <td className="py-2.5 px-3 text-[var(--ink-secondary)]">
                      <div className="space-y-1">
                        <p className="text-xs">
                          <SpoilerText text={gear.source} spoilerSafe={spoilerSafe} />
                        </p>
                        {onNavigate && bestiaryTerm && (
                          <button
                            type="button"
                            onClick={() => onNavigate('bestiary', undefined, bestiaryTerm)}
                            className="text-xs font-semibold text-[var(--accent-azure)] hover:underline"
                          >
                            View Boss in Bestiary →
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 pl-3 text-[var(--ink-secondary)]">
                      <SpoilerText text={gear.effect} spoilerSafe={spoilerSafe} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Town & Colosseum Shops Directory */}
      <section className="space-y-3.5" aria-labelledby="res-town-shops-heading">
        <div>
          <h2
            id="res-town-shops-heading"
            className="font-display text-xl font-bold text-[var(--ink-primary)]"
          >
            Town &amp; Colosseum Shops Directory
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Quick lookup for notable weapons, MP restoratives, status protection, and elemental
            guard accessories across Lapis.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {TOWN_SHOPS.map((shop) => (
            <article key={shop.town} className="res-card p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ink-primary)]">{shop.town}</h3>
                <span className="res-badge">{shop.chapter}</span>
              </div>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                <SpoilerText text={shop.highlights} spoilerSafe={spoilerSafe} />
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default ArmsGearView;
