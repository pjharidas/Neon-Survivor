import React from 'react';
import type {
  ChallengeModeId,
  CosmeticId,
  HudSnapshot,
  PermanentPerks
} from '../../core/types';

interface ArmoryModalProps {
  snapshot: HudSnapshot;
  onSelectCosmetic: (id: CosmeticId) => void;
  onUpgradePerk: (key: keyof PermanentPerks) => void;
  onSelectChallenge: (mode: ChallengeModeId) => void;
  onClose: () => void;
}

const COSMETICS: ReadonlyArray<{ id: CosmeticId; name: string; cost: number; swatch: string }> = [
  { id: 'default', name: 'Rookie White', cost: 0, swatch: '#00F0FF' },
  { id: 'cyber_gold', name: 'Solar Gold', cost: 25, swatch: '#FFD166' },
  { id: 'violet_pulse', name: 'Grid Violet', cost: 40, swatch: '#C084FC' }
];

const PERKS: ReadonlyArray<{
  key: keyof PermanentPerks;
  label: string;
  desc: string;
}> = [
  { key: 'startingShield', label: 'Aegis Cell', desc: '+5 Start Shield / rank' },
  { key: 'boostDuration', label: 'Turbine Coil', desc: '+10% Boost Pad / rank' },
  { key: 'fragmentBonus', label: 'Core Scanner', desc: '+10% Fragments / rank' }
];

const CHALLENGES: ReadonlyArray<{
  id: ChallengeModeId;
  label: string;
  desc: string;
}> = [
  { id: 'none', label: 'Standard', desc: 'Balanced 7:00 run' },
  { id: 'overload', label: 'Overload', desc: '+25% enemy speed (+25% Frag)' },
  { id: 'no_backup', label: 'No Backup', desc: 'Zero Health Pods (+25% Frag)' },
  { id: 'glass_core', label: 'Glass Core', desc: '65 Max HP, +35% Dmg (+25% Frag)' }
];

export const ArmoryModal: React.FC<ArmoryModalProps> = ({
  snapshot,
  onSelectCosmetic,
  onUpgradePerk,
  onSelectChallenge,
  onClose
}) => {
  const challengesUnlocked = snapshot.records.victories > 0;

  return (
    <div className="modal-backdrop" data-testid="armory-modal">
      <div className="modal-card neon-panel chamfer" style={{ maxWidth: 520 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10
          }}
        >
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.1em', color: 'var(--cyan)' }}>
              ARMORY & GRID LOGS
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              STORY DISCOVERED: {snapshot.discoveredStoryCount} BEATS
            </div>
          </div>
          <div
            data-testid="armory-fragments"
            className="chamfer-sm tabular"
            style={{
              padding: '5px 10px',
              background: 'rgba(44, 242, 214, 0.14)',
              border: '1px solid var(--xp-teal)',
              color: 'var(--xp-teal)',
              fontSize: 13,
              fontWeight: 800
            }}
          >
            {snapshot.gridFragments} FRAGMENTS
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Suit Cosmetics */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>
              SUIT FINISH
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {COSMETICS.map((c) => {
                const owned = snapshot.unlockedCosmetics.includes(c.id);
                const selected = snapshot.selectedCosmetic === c.id;
                const canAfford = snapshot.gridFragments >= c.cost;
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-testid={`cosmetic-${c.id}`}
                    className="chamfer-sm"
                    disabled={!owned && !canAfford}
                    onClick={() => onSelectCosmetic(c.id)}
                    style={{
                      padding: '6px 8px',
                      textAlign: 'left',
                      background: selected ? 'rgba(0, 240, 255, 0.18)' : 'rgba(14, 19, 31, 0.85)',
                      border: `1.5px solid ${selected ? 'var(--cyan)' : 'rgba(147,163,196,0.35)'}`,
                      color: 'var(--text-main)',
                      opacity: !owned && !canAfford ? 0.45 : 1,
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 99,
                          background: c.swatch,
                          display: 'inline-block'
                        }}
                      />
                      <span style={{ fontSize: 11, fontWeight: 800 }}>{c.name}</span>
                    </div>
                    <div style={{ fontSize: 9.5, color: selected ? 'var(--cyan)' : 'var(--xp-teal)', marginTop: 2 }}>
                      {selected ? 'EQUIPPED' : owned ? 'OWNED' : `${c.cost} FRAG`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modest Perks */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>
              SUIT CALIBRATION (MAX RANK 3)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {PERKS.map((p) => {
                const rank = snapshot.perks[p.key];
                const cost = 15 * (rank + 1);
                const maxed = rank >= 3;
                const canAfford = snapshot.gridFragments >= cost;
                return (
                  <button
                    key={p.key}
                    type="button"
                    data-testid={`perk-${p.key}`}
                    className="chamfer-sm"
                    disabled={maxed || !canAfford}
                    onClick={() => onUpgradePerk(p.key)}
                    style={{
                      padding: '6px 8px',
                      textAlign: 'left',
                      background: 'rgba(14, 19, 31, 0.88)',
                      border: `1px solid ${maxed ? 'var(--xp-teal)' : 'rgba(0, 240, 255, 0.4)'}`,
                      color: 'var(--text-main)',
                      opacity: maxed || canAfford ? 1 : 0.5,
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 800 }}>
                      {p.label} ({rank}/3)
                    </div>
                    <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>{p.desc}</div>
                    <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--cyan)', marginTop: 2 }}>
                      {maxed ? 'MAXED' : `UPGRADE · ${cost}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Challenge Modes */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>
              PROTOCOL MODIFIERS {challengesUnlocked ? '' : '(CLEAR 1 RUN TO UNLOCK)'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
              {CHALLENGES.map((ch) => {
                const locked = ch.id !== 'none' && !challengesUnlocked;
                const active = snapshot.activeChallenge === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    data-testid={`challenge-${ch.id}`}
                    className="chamfer-sm"
                    disabled={locked}
                    onClick={() => onSelectChallenge(ch.id)}
                    style={{
                      padding: '6px 8px',
                      textAlign: 'left',
                      background: active ? 'rgba(255, 43, 214, 0.2)' : 'rgba(14, 19, 31, 0.85)',
                      border: `1px solid ${active ? 'var(--magenta)' : 'rgba(147,163,196,0.35)'}`,
                      color: 'var(--text-main)',
                      opacity: locked ? 0.45 : 1,
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 800, color: active ? 'var(--magenta)' : '#fff' }}>
                      {ch.label}
                    </div>
                    <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>{ch.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="armory-close-button"
          className="btn-cyber btn-cyber-primary chamfer-sm"
          style={{ width: '100%', minHeight: 42, marginTop: 12, fontSize: 14 }}
          onClick={onClose}
        >
          DONE
        </button>
      </div>
    </div>
  );
};
