/* Homepage round photos: they lean towards the mouse, can be grabbed and thrown, and bump into each other
   without overlapping, then spring back to their places. Physics: Matter.js (assets/js/vendor/).
   Without this script, or with reduced motion on, the photos simply stay where index.css puts them. */
(() => {
  const group = document.querySelector('.pics');
  if (!group || !window.Matter || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const { Engine, Bodies, Body, Composite } = Matter;

  // World units: 1000 = the group's width, so resizing the page needs no recalculation.
  const UNIT = 10;        // 1cqw
  const PAD = 9;          // kept clear around each circle; covers the idle floating too
  const STEP = 1000 / 60;
  const REACH = 130;      // how far a circle can be pulled from its place
  const GROW = 1.07;      // must match .pic.is-up in index.css
  const HOME = 0.00009;   // spring back to its place
  const HELD = 0.0004;    // spring to the finger or mouse
  const canHover = matchMedia('(hover:hover) and (pointer:fine)').matches;

  const engine = Engine.create({ gravity: { x: 0, y: 0 }, positionIterations: 12, velocityIterations: 8 });
  const pics = [...group.querySelectorAll('.pic')].map((el) => {
    el.querySelector('img').draggable = false;
    return { el, body: null, home: null, depth: Number(el.dataset.depth) * 12, held: null, up: false, seen: { x: 0, y: 0 } };
  });

  // Places, sizes and edges all come from the page, so index.css stays in charge of the layout.
  const W = 1000;
  let edge = null; // the area the circles may use
  let box = null;  // the welcome window, when it stands beside them
  const measure = () => {
    const unit = W / group.clientWidth;
    const origin = group.getBoundingClientRect();
    const area = (el) => {
      const r = el.getBoundingClientRect();
      return { l: (r.left - origin.left) * unit, t: (r.top - origin.top) * unit, r: (r.right - origin.left) * unit, b: (r.bottom - origin.top) * unit };
    };
    const poster = area(group.closest('.poster'));
    const win = document.querySelector('.win-welcome');
    const beside = getComputedStyle(win).position === 'absolute';
    edge = { l: poster.l + 8, t: -45, r: poster.r - 8, b: beside ? poster.b - 4 : group.clientHeight * unit + 15 };
    box = beside ? area(win) : null;

    Composite.clear(engine.world);
    pics.forEach((pic) => {
      const r = (pic.el.offsetWidth * unit) / 2;
      pic.home = { x: pic.el.offsetLeft * unit + r, y: pic.el.offsetTop * unit + r };
      pic.body = Bodies.circle(pic.home.x, pic.home.y, (r + PAD) * (pic.up ? GROW : 1), { restitution: 0.5, friction: 0, frictionStatic: 0, frictionAir: 0.13, slop: 0.5, inertia: Infinity });
    });
    const wall = (l, t, r, b) => Bodies.rectangle((l + r) / 2, (t + b) / 2, r - l, b - t, { isStatic: true, restitution: 0.5, friction: 0 });
    const far = 400;
    Composite.add(engine.world, [
      ...pics.map(({ body }) => body),
      wall(edge.l - far, edge.t - far, edge.r + far, edge.t), wall(edge.l - far, edge.b, edge.r + far, edge.b + far),
      wall(edge.l - far, edge.t - far, edge.l, edge.b + far), wall(edge.r, edge.t - far, edge.r + far, edge.b + far),
      ...(box ? [wall(box.l, box.t, box.r, box.b)] : [])
    ]);
  };
  measure();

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
    for (let pass = 0; pass < 30; pass++) {
      let touching = false;
      pics.forEach(({ body: a }, i) => pics.slice(i + 1).forEach(({ body: b }) => {
        const dx = b.position.x - a.position.x;
        const dy = b.position.y - a.position.y;
        const far = Math.hypot(dx, dy) || 1;
        const over = a.circleRadius + b.circleRadius - 2 - far;
        if (over <= 0) return;
        touching = true;
        const share = b.mass / (a.mass + b.mass); // the lighter one moves more
        Body.translate(a, { x: (-dx / far) * over * share, y: (-dy / far) * over * share });
        Body.translate(b, { x: (dx / far) * over * (1 - share), y: (dy / far) * over * (1 - share) });
      }));
      pics.forEach(({ body }) => {
        const r = body.circleRadius;
        let { x, y } = body.position;
        if (box) {
          const dx = x - Math.min(Math.max(x, box.l), box.r);
          const dy = y - Math.min(Math.max(y, box.t), box.b);
          const far = Math.hypot(dx, dy);
          if (far && far < r) { x += (dx / far) * (r - far); y += (dy / far) * (r - far); }
        }
        x = Math.min(Math.max(x, edge.l + r), edge.r - r);
        y = Math.min(Math.max(y, edge.t + r), edge.b - r);
        if (Math.abs(x - body.position.x) + Math.abs(y - body.position.y) < 0.01) return;
        touching = true;
        Body.translate(body, { x: x - body.position.x, y: y - body.position.y });
      });
      if (!touching) return;
    }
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

  pics.forEach((pic) => {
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
  });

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
