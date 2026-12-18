// Gives every partner logo the same visual weight: wide wordmarks get less height, compact marks more.
// --k scales the context's base logo height (--lh in global.css) by aspect^-0.33, times an optional
// per-logo logoScale for logos that look heavier or lighter than their shape suggests.
export const logoStyle = (s: { logoAspect?: number; logoScale?: number }) =>
  s.logoAspect ? `--k:${(Math.pow(s.logoAspect, -0.33) * (s.logoScale ?? 1)).toFixed(3)}` : undefined;
