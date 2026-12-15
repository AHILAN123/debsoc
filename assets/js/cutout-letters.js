/* Cut-out letters: turns text into the paper letter images in assets/fonts/letters/.
   Used for event titles, headings and bold text written in the admin editor.

   CutoutLetters.render(text) returns an HTML string:
   - A–Z and a–z use the images (let_U<A>.png for capitals, let_l<a>.png for lower case).
   - Digits and punctuation, which have no image, get a paper tile in the same style.
   - Screen readers and copy/paste get the plain text; the letters are aria-hidden.
   Styles: assets/css/components/cutout-letters.css. */
(function () {
  // Folder of the letter images, worked out from this script's own URL so it works from /admin/ too.
  const script = document.currentScript || document.querySelector('script[src*="cutout-letters.js"]');
  const BASE = script
    ? new URL('../fonts/letters/', script.src).href
    : new URL('/assets/fonts/letters/', location.href).href;

  // Natural size of each image [width, height], so the page does not jump while they load.
  const SIZES = {"A":[107,123],"B":[99,100],"C":[96,131],"D":[89,114],"E":[99,107],"F":[84,128],"G":[120,113],"H":[70,113],"I":[65,123],"J":[87,116],"K":[81,142],"L":[93,127],"M":[103,89],"N":[114,114],"O":[89,110],"P":[128,143],"Q":[97,114],"R":[100,129],"S":[107,119],"T":[102,105],"U":[118,125],"V":[114,127],"W":[139,131],"X":[116,115],"Y":[116,127],"Z":[99,120],"a":[70,72],"b":[84,83],"c":[73,82],"d":[57,94],"e":[75,82],"f":[71,117],"g":[66,99],"h":[79,87],"i":[56,101],"j":[59,103],"k":[75,100],"l":[60,105],"m":[83,61],"n":[60,67],"o":[79,84],"p":[87,112],"q":[64,87],"r":[70,97],"s":[80,115],"t":[74,106],"u":[79,80],"v":[92,86],"w":[91,83],"x":[81,100],"y":[91,116],"z":[94,85]};
  const BASE_HEIGHT = 120; // a typical capital; --cutout-h is the height it is drawn at
  const TILE_COLOURS = 4;  // .cutout-tile--0 … --3 in the CSS

  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);

  // Small fixed tilt and nudge per letter: looks hand-pasted, but the same on every visit.
  const jitter = (code, index) => {
    const n = (code * 31 + index * 17) % 97;
    return { rotate: ((n % 9) - 4) * 1.5, shift: ((n % 5) - 2) * 0.03 };
  };

  function glyph(char, index) {
    const code = char.codePointAt(0);
    const { rotate, shift } = jitter(code, index);
    const style = `--r:${rotate}deg;--y:${shift}em`;
    const size = SIZES[char];
    if (size) {
      const file = (char === char.toUpperCase() ? 'let_U' : 'let_l') + char + '.png';
      // Keep some of the natural size difference, but stop short letters (m, n, a) shrinking to unreadable.
      const scale = (0.55 + 0.45 * (size[1] / BASE_HEIGHT)).toFixed(3);
      return `<img class="cutout-letter" src="${BASE}${file}" alt="" width="${size[0]}" height="${size[1]}" decoding="async" style="${style};--s:${scale}">`;
    }
    return `<span class="cutout-tile cutout-tile--${code % TILE_COLOURS}" style="${style}">${escapeHTML(char)}</span>`;
  }

  function render(text, { className = '' } = {}) {
    const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    let index = 0;
    // Each word stays on one line; the spaces between words let long titles wrap.
    const words = clean.split(' ').map((word) =>
      `<span class="cutout-word">${[...word].map((char) => glyph(char, index++)).join('')}</span>`
    ).join(' ');
    return `<span class="cutout ${escapeHTML(className)}"><span class="cutout-sr">${escapeHTML(clean)}</span><span class="cutout-letters" aria-hidden="true">${words}</span></span>`;
  }

  window.CutoutLetters = { render };
})();
