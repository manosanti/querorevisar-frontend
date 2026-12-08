import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { colors, font, pwa } from './index.ts';
import { renderThemeCss, renderTokensCss } from './render.ts';

const dir = import.meta.dirname;
// Checkouts with core.autocrlf=true may turn LF into CRLF; compare content, not line endings.
const read = (name: string) => readFileSync(join(dir, name), 'utf8').split(String.fromCharCode(13)).join('');

describe('tokens', () => {
  it('tokens.css is up to date with src/index.ts', () => {
    expect(read('tokens.css')).toBe(renderTokensCss());
  });

  it('theme.css is up to date with src/index.ts', () => {
    expect(read('theme.css')).toBe(renderThemeCss());
  });

  it('uses the v14 palette (docs/reference/QueroRevisar v14.dc.html)', () => {
    expect(colors.primary).toBe('#1640b8');
    expect(colors.band).toBe('#0b1f3a');
    expect(colors.accent).toBe('#ffb020');
    expect(colors.page).toBe('#f1f4f7');
    expect(pwa.themeColor).toBe('#0b1f3a');
  });

  it('loads Archivo for display text next to Figtree', () => {
    expect(font.display.startsWith('Archivo')).toBe(true);
    expect(font.googleFontsHref).toContain('family=Archivo');
    expect(font.googleFontsHref).toContain('family=Figtree');
    expect(renderThemeCss()).toContain('--font-display: var(--font-display-family);');
  });
});
