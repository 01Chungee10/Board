import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// The public Kyowon site's Noto Sans KR and orange/black palette.
// The local OFL font remains owned by the Kyowon entry stylesheet.
export const kyowonBoardTheme = defineTheme({
  name: 'kyowon-board',
  extends: neutralTheme,
  typography: {
    scale: {base: 16, ratio: 1.2},
    body: {family: 'Noto Sans KR', fallbacks: '"Malgun Gothic", "Segoe UI", sans-serif'},
    heading: {family: 'Noto Sans KR', fallbacks: '"Malgun Gothic", "Segoe UI", sans-serif'},
    code: {family: 'Consolas', fallbacks: '"Cascadia Code", ui-monospace, monospace'},
  },
  radius: {base: 4, multiplier: 1},
  tokens: {
    '--color-background-body': '#ffffff',
    '--color-background-surface': '#ffffff',
    '--color-background-card': '#ffffff',
    '--color-background-popover': '#ffffff',
    '--color-background-muted': '#f7f7f5',
    '--color-text-primary': '#333333',
    '--color-text-secondary': '#666666',
    '--color-text-tertiary': '#666666',
    '--color-text-accent': '#9a4200',
    '--color-accent': '#ff7200',
    '--color-accent-muted': '#fff3e8',
    '--color-on-accent': '#1a1818',
    '--color-border': '#e5e5e5',
    '--color-border-emphasized': '#8f857c',
    '--color-focus': '#9a4200',
  },
  components: {
    button: {
      base: {borderRadius: 'var(--radius-element)', fontWeight: 'var(--font-weight-semibold)', minHeight: '2.25rem'},
      'variant:primary': {backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)'},
      'variant:secondary': {
        backgroundColor: 'var(--color-background-surface)',
        color: 'var(--color-text-primary)',
        boxShadow: 'inset 0 0 0 .0625rem var(--color-border-emphasized)',
      },
      'variant:ghost': {backgroundColor: 'transparent', color: 'var(--color-text-primary)'},
    },
  },
});
