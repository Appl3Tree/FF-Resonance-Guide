import { useMemo, useState } from 'react';
import { ESPERS, HEROES, MECHABO_UPGRADES, VISIONS } from '../../data/visionsPartyData';
import { formatSpoilerText } from '../../lib/spoilerText';
import { CombatAndResonanceLoopSvg } from '../svg/CombatAndResonanceLoopSvg';
import { SpoilerText } from '../ui/SpoilerText';

export interface VisionsPartyViewProps {
  checked: Record<string, boolean>;
  onToggle: (id: string) => void;
  spoilerSafe: boolean;
}

const VISION_CHAPTERS = [
  'All',
  'Chapter 1',
  'Chapter 2',
  'Chapter 3',
  'Chapter 4',
  'Chapter 5',
  'Chapter 7',
] as const;

const VISION_ROLES = [
  'All',
  'Sentinel',
  'Breaker',
  'Medic',
  'Commando',
  'Saboteur',
] as const;

export function VisionsPartyView({
  checked,
  onToggle,
  spoilerSafe,
}: VisionsPartyViewProps) {
  const [chapterFilter, setChapterFilter] = useState<(typeof VISION_CHAPTERS)[number]>('All');
  const [roleFilter, setRoleFilter] = useState<(typeof VISION_ROLES)[number]>('All');

  const substoriesDone = useMemo(
    () => HEROES.filter((hero) => Boolean(checked[hero.substoryTrackableId])).length,
    [checked],
  );
  const visionsDone = useMemo(
    () => VISIONS.filter((vision) => Boolean(checked[vision.trackableId])).length,
    [checked],
  );
  const espersDone = useMemo(
    () => ESPERS.filter((esper) => Boolean(checked[esper.trackableId])).length,
    [checked],
  );

  const filteredVisions = useMemo(
    () =>
      VISIONS.filter((vision) => {
        if (chapterFilter !== 'All' && !vision.unlockChapter.startsWith(chapterFilter)) {
          return false;
        }
        if (roleFilter !== 'All' && vision.role !== roleFilter) {
          return false;
        }
        return true;
      }),
    [chapterFilter, roleFilter],
  );

  return (
    <div className="space-y-8">
      {/* Combat & Resonance Loop Schematic */}
      <section className="res-card p-4 sm:p-5 space-y-2.5" aria-labelledby="res-combat-loop-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="res-combat-loop-heading"
            className="font-display text-base font-bold text-[var(--ink-primary)]"
          >
            Combat, Stagger &amp; Resonance Flow
          </h2>
          <span className="res-badge res-badge-azure">Battle Overview</span>
        </div>
        <div className="res-svg-scroll">
          <CombatAndResonanceLoopSvg />
        </div>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          Hit enemy weaknesses for 1.5× damage and 3× Stagger drain. Stagger every enemy in one turn
          for a Sweeping Stagger, Bonus Phase actions, and your Vision Resonance wheel.
        </p>
      </section>

      {/* 8 Playable Heroes */}
      <section className="space-y-4" aria-labelledby="res-heroes-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-heroes-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Playable Party (8 Heroes)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Every hero has a fixed Role, unique Limit Bursts, a one-time permanent stat dialogue
              choice, and a personal substory.
            </p>
          </div>
          <span className="res-badge res-badge-emerald font-mono">
            Substories {substoriesDone} / {HEROES.length}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {HEROES.map((hero) => {
            const substoryDone = Boolean(checked[hero.substoryTrackableId]);
            return (
              <article key={hero.id} className="res-card p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                        <SpoilerText text={hero.name} spoilerSafe={spoilerSafe} />
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Joins: <SpoilerText text={hero.joinChapter} spoilerSafe={spoilerSafe} />
                      </p>
                    </div>
                    <span className="res-badge res-badge-azure">{hero.role}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-[var(--surface-elevated)] px-2.5 py-2">
                      <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Weapon</p>
                      <p className="font-medium text-[var(--ink-primary)]">{hero.weaponType}</p>
                    </div>
                    <div className="rounded-lg bg-[var(--surface-elevated)] px-2.5 py-2">
                      <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Armor</p>
                      <p className="font-medium text-[var(--ink-primary)]">{hero.armorTypes}</p>
                    </div>
                    <div className="rounded-lg bg-[var(--surface-elevated)] px-2.5 py-2">
                      <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Focus</p>
                      <p className="font-medium text-[var(--ink-primary)]">{hero.elementFocus}</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    <p>
                      <strong className="text-[var(--ink-primary)]">Limit Bursts: </strong>
                      <SpoilerText text={hero.limitBursts} spoilerSafe={spoilerSafe} />
                    </p>
                    <p>
                      <strong className="text-[var(--ink-primary)]">Unique Kit: </strong>
                      <SpoilerText text={hero.uniqueMechanics} spoilerSafe={spoilerSafe} />
                    </p>
                    <p className="res-callout-gold px-3 py-2 text-[var(--ink-primary)]">
                      <strong className="text-[var(--accent-gold)]">Stat Choice Tip: </strong>
                      <SpoilerText text={hero.statChoiceTip} spoilerSafe={spoilerSafe} />
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 hover:border-[var(--border-strong)] transition-colors">
                  <label
                    htmlFor={`res-substory-${hero.id}`}
                    className="-m-1.5 p-1.5 flex items-center cursor-pointer shrink-0"
                  >
                    <input
                      id={`res-substory-${hero.id}`}
                      type="checkbox"
                      checked={substoryDone}
                      onChange={() => onToggle(hero.substoryTrackableId)}
                      aria-label={`Mark ${formatSpoilerText(hero.name, spoilerSafe)} substory ${formatSpoilerText(hero.substoryTitle, spoilerSafe)} complete`}
                      className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer shrink-0"
                    />
                  </label>
                  <div className="min-w-0 space-y-0.5">
                    <p
                      className={`text-xs font-semibold ${
                        substoryDone
                          ? 'line-through text-[var(--ink-muted)]'
                          : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      Substory: <SpoilerText text={hero.substoryTitle} spoilerSafe={spoilerSafe} />
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      <SpoilerText text={hero.substoryReward} spoilerSafe={spoilerSafe} />
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 26 Checkable Visions */}
      <section className="space-y-4" aria-labelledby="res-visions-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-visions-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Visions (26 Total)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              2 story tutorials, 16 Sanctums of Light, 7 Vision Sub Quests, and 1 optional boss
              victory. None are missable.
            </p>
          </div>
          <span className="res-badge res-badge-azure font-mono">
            Collected {visionsDone} / {VISIONS.length}
          </span>
        </div>

        {/* Awakening & MR9 Reference Box */}
        <div className="res-callout-azure p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
          <div className="space-y-1">
            <p className="font-semibold text-[var(--accent-azure)]">
              Vision Awakening (Moogle of Light)
            </p>
            <p className="text-[var(--ink-secondary)]">
              Awakening upgrades a Vision permanently for every hero: <strong>1★</strong> costs 1
              Magicite Shard, <strong>2★</strong> costs 1 Magicite, and <strong>3★</strong> costs 1
              Magicite Cryst (unlocks ultimate spells and passives plus the{' '}
              <em>Awakened Light</em> trophy).
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-[var(--accent-azure)]">
              Mastery Rank 9 (MR9) &amp; Spirits
            </p>
            <p className="text-[var(--ink-secondary)]">
              Earning MRP raises a hero’s Mastery Rank from MR0 to MR9, granting AP to mix learned
              skills across 8 slots and unlocking that Vision’s signature MR9 Spirit passive. Max 8
              different Visions to MR9 for <em>Vision Connoisseur</em>.
            </p>
          </div>
        </div>

        {/* Chapter & Role Filters */}
        <div className="res-card p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter Visions by chapter">
            <span className="text-xs font-semibold text-[var(--ink-muted)] mr-1">Chapter:</span>
            {VISION_CHAPTERS.map((chap) => (
              <button
                key={chap}
                type="button"
                aria-pressed={chapterFilter === chap}
                onClick={() => setChapterFilter(chap)}
                className={`res-btn min-h-8 px-2.5 py-1 ${
                  chapterFilter === chap ? 'res-btn-active' : 'res-btn-ghost'
                }`}
              >
                {chap.replace('Chapter ', 'Ch. ')}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter Visions by role">
              <span className="text-xs font-semibold text-[var(--ink-muted)] mr-1">Role:</span>
              {VISION_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  aria-pressed={roleFilter === role}
                  onClick={() => setRoleFilter(role)}
                  className={`res-btn min-h-8 px-2.5 py-1 ${
                    roleFilter === role ? 'res-btn-active' : 'res-btn-ghost'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-[var(--ink-muted)]">
              Showing {filteredVisions.length} of {VISIONS.length}
            </span>
          </div>
        </div>

        {filteredVisions.length === 0 ? (
          <div className="res-card p-6 text-center space-y-3">
            <p className="text-sm text-[var(--ink-secondary)]">
              No Visions match that Chapter and Role combination.
            </p>
            <button
              type="button"
              onClick={() => {
                setChapterFilter('All');
                setRoleFilter('All');
              }}
              className="res-btn res-btn-secondary"
            >
              Show All 26 Visions
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredVisions.map((vision) => {
              const isDone = Boolean(checked[vision.trackableId]);
              return (
                <article key={vision.id} className="res-card p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => onToggle(vision.trackableId)}
                        aria-label={`Mark Vision ${formatSpoilerText(vision.name, spoilerSafe)} collected`}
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
                          <SpoilerText text={vision.name} spoilerSafe={spoilerSafe} />
                        </h3>
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="res-badge font-mono">{vision.origin}</span>
                          <span className="res-badge res-badge-azure">{vision.role}</span>
                          <span className="res-badge res-badge-gold">{vision.unlockChapter}</span>
                        </div>
                      </div>
                      <p className="text-xs text-[var(--ink-muted)]">
                        <SpoilerText text={vision.method} spoilerSafe={spoilerSafe} /> ·{' '}
                        <SpoilerText text={vision.location} spoilerSafe={spoilerSafe} />
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    <p>
                      <strong className="text-[var(--ink-primary)]">Kit &amp; Awakening: </strong>
                      <SpoilerText text={vision.kitHighlights} spoilerSafe={spoilerSafe} />
                    </p>
                    <p className="rounded-lg bg-[var(--surface-elevated)] px-3 py-2">
                      <strong className="text-[var(--accent-azure)]">
                        Resonance — <SpoilerText text={vision.resonanceName} spoilerSafe={spoilerSafe} />:
                      </strong>{' '}
                      <SpoilerText text={vision.resonanceEffect} spoilerSafe={spoilerSafe} />
                    </p>
                    <p>
                      <strong className="text-[var(--ink-primary)]">MR9 Spirit Note: </strong>
                      <SpoilerText text={vision.spiritNote} spoilerSafe={spoilerSafe} />
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 9 Checkable Espers */}
      <section className="space-y-4" aria-labelledby="res-espers-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="res-espers-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              Espers (9 Total)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Only Fina and{' '}
              <SpoilerText
                text="[[SPOILER:8th Hero|Archwitch Fina]]"
                spoilerSafe={spoilerSafe}
              />{' '}
              can use Summon Esper. Every Esper naturally breaks the 9,999 damage cap up to 99,999.
            </p>
          </div>
          <span className="res-badge res-badge-gold font-mono">
            Bound {espersDone} / {ESPERS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {ESPERS.map((esper) => {
            const isDone = Boolean(checked[esper.trackableId]);
            return (
              <article key={esper.id} className="res-card p-4 space-y-2.5">
                <div className="flex items-start gap-3">
                  <label className="-m-1.5 p-1.5 mt-0 flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => onToggle(esper.trackableId)}
                      aria-label={`Mark Esper ${formatSpoilerText(esper.name, spoilerSafe)} bound`}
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
                        <SpoilerText text={esper.name} spoilerSafe={spoilerSafe} />
                      </h3>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="res-badge res-badge-gold">{esper.unlockChapter}</span>
                        <span className="res-badge font-mono">{esper.trialLevel}</span>
                        {esper.trialHp && (
                          <span className="res-badge font-mono">HP {esper.trialHp}</span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)]">
                      <SpoilerText text={esper.location} spoilerSafe={spoilerSafe} />
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <p>
                    <strong className="text-[var(--ink-primary)]">Trial Weakness: </strong>
                    <SpoilerText text={esper.weakness} spoilerSafe={spoilerSafe} />
                  </p>
                  <p>
                    <strong className="text-[var(--ink-primary)]">Summon Role: </strong>
                    <SpoilerText text={esper.roleNote} spoilerSafe={spoilerSafe} />
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Verun's Mechabo Upgrade Chain */}
      <section className="res-card p-5 space-y-4" aria-labelledby="res-mechabo-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="res-mechabo-heading"
              className="font-display text-lg font-bold text-[var(--ink-primary)]"
            >
              Verun’s Mechabo Upgrade Chain (Lid)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Complete all 3 staged hunts for Verun to unlock Lid’s full Mechabo skill line and the
              Mechabo Mania trophy.
            </p>
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(checked['tr-39-mechabo-mania'])}
              onChange={() => onToggle('tr-39-mechabo-mania')}
              className="h-4 w-4 rounded accent-[var(--accent-azure)] cursor-pointer"
            />
            <span className="text-xs font-semibold text-[var(--ink-primary)]">
              Ultimate Mechabo Complete
            </span>
          </label>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {MECHABO_UPGRADES.map((step, index) => (
            <li
              key={step.questName}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5 space-y-1.5"
            >
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-azure)]">
                Step {index + 1} of 3
              </p>
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">{step.questName}</h3>
              <p className="text-xs text-[var(--ink-muted)]">{step.chapter}</p>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                <strong className="text-[var(--ink-primary)]">Task: </strong>
                <SpoilerText text={step.requirements} spoilerSafe={spoilerSafe} />
              </p>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                <strong className="text-[var(--accent-gold)]">Reward: </strong>
                <SpoilerText text={step.reward} spoilerSafe={spoilerSafe} />
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default VisionsPartyView;
