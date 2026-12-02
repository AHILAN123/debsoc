/*
 * Display layer for register.html. Makes no API calls and stores nothing.
 * auth-page.js owns the whole sign-in flow; this script watches the DOM changes it makes
 * (which fields are hidden, whether a button is disabled) and draws the matching panel.
 * To change panel it clicks the controls auth-page.js already listens to.
 */
document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);
  const root = $("rg");
  const form = $("register-form");
  const forgotForm = $("forgot-password-form");
  const submitBtn = $("submit-btn");
  const forgotBtn = $("forgot-submit-btn");
  const toggleBtn = $("toggle-mode-btn");
  const forgotLink = $("forgot-password-link");
  const tabs = [$("tab-signin"), $("tab-create")];
  const panel = $("auth-panel");
  if (!root || !form || !forgotForm || !submitBtn || !toggleBtn) return;

  const isHidden = (el) => el.classList.contains("hidden");
  const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const setAttr = (el, name, value) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };
  // Re-setting `disabled` to the same value still fires a mutation, which would loop.
  const setDisabled = (el, value) => { if (el.disabled !== value) el.disabled = value; };
  const busy = () => submitBtn.disabled || forgotBtn.disabled;
  const isCreateMode = () => !isHidden($("field-displayName"));

  let resending = false;
  let showCard = false;

  /* ---------- which panel is showing ---------- */
  const currentState = () => {
    if (showCard) return "signed-in";
    if (!isHidden(forgotForm)) {
      if (!isHidden($("field-forgot-email"))) return resending ? "forgot-otp" : "forgot-email";
      return isHidden($("field-forgot-otp")) ? "forgot-password" : "forgot-otp";
    }
    if (!isHidden($("field-otp")) || resending) return "verify";
    return isCreateMode() ? "create" : "signin";
  };

  const maskEmail = (email) => {
    const at = email.indexOf("@");
    return at < 1 ? "your email" : `${email[0]}•••••${email.slice(at)}`;
  };

  const COPY = {
    signin: ["", "Welcome back", () => "Sign in with the email you registered with."],
    create: ["", "Create account", () => "Use your personal or institutional email address."],
    verify: ["Step 2 of 2", "Check your email", () => `We sent a 6-digit code to ${maskEmail($("reg-email").value.trim())}. Enter it below.`],
    "forgot-email": ["Step 1 of 3", "Reset password", () => "Enter your email address to get a 6-digit code."],
    "forgot-otp": ["Step 2 of 3", "Check your email", () => `If an account exists for ${maskEmail($("forgot-email").value.trim())}, a 6-digit code is on its way.`],
    "forgot-password": ["Step 3 of 3", "New password", () => "Use at least 8 characters."]
  };

  /* Labels auth-page.js sets on its submit button, and how they read here */
  const LABELS = {
    "Complete Registration": "Create account",
    "Sending OTP...": "Sending code…",
    "Verify OTP": "Verify",
    "Verifying OTP...": "Verifying…",
    "Signing In...": "Signing in…"
  };
  /* The reset button is only disabled while loading, so its loading label is added here */
  const FORGOT_LOADING = { "Send Reset Code": "Sending code…", "Verify Code": "Verifying…", "Reset Password": "Resetting…" };
  let forgotLabel = "";

  let lastState = "";
  let cooldownEnds = 0;

  const sync = () => {
    if (resending && !busy()) resending = false;
    const state = currentState();
    setAttr(root, "data-state", state);

    const label = LABELS[submitBtn.textContent.trim()];
    if (label) setText(submitBtn, label);
    setAttr(submitBtn, "aria-busy", String(submitBtn.disabled));

    const forgotText = forgotBtn.textContent.trim();
    if (forgotBtn.disabled && FORGOT_LOADING[forgotText]) {
      forgotLabel = forgotText;
      setText(forgotBtn, FORGOT_LOADING[forgotText]);
    } else if (!forgotBtn.disabled && forgotLabel) {
      if (forgotText === FORGOT_LOADING[forgotLabel]) setText(forgotBtn, forgotLabel);
      forgotLabel = "";
    }
    setAttr(forgotBtn, "aria-busy", String(forgotBtn.disabled));

    const copy = COPY[state];
    if (copy) {
      setText($("page-kicker"), copy[0]);
      setText($("page-title"), copy[1]);
      setText($("page-subtitle"), copy[2]());
    }
    if (state === "signin") { setText($("toggle-text"), "New here?"); setText(toggleBtn, "Create an account"); }
    if (state === "create") { setText($("toggle-text"), "Already a member?"); setText(toggleBtn, "Sign in"); }

    const selected = state === "create" ? 1 : 0;
    tabs.forEach((tab, i) => {
      setAttr(tab, "aria-selected", String(i === selected));
      tab.tabIndex = i === selected ? 0 : -1;
      setDisabled(tab, busy());
    });
    setAttr(panel, "aria-labelledby", tabs[selected].id);
    setDisabled(toggleBtn, busy());

    drawCode($("reg-otp"));
    drawCode($("forgot-otp"));

    if (state !== lastState) {
      hidePasswords();
      if (state === "verify" || state === "forgot-otp") cooldownEnds = Date.now() + 60000;
      const focus = { verify: "reg-otp", "forgot-email": "forgot-email", "forgot-otp": "forgot-otp", "forgot-password": "forgot-newpassword" }[state];
      if (focus) $(focus).focus();
      lastState = state;
      tick();
    }
  };

  /* ---------- six-box code ---------- */
  function drawCode(input) {
    const boxes = input.parentElement.querySelectorAll("i");
    const focused = document.activeElement === input;
    boxes.forEach((box, i) => {
      setText(box, input.value[i] || "");
      const active = focused && i === Math.min(input.value.length, 5);
      if (box.classList.contains("is-active") !== active) box.classList.toggle("is-active", active);
      if (box.classList.contains("is-filled") !== i < input.value.length) box.classList.toggle("is-filled", i < input.value.length);
    });
  }
  ["reg-otp", "forgot-otp"].forEach((id) => {
    const input = $(id);
    input.addEventListener("input", () => {
      const digits = input.value.replace(/\D/g, "");
      if (digits !== input.value) input.value = digits;
      drawCode(input);
    });
    // Pasting "123 456" must not lose a digit to maxlength before the space is removed.
    input.addEventListener("paste", (event) => {
      const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
      if (!digits) return;
      event.preventDefault();
      input.value = digits;
      drawCode(input);
    });
    input.addEventListener("focus", () => {
      input.setSelectionRange(input.value.length, input.value.length);
      drawCode(input);
    });
    input.addEventListener("blur", () => drawCode(input));
  });

  /* ---------- show / hide password ---------- */
  const showButtons = root.querySelectorAll(".rg-show");
  const setShown = (button, shown) => {
    $(button.dataset.for).type = shown ? "text" : "password";
    button.setAttribute("aria-pressed", String(shown));
    button.firstChild.textContent = shown ? "Hide" : "Show";
  };
  function hidePasswords() { showButtons.forEach((button) => setShown(button, false)); }
  showButtons.forEach((button) => {
    button.addEventListener("click", () => setShown(button, button.getAttribute("aria-pressed") !== "true"));
  });
  form.addEventListener("submit", hidePasswords);
  forgotForm.addEventListener("submit", hidePasswords);

  /* ---------- handle preview ---------- */
  const handle = $("reg-username");
  const drawHandle = () => setText($("handle-preview"), handle.value.trim() || "your_handle");
  handle.addEventListener("input", drawHandle);

  /* ---------- tabs ---------- */
  const goTo = (create) => {
    if (busy()) return;
    if (!isHidden(forgotForm)) $("back-to-login-btn").click();
    if (isCreateMode() !== create) toggleBtn.click();
    sync();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => goTo(i === 1));
    tab.addEventListener("keydown", (event) => {
      const next = { ArrowLeft: 1 - i, ArrowRight: 1 - i, Home: 0, End: 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      goTo(next === 1);
      tabs[next].focus();
    });
  });

  /* ---------- resend / go back ---------- */
  // Leave the code step using the page's own toggle (the fields keep their values).
  const leaveVerify = () => { toggleBtn.click(); toggleBtn.click(); };
  const restartForgot = () => {
    const email = $("forgot-email").value;
    forgotLink.click();
    $("forgot-email").value = email;
  };
  root.querySelectorAll("[data-resend]").forEach((button) => {
    button.addEventListener("click", () => {
      if (busy() || Date.now() < cooldownEnds) return;
      const forgot = currentState() === "forgot-otp";
      cooldownEnds = Date.now() + 60000;
      if (forgot) restartForgot(); else leaveVerify();
      (forgot ? forgotForm : form).requestSubmit();
      resending = busy();
      sync();
      tick();
    });
  });
  root.querySelectorAll("[data-back]").forEach((button) => {
    button.addEventListener("click", () => {
      if (busy()) return;
      const forgot = currentState() === "forgot-otp";
      if (forgot) restartForgot(); else leaveVerify();
      sync();
      $(forgot ? "forgot-email" : "reg-email").focus();
    });
  });
  function tick() {
    const left = Math.ceil((cooldownEnds - Date.now()) / 1000);
    root.querySelectorAll("[data-resend]").forEach((button) => {
      setDisabled(button, left > 0);
      setText(button, left > 0 ? `Resend code (${left}s)` : "Resend code");
    });
  }
  setInterval(tick, 1000);

  /* ---------- signed-in card ---------- */
  const openCard = (user) => {
    const name = (user && (user.username || user.displayName)) || "";
    setText($("card-name"), name ? `Welcome, ${name}` : "Welcome");
    $("card-profile").href = `profile.html?u=${encodeURIComponent((user && user.username) || name)}`;
    showCard = true;
    sync();
  };
  $("card-other").addEventListener("click", () => {
    showCard = false;
    sync();
    $("reg-email").focus();
  });
  // Shown while auth-page.js's own redirect runs.
  const alertBox = $("auth-alert");
  const checkSuccess = () => {
    if (showCard || isHidden(alertBox) || !/successful!/i.test(alertBox.textContent)) return;
    try { openCard(JSON.parse(localStorage.getItem("debsoc_user"))); } catch (error) { /* the alert is enough */ }
  };

  /* ---------- start ---------- */
  new MutationObserver(() => { checkSuccess(); sync(); }).observe($("rg-window"), {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "disabled"]
  });

  const CREATE = /^(create|signup|sign-up|register)$/i;
  const wantsCreate = () => CREATE.test(location.hash.slice(1)) ||
    CREATE.test(new URLSearchParams(location.search).get("mode") || "");
  goTo(wantsCreate()); // auth-page.js starts on create; the default here is sign in
  window.addEventListener("hashchange", () => { if (location.hash) goTo(wantsCreate()); });
  drawHandle();
  sync();

  // Already signed in: offer the card, unless the visitor has started typing.
  let touched = false;
  root.addEventListener("input", () => { touched = true; }, { once: true });
  if (window.DebSoc && !wantsCreate()) {
    window.DebSoc.getSession().then((user) => { if (user && !touched && !busy()) openCard(user); }, () => {});
  }
});
