/*
 * Motion for the scrapbook pages: register.html, committees.html and winners.html.
 * Load in <head>: it marks the page as scripted before anything is drawn, so the second
 * tab never flashes open. Without it every page still shows all its content.
 * It makes no API calls. On register.html it only reads what auth-page.js and register-ui.js do.
 */
(function () {
  document.documentElement.classList.add("js");

  const replay = (el, a, b) => {
    const next = el.classList.contains(a) ? b : a;
    el.classList.remove(a, b);
    el.classList.add(next);
  };

  // Small fixed tilt per letter, same as cutout-letters.js.
  const tilt = (char, index) => {
    const n = (char.charCodeAt(0) * 31 + index * 17) % 97;
    return `translateY(${(n % 5) - 2}px) rotate(${((n % 9) - 4) * 1.5}deg)`;
  };

  /* Writes a name in the cut-out letters, up to maxWords lines. Only letters that changed drop in. */
  const drawName = (box, full, maxWords = 3) => {
    const words = full.normalize("NFD").toUpperCase().replace(/[^A-Z ]/g, "").split(" ").filter(Boolean).slice(0, maxWords);
    box.classList.toggle("plain", !words.length);
    if (!words.length) { box.textContent = full; return; } // e.g. a name in Bengali: no letter images
    if (!box.querySelector(".w")) box.textContent = "";

    const longest = Math.max(4, ...words.map((word) => word.length));
    const height = Math.min({ 1: 60, 2: 60, 3: 46 }[words.length] || 34, Math.floor(300 / longest));
    let index = 0;
    while (box.children.length > words.length) box.lastElementChild.remove();
    words.forEach((word, w) => {
      const row = box.children[w] || box.appendChild(Object.assign(document.createElement("div"), { className: "w" }));
      const letters = [...word].slice(0, 16);
      while (row.children.length > letters.length) row.lastElementChild.remove();
      letters.forEach((char, i) => {
        let image = row.children[i];
        if (!image || image.dataset.char !== char) {
          const fresh = Object.assign(new Image(), { className: "l", alt: "", src: `assets/fonts/letters/let_U${char}.png` });
          fresh.dataset.char = char;
          if (image) image.replaceWith(fresh); else row.appendChild(fresh);
          image = fresh;
        }
        image.style.height = `${height}px`;
        image.style.transform = tilt(char, index++);
      });
    });
  };

  /* ---------- winners: one tab per committee ---------- */
  const setUpRooms = () => {
    const root = document.querySelector("[data-rooms]");
    if (!root) return;
    const tabs = [...root.querySelectorAll("[role=tab]")];
    const show = (id) => {
      tabs.forEach((tab) => {
        const on = tab.getAttribute("aria-controls") === id;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      root.querySelectorAll(".room").forEach((room) => { room.hidden = room.id !== id; });
      root.dispatchEvent(new CustomEvent("room", { detail: id }));
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => show(tab.getAttribute("aria-controls")));
      tab.addEventListener("keydown", (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = tabs[(i + step + tabs.length) % tabs.length];
        show(next.getAttribute("aria-controls"));
        next.focus();
      });
    });
    const fromLink = () => {
      const id = location.hash.slice(1);
      if (tabs.some((tab) => tab.getAttribute("aria-controls") === id)) show(id);
    };
    show(tabs[0].getAttribute("aria-controls"));
    fromLink();
    window.addEventListener("hashchange", fromLink);
  };

  /* ---------- winners: pick a name and it goes on the pass ---------- */
  const setUpResults = () => {
    const pass = document.getElementById("result");
    if (!pass) return;
    const root = document.querySelector("[data-rooms]");
    const stamp = document.getElementById("result-award");
    const choose = (item) => {
      root.querySelectorAll(".pick").forEach((pick) => pick.setAttribute("aria-pressed", String(item.contains(pick))));
      drawName(document.getElementById("result-name"), item.firstElementChild.textContent, 4);
      document.getElementById("result-as").textContent = item.lastElementChild.textContent;
      document.getElementById("result-room").textContent = item.closest(".best") ? item.closest(".best").dataset.room : item.closest(".room").querySelector("h2").textContent;
      const award = item.closest(".award").querySelector("h3");
      stamp.textContent = award.dataset.award || award.textContent;
      stamp.classList.remove("hit");
      void stamp.offsetWidth; // restart the stamp
      stamp.classList.add("hit");
    };
    // On small screens the pass sits below the list, out of sight, so there the names stay plain text.
    if (window.matchMedia("(min-width: 1001px)").matches) {
      root.querySelectorAll(".award li").forEach((item) => {
        const pick = Object.assign(document.createElement("button"), { type: "button", className: "pick", textContent: item.firstElementChild.textContent });
        item.firstElementChild.replaceWith(pick);
        pick.addEventListener("click", () => choose(item));
      });
    }
    const chooseBest = (id) => choose(root.querySelector(`[data-best="${id}"] li`));
    root.addEventListener("room", (event) => chooseBest(event.detail));
    chooseBest(root.querySelector(".room:not([hidden])").id);
  };

  /* ---------- register: the delegate pass ---------- */
  const setUpPass = () => {
    const root = document.getElementById("rg");
    const pass = document.getElementById("pass");
    if (!root || !pass) return;
    const nameInput = document.getElementById("reg-displayName");
    const handleInput = document.getElementById("reg-username");
    const codeInput = document.getElementById("reg-otp");
    const nameBox = document.getElementById("pass-name");
    const holes = pass.querySelectorAll(".holes i");

    const draw = () => {
      const state = root.dataset.state;
      const done = state === "signed-in";
      let user = null;
      if (done) { try { user = JSON.parse(localStorage.getItem("debsoc_user")); } catch (error) { /* show what was typed */ } }
      const typed = state === "create" || state === "verify" || done;
      drawName(nameBox, ((user && user.displayName) || (typed && nameInput.value) || "").trim() || "Your name");
      const handle = (user && user.username) || (typed && handleInput.value.trim()) || "your_handle";
      document.getElementById("pass-handle").textContent = `@${handle}`;
      const digits = done ? 6 : state === "verify" ? codeInput.value.length : 0;
      holes.forEach((hole, i) => hole.classList.toggle("on", i < digits));
      pass.classList.toggle("torn", done);
    };
    [nameInput, handleInput, codeInput].forEach((input) => input.addEventListener("input", draw));
    codeInput.addEventListener("paste", () => setTimeout(draw)); // register-ui.js fills the field itself
    new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ["data-state"] });
    draw();
  };

  document.addEventListener("DOMContentLoaded", () => { setUpRooms(); setUpResults(); setUpPass(); });
})();
