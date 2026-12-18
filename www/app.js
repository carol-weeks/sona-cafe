// SPDX-License-Identifier: AGPL-3.0-or-later
// Sona Cafe for phones (Android), Windows and web browsers (iPhone too).
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
// The rules, sounds and pictures are the same files the Linux app uses.
"use strict";
const NAME = "Sona Cafe";
const $ = id => document.getElementById(id);
const native = window.AppNative || null;
const KEY = "sonacafe";
function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.users) return v; } catch (e) { /* none yet */ } return { last: null, users: {} }; }
const P = load();
function persist() { if (!user) return; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { say("Could not save. The storage for this app may be full.", true); } }
const DEFAULTS = { speech: true, voices: true, rate: 1, sounds: true, effectsVolume: 90, music: true, musicVolume: 30, difficulty: "Normal", timers: true, pictures: true, big: false, contrast: false };
function fillSettings(s) { s = s || {}; for (const k in DEFAULTS) if (!(k in s)) s[k] = DEFAULTS[k]; if (!DIFFICULTY[s.difficulty]) s.difficulty = "Normal"; return s; }
let user = null, signedIn = false, S = fillSettings({}), guestSave = newSave();
const prof = () => user ? P.users[user] : null;
function cafe() { const p = prof(); if (!p) return guestSave; p.save = fixSave(p.save); return p.save; }
async function hashPin(pin, salt) {
  const text = salt + ":" + pin;
  if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return "f" + h.toString(16);
}

// ---- Speech: the device's voice speaks every instruction (unless turned off).
let lastText = "", lastWho = null, alt = false;
function say(text, urgent, who) {
  if (!text) return;
  lastText = text; lastWho = who; alt = !alt;
  $("status").textContent = text + (alt ? "" : " ");
  if (!S.speech) return;
  const p = who && S.voices ? PEOPLE[who] : null;
  const rate = S.rate * (p ? p.rate : 1), pitch = Math.max(0.4, Math.min(2, 1 + (p ? p.pitch : 0) / 110));
  if (native && native.speakAs) native.speakAs(text, rate, pitch, "", !!urgent);
  else if (native && native.speak) native.speak(text, rate, !!urgent);
  else if (window.speechSynthesis) { if (urgent) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = rate; u.pitch = pitch; u.lang = "en-US"; speechSynthesis.speak(u); }
}
function hush() { if (native && native.stop) native.stop(); else if (window.speechSynthesis) speechSynthesis.cancel(); }

// ---- Sound: effects made when first needed; tunes made in the background (a Web Worker).
let ac = null; const buffers = {}; let musicSrc = null, musicGain = null, song = null; const pending = {};
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SK.SOUND_RATE }); } catch (e) { try { ac = new AudioContext(); } catch (e2) { ac = null; } } }
  if (ac && ac.state === "suspended") ac.resume();
  return ac;
}
function toBuffer(b) { const a = audio(); if (!a) return null; const buf = a.createBuffer(2, b.l.length, SK.SOUND_RATE); buf.copyToChannel(b.l, 0); buf.copyToChannel(b.r, 1); return buf; }
let worker = null;
try {
  const src = "var SKIT=(" + SonaSoundKit.toString() + ")();onmessage=function(e){var b=SKIT.makeMusic(e.data);postMessage({name:e.data,l:b.l,r:b.r},[b.l.buffer,b.r.buffer]);};";
  worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
  worker.onmessage = e => { buffers["m:" + e.data.name] = toBuffer(e.data); delete pending[e.data.name]; if (song === e.data.name) { song = null; music(e.data.name); } };
} catch (e) { worker = null; }
function play(name, pan, vol) {
  if (!S.sounds) return; const a = audio(); if (!a) return;
  if (!buffers[name]) buffers[name] = toBuffer(SK.makeSound(name));
  if (!buffers[name]) return;
  const src = a.createBufferSource(); src.buffer = buffers[name];
  const g = a.createGain(); g.gain.value = (vol === undefined ? 1 : vol) * S.effectsVolume / 100;
  let node = src.connect(g);
  if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node = node.connect(p); }
  node.connect(a.destination); src.start();
}
function stopMusic() { if (musicSrc) { try { musicSrc.stop(); } catch (e) { /* already stopped */ } musicSrc = null; } }
function music(name) {
  if (song === name && musicSrc) return;
  stopMusic(); song = name;
  if (!name || !S.music) return;
  const a = audio(); if (!a) return;
  const b = buffers["m:" + name];
  if (!b) { if (worker) { if (!pending[name]) { pending[name] = 1; worker.postMessage(name); } } else setTimeout(() => { if (song === name) { buffers["m:" + name] = toBuffer(SK.makeMusic(name)); song = null; music(name); } }, 400); return; }
  musicSrc = a.createBufferSource(); musicSrc.buffer = b; musicSrc.loop = true;
  musicGain = a.createGain(); musicGain.gain.value = S.musicVolume / 100;
  musicSrc.connect(musicGain).connect(a.destination); musicSrc.start();
}
function refreshMusic() { const s = song; stopMusic(); song = null; music(s); }
function canvasPen(c) {
  const col = a => "rgb(" + a.map(v => Math.round(v * 255)).join(",") + ")";
  return {
    rect(x, y, w, h, a) { c.fillStyle = col(a); c.fillRect(x, y, w, h); },
    circle(x, y, r, a) { c.fillStyle = col(a); c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, 2 * Math.PI); c.fill(); },
    ring(x, y, r, a, w) { c.strokeStyle = col(a); c.lineWidth = w || 2; c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, 2 * Math.PI); c.stroke(); },
    line(x1, y1, x2, y2, a, w) { c.strokeStyle = col(a); c.lineWidth = w || 2; c.lineCap = "round"; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); },
    poly(pts, a) { c.fillStyle = col(a); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.fill(); },
    text(s, x, y, size, a, align) { c.fillStyle = col(a); c.font = "bold " + Math.max(8, size) + "px sans-serif"; c.textAlign = align === "center" ? "center" : "left"; c.fillText(s, x, y); }
  };
}
function applyLooks() { document.body.classList.toggle("contrast", !!S.contrast); document.body.classList.toggle("big", !!S.big); document.body.classList.toggle("nopic", !S.pictures); }

// ---- Building pages -----------------------------------------------------------------------
let backFn = null, pageId = "";
function el(tag, props, kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) { if (k === "text") e.textContent = props[k]; else if (k === "cls") e.className = props[k]; else e.setAttribute(k, props[k]); }
  for (const kid of kids || []) if (kid) e.appendChild(kid);
  return e;
}
function btn(label, fn, desc, aria) {
  const b = el("button", { type: "button", text: label });
  if (aria || desc) b.setAttribute("aria-label", (aria || label) + (desc ? ". " + desc : ""));
  b.addEventListener("click", () => { audio(); play("click", 0, 0.5); fn(); });
  return b;
}
const p_ = (text, cls) => el("p", { text: text, cls: cls || "" });
function page(id, title, kids, focus, back) {
  if (id !== "play") stopDay();
  pageId = id; backFn = back || null;
  const m = $("main"); m.innerHTML = "";
  const h = el("h1", { text: title, tabindex: "-1" }); m.appendChild(h);
  for (const k of kids) if (k) m.appendChild(k);
  document.title = title + " - " + NAME; (focus || h).focus(); window.scrollTo(0, 0);
}

// ---- Sign in ------------------------------------------------------------------------------------
function signInPage(first) {
  user = null; signedIn = false; music("title");
  const names = Object.keys(P.users).sort((a, b) => (b === P.last) - (a === P.last) || a.localeCompare(b));
  const people = names.map(n => btn(n, () => signIn(n), (P.users[n].salt ? "Has a password. " : "") + "Day " + fixSave(P.users[n].save).day, "Play as " + n));
  const fresh = btn("New player", () => newPlayerPage(), "Make a player to save your cafe");
  page("signin", "Who is cooking today?", [p_(names.length ? "Choose your name. Your cafe, coins, recipes and settings are saved for you." : "Make a new player to save your cafe, or play as a guest."),
    ...people, fresh, btn("Play as a guest", () => useProfile(null), "Nothing is saved"), btn("Help", () => helpPage(() => signInPage()))], people[0] || fresh);
  say((first ? "Welcome to " + NAME + "! " : "") + "Who is cooking today? Choose your name, make a new player, or play as a guest.", true, "chef");
}
function signIn(n) {
  const u = P.users[n]; if (!u.salt) { useProfile(n); return; }
  const inp = el("input", { type: "password", id: "pw", autocomplete: "current-password" });
  const go = async () => { if (await hashPin(inp.value, u.salt) === u.hash) useProfile(n); else { play("wrong"); say("That password is not right. Try again.", true); inp.value = ""; inp.focus(); } };
  inp.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  page("password", "Password for " + n, [el("label", { for: "pw", text: "Password" }), inp, btn("Sign in", go), btn("Back", () => signInPage())], inp, () => signInPage());
  say("Type the password for " + n + ", then press Sign in.", true, "chef");
}
function newPlayerPage(keepGuest) {
  const name = el("input", { type: "text", id: "nm", maxlength: "30", autocomplete: "off" }), pw = el("input", { type: "password", id: "p1" }), pw2 = el("input", { type: "password", id: "p2" });
  const make = btn("Make my player", async () => {
    const n = name.value.trim(); let err = "";
    if (!n) err = "Type your name first."; else if (Object.keys(P.users).some(k => k.toLowerCase() === n.toLowerCase())) err = "There is already a player called " + n + "."; else if (pw.value !== pw2.value) err = "The two passwords are not the same.";
    if (err) { play("wrong"); say(err, true); return; }
    const salt = pw.value ? Math.random().toString(36).slice(2) + Date.now().toString(36) : "";
    P.users[n] = { salt: salt, hash: salt ? await hashPin(pw.value, salt) : "", settings: fillSettings({}), save: keepGuest && !user ? guestSave : newSave() };
    user = n; persist(); useProfile(n, true);
  });
  page("newplayer", "New player", [el("label", { for: "nm", text: "Your name" }), name, el("label", { for: "p1", text: "Password (you can leave it empty)" }), pw, el("label", { for: "p2", text: "Type the password again" }), pw2, make, btn("Back", () => signInPage())], name, () => signInPage());
  say("Let's make your player. Type your name. A password is only needed if you want one. Then press Make my player.", true, "chef");
}
function useProfile(n, fresh) {
  user = n; signedIn = true;
  if (n) { const u = P.users[n]; u.settings = fillSettings(u.settings); u.save = fixSave(u.save); S = u.settings; P.last = n; persist(); }
  else { S = fillSettings({}); guestSave = newSave(); }
  applyLooks(); refreshMusic();
  homePage(n ? (fresh ? "Welcome, " + n + "! Your cafe is ready." : "Welcome back, " + n + "!") : "Hi there, guest! Your cafe won't be saved.");
}

// ---- Home ---------------------------------------------------------------------------------------
function homePage(greet) {
  music("title");
  const s = cafe(), open = btn("Open the cafe: day " + s.day, startDay, customersToday(s) + " customers today");
  page("home", (user ? user + "'s " : "") + "Sona Cafe", [p_("Day " + s.day + ". " + s.coins + " coins. " + s.unlocked.length + " recipes. " + s.upgrades.length + " upgrades.", "big"), open,
    btn("Shop: recipes and upgrades", () => shopPage()), btn("Recipe book", bookPage), btn("My cafe", statsPage), btn("Sign in and save progress", accountPage), btn("Settings", settingsPage),
    btn("Help", () => helpPage(() => homePage())), btn(user ? "Sign out" : "Sign in", () => signInPage())], open, () => signInPage());
  say((greet ? greet + " " : "") + "This is your cafe. Day " + s.day + ", and you have " + s.coins + " coins. Choose Open the cafe to start the day, or visit the shop and the recipe book.", true, "chef");
}

// ---- A day of cooking ------------------------------------------------------------------------------
let day = null, dayTimer = 0, dayLast = 0, dayBtns = [], dayVer = -1, dayDone = false, kitchen = null, lastServed = 0;
function stopDay() { day = null; if (dayTimer) { clearInterval(dayTimer); dayTimer = 0; } }
function startDay() {
  stopDay();
  const s = cafe(), d = newDay(s, { voice: S.speech, rate: S.rate, difficulty: S.difficulty, timers: S.timers }, makeRng((Date.now() ^ (Math.random() * 1e9)) >>> 0));
  kitchen = el("canvas", { id: "kitchen", "aria-hidden": "true" });
  const box = el("div", { cls: "acts" });
  // The buttons stay in place; only their words change, so focus never jumps.
  // The main button: press and hold to pour (like Space); a tap or double tap
  // from a screen reader starts pouring, and another one stops.
  let pressedAt = 0;
  dayBtns = cafeButtons(d).map((def, i) => {
    const b = el("button", { type: "button", text: def.label });
    if (i === 0) {
      b.className = "main";
      b.addEventListener("pointerdown", ev => { if (ev.pointerType === "mouse" && ev.button !== 0) return; audio(); pressedAt = Date.now(); act("space"); });
      b.addEventListener("pointerup", () => { if (pressedAt) act("release"); });
      b.addEventListener("pointercancel", () => { if (pressedAt) act("release"); pressedAt = 0; });
      b.addEventListener("click", () => { if (Date.now() - pressedAt < 1500 && pressedAt) { pressedAt = 0; return; } pressedAt = 0; const st = day && cafeButtons(day)[0]; if (st && st.hold && day.holding) act("release"); else act("space"); });
    } else b.addEventListener("click", () => { audio(); act(def.action); });
    box.appendChild(b); return b;
  });
  const row = el("div", { cls: "row" }, [btn("Repeat", () => act("repeat"), "Key R"), btn("Status", () => act("status"), "Key S"), btn("Close the cafe and go back", leaveDay, "Key Escape")]);
  page("play", "Day " + s.day + " at Sona Cafe", [kitchen, box, row], dayBtns[0], leaveDay);
  day = d; dayVer = -1; dayDone = false; lastServed = 0;
  music(null); run(cafeStart(d)); setTimeout(() => { if (day === d) music(d.music); }, 400);
  dayLast = performance.now();
  dayTimer = setInterval(() => { if (!day) return; const now = performance.now(), dt = Math.min(0.2, (now - dayLast) / 1000); dayLast = now; run(cafeTick(day, dt)); after(); }, 50);
  after();
}
function act(a) { if (!day) return; run(cafeKey(day, a)); after(); }
function run(evs) { for (const e of evs) { if (e.sound) play(e.sound, e.pan); if (e.say) say(e.say, e.urgent, e.who); } }
function after() {
  const d = day; if (!d) return;
  if (d.btnVer !== dayVer) { dayVer = d.btnVer; cafeButtons(d).forEach((def, i) => { if (dayBtns[i]) dayBtns[i].textContent = def.label; }); }
  if (S.pictures && kitchen) {
    const w = kitchen.clientWidth || 600, h = Math.round(Math.min(420, Math.max(240, w * 0.55))), r = window.devicePixelRatio || 1;
    if (kitchen.width !== Math.round(w * r) || kitchen.height !== Math.round(h * r)) { kitchen.width = Math.round(w * r); kitchen.height = Math.round(h * r); kitchen.style.height = h + "px"; }
    const c = kitchen.getContext("2d"); c.setTransform(r, 0, 0, r, 0, 0); cafeDraw(d, canvasPen(c), w, h, S.contrast);
  }
  if (d.served !== lastServed) { lastServed = d.served; persist(); }
  if (d.over && !dayDone) { dayDone = true; persist(); setTimeout(() => { if (day === d) dayEndPage(d); }, 4000); }
}
function leaveDay() { if (day && !day.over) say("The cafe is closed early. Coins from today were not counted.", true, "chef"); stopDay(); homePage(); }
function dayEndPage(d) {
  music("celebrate"); play(d.stars >= 2 ? "fanfare" : "coins");
  const next = btn("Shop before the next day", () => shopPage());
  page("dayend", "Closing time", [p_(d.summary, "big"), next, btn("Open the cafe: day " + cafe().day, startDay), btn("Home", () => homePage())], next, () => homePage());
  say(d.summary + (user ? " Your cafe is saved." : ""), true, "chef");
}

// ---- Shop, recipe book, my cafe, account --------------------------------------------------------------
function shopPage(note) {
  music("shop");
  const s = cafe(), kids = [p_("You have " + s.coins + " coins.", "big")]; let first = null;
  for (const r of RECIPES) if (s.unlocked.indexOf(r.id) < 0) { const b = btn("Recipe: " + r.name + ", " + r.cost + " coins", () => buyIt("recipe", r.id), "Sells for " + r.price + " coins. " + r.steps.length + " steps."); kids.push(b); first = first || b; }
  for (const u of UPGRADES) if (s.upgrades.indexOf(u.id) < 0) { const b = btn("Upgrade: " + u.name + ", " + u.cost + " coins", () => buyIt("upgrade", u.id), u.about); kids.push(b); first = first || b; }
  if (!first) kids.push(p_("You bought everything! What a cafe!"));
  kids.push(btn("Open the cafe: day " + s.day, startDay), btn("Back", () => homePage()));
  page("shop", "Shop", kids, first, () => homePage());
  say((note ? note + " " : "") + "The shop. You have " + s.coins + " coins. Buy new recipes for your menu, or upgrades for your cafe.", true, "chef");
}
function buyIt(kind, id) {
  const s = cafe(), err = buy(s, kind, id);
  if (err) { play("wrong"); say(err, true, "chef"); return; }
  persist(); play("coins");
  shopPage("You bought " + (kind === "recipe" ? recipe(id).name : UPGRADES.find(u => u.id === id).name) + "!");
}
function bookPage() {
  music("morning");
  const s = cafe(), kids = RECIPES.map(r => btn(r.name + (s.unlocked.indexOf(r.id) >= 0 ? "" : " (in the shop)"), () => say(recipeText(r), true, "chef"), r.steps.length + " steps, sells for " + r.price + " coins"));
  page("book", "Recipe book", [p_("Choose a recipe to hear its steps.")].concat(kids, [btn("Back", () => homePage())]), kids[0], () => homePage());
  say("The recipe book. Choose a recipe to hear its steps.", true, "chef");
}
function statsPage() {
  const s = cafe();
  const lines = ["Day " + s.day + ".", s.coins + " coins to spend, " + s.totalCoins + " earned in all.", s.served + " customers served, " + s.perfect + " perfect orders.", "Best day: " + s.bestDay + " coins.",
    s.lost + " customers left before their food was ready.", "Recipes: " + s.unlocked.map(id => recipe(id).name).join(", ") + ".", s.upgrades.length ? "Upgrades: " + s.upgrades.map(id => UPGRADES.find(u => u.id === id).name).join(", ") + "." : "No upgrades yet."];
  const back = btn("Back", () => homePage());
  page("stats", "My cafe", lines.map(l => p_(l)).concat([back]), back, () => homePage());
  say(lines.join(" "), true, "chef");
}
function accountPage() {
  const s = cafe(), kids = []; let text;
  if (user) {
    text = "You are signed in as " + user + ". Your cafe saves by itself after every customer. Day " + s.day + ", " + s.coins + " coins.";
    kids.push(p_(text), btn("Save now", () => { persist(); play("coins"); say("Saved! Your cafe is safe.", true, "chef"); }), btn("Change my password", passwordPage), btn("Switch player", () => signInPage()), btn("Make a new player", () => newPlayerPage()));
  } else {
    text = "You are playing as a guest, so your cafe is not saved yet. Day " + s.day + ", " + s.coins + " coins. Make a player to keep it.";
    kids.push(p_(text), btn("Make a player and keep my cafe", () => newPlayerPage(true)), btn("Sign in", () => signInPage()));
  }
  kids.push(btn("Back", () => homePage()));
  page("account", "Sign in and save progress", kids, kids[1], () => homePage());
  say("Sign in and save progress. " + text, true, "chef");
}
function passwordPage() {
  const u = P.users[user], old = el("input", { type: "password", id: "op" }), p1 = el("input", { type: "password", id: "np1" }), p2 = el("input", { type: "password", id: "np2" });
  const go = async () => {
    if (u.salt && await hashPin(old.value, u.salt) !== u.hash) { play("wrong"); say("The old password is not right.", true); return; }
    if (p1.value !== p2.value) { play("wrong"); say("The two new passwords are not the same.", true); return; }
    u.salt = p1.value ? Math.random().toString(36).slice(2) + Date.now().toString(36) : ""; u.hash = u.salt ? await hashPin(p1.value, u.salt) : "";
    persist(); say(u.salt ? "Your new password is saved." : "Your password is removed.", true, "chef"); accountPage();
  };
  page("password2", "Change my password", (u.salt ? [el("label", { for: "op", text: "Old password" }), old] : []).concat([el("label", { for: "np1", text: "New password (empty for none)" }), p1, el("label", { for: "np2", text: "Type the new password again" }), p2, btn("Change password", go), btn("Back", accountPage)]), u.salt ? old : p1, accountPage);
  say("Change your password. " + (u.salt ? "Type your old password first." : "Type a new password, twice."), true, "chef");
}
function settingsPage() {
  const save = () => { persist(); applyLooks(); };
  const check = (label, key, after) => { const id = "s_" + key, c = el("input", { type: "checkbox", id: id }); c.checked = !!S[key]; c.addEventListener("change", () => { S[key] = c.checked; save(); if (after) after(); play("click"); }); return el("label", { for: id }, [c, document.createTextNode(" " + label)]); };
  const range = (label, key, lo, hi, step, after) => { const id = "s_" + key, r = el("input", { type: "range", id: id, min: String(lo), max: String(hi), step: String(step) }); r.value = S[key]; r.addEventListener("change", () => { S[key] = parseFloat(r.value); save(); if (after) after(); }); return el("label", { for: id }, [document.createTextNode(label + " "), r]); };
  const dsel = el("select", { id: "s_difficulty" });
  Object.keys(DIFFICULTY).forEach(n => { const o = el("option", { value: n, text: n + (n === "Easy" ? ", great for young kids" : n === "Chef" ? ", for experts" : "") }); if (n === S.difficulty) o.selected = true; dsel.appendChild(o); });
  dsel.addEventListener("change", () => { S.difficulty = dsel.value; save(); say("Difficulty: " + S.difficulty + ".", true); });
  page("settings", "Settings", [el("label", { for: "s_difficulty", text: "Difficulty" }), dsel, check("Timers (off: customers wait as long as you need)", "timers"),
    check("Voice (instructions and customers)", "speech"), check("Character voices", "voices"), range("Voice speed", "rate", 0.5, 2, 0.1),
    check("Sound effects", "sounds"), range("Effects volume", "effectsVolume", 0, 100, 5), check("Music", "music", refreshMusic), range("Music volume", "musicVolume", 0, 100, 5, () => { if (musicGain) musicGain.gain.value = S.musicVolume / 100; }),
    check("Show pictures", "pictures"), check("Large text", "big"), check("High contrast", "contrast"),
    p_(user ? "Settings are saved for " + user + "." : "You are a guest: settings are not saved."), btn("Back", () => homePage())], dsel, () => homePage());
  say("Settings. Difficulty, timers, voice, sounds, music, pictures and text size.", true, "chef");
}
function helpPage(back) {
  const b = btn("Back", back);
  page("help", "Help", HELP_TEXT.split("\n\n").map(t => el("p", { cls: "pagetext", text: t.replace(/\n(?=[a-z(])/g, " ") })).concat([b]), null, back);
  say("Help. " + HELP_TEXT.split("\n\n").slice(1, 3).join(" "), true, "chef");
}

// ---- Keys (Windows, or a keyboard on a phone or tablet) ---------------------------------------------------
const held = new Set();
document.addEventListener("keydown", e => {
  wakeUp();
  if (e.key === "Escape") { hush(); if (backFn) { e.preventDefault(); backFn(); } return; }
  if (e.key === "F1") { e.preventDefault(); if (pageId !== "help") helpPage(signedIn ? () => homePage() : () => signInPage()); return; }
  if (e.key === "F2") { e.preventDefault(); S.speech = !S.speech; persist(); if (!S.speech) hush(); $("status").textContent = S.speech ? "Voice on." : "Voice off."; if (S.speech) say("Voice on.", true); return; }
  if (e.key === "F3") { e.preventDefault(); S.sounds = !S.sounds; persist(); say(S.sounds ? "Sound effects on." : "Sound effects off.", true); return; }
  if (e.key === "F4") { e.preventDefault(); S.music = !S.music; persist(); refreshMusic(); say(S.music ? "Music on." : "Music off.", true); return; }
  if (pageId !== "play" || !day || /INPUT|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const a = { " ": "space", ArrowLeft: "left", ArrowRight: "right", 1: "1", 2: "2", 3: "3", 4: "4", r: "repeat", R: "repeat", s: "status", S: "status" }[e.key];
  if (a) { e.preventDefault(); if (!e.repeat && !held.has(e.key)) { held.add(e.key); act(a); } }
});
document.addEventListener("keyup", e => { held.delete(e.key); if (e.key === " " && pageId === "play" && day) { e.preventDefault(); act("release"); } });
// Phone browsers only speak after the first touch or key, so the first one repeats the welcome.
let firstTouch = true;
function wakeUp() { audio(); if (firstTouch) { firstTouch = false; if (!native && pageId === "signin" && lastText) say(lastText, true, lastWho); } }
document.addEventListener("pointerdown", wakeUp, { once: true });
// Android: the Back button, and leaving the app.
window.appBack = () => { if (backFn) { hush(); backFn(); return true; } return false; };
window.appPause = () => { persist(); stopMusic(); song = null; if (day) leaveDay(); };

applyLooks();
signInPage(true);
