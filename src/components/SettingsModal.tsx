import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, Trash2, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../audio-engine/SoundEngine';
import { useSyntaxXStore } from '../stores/useSyntaxXStore';
import { THEME_LIST } from '../themes';
import type {
  CaretStyle,
  FontFamilyOption,
  KeyboardLayoutId,
  ParticleStyle,
  SoundPack,
} from '../types';

const PARTICLE_STYLES: Array<{ id: ParticleStyle; label: string }> = [
  { id: 'pixel', label: 'Pixel' },
  { id: 'neon', label: 'Neon' },
  { id: 'fire', label: 'Fire Embers' },
  { id: 'electric', label: 'Electric' },
  { id: 'glass', label: 'Glass Shatter' },
  { id: 'stardust', label: 'Stardust' },
  { id: 'sakura', label: 'Sakura Petals' },
  { id: 'glitch', label: 'Digital Glitch' },
  { id: 'blackhole', label: 'Black Hole' },
];

const SOUND_PACKS: Array<{ id: SoundPack; label: string }> = [
  { id: 'mechanical', label: 'Mechanical' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'soft', label: 'Soft Click' },
  { id: 'bubble', label: 'Bubble Pop' },
  { id: 'laser', label: 'Laser' },
  { id: 'electric', label: 'Electric' },
  { id: 'digital', label: 'Digital Beep' },
];

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-4 py-2.5 text-left cursor-pointer group"
    >
      <div>
        <span className="text-sm font-medium text-[var(--sx-text)] group-hover:text-[var(--sx-primary)] transition-colors">
          {label}
        </span>
        {description && (
          <p className="text-xs text-[var(--sx-text-dim)]">{description}</p>
        )}
      </div>
      <span
        className={`relative w-10 h-5 rounded-full transition-colors duration-200 shrink-0 ${
          checked ? 'bg-[var(--sx-primary)]' : 'bg-[var(--sx-surface-hover)] border border-[var(--sx-border)]'
        }`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}

export function SettingsModal() {
  const isOpen = useSyntaxXStore((s) => s.isSettingsOpen);
  const setOpen = useSyntaxXStore((s) => s.setSettingsOpen);
  const settings = useSyntaxXStore((s) => s.settings);
  const bestWpm = useSyntaxXStore((s) => s.bestWpm);
  const updateSettings = useSyntaxXStore((s) => s.updateSettings);
  const setTheme = useSyntaxXStore((s) => s.setTheme);
  const resetSettings = useSyntaxXStore((s) => s.resetSettings);
  const resetPersonalBest = useSyntaxXStore((s) => s.resetPersonalBest);

  const [confirmClearPB, setConfirmClearPB] = useState(false);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="SyntaxX Settings"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md z-50 bg-[var(--sx-surface)] border-l border-[var(--sx-border)] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--sx-border)]">
              <div>
                <h2 className="font-heading font-bold text-lg text-[var(--sx-text)]">
                  Settings
                </h2>
                <p className="text-xs text-[var(--sx-text-dim)]">
                  Saved automatically in this browser
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close settings"
                className="p-2 rounded-xl text-[var(--sx-text-dim)] hover:text-[var(--sx-text)] hover:bg-[var(--sx-surface-hover)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Background Scene */}
              <section>
                <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--sx-text-dim)] mb-3">
                  Background Scene
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateSettings({ backgroundScene: 'kashi' })}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      settings.backgroundScene === 'kashi'
                        ? 'border-[#FFB347] bg-[#FFB347]/12'
                        : 'border-[var(--sx-border)] bg-[var(--sx-bg)]/45 hover:border-[var(--sx-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-heading font-semibold text-sm text-[var(--sx-text)]">
                        Neon Kashi
                      </span>
                      <span className="flex gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FFB347]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#00D9FF]" />
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--sx-text-dim)]">
                      Midnight Banaras ghats & Ganga
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateSettings({ backgroundScene: 'cyber' })}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      settings.backgroundScene === 'cyber'
                        ? 'border-[var(--sx-primary)] bg-[var(--sx-primary)]/12'
                        : 'border-[var(--sx-border)] bg-[var(--sx-bg)]/45 hover:border-[var(--sx-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-heading font-semibold text-sm text-[var(--sx-text)]">
                        Cyber Grid
                      </span>
                      <span className="flex gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#00E5FF]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6]" />
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--sx-text-dim)]">
                      Classic futuristic neon grid
                    </span>
                  </button>
                </div>
              </section>

              {/* Themes */}
              <section>
                <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--sx-text-dim)] mb-3">
                  Visual Theme
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_LIST.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        settings.theme === t.id
                          ? 'border-[var(--sx-primary)] bg-[var(--sx-primary)]/10'
                          : 'border-[var(--sx-border)] bg-[var(--sx-bg)]/45 hover:border-[var(--sx-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-heading font-semibold text-sm text-[var(--sx-text)]">
                          {t.name}
                        </span>
                        <span className="flex gap-1">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.primary }} />
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.secondary }} />
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--sx-text-dim)]">{t.description}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Particle Destruction */}
              <section>
                <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--sx-text-dim)] mb-3">
                  Particle Destruction
                </h3>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {PARTICLE_STYLES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateSettings({ particleStyle: p.id })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer transition-all ${
                        settings.particleStyle === p.id
                          ? 'border-[var(--sx-primary)] bg-[var(--sx-primary)]/15 text-[var(--sx-primary)]'
                          : 'border-[var(--sx-border)] bg-[var(--sx-bg)]/45 text-[var(--sx-text-dim)]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <label className="block mb-3">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[var(--sx-text)]">Particle Intensity</span>
                    <span className="font-mono-typing text-[var(--sx-primary)]">
                      {settings.particleIntensity === 0 ? 'Disabled' : `${settings.particleIntensity}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={settings.particleIntensity}
                    onChange={(e) => updateSettings({ particleIntensity: Number(e.target.value) })}
                    className="w-full sx-slider"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[var(--sx-text)]">Animation Intensity</span>
                    <span className="font-mono-typing text-[var(--sx-primary)]">
                      {settings.animationIntensity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={settings.animationIntensity}
                    onChange={(e) => updateSettings({ animationIntensity: Number(e.target.value) })}
                    className="w-full sx-slider"
                  />
                </label>
              </section>

              {/* Sound */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--sx-text-dim)]">
                    Sound System
                  </h3>
                  <button
                    type="button"
                    onClick={() => soundEngine.playKeypress()}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--sx-primary)] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Test
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {SOUND_PACKS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        updateSettings({ soundPack: sp.id });
                        soundEngine.configure({ pack: sp.id });
                        soundEngine.playKeypress();
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                        settings.soundPack === sp.id
                          ? 'border-[var(--sx-primary)] bg-[var(--sx-primary)]/15 text-[var(--sx-primary)]'
                          : 'border-[var(--sx-border)] bg-[var(--sx-bg)]/45 text-[var(--sx-text-dim)]'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>

                <label className="block mb-2">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[var(--sx-text)]">Master Volume</span>
                    <span className="font-mono-typing text-[var(--sx-primary)]">
                      {settings.masterVolume}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.masterVolume}
                    onChange={(e) => updateSettings({ masterVolume: Number(e.target.value) })}
                    className="w-full sx-slider"
                  />
                </label>

                <Toggle
                  label="Error Sound"
                  checked={settings.errorSoundEnabled}
                  onChange={(v) => updateSettings({ errorSoundEnabled: v })}
                />
                <Toggle
                  label="Zen Ambient Sound"
                  checked={settings.ambientSoundEnabled}
                  onChange={(v) => updateSettings({ ambientSoundEnabled: v })}
                />
              </section>

              {/* Typography & Caret */}
              <section>
                <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--sx-text-dim)] mb-3">
                  Typography & Caret
                </h3>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <label className="text-xs text-[var(--sx-text-dim)]">
                    Font Family
                    <select
                      value={settings.fontFamily}
                      onChange={(e) => updateSettings({ fontFamily: e.target.value as FontFamilyOption })}
                      className="mt-1 w-full rounded-lg bg-[var(--sx-bg)] border border-[var(--sx-border)] px-2.5 py-2 text-xs text-[var(--sx-text)]"
                    >
                      <option value="jetbrains">JetBrains Mono</option>
                      <option value="fira">Fira Code</option>
                      <option value="source">Source Code Pro</option>
                      <option value="mono">System Mono</option>
                    </select>
                  </label>
                  <label className="text-xs text-[var(--sx-text-dim)]">
                    Caret Style
                    <select
                      value={settings.caretStyle}
                      onChange={(e) => updateSettings({ caretStyle: e.target.value as CaretStyle })}
                      className="mt-1 w-full rounded-lg bg-[var(--sx-bg)] border border-[var(--sx-border)] px-2.5 py-2 text-xs text-[var(--sx-text)]"
                    >
                      <option value="line">Line</option>
                      <option value="block">Block</option>
                      <option value="underline">Underline</option>
                      <option value="glow">Glow Beam</option>
                    </select>
                  </label>
                </div>

                <label className="block mb-3">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[var(--sx-text)]">Typing Font Size</span>
                    <span className="font-mono-typing text-[var(--sx-primary)]">
                      {settings.fontSize}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={24}
                    max={48}
                    value={settings.fontSize}
                    onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
                    className="w-full sx-slider"
                  />
                </label>

                <label className="block text-xs text-[var(--sx-text-dim)]">
                  Keyboard Layout (Heatmap)
                  <select
                    value={settings.keyboardLayout}
                    onChange={(e) => updateSettings({ keyboardLayout: e.target.value as KeyboardLayoutId })}
                    className="mt-1 w-full rounded-lg bg-[var(--sx-bg)] border border-[var(--sx-border)] px-2.5 py-2 text-xs text-[var(--sx-text)]"
                  >
                    <option value="qwerty">QWERTY</option>
                    <option value="dvorak">Dvorak</option>
                    <option value="colemak">Colemak</option>
                  </select>
                </label>
              </section>

              {/* Gameplay & Accessibility */}
              <section className="divide-y divide-[var(--sx-border)]">
                <Toggle
                  label="Live WPM Display"
                  checked={settings.showLiveWpm}
                  onChange={(v) => updateSettings({ showLiveWpm: v })}
                />
                <Toggle
                  label="Live Accuracy Display"
                  checked={settings.showLiveAccuracy}
                  onChange={(v) => updateSettings({ showLiveAccuracy: v })}
                />
                <Toggle
                  label="Combo Milestones"
                  checked={settings.comboNotifications}
                  onChange={(v) => updateSettings({ comboNotifications: v })}
                />
                <Toggle
                  label="Background Animation"
                  checked={settings.backgroundAnimation}
                  onChange={(v) => updateSettings({ backgroundAnimation: v })}
                />
                <Toggle
                  label="Backspace Across Words"
                  description="Jump back to edit previous non-destroyed words"
                  checked={settings.allowBackspaceAcrossWords}
                  onChange={(v) => updateSettings({ allowBackspaceAcrossWords: v })}
                />
                <Toggle
                  label="Show Restart Shortcut"
                  checked={settings.showRestartShortcut}
                  onChange={(v) => updateSettings({ showRestartShortcut: v })}
                />
                <Toggle
                  label="Reduced Motion"
                  checked={settings.reducedMotion}
                  onChange={(v) => updateSettings({ reducedMotion: v })}
                />
                <Toggle
                  label="Performance Mode"
                  description="Disables heavy particles & ambient canvas"
                  checked={settings.performanceMode}
                  onChange={(v) => updateSettings({ performanceMode: v })}
                />
              </section>

              {/* Danger / Reset zone */}
              <section className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={resetSettings}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium bg-[var(--sx-bg)] border border-[var(--sx-border)] text-[var(--sx-text)] hover:border-[var(--sx-primary)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restore Default Settings
                </button>

                {bestWpm && !confirmClearPB && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearPB(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium bg-[var(--sx-error)]/10 border border-[var(--sx-error)]/30 text-[var(--sx-error)] hover:bg-[var(--sx-error)]/20 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear Personal Best ({bestWpm.wpm} WPM)
                  </button>
                )}

                {confirmClearPB && (
                  <div className="p-3 rounded-xl bg-[var(--sx-error)]/10 border border-[var(--sx-error)]/40 flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--sx-error)]">Reset saved best?</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClearPB(false)}
                        className="px-2.5 py-1 rounded-lg text-xs text-[var(--sx-text-dim)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetPersonalBest();
                          setConfirmClearPB(false);
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--sx-error)] text-white cursor-pointer"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
