/* How a homepage photo looks: its shape, colour, crop and size. Used by index.html and by the admin dashboard's
   editor, so both draw a photo the same way. Styles: assets/css/components/photo-shapes.css.
   A look is { shape, tone, size, crop }; crop is { x, y, w, h } as parts of the whole photo, or null for automatic. */
window.PhotoLook = (() => {
  const SHAPES = { circle: 'Circle', torn: 'Torn paper', cut: 'Scissor cut', person: 'Cut-out' };
  const TONES = { auto: 'Automatic', red: 'Red', yellow: 'Yellow', pink: 'Pink', white: 'Black & white', real: 'Real colour' };
  const INKS = { red: '#f0412f', yellow: '#ffdf5e', pink: '#ff7eb6', white: '#fafafa' };
  const MIN = 0.6;
  const MAX = 1.8;
  const CLOUD = 'https://res.cloudinary.com/';

  // Same rules as cleanLook() in backend/src/utils/homeFeature.js.
  const clean = (look) => {
    const { shape, tone, size, crop } = look || {};
    const part = (v) => typeof v === 'number' && v >= 0 && v <= 1;
    const round = (v) => Math.round(v * 10000) / 10000;
    return {
      shape: Object.hasOwn(SHAPES, shape) ? shape : 'circle',
      tone: Object.hasOwn(TONES, tone) ? tone : 'auto',
      size: typeof size === 'number' && size > 0 ? Math.round(Math.min(MAX, Math.max(MIN, size)) * 100) / 100 : 1,
      crop: crop && [crop.x, crop.y, crop.w, crop.h].every(part) && crop.w >= 0.02 && crop.h >= 0.02
        ? { x: round(crop.x), y: round(crop.y), w: round(crop.w), h: round(crop.h) } : null
    };
  };

  const canCutOut = (src) => src.startsWith(CLOUD);

  // side: the width the photo is shown at, in screen pixels.
  const url = (src, look, side) => {
    if (!src.startsWith(CLOUD)) return src;
    const sized = (steps) => src.replace('/image/upload/', `/image/upload/${steps}/`);
    // Cloudinary needs some seconds the first time it removes a background, so every screen asks for the same file.
    if (look.shape === 'person') {
      return sized(look.crop ? 'e_background_removal/c_limit,w_1600,h_1600/q_auto,f_webp' : 'e_background_removal/e_trim/c_limit,w_1000,h_1000/q_auto,f_webp');
    }
    const step = (v, max) => Math.min(max, Math.max(200, Math.ceil(v / 200) * 200));
    if (look.crop) return sized(`c_limit,w_${step(side / look.crop.w, 2000)},q_auto,f_auto`);
    const s = step(side, 1000);
    return sized(`c_fill,g_auto,w_${s},h_${s},q_auto,f_auto`);
  };

  // el: a .pic box holding .tone > img.
  const apply = (el, look) => {
    ['torn', 'cut', 'person'].forEach((shape) => el.classList.toggle('pic--' + shape, look.shape === shape));
    el.classList.toggle('is-plain', look.tone === 'real');
    el.classList.toggle('is-cropped', !!look.crop);
    if (INKS[look.tone]) el.style.setProperty('--ink', INKS[look.tone]);
    else el.style.removeProperty('--ink');
    el.style.setProperty('--size', look.size);
    const img = el.querySelector('img');
    const { x, y, w, h } = look.crop || {};
    const place = look.crop ? { width: 100 / w, height: 100 / h, left: -x / w * 100, top: -y / h * 100 } : {};
    ['width', 'height', 'left', 'top'].forEach((name) => { img.style[name] = name in place ? place[name] + '%' : ''; });
  };

  return { SHAPES, TONES, INKS, MIN, MAX, clean, canCutOut, url, apply };
})();
