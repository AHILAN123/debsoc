/* Homepage photos as black halftone prints. For every .tone box: evens out the photo's light so faces stay readable,
   then draws it as fine black dots on a transparent canvas, so the colour behind shows through as the paper.
   If a photo cannot be read (another site without CORS), the simpler CSS halftone in index.css stays. */
(() => {
  const clamp = (v) => v < 0 ? 0 : v > 1 ? 1 : v;

  // Where the photo sits in the box: the same crop as the CSS (object-fit, --at, --zoom).
  const place = (img, w, h, whole, css) => {
    const at = (css.getPropertyValue('--at').trim() || '50% 50%').split(/\s+/).map((v) => parseFloat(v) / 100);
    const zoom = whole ? 1 : parseFloat(css.getPropertyValue('--zoom')) || 1.12;
    const fit = whole ? Math.min : Math.max;
    const k = fit(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth * k;
    const ih = img.naturalHeight * k;
    const [ax, ay] = whole ? [0.5, 1] : at;
    const x = (w - iw) * ax;
    const y = (h - ih) * ay;
    return [ax * w + (x - ax * w) * zoom, ay * h + (y - ay * h) * zoom, iw * zoom, ih * zoom];
  };

  const render = (img, canvas, box, ratio) => {
    const w = Math.round(box.offsetWidth * ratio);
    const h = Math.round(box.offsetHeight * ratio);
    if (!w || !h) return false;
    const whole = !!box.closest('.cutout, .print');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, ...place(img, w, h, whole, getComputedStyle(box.querySelector('img'))));
    const out = ctx.getImageData(0, 0, w, h); // throws when the photo may not be read
    const px = out.data;
    const n = w * h;
    const grey = new Float32Array(n);
    const bins = new Uint32Array(256);
    let seen = 0;
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      const g = (0.3 * px[p] + 0.59 * px[p + 1] + 0.11 * px[p + 2]) / 255;
      grey[i] = g;
      if (px[p + 3] > 128) { bins[Math.round(g * 255)]++; seen++; }
    }
    const level = (part) => { let sum = 0; for (let i = 0; i < 256; i++) { sum += bins[i]; if (sum >= seen * part) return i / 255; } return 1; };
    const low = level(0.02);
    const span = Math.max(level(0.97) - low, 0.15);
    // Brings every photo's middle grey to the same light level, whether it was shot in a dark hall or in daylight.
    const middle = Math.min(Math.max((level(0.5) - low) / span, 0.08), 0.85);
    const gamma = Math.min(Math.max(Math.log(0.56) / Math.log(middle), 0.4), 1.5);
    for (let i = 0; i < n; i++) grey[i] = Math.pow(clamp((grey[i] - low) / span), gamma);

    // Local contrast: compares each point with the average light around it (a coarse grid, read smoothly).
    const around = (size) => {
      const gw = Math.ceil(w / size) + 1;
      const gh = Math.ceil(h / size) + 1;
      const sum = new Float32Array(gw * gh);
      const count = new Float32Array(gw * gh);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (px[i * 4 + 3] <= 128) continue;
        const c = ((y / size) | 0) * gw + ((x / size) | 0);
        sum[c] += grey[i];
        count[c]++;
      }
      const cell = (x, y) => {
        const c = Math.min(Math.max(y, 0), gh - 1) * gw + Math.min(Math.max(x, 0), gw - 1);
        return count[c] ? sum[c] / count[c] : 0.56;
      };
      return (x, y) => {
        const fx = x / size - 0.5;
        const fy = y / size - 0.5;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        const tx = fx - ix;
        const ty = fy - iy;
        return (cell(ix, iy) * (1 - tx) + cell(ix + 1, iy) * tx) * (1 - ty) + (cell(ix, iy + 1) * (1 - tx) + cell(ix + 1, iy + 1) * tx) * ty;
      };
    };
    const wide = around(Math.max(8, w / 9));
    const near = around(Math.max(3, 5 * ratio));

    const pitch = (ratio < 1.5 ? 3 : 2.6) * ratio; // distance between dots
    const turn = Math.PI / pitch * Math.SQRT2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const alpha = px[p + 3] / 255;
      const g = grey[i];
      const light = clamp(0.56 + (wide(x, y) - 0.56) * 0.55 + (g - wide(x, y)) * 1.25 + (g - near(x, y)) * 0.9);
      const u = (x + y) * Math.SQRT1_2 * turn;
      const v = (x - y) * Math.SQRT1_2 * turn;
      const screen = 0.5 + 0.23 * (Math.cos(u) + Math.cos(v));
      const dots = clamp((light - screen) * 4.5 + 0.5);
      // Mostly dots, with a little of the plain photo left in to carry the fine detail.
      const paper = dots * 0.66 + clamp((light - 0.12) / 0.7) * 0.34;
      px[p] = px[p + 1] = px[p + 2] = 12;
      px[p + 3] = Math.round((1 - paper) * alpha * 255);
    }
    ctx.putImageData(out, 0, 0);
    return true;
  };

  document.querySelectorAll('.tone').forEach((box) => {
    const img = box.querySelector('img');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    let turn = 0;
    let timer = 0;
    let drawn = '';
    const draw = async () => {
      const src = img.currentSrc || img.src;
      const key = `${src} ${box.offsetWidth}x${box.offsetHeight} ${devicePixelRatio}`;
      if (!src || key === drawn) return;
      const mine = ++turn;
      try {
        let photo = img;
        if (new URL(src).origin !== location.origin) { // a readable copy for photos from Cloudinary
          photo = new Image();
          photo.crossOrigin = 'anonymous';
          photo.referrerPolicy = 'no-referrer';
          photo.src = src;
        }
        await photo.decode();
        if (mine !== turn) return;
        if (!render(photo, canvas, box, Math.min(devicePixelRatio || 1, 2))) return;
        drawn = key;
        if (!canvas.isConnected) box.append(canvas);
        box.classList.add('is-printed');
      } catch {
        if (mine !== turn) return;
        drawn = '';
        box.classList.remove('is-printed');
      }
    };
    img.addEventListener('load', draw);
    new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, drawn ? 150 : 0); }).observe(box);
  });
})();
