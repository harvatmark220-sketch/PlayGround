// Shared creature palettes & small draw helpers.
export const PALETTES = {
  crossroads: { dark: '#25323f', base: '#516778', light: '#9db4c0', accent: '#f0b45c', glow: '#ffd486', cloth: '#7a2a3a' },
  forest: { dark: '#1a3229', base: '#3f6b50', light: '#8fbd76', accent: '#c9ee8c', glow: '#eaffa8', cloth: '#8c3a46' },
  crystal: { dark: '#241844', base: '#604590', light: '#c3a7ef', accent: '#ff9ff5', glow: '#ffc9ff', cloth: '#6b2d6f' },
  city: { dark: '#162a3d', base: '#3c5f7b', light: '#8db6d0', accent: '#8fe6fa', glow: '#c9f6ff', cloth: '#2f5f80' },
  kingdom: { dark: '#2a0f19', base: '#6a2c3a', light: '#c46468', accent: '#ffd27a', glow: '#ffe4a6', cloth: '#8e1f2f' },
  abyss: { dark: '#0f1234', base: '#343b7d', light: '#8992e0', accent: '#8fe8ff', glow: '#c4f6ff', cloth: '#2a2c66' },
}
export const INK = '#150c19'
export function palOf(tint) { return PALETTES[tint] || PALETTES.crossroads }

export function flashWrap(ctx, e, draw) {
  if (e.hitFlash > 0 && e.hitFlash % 0.08 > 0.03) {
    ctx.save(); ctx.filter = 'brightness(2.6) saturate(0.35)'; draw(); ctx.restore()
  } else draw()
}
