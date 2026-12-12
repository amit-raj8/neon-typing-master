import type { ThemeId, ThemePalette } from '../types';

export const THEMES: Record<ThemeId, ThemePalette> = {
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Deep navy, cyan & purple neon',
    bg: '#050814',
    surface: '#0B1220',
    surfaceHover: '#101827',
    border: 'rgba(148, 163, 184, 0.12)',
    borderStrong: 'rgba(0, 229, 255, 0.45)',
    primary: '#00E5FF',
    secondary: '#8B5CF6',
    success: '#00FFA3',
    error: '#FF4D6D',
    warning: '#FFB800',
    text: '#EAF2FF',
    textDim: '#94A3B8',
    textMuted: '#64748B',
    defaultParticleStyle: 'neon',
    ambientType: 'grid',
    particleColors: ['#00E5FF', '#22D3EE', '#8B5CF6', '#00FFA3', '#E879F9'],
    gradientPreview: ['#00E5FF', '#8B5CF6', '#050814'],
  },
  galaxy: {
    id: 'galaxy',
    name: 'Galaxy',
    description: 'Deep violet & cosmic stardust',
    bg: '#070614',
    surface: '#100E24',
    surfaceHover: '#191638',
    border: 'rgba(167, 139, 250, 0.12)',
    borderStrong: 'rgba(167, 139, 250, 0.45)',
    primary: '#A78BFA',
    secondary: '#38BDF8',
    success: '#34D399',
    error: '#FB7185',
    warning: '#FBBF24',
    text: '#F5F3FF',
    textDim: '#7C749E',
    textMuted: '#4C466B',
    defaultParticleStyle: 'stardust',
    ambientType: 'stars',
    particleColors: ['#A78BFA', '#38BDF8', '#F472B6', '#FDE68A', '#818CF8'],
    gradientPreview: ['#A78BFA', '#38BDF8', '#070614'],
  },
  matrix: {
    id: 'matrix',
    name: 'Matrix',
    description: 'Terminal green & digital rain',
    bg: '#040A06',
    surface: '#09140D',
    surfaceHover: '#0F2216',
    border: 'rgba(0, 255, 136, 0.12)',
    borderStrong: 'rgba(0, 255, 136, 0.45)',
    primary: '#00FF88',
    secondary: '#00C853',
    success: '#69F0AE',
    error: '#FF5252',
    warning: '#FFD740',
    text: '#E8FFF2',
    textDim: '#4E8264',
    textMuted: '#2C523C',
    defaultParticleStyle: 'glitch',
    ambientType: 'rain',
    particleColors: ['#00FF88', '#00C853', '#69F0AE', '#B9F6CA', '#00E676'],
    gradientPreview: ['#00FF88', '#00C853', '#040A06'],
  },
  inferno: {
    id: 'inferno',
    name: 'Inferno',
    description: 'Obsidian flame & embers',
    bg: '#0D0705',
    surface: '#190E0A',
    surfaceHover: '#261610',
    border: 'rgba(255, 107, 43, 0.14)',
    borderStrong: 'rgba(255, 107, 43, 0.48)',
    primary: '#FF6B2B',
    secondary: '#FFAB00',
    success: '#76FF03',
    error: '#FF1744',
    warning: '#FFD600',
    text: '#FFF3E8',
    textDim: '#8F6B5B',
    textMuted: '#5C4034',
    defaultParticleStyle: 'fire',
    ambientType: 'embers',
    particleColors: ['#FF6B2B', '#FFAB00', '#FF3D00', '#FFD740', '#FF8F00'],
    gradientPreview: ['#FF6B2B', '#FFAB00', '#0D0705'],
  },
  frozen: {
    id: 'frozen',
    name: 'Frozen',
    description: 'Arctic ice & crystal shatter',
    bg: '#060C12',
    surface: '#0D1824',
    surfaceHover: '#142436',
    border: 'rgba(125, 211, 252, 0.14)',
    borderStrong: 'rgba(125, 211, 252, 0.48)',
    primary: '#7DD3FC',
    secondary: '#E0F2FE',
    success: '#5EEAD4',
    error: '#FB7185',
    warning: '#FCD34D',
    text: '#F0F9FF',
    textDim: '#64859E',
    textMuted: '#3E576B',
    defaultParticleStyle: 'glass',
    ambientType: 'frost',
    particleColors: ['#7DD3FC', '#E0F2FE', '#38BDF8', '#BAE6FD', '#FFFFFF'],
    gradientPreview: ['#7DD3FC', '#E0F2FE', '#060C12'],
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura',
    description: 'Midnight blossom & soft violet',
    bg: '#0E070D',
    surface: '#1A0F18',
    surfaceHover: '#261724',
    border: 'rgba(244, 114, 182, 0.14)',
    borderStrong: 'rgba(244, 114, 182, 0.48)',
    primary: '#F472B6',
    secondary: '#C084FC',
    success: '#6EE7B7',
    error: '#FF4757',
    warning: '#FBBF24',
    text: '#FDF2F8',
    textDim: '#9A6D88',
    textMuted: '#5E3D52',
    defaultParticleStyle: 'sakura',
    ambientType: 'petals',
    particleColors: ['#F472B6', '#FBCFE8', '#C084FC', '#F9A8D4', '#FFFFFF'],
    gradientPreview: ['#F472B6', '#C084FC', '#0E070D'],
  },
};

export const THEME_LIST: ThemePalette[] = Object.values(THEMES);

export function applyThemeToDocument(themeId: ThemeId): void {
  const t = THEMES[themeId] ?? THEMES.cyberpunk;
  const root = document.documentElement;
  root.style.setProperty('--sx-bg', t.bg);
  root.style.setProperty('--sx-surface', t.surface);
  root.style.setProperty('--sx-surface-hover', t.surfaceHover);
  root.style.setProperty('--sx-border', t.border);
  root.style.setProperty('--sx-border-strong', t.borderStrong);
  root.style.setProperty('--sx-primary', t.primary);
  root.style.setProperty('--sx-secondary', t.secondary);
  root.style.setProperty('--sx-success', t.success);
  root.style.setProperty('--sx-error', t.error);
  root.style.setProperty('--sx-warning', t.warning);
  root.style.setProperty('--sx-text', t.text);
  root.style.setProperty('--sx-text-dim', t.textDim);
  root.style.setProperty('--sx-text-muted', t.textMuted);
  root.style.setProperty('--sx-glow', `${t.primary}40`);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.bg);
}
