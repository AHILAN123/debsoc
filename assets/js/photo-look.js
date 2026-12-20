/* How a homepage photo looks: its shape, colour, crop and size. Used by index.html and by the admin dashboard's
   editor, so both draw a photo the same way. Styles: assets/css/components/photo-shapes.css.
   A look is { shape, back, tone, size, ratio, crop }; ratio is the photo's width divided by its height; crop is { x, y, w, h } as parts of the whole photo, or null for automatic;
   back is what a cut-out stands in front of. Stickers are { id, size, turn } and sit on the page by themselves. */
window.PhotoLook = (() => {
  const SHAPES = { circle: 'Circle', torn: 'Torn paper', cut: 'Scissor cut', person: 'Cut-out',
    stamp: 'Stamp', print: 'Taped print', rangoli: 'Rangoli', jharokha: 'Jharokha', truck: 'Truck art',
    phulkari: 'Phulkari', matchbox: 'Matchbox', hoarding: 'Cinema board',
    perf: 'Thin stamp', snap: 'Thin print', arch: 'Thin arch', teeth: 'Thin truck art', lattice: 'Thin phulkari', bulbs: 'Thin cinema board' };
  const BACKS = { disc: 'Disc', rays: 'Sun rays', rangoli: 'Rangoli', jharokha: 'Jharokha', none: 'Nothing' };
  // Picture frames (assets/images/frames): the window's width divided by its height, as in photo-shapes.css.
  const FRAMES = { stamp: 1.054, print: 1.237, rangoli: 1, jharokha: 0.795, truck: 1, phulkari: 1, matchbox: 1.006, hoarding: 1.574 };
  // Thin frames drawn by photo-shapes.css; they fit any proportion.
  const LINES = ['perf', 'snap', 'arch', 'teeth', 'lattice', 'bulbs'];
  // Frames that were taken out, and the one that replaces each (same as homeFeature.js).
  const RETIRED = { scallop: 'rangoli', garland: 'rangoli' };
  // How far a shape sticks out of its circle; hero-pics.js keeps that much room around it.
  const REACH = { torn: 1.15, cut: 1.15, person: 1.06, stamp: 1.2, print: 1.2, rangoli: 1.01, jharokha: 1.15, truck: 1.2, phulkari: 1.2, matchbox: 1.18, hoarding: 1.06,
    perf: 1.04, snap: 1.07, arch: 1.02, teeth: 1.03, lattice: 1.04, bulbs: 1.02 };
  const STICKERS = { marigold: 'Marigold', rangoli: 'Rangoli', paisley: 'Paisley', peacock: 'Peacock', nimbu: 'Nimbu mirchi', diya: 'Diya', chai: 'Kulhad chai', taxi: 'Yellow taxi', auto: 'Auto', horn: 'Horn OK Please', tiger: 'Bengal tiger', fish: 'Fish', mic: 'Mic', dhol: 'Dhol', bridge: 'Howrah Bridge' };
  const STICKERS_MAX = 6;
  // Images are cached for a year: raise v when one is redrawn.
  const here = document.currentScript.src;
  const stickerUrl = (id) => new URL(`../images/stickers/${id}.svg?v=1`, here).href;
  const TONES = { auto: 'Automatic', red: 'Red', yellow: 'Yellow', pink: 'Pink', white: 'Black & white', real: 'Real colour' };
  const INKS = { red: '#f0412f', yellow: '#ffdf5e', pink: '#ff7eb6', white: '#fafafa' };
  const MIN = 0.6;
  const MAX = 1.8;
  const RATIO_MAX = 2; // widest; the tallest is 1 / RATIO_MAX
  const CLOUD = 'https://res.cloudinary.com/';

  // Same rules as cleanLook() in backend/src/utils/homeFeature.js.
  const clean = (look) => {
    const { tone, size, ratio, crop } = look || {};
    const shape = RETIRED[look?.shape] || look?.shape;
    const back = RETIRED[look?.back] || look?.back;
    const part = (v) => typeof v === 'number' && v >= 0 && v <= 1;
    const round = (v) => Math.round(v * 10000) / 10000;
    return {
      shape: Object.hasOwn(SHAPES, shape) ? shape : 'circle',
      back: Object.hasOwn(BACKS, back) ? back : 'disc',
      tone: Object.hasOwn(TONES, tone) ? tone : 'auto',
      size: typeof size === 'number' && size > 0 ? Math.round(Math.min(MAX, Math.max(MIN, size)) * 100) / 100 : 1,
      ratio: typeof ratio === 'number' && ratio > 0 ? Math.round(Math.min(RATIO_MAX, Math.max(1 / RATIO_MAX, ratio)) * 1000) / 1000 : 1,
      crop: crop && [crop.x, crop.y, crop.w, crop.h].every(part) && crop.w >= 0.02 && crop.h >= 0.02
        ? { x: round(crop.x), y: round(crop.y), w: round(crop.w), h: round(crop.h) } : null
    };
  };

  // Same rules as cleanStickers() in homeFeature.js.
  const limit = (v, min, max, otherwise) => typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(min, v)) * 100) / 100 : otherwise;
  const cleanStickers = (list) => (Array.isArray(list) ? list : []).filter((s) => s && Object.hasOwn(STICKERS, s.id)).slice(0, STICKERS_MAX)
    .map(({ id, size, turn }) => ({ id, size: limit(size, MIN, MAX, 1), turn: limit(turn, -45, 45, 0) }));

  // Picture frames have their own proportions; the other shapes, thin frames included, take the look's ratio.
  const isFree = ({ shape, back }) => !Object.hasOwn(FRAMES, shape) && !(shape === 'person' && Object.hasOwn(FRAMES, back));
  // Width divided by height of the part of the photo that shows.
  const aspect = (look) => FRAMES[look.shape] || (isFree(look) ? look.ratio : 1);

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
    return sized(`c_fill,g_auto,w_${s},h_${Math.round(s / aspect(look))},q_auto,f_auto`);
  };

  // el: a .pic box holding .tone > img.
  const apply = (el, look) => {
    ['torn', 'cut', 'person'].forEach((shape) => el.classList.toggle('pic--' + shape, look.shape === shape));
    const frame = look.shape === 'person' ? look.back : look.shape;
    [...Object.keys(FRAMES), ...LINES, 'rays', 'none'].forEach((name) => el.classList.toggle('fr-' + name, frame === name));
    el.classList.toggle('pic--framed', Object.hasOwn(FRAMES, look.shape));
    el.classList.toggle('pic--lined', LINES.includes(look.shape));
    if (Object.hasOwn(REACH, look.shape)) el.dataset.reach = REACH[look.shape];
    else delete el.dataset.reach;
    el.classList.toggle('is-plain', look.tone === 'real');
    el.classList.toggle('is-cropped', !!look.crop);
    if (INKS[look.tone]) el.style.setProperty('--ink', INKS[look.tone]);
    else el.style.removeProperty('--ink');
    el.style.setProperty('--size', look.size);
    // Not square: the same area, wider or taller.
    const ratio = isFree(look) ? look.ratio : 1;
    if (ratio === 1) ['--ratio', '--rw'].forEach((name) => el.style.removeProperty(name));
    else { el.style.setProperty('--ratio', ratio); el.style.setProperty('--rw', Math.sqrt(ratio).toFixed(4)); }
    const img = el.querySelector('img');
    const { x, y, w, h } = look.crop || {};
    const place = look.crop ? { width: 100 / w, height: 100 / h, left: -x / w * 100, top: -y / h * 100 } : {};
    ['width', 'height', 'left', 'top'].forEach((name) => { img.style[name] = name in place ? place[name] + '%' : ''; });
  };

  // Puts the stickers on the homepage, after the photos. hero-pics.js finds them free places.
  const showStickers = (group, list) => {
    const stickers = cleanStickers(list);
    const key = JSON.stringify(stickers);
    if ((group.dataset.stickers || '[]') === key) return;
    group.dataset.stickers = key;
    group.querySelectorAll('.sticker').forEach((el) => el.remove());
    stickers.forEach(({ id, size, turn }, i) => {
      const el = document.createElement('div');
      el.className = 'sticker';
      el.dataset.depth = 1.2 + (i % 3) * 0.5;
      el.style.cssText = `--size:${size};--turn:${turn}deg;--time:${5.5 + (i % 4) * 0.7}s;--wait:${0.1 + i * 0.05}s`;
      const img = new Image(224, 224);
      img.alt = '';
      img.src = stickerUrl(id);
      el.append(img);
      group.append(el);
    });
    group.dispatchEvent(new Event('looks'));
  };

  return { SHAPES, BACKS, TONES, INKS, STICKERS, STICKERS_MAX, MIN, MAX, RATIO_MAX, aspect, isFree, cleanStickers, stickerUrl, showStickers, clean, canCutOut, url, apply };
})();
