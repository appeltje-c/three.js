// Tiny deterministic fractal value-noise. Good enough for rolling hills,
// and avoids pulling in an extra dependency.

export function makeNoise(seed = 1337) {
  function hash(x, z) {
    let h = (x | 0) * 374761393 + (z | 0) * 668265263 + seed * 1442695041;
    h = (h ^ (h >> 13)) >>> 0;
    h = Math.imul(h, 1274126177) >>> 0;
    h = (h ^ (h >> 16)) >>> 0;
    return h / 4294967295; // 0..1
  }

  const smooth = (t) => t * t * (3 - 2 * t);

  function valueNoise(x, z) {
    const x0 = Math.floor(x);
    const z0 = Math.floor(z);
    const tx = smooth(x - x0);
    const tz = smooth(z - z0);

    const v00 = hash(x0, z0);
    const v10 = hash(x0 + 1, z0);
    const v01 = hash(x0, z0 + 1);
    const v11 = hash(x0 + 1, z0 + 1);

    const a = v00 + (v10 - v00) * tx;
    const b = v01 + (v11 - v01) * tx;
    return a + (b - a) * tz;
  }

  // Fractional Brownian motion — layered noise for natural-looking terrain.
  return function fbm(x, z) {
    let amp = 1;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let o = 0; o < 4; o++) {
      sum += valueNoise(x * freq, z * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm; // 0..1
  };
}
