import { contrastRatio } from './contrast';
import { palette } from './tokens';

const AA_TEXT = 4.5;

describe.each(['light', 'dark'] as const)('palette %s', (scheme) => {
  const c = palette[scheme];

  const textPairs: [string, string, string][] = [
    ['text / background', c.text, c.background],
    ['text / surface', c.text, c.surface],
    ['textSecondary / surface', c.textSecondary, c.surface],
    ['textSecondary / background', c.textSecondary, c.background],
    ['textTertiary / surface', c.textTertiary, c.surface],
    ['textTertiary / background', c.textTertiary, c.background],
    ['accent / surface', c.accent, c.surface],
    ['onAccent / accent', c.onAccent, c.accent],
    ['accent / accentSoft', c.accent, c.accentSoft],
    ['danger / dangerSoft', c.danger, c.dangerSoft],
    ['danger / surface', c.danger, c.surface],
    ['warning / warningSoft', c.warning, c.warningSoft],
    ['warning / surface', c.warning, c.surface],
    ['success / successSoft', c.success, c.successSoft],
    ['success / surface', c.success, c.surface],
  ];

  it.each(textPairs)('%s rispetta il contrasto AA', (_name, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_TEXT);
  });
});

describe('contrastRatio', () => {
  it('nero su bianco vale 21', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });
  it('rifiuta colori non validi', () => {
    expect(() => contrastRatio('red', '#FFFFFF')).toThrow();
  });
});
