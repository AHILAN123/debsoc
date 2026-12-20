/* Homepage photos and stickers: they lean towards the mouse, can be grabbed and thrown, and bump into each other
   without overlapping, then spring back to their places. Physics: Matter.js (assets/js/vendor/).
   With reduced motion on, they only get their places: where index.css puts them, or spread out when the admin
   dashboard made some of them bigger or another shape. */
(() => {
  const group = document.querySelector('.pics');
  if (!group) return;

  // World units: 1000 = the group's width, so resizing the page needs no recalculation.
  const UNIT = 10;        // 1cqw
  const PAD = 9;          // kept clear around each circle; covers the idle floating too
  const STEP = 1000 / 60;
  const REACH = 130;      // how far a circle can be pulled from its place
  const GROW = 1.07;      // must match .pic.is-up in index.css
  const HOME = 0.00009;   // spring back to its place
  const HELD = 0.0004;    // spring to the finger or mouse
  const canHover = matchMedia('(hover:hover) and (pointer:fine)').matches;

  // The photos, then the stickers, which come and go.
  let pics = [];
  let onAdd = () => {};
  const collect = () => {
    pics = [...group.querySelectorAll('.pic,.sticker')].map((el) => {
      const known = pics.find((pic) => pic.el === el);
      if (known) return known;
      el.querySelector('img').draggable = false;
      const pic = { el, sticker: el.matches('.sticker'), body: null, home: null, depth: Number(el.dataset.depth) * 12, held: null, up: false, seen: { x: 0, y: 0 } };
      onAdd(pic);
      return pic;
    });
  };

  // Places, sizes and edges all come from the page, so index.css stays in charge of the layout.
  const W = 1000;
  let edge = null; // the area the circles may use
  let boxes = [];  // the words and the welcome window, when they stand beside them
  // Half the photo's longer side, times how far its shape sticks out. Long shapes with corners also get room for
  // their corners, as much as a square of the same diagonal.
  const radius = ({ el }, unit) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    const side = el.matches('.pic--torn,.pic--cut,.pic--lined') ? Math.max(w, h, Math.hypot(w, h) / Math.SQRT2) : Math.max(w, h);
    return side * unit / 2 * (Number(el.dataset.reach) || 1) + PAD;
  };
  const centre = ({ el }, unit) => ({ x: (el.offsetLeft + el.offsetWidth / 2) * unit, y: (el.offsetTop + el.offsetHeight / 2) * unit });

  // Moves overlapping round items apart, out of the boxes and inside the edge. True when nothing touches any more.
  const spread = (items, passes) => {
    for (let pass = 0; pass < passes; pass++) {
      let touching = false;
      items.forEach((a, i) => items.slice(i + 1).forEach((b) => {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const far = Math.hypot(dx, dy) || 1;
        const over = a.r + b.r - 2 - far;
        if (over <= 0.01) return;
        touching = true;
        const share = b.mass / (a.mass + b.mass); // the lighter one moves more
        a.x -= (dx / far) * over * share;
        a.y -= (dy / far) * over * share;
        b.x += (dx / far) * over * (1 - share);
        b.y += (dy / far) * over * (1 - share);
      }));
      items.forEach((item) => {
        const { r } = item;
        let { x, y } = item;
        boxes.forEach((box) => {
          const dx = x - Math.min(Math.max(x, box.l), box.r);
          const dy = y - Math.min(Math.max(y, box.t), box.b);
          const far = Math.hypot(dx, dy);
          if (far && far < r) { x += (dx / far) * (r - far); y += (dy / far) * (r - far); }
        });
        x = Math.min(Math.max(x, edge.l + r), edge.r - r);
        y = Math.min(Math.max(y, edge.t + r), edge.b - r);
        if (Math.abs(x - item.x) + Math.abs(y - item.y) < 0.01) return;
        touching = true;
        item.x = x;
        item.y = y;
      });
      if (!touching) return true;
    }
    return false;
  };

  // The free place furthest from everything, for each sticker in turn; it shrinks to fit there, but not below `least`
  // of its size. Null when one of them has no such place.
  const freePlaces = (items, sizes, least) => {
    const taken = [...items];
    const places = [];
    for (const full of sizes) {
      const r = full * least + PAD;
      let best = null;
      for (let y = edge.t + r; y <= edge.b - r; y += 12) {
        for (let x = edge.l + r; x <= edge.r - r; x += 12) {
          let room = Math.min(x - edge.l, edge.r - x, y - edge.t, edge.b - y);
          for (const box of boxes) room = Math.min(room, Math.hypot(x - Math.min(Math.max(x, box.l), box.r), y - Math.min(Math.max(y, box.t), box.b)));
          for (const item of taken) {
            if (room < r) break;
            room = Math.min(room, Math.hypot(x - item.x, y - item.y) - item.r);
          }
          if (room >= r && (!best || room > best.room)) best = { x, y, room };
        }
      }
      if (!best) return null;
      best.scale = Math.min(1, (best.room - PAD) / full);
      best.r = full * best.scale + PAD;
      taken.push(best);
      places.push(best);
    }
    return places;
  };

  // Photos resized or reshaped in the admin dashboard: spreads them out, and shrinks all of them together if there is
  // no room, so their sizes stay in proportion. Stickers go in the gaps and shrink first. Untouched circles keep the exact places from index.css.
  const arrange = (unit) => {
    pics.forEach(({ el }) => ['--fit', '--nx', '--ny'].forEach((name) => el.style.removeProperty(name)));
    const photos = pics.filter((pic) => !pic.sticker);
    const stickers = pics.filter((pic) => pic.sticker);
    stickers.forEach(({ el }) => { el.hidden = false; });
    const changed = photos.some(({ el }) => el.dataset.reach || el.style.getPropertyValue('--ratio') || (parseFloat(el.style.getPropertyValue('--size')) || 1) !== 1);
    if (!changed && !stickers.length) return;
    const start = photos.map((pic) => ({ ...centre(pic, unit), r: radius(pic, unit) - PAD }));
    for (let fit = 1; fit > 0.3; fit -= 0.03) {
      const items = start.map(({ x, y, r }) => ({ x, y, r: r * fit + PAD + 5, mass: r * r }));
      const last = fit <= 0.34;
      if ((changed || fit < 1) && !spread(items, 300) && !last) continue;
      const places = freePlaces(items, stickers.map((pic) => radius(pic, unit) - PAD), 0.65);
      if (!places && !last) continue;
      stickers.forEach(({ el }, i) => {
        el.hidden = !places;
        if (!places) return;
        const half = el.offsetWidth * unit / 2 * places[i].scale;
        el.style.setProperty('--fit', places[i].scale.toFixed(3));
        el.style.setProperty('--nx', ((places[i].x - half) / UNIT).toFixed(3));
        el.style.setProperty('--ny', ((places[i].y - half) / UNIT).toFixed(3));
      });
      photos.forEach(({ el }, i) => {
        el.style.setProperty('--fit', fit.toFixed(2));
        el.style.setProperty('--nx', ((items[i].x - start[i].x) / UNIT).toFixed(3));
        el.style.setProperty('--ny', ((items[i].y - start[i].y) / UNIT).toFixed(3));
      });
      return;
    }
  };

  const look = () => {
    collect();
    const unit = W / group.clientWidth;
    const origin = group.getBoundingClientRect();
    const area = (el) => {
      const r = el.getBoundingClientRect();
      return { l: (r.left - origin.left) * unit, t: (r.top - origin.top) * unit, r: (r.right - origin.left) * unit, b: (r.bottom - origin.top) * unit };
    };
    const poster = area(group.closest('.poster'));
    const win = document.querySelector('.win-welcome');
    const beside = getComputedStyle(win).position === 'absolute';
    edge = { l: poster.l + 8, t: beside ? poster.t + 8 : -45, r: poster.r - 8, b: beside ? poster.b - 4 : group.clientHeight * unit + 15 };
    boxes = beside ? [win, ...document.querySelectorAll('.wordmark,.stage-label')].map(area) : [];
    arrange(unit);
    return unit;
  };

  if (!window.Matter || matchMedia('(prefers-reduced-motion:reduce)').matches) {
    look();
    group.addEventListener('looks', look);
    addEventListener('resize', look);
    document.fonts?.ready.then(look);
    return;
  }

  const { Engine, Bodies, Body, Composite } = Matter;
  const engine = Engine.create({ gravity: { x: 0, y: 0 }, positionIterations: 12, velocityIterations: 8 });
  const measure = () => {
    const unit = look();
    Composite.clear(engine.world);
    pics.forEach((pic) => {
      pic.home = centre(pic, unit);
      pic.body = Bodies.circle(pic.home.x, pic.home.y, radius(pic, unit) * (pic.up ? GROW : 1), { restitution: 0.5, friction: 0, frictionStatic: 0, frictionAir: 0.13, slop: 0.5, inertia: Infinity });
    });
    const wall = (l, t, r, b) => Bodies.rectangle((l + r) / 2, (t + b) / 2, r - l, b - t, { isStatic: true, restitution: 0.5, friction: 0 });
    const far = 400;
    Composite.add(engine.world, [
      ...pics.map(({ body }) => body),
      wall(edge.l - far, edge.t - far, edge.r + far, edge.t), wall(edge.l - far, edge.b, edge.r + far, edge.b + far),
      wall(edge.l - far, edge.t - far, edge.l, edge.b + far), wall(edge.r, edge.t - far, edge.r + far, edge.b + far),
      ...boxes.map((box) => wall(box.l, box.t, box.r, box.b))
    ]);
  };
  const lean = { x: 0, y: 0 };
  let frame = 0;
  let last = 0;
  let spare = 0;
  let still = 0;

  const targetOf = (pic) => pic.held
    ? { x: pic.home.x + pic.held.x, y: pic.home.y + pic.held.y }
    : { x: pic.home.x + lean.x * pic.depth, y: pic.home.y + lean.y * pic.depth };

  // The engine lets hard-pressed circles sink into each other a little; this moves them fully apart.
  const separate = () => {
    const items = pics.map(({ body }) => ({ x: body.position.x, y: body.position.y, r: body.circleRadius, mass: body.mass }));
    spread(items, 30);
    pics.forEach(({ body }, i) => Body.translate(body, { x: items[i].x - body.position.x, y: items[i].y - body.position.y }));
  };

  const tick = (time) => {
    spare = Math.min(spare + time - last, 100); // after a long pause, do not try to catch up
    last = time;
    while (spare >= STEP) {
      spare -= STEP;
      pics.forEach((pic) => {
        const to = targetOf(pic);
        const dx = to.x - pic.body.position.x;
        const dy = to.y - pic.body.position.y;
        // Capped, so a photo pushes its neighbours aside instead of being forced through them.
        const pull = (pic.held ? HELD * Math.min(1, 50 / (Math.hypot(dx, dy) || 1)) : HOME) * pic.body.mass;
        pic.body.force.x += dx * pull;
        pic.body.force.y += dy * pull;
      });
      Engine.update(engine, STEP);
      separate();
    }
    pics.forEach((pic) => {
      const { position } = pic.body;
      pic.el.style.translate = `${((position.x - pic.home.x) / UNIT).toFixed(3)}cqw ${((position.y - pic.home.y) / UNIT).toFixed(3)}cqw`;
      // Compared with where it was a moment ago, so a tiny tremble against an edge counts as resting.
      if (pic.held || Math.abs(position.x - pic.seen.x) + Math.abs(position.y - pic.seen.y) > 0.6) {
        pic.seen = { x: position.x, y: position.y };
        still = 0;
      }
    });
    still += 1;
    frame = still < 40 ? requestAnimationFrame(tick) : 0;
  };

  const wake = () => {
    still = 0;
    if (frame) return;
    last = performance.now();
    spare = 0;
    frame = requestAnimationFrame(tick);
  };

  // The photo under the mouse grows a little and its neighbours make room.
  const lift = (pic, up) => {
    if (pic.up === up) return;
    pic.up = up;
    pic.el.classList.toggle('is-up', up);
    Body.scale(pic.body, up ? GROW : 1 / GROW, up ? GROW : 1 / GROW);
    wake();
  };

  // Every photo and sticker can be grabbed and thrown.
  onAdd = (pic) => {
    const { el } = pic;
    let start = null;
    // Pulls freely at first, then resists, like elastic.
    const stretch = (dx, dy) => {
      const far = Math.hypot(dx, dy);
      const k = far ? (REACH * (1 - Math.exp(-far / REACH))) / far : 0;
      return { x: dx * k, y: dy * k };
    };
    if (canHover) {
      el.addEventListener('pointerenter', () => lift(pic, true));
      el.addEventListener('pointerleave', () => { if (!pic.held) lift(pic, false); });
    }
    el.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || start) return;
      el.setPointerCapture(event.pointerId);
      const from = { x: pic.body.position.x - pic.home.x, y: pic.body.position.y - pic.home.y };
      start = { id: event.pointerId, x: event.clientX, y: event.clientY, from };
      pic.held = from;
      el.classList.add('is-held');
      lift(pic, true);
      wake();
    });
    el.addEventListener('pointermove', (event) => {
      if (!start || event.pointerId !== start.id) return;
      const scale = W / group.clientWidth;
      pic.held = stretch(start.from.x + (event.clientX - start.x) * scale, start.from.y + (event.clientY - start.y) * scale);
      wake();
    });
    const drop = (event) => {
      if (!start || event.pointerId !== start.id) return;
      start = null;
      pic.held = null;
      el.classList.remove('is-held');
      if (!canHover || !el.matches(':hover')) lift(pic, false);
      wake();
    };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('lostpointercapture', drop);
  };
  measure();

  let width = innerWidth;
  let height = innerHeight;
  addEventListener('resize', () => {
    // Phones fire this whenever the address bar slides away; only the width matters there.
    if (innerWidth === width && (innerHeight === height || innerWidth < 900)) return;
    width = innerWidth;
    height = innerHeight;
    measure();
    wake();
  });
  document.fonts?.ready.then(() => { measure(); wake(); });
  group.addEventListener('looks', () => { measure(); wake(); }); // sent when the photos or stickers change

  if (canHover) {
    const stage = document.querySelector('.stage');
    stage.addEventListener('pointermove', (event) => {
      lean.x = (event.clientX / innerWidth) * 2 - 1;
      lean.y = (event.clientY / innerHeight) * 2 - 1;
      wake();
    });
    stage.addEventListener('pointerleave', () => { lean.x = 0; lean.y = 0; wake(); });
  }
})();
