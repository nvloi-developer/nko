import type { Config } from 'tailwindcss';

/** Tailwind maps to the design tokens in src/shared/ui/styles/tokens.css — never hex here. */
const v = (name: string) => `var(--${name})`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    screens: { sm: '560px', md: '921px', lg: '1280px' },
    extend: {
      colors: {
        char: v('char'), bg: v('bg'), surface: v('surface'), 'surface-2': v('surface2'), 'surface-3': v('surface3'),
        brand: v('brand'), 'brand-hover': v('brand-hover'), 'brand-ink': v('brand-ink'), 'brand-soft': v('brand-soft'), 'brand-tint': v('brand-tint'), 'on-brand': v('on-brand'),
        heading: v('heading'), ink: v('ink'), muted: v('muted'), line: v('line'),
        ok: v('ok'), 'ok-soft': v('ok-soft'), 'ok-ink': v('ok-ink'), warn: v('warn'), 'warn-soft': v('warn-soft'), danger: v('danger'), 'danger-soft': v('danger-soft'),
      },
      fontFamily: { serif: v('fd'), sans: v('fb') },
      borderRadius: { none: '0', DEFAULT: '0' },
      maxWidth: { wrap: v('maxw') },
      transitionTimingFunction: { out: v('ease-out') },
    },
  },
  plugins: [],
};
export default config;
