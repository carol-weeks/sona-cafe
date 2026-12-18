// SPDX-License-Identifier: AGPL-3.0-or-later
// Sona Cafe: the rules of the game. Copyright (C) 2026 Carol and Josh (jhdrummer3).
// An original cozy cooking game for blind and sighted players. You run a little
// cafe: customers order, you make each dish step by step, serve it, earn coins
// and tips, unlock recipes and upgrade the cafe.
// Shared by the Linux app (GJS) and the phone, Windows and web app (www/app.js).
// The game is a machine: cafeTick(d, seconds) and cafeKey(d, action) return
// events ({say, who, urgent, sound, pan}) that the app speaks and plays.
"use strict";
var VERSION = "1.0.0";

// ---- People -------------------------------------------------------------------------
// pitch: -100 deep to 100 high. rate: times normal speed. All characters are original.
var PEOPLE = {
  chef: { name: "Chef Pepper", pitch: 10, rate: 1, hair: [0.95, 0.95, 0.95], skin: [0.95, 0.78, 0.65], shirt: [1, 1, 1] },
  rosie: { name: "Grandma Rosie", pitch: 30, rate: 0.9, hair: [0.85, 0.85, 0.88], skin: [0.98, 0.84, 0.74], shirt: [0.85, 0.4, 0.6], hi: "Hello, dear!" },
  theo: { name: "Little Theo", pitch: 75, rate: 1.15, hair: [0.95, 0.75, 0.3], skin: [0.98, 0.86, 0.75], shirt: [0.3, 0.6, 0.95], hi: "Hi hi hi!" },
  mabel: { name: "Mabel", pitch: 40, rate: 1.05, hair: [0.55, 0.3, 0.15], skin: [0.8, 0.6, 0.45], shirt: [0.45, 0.75, 0.45], hi: "Good morning!" },
  gus: { name: "Big Gus", pitch: -45, rate: 0.9, hair: [0.25, 0.2, 0.15], skin: [0.9, 0.72, 0.6], shirt: [0.9, 0.55, 0.15], hi: "Howdy!" },
  priya: { name: "Priya", pitch: 35, rate: 1.05, hair: [0.1, 0.08, 0.08], skin: [0.72, 0.52, 0.38], shirt: [0.6, 0.35, 0.8], hi: "Hey there!" },
  leo: { name: "Leo", pitch: -5, rate: 1.1, hair: [0.15, 0.1, 0.08], skin: [0.45, 0.3, 0.2], shirt: [0.9, 0.25, 0.25], hi: "What's up!" },
  hazel: { name: "Hazel", pitch: 50, rate: 1, hair: [0.85, 0.35, 0.15], skin: [0.98, 0.88, 0.8], shirt: [0.25, 0.65, 0.65], hi: "Hiya!" },
  omar: { name: "Omar", pitch: -20, rate: 1, hair: [0.12, 0.1, 0.08], skin: [0.7, 0.5, 0.35], shirt: [0.3, 0.35, 0.7], hi: "Good day!" },
  june: { name: "June", pitch: 60, rate: 1.1, hair: [0.98, 0.85, 0.4], skin: [0.95, 0.8, 0.7], shirt: [1, 0.75, 0.2], hi: "Hello!" },
  felix: { name: "Felix", pitch: 15, rate: 1.2, hair: [0.4, 0.4, 0.45], skin: [0.85, 0.65, 0.5], shirt: [0.2, 0.2, 0.25], hi: "Morning, chef!" }
};
var CUSTOMER_IDS = Object.keys(PEOPLE).filter(k => k !== "chef");

// ---- Recipes ------------------------------------------------------------------------------
// Step types: pick (choose the right ingredient), tap (press Space n times),
// mix (Left and Right, back and forth), pour (hold Space, let go at the beep),
// cook (press Space when the bell rings), chop (press Space with the beat).
var INGREDIENTS = ["coffee beans", "cocoa powder", "tea bag", "flour", "sugar", "butter", "cheese", "bread", "banana", "strawberries", "lemons", "tomatoes", "lettuce",
  "chocolate chips", "marshmallows", "maple syrup", "whipped cream", "pizza dough", "tomato sauce", "crackers", "salad dressing", "frosting", "honey", "ice cubes"];
var RECIPES = [
  { id: "coffee", name: "coffee", price: 4, cost: 0, kind: "drink", steps: [
    { type: "pick", what: "coffee beans", text: "Pick the coffee beans." }, { type: "tap", n: 3, sound: "grind", text: "Grind the beans. Press Space 3 times." },
    { type: "pour", text: "Pour the hot water. Hold Space, and let go at the high beep." }] },
  { id: "cocoa", name: "hot cocoa", price: 5, cost: 0, kind: "drink", steps: [
    { type: "pick", what: "cocoa powder", text: "Pick the cocoa powder." }, { type: "pour", text: "Pour the warm milk. Hold Space, and let go at the high beep." },
    { type: "mix", n: 6, text: "Stir it. Press Left, then Right, back and forth." }, { type: "pick", what: "marshmallows", text: "Pick a topping: marshmallows." }] },
  { id: "pancakes", name: "pancakes", price: 7, cost: 0, kind: "food", steps: [
    { type: "tap", n: 2, sound: "crack", text: "Crack 2 eggs. Press Space for each egg." }, { type: "pick", what: "flour", text: "Pick the flour." },
    { type: "mix", n: 8, text: "Mix the batter. Press Left, then Right, back and forth." }, { type: "pour", text: "Pour the batter on the griddle. Hold Space, and let go at the high beep." },
    { type: "cook", time: 4, sound: "sizzle", text: "Cook it. Listen to the sizzle, and press Space when the bell rings." }, { type: "pick", what: "maple syrup", text: "Pick the topping: maple syrup." }] },
  { id: "tea", name: "tea", price: 4, cost: 15, kind: "drink", steps: [
    { type: "pick", what: "tea bag", text: "Pick a tea bag." }, { type: "pour", text: "Pour the hot water. Hold Space, and let go at the high beep." },
    { type: "cook", time: 3, sound: "steam", text: "Let the tea steep. Press Space when the bell rings." }, { type: "pick", what: "honey", text: "Pick the honey." }] },
  { id: "lemonade", name: "lemonade", price: 5, cost: 30, kind: "drink", steps: [
    { type: "chop", n: 4, text: "Chop the lemons. Press Space with the beat, 4 times." }, { type: "pick", what: "sugar", text: "Pick the sugar." },
    { type: "pour", text: "Pour the cold water. Hold Space, and let go at the high beep." }, { type: "mix", n: 4, text: "Stir it. Press Left, then Right." }, { type: "pick", what: "ice cubes", text: "Pick the ice cubes." }] },
  { id: "grilledcheese", name: "grilled cheese", price: 7, cost: 40, kind: "food", steps: [
    { type: "pick", what: "bread", text: "Pick the bread." }, { type: "pick", what: "cheese", text: "Pick the cheese." }, { type: "pick", what: "butter", text: "Pick the butter." },
    { type: "cook", time: 4, sound: "sizzle", text: "Grill it. Press Space when the bell rings to flip it off the pan." }, { type: "tap", n: 1, sound: "chop", text: "Cut it in half. Press Space." }] },
  { id: "smoothie", name: "strawberry banana smoothie", price: 7, cost: 60, kind: "drink", steps: [
    { type: "pick", what: "banana", text: "Pick the banana." }, { type: "pick", what: "strawberries", text: "Pick the strawberries." },
    { type: "pour", text: "Pour the milk. Hold Space, and let go at the high beep." }, { type: "mix", n: 10, sound: "blend", text: "Blend it! Press Left, then Right, back and forth, fast." }] },
  { id: "waffles", name: "waffles", price: 8, cost: 60, kind: "food", steps: [
    { type: "tap", n: 1, sound: "crack", text: "Crack an egg. Press Space." }, { type: "pick", what: "flour", text: "Pick the flour." }, { type: "mix", n: 6, text: "Mix the batter. Press Left, then Right." },
    { type: "pour", text: "Pour the batter in the waffle iron. Hold Space, and let go at the high beep." }, { type: "cook", time: 5, sound: "steam", text: "Cook it. Press Space when the bell rings." },
    { type: "pick", what: "whipped cream", text: "Pick the topping: whipped cream." }] },
  { id: "soup", name: "tomato soup", price: 8, cost: 80, kind: "food", steps: [
    { type: "chop", n: 5, text: "Chop the tomatoes. Press Space with the beat, 5 times." }, { type: "pour", text: "Pour the broth into the pot. Hold Space, and let go at the high beep." },
    { type: "cook", time: 5, sound: "bubble", text: "Let it simmer. Press Space when the bell rings." }, { type: "pick", what: "crackers", text: "Pick the crackers to go with it." }] },
  { id: "salad", name: "garden salad", price: 8, cost: 80, kind: "food", steps: [
    { type: "chop", n: 5, text: "Chop the lettuce. Press Space with the beat, 5 times." }, { type: "chop", n: 3, text: "Chop the cucumber. Press Space with the beat, 3 times." },
    { type: "pick", what: "salad dressing", text: "Pick the salad dressing." }, { type: "mix", n: 4, text: "Toss the salad. Press Left, then Right." }] },
  { id: "cupcake", name: "cupcake", price: 9, cost: 100, kind: "food", steps: [
    { type: "tap", n: 1, sound: "crack", text: "Crack an egg. Press Space." }, { type: "pick", what: "sugar", text: "Pick the sugar." }, { type: "mix", n: 8, text: "Mix the batter. Press Left, then Right." },
    { type: "pour", text: "Pour the batter into the cupcake cup. Hold Space, and let go at the high beep." }, { type: "cook", time: 6, sound: "oven", text: "Bake it in the oven. Press Space when the bell rings." },
    { type: "pick", what: "frosting", text: "Pick the frosting." }] },
  { id: "cookies", name: "chocolate chip cookies", price: 9, cost: 100, kind: "food", steps: [
    { type: "pick", what: "butter", text: "Pick the butter." }, { type: "pick", what: "sugar", text: "Pick the sugar." }, { type: "mix", n: 6, text: "Mix the dough. Press Left, then Right." },
    { type: "pick", what: "chocolate chips", text: "Pick the chocolate chips." }, { type: "cook", time: 5, sound: "oven", text: "Bake them. Press Space when the bell rings." }] },
  { id: "pizza", name: "cheese pizza", price: 12, cost: 150, kind: "food", steps: [
    { type: "pick", what: "pizza dough", text: "Pick the pizza dough." }, { type: "tap", n: 3, sound: "whisk", text: "Stretch the dough. Press Space 3 times." },
    { type: "pick", what: "tomato sauce", text: "Pick the tomato sauce." }, { type: "pick", what: "cheese", text: "Pick the cheese." },
    { type: "cook", time: 6, sound: "oven", text: "Bake it in the oven. Press Space when the bell rings." }, { type: "chop", n: 4, text: "Slice the pizza. Press Space with the beat, 4 times." }] }
];
function recipe(id) { return RECIPES.find(r => r.id === id); }

// ---- Upgrades for the cafe -------------------------------------------------------------
var UPGRADES = [
  { id: "stove", name: "Shiny Stove", cost: 80, about: "The bell window is longer, so cooking is easier." },
  { id: "jar", name: "Big Tip Jar", cost: 120, about: "Tips are 20 percent bigger." },
  { id: "chairs", name: "Comfy Chairs", cost: 100, about: "Customers wait 30 percent longer." },
  { id: "cups", name: "Fancy Cups", cost: 90, about: "Every drink earns 1 more coin." },
  { id: "radio", name: "Cafe Radio", cost: 50, about: "More music in the cafe: a busy tune and an evening tune." },
  { id: "sign", name: "Glowing Sign", cost: 140, about: "One more customer comes each day." }
];
// Difficulty: how forgiving the steps are. Easy is good for young kids.
var DIFFICULTY = {
  Easy: { pourLow: 0.7, pourHigh: 1.0, pourTime: 3.4, window: 2.6, chopSlack: 0.33, patience: 1.6, tip: 1 },
  Normal: { pourLow: 0.8, pourHigh: 0.98, pourTime: 2.8, window: 1.8, chopSlack: 0.22, patience: 1.0, tip: 1.15 },
  Chef: { pourLow: 0.86, pourHigh: 0.97, pourTime: 2.3, window: 1.2, chopSlack: 0.15, patience: 0.75, tip: 1.35 }
};

// ---- Small helpers ------------------------------------------------------------------------
function makeRng(seed) { let a = (seed >>> 0) || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }
function shuffle(rng, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function aOr(s) { return /^[aeiou]/.test(s) ? "an " + s : "a " + s; }
function sayEv(text, who, urgent) { return { say: text, who: who || "chef", urgent: urgent !== false }; }
function sndEv(name, pan) { return { sound: name, pan: pan || 0 }; }

// ---- The saved cafe ------------------------------------------------------------------------
function newSave() { return { coins: 0, day: 1, unlocked: ["coffee", "cocoa", "pancakes"], upgrades: [], served: 0, perfect: 0, bestDay: 0, stars: 0, lost: 0, totalCoins: 0 }; }
function fixSave(s) { const f = newSave(); s = s || {}; for (const k in f) if (!(k in s)) s[k] = f[k]; return s; }
function has(save, up) { return save.upgrades.indexOf(up) >= 0; }
function customersToday(save) { return Math.min(8, 2 + save.day) + (has(save, "sign") ? 1 : 0); }
function buy(save, kind, id) {
  const item = kind === "recipe" ? recipe(id) : UPGRADES.find(u => u.id === id);
  if (!item) return "That is not for sale.";
  if (kind === "recipe" ? save.unlocked.indexOf(id) >= 0 : has(save, id)) return "You already have it.";
  if (save.coins < item.cost) return "You need " + (item.cost - save.coins) + " more coins.";
  save.coins -= item.cost;
  if (kind === "recipe") save.unlocked.push(id); else save.upgrades.push(id);
  return "";
}

// ---- A day at the cafe -------------------------------------------------------------------------
// opts: { voice, rate, difficulty: "Easy"|"Normal"|"Chef", timers: true or false }
function newDay(save, opts, rng) {
  save = fixSave(save);
  const n = customersToday(save), people = shuffle(rng, CUSTOMER_IDS), queue = [];
  for (let i = 0; i < n; i++) {
    const two = save.day >= 3 && rng() < Math.min(0.6, 0.15 * save.day);
    const menu = save.unlocked.slice(), first = pick(rng, menu);
    const items = [first];
    if (two) { const other = menu.filter(m => recipe(m).kind !== recipe(first).kind); if (other.length) items.push(pick(rng, other)); }
    queue.push({ who: people[i % people.length], items: items });
  }
  return { save: save, opts: opts || { voice: true, rate: 1, difficulty: "Normal", timers: true }, rng: rng, queue: queue, idx: -1, phase: "start", wait: 0.4,
    coins: 0, tips: 0, served: 0, lost: 0, perfect: 0, ratings: [], over: false, btnVer: 0, t: 0, flash: 0 };
}
function dif(d) { return DIFFICULTY[d.opts.difficulty] || DIFFICULTY.Normal; }
function speakTime(d, text) { return d.opts.voice ? 0.6 + text.length * 0.062 / Math.max(0.5, d.opts.rate || 1) : 0.8; }
function cust(d) { return d.queue[d.idx]; }
function dish(d) { const c = cust(d); return c ? recipe(c.items[c.item]) : null; }
function step(d) { const r = dish(d); return r ? r.steps[d.stepIx] : null; }
function cafeStart(d) {
  const tune = d.save.day % 3 === 0 && has(d.save, "radio") ? "evening" : d.save.day % 2 === 0 && has(d.save, "radio") ? "busy" : "morning";
  d.music = tune;
  const text = "Day " + d.save.day + " at Sona Cafe! " + d.queue.length + " customers are coming today. Your menu: " + d.save.unlocked.map(id => recipe(id).name).join(", ") + ". Let's open the doors!";
  d.phase = "intro"; d.wait = speakTime(d, text);
  return [sayEv(text, "chef")];
}
function nextCustomer(d) {
  d.idx++; d.btnVer++;
  if (d.idx >= d.queue.length) return endDay(d);
  const c = cust(d), p = PEOPLE[c.who];
  c.item = 0; c.quality = []; c.steps = 0;
  const order = c.items.map(id => aOr(recipe(id).name)).join(" and ");
  c.patience = c.patienceMax = d.opts.timers === false ? Infinity : (25 + 14 * c.items.reduce((s, id) => s + recipe(id).steps.length, 0)) * dif(d).patience * (has(d.save, "chairs") ? 1.3 : 1);
  const text = p.hi + " I'm " + p.name + ". Could I please have " + order + "?";
  d.phase = "order"; d.wait = speakTime(d, text);
  return [sndEv("door"), sayEv(text, c.who)];
}
function startDish(d) {
  const r = dish(d); d.stepIx = -1; d.quality = 100; d.btnVer++;
  return [sayEv("Let's make " + r.name + "! " + r.steps.length + " steps.", "chef")].concat(nextStep(d));
}
function nextStep(d) {
  d.stepIx++; d.btnVer++;
  const r = dish(d);
  if (d.stepIx >= r.steps.length) return finishDish(d);
  const s = step(d), D = dif(d);
  d.t = 0; d.count = 0; d.mistakes = 0; d.dir = null; d.level = 0; d.holding = false; d.lastBand = -1;
  if (s.type === "pick") {
    const wrong = shuffle(d.rng, INGREDIENTS.filter(x => x !== s.what)).slice(0, d.opts.difficulty === "Easy" ? 1 : 2);
    d.options = shuffle(d.rng, [s.what].concat(wrong));
  }
  if (s.type === "cook") { d.cookAt = s.time; d.window = D.window * (has(d.save, "stove") ? 1.5 : 1); d.rang = false; }
  if (s.type === "chop") { d.beat = 0.7; d.nextBeat = 0.6; d.beats = 0; }
  d.phase = "step";
  let text = "Step " + (d.stepIx + 1) + ". " + s.text;
  if (s.type === "pick") text += " " + d.options.map((o, i) => (i + 1) + ": " + o + ".").join(" ");
  return [sndEv("click"), sayEv(text, "chef")];
}
function mistake(d, points, text, ev) { d.quality = Math.max(0, d.quality - points); d.mistakes++; ev.push(sndEv("wrong"), sayEv(text, "chef")); return ev; }
function stepDone(d, text, ev) {
  ev.push(sndEv("right"));
  if (text) ev.push(sayEv(text, "chef", false));
  d.phase = "between"; d.wait = text ? Math.min(1.6, speakTime(d, text)) : 0.5;
  return ev;
}
function finishDish(d) {
  const c = cust(d), r = dish(d);
  c.quality.push(d.quality);
  const ev = [sndEv("plate"), sayEv(cap(r.name) + " is ready! " + (d.quality >= 95 ? "Perfect!" : d.quality >= 75 ? "Looks great." : "Not bad."), "chef", false)];
  c.item++;
  if (c.item < c.items.length) { d.phase = "nextdish"; d.wait = 1.6; return ev; }
  d.phase = "serve"; d.btnVer++;
  ev.push(sayEv("Press Space to serve " + PEOPLE[c.who].name + ".", "chef", false));
  return ev;
}
function serve(d) {
  const c = cust(d), p = PEOPLE[c.who], q = c.quality.reduce((a, b) => a + b, 0) / c.quality.length;
  const price = c.items.reduce((s, id) => s + recipe(id).price + (has(d.save, "cups") && recipe(id).kind === "drink" ? 1 : 0), 0);
  const waitShare = isFinite(c.patienceMax) ? c.patience / c.patienceMax : 1;
  const tip = Math.round(price * (q / 100) * 0.5 * dif(d).tip * (has(d.save, "jar") ? 1.2 : 1) * (0.5 + waitShare * 0.5));
  const stars = q >= 95 ? 3 : q >= 75 ? 2 : 1;
  d.coins += price + tip; d.tips += tip; d.served++; d.ratings.push(stars); if (stars === 3) d.perfect++;
  const thanks = stars === 3 ? pick(d.rng, ["This is perfect! Thank you so much!", "Delicious! The best in town!", "Wow, just how I like it!"]) : stars === 2 ? pick(d.rng, ["Yum, thank you!", "This is really good!"]) : pick(d.rng, ["Thanks, it's okay.", "Hmm, thank you."]);
  d.phase = "paid"; d.wait = 2.2; d.btnVer++; d.flash = 1;
  return [sndEv("plate"), sayEv(thanks, c.who), sndEv("coins"), sayEv(p.name + " paid " + price + " coins and tipped " + tip + ". " + stars + " star" + (stars === 1 ? "" : "s") + ".", "chef", false)];
}
function endDay(d) {
  const s = d.save, avg = d.ratings.length ? d.ratings.reduce((a, b) => a + b, 0) / d.ratings.length : 0;
  d.stars = d.served === 0 ? 0 : avg >= 2.7 ? 3 : avg >= 2 ? 2 : 1;
  s.coins += d.coins; s.totalCoins += d.coins; s.served += d.served; s.perfect += d.perfect; s.lost += d.lost; s.stars += d.stars; s.bestDay = Math.max(s.bestDay, d.coins); s.day++;
  d.over = true; d.phase = "over"; d.btnVer++;
  d.summary = "The cafe is closed for the day. You served " + d.served + " of " + d.queue.length + " customers and earned " + d.coins + " coins, with " + d.tips + " in tips. " +
    (d.stars ? d.stars + " star" + (d.stars === 1 ? "" : "s") + " for the day!" : "") + " You have " + s.coins + " coins to spend in the shop.";
  return [sndEv("fanfare"), sayEv(d.summary, "chef", false)];
}

// ---- Time passing -------------------------------------------------------------------------------
function cafeTick(d, dt) {
  const ev = [];
  if (d.over) return ev;
  d.flash = Math.max(0, d.flash - dt);
  const c = cust(d);
  // Patience: only while cooking or waiting to be served, and only with timers on.
  if (c && isFinite(c.patience) && (d.phase === "step" || d.phase === "between" || d.phase === "serve" || d.phase === "nextdish")) {
    const before = c.patience / c.patienceMax; c.patience -= dt; const now = c.patience / c.patienceMax;
    if (before > 0.3 && now <= 0.3) ev.push(sayEv(PEOPLE[c.who].name + " is getting hungry. Hurry!", "chef", false));
    if (c.patience <= 0) {
      d.lost++; d.phase = "left"; d.wait = 2.5; d.btnVer++;
      return ev.concat([sndEv("door"), sayEv("Oh no, I have to go. Maybe next time!", c.who)]);
    }
  }
  if (d.wait > 0) { d.wait -= dt; if (d.wait > 0) return ev; }
  if (d.phase === "intro" || d.phase === "paid" || d.phase === "left") return ev.concat(nextCustomer(d));
  if (d.phase === "order") return ev.concat(startDish(d));
  if (d.phase === "nextdish") return ev.concat(startDish(d));
  if (d.phase === "between") return ev.concat(nextStep(d));
  if (d.phase !== "step") return ev;
  const s = step(d), D = dif(d);
  d.t += dt;
  if (s.type === "pour" && d.holding) {
    d.level += dt / D.pourTime;
    const band = Math.min(9, Math.floor(d.level * 10));
    if (band !== d.lastBand) { d.lastBand = band; ev.push(sndEv("pour_" + band)); if (d.level >= D.pourLow && d.level - dt / D.pourTime < D.pourLow) ev.push(sndEv("ding", 0.5)); }
    if (d.level > 1.06) { d.holding = false; d.level = 1; mistake(d, 25, "Oops, it spilled over! I'll wipe it up.", ev); ev.push(sndEv("spill")); return stepDone(d, "", ev); }
  }
  if (s.type === "cook") {
    if (Math.floor(d.t / 0.8) !== Math.floor((d.t - dt) / 0.8) && d.t < d.cookAt + d.window) ev.push(sndEv(s.sound || "sizzle"));
    if (!d.rang && d.t >= d.cookAt) { d.rang = true; ev.push(sndEv("ding")); }
    if (d.t >= d.cookAt + d.window + 2.5) { mistake(d, 35, "Uh oh, it got a little burnt.", ev); return stepDone(d, "", ev); }
  }
  if (s.type === "chop") {
    if (d.t >= d.nextBeat) { d.nextBeat += d.beat; ev.push(sndEv("click", 0.4)); d.beats++; if (d.beats > s.n * 3 + 4) { mistake(d, 15, "Let's move on.", ev); return stepDone(d, "", ev); } }
  }
  return ev;
}

// ---- Keys and buttons -----------------------------------------------------------------------------
// actions: "space" (press), "release" (Space let go), "left", "right", "1".."4", "repeat", "status"
function cafeKey(d, a) {
  const ev = [];
  if (d.over) return ev;
  if (a === "status") return [sayEv(cafeStatus(d), "chef")];
  if (a === "repeat") {
    if (d.phase === "step") { const s = step(d); return [sayEv(s.text + (s.type === "pick" ? " " + d.options.map((o, i) => (i + 1) + ": " + o + ".").join(" ") : ""), "chef")]; }
    const c = cust(d); if (c) return [sayEv(PEOPLE[c.who].name + " ordered " + c.items.map(id => aOr(recipe(id).name)).join(" and ") + ".", "chef")];
    return ev;
  }
  if (d.phase === "intro" || d.phase === "order") { if (a === "space") d.wait = 0; return ev; }
  if (d.phase === "serve") { if (a === "space") return serve(d); return ev; }
  if (d.phase !== "step") return ev;
  const s = step(d), D = dif(d);
  if (s.type === "pick" && /^[1-4]$/.test(a)) {
    const o = d.options[parseInt(a, 10) - 1]; if (!o) return ev;
    if (o === s.what) { ev.push(sndEv("pop")); return stepDone(d, cap(o) + ", yes!", ev); }
    return mistake(d, 10, "That's " + o + ". We need " + s.what + ".", ev);
  }
  if (s.type === "tap" && a === "space") {
    d.count++; ev.push(sndEv(s.sound || "click", (d.count % 2 ? -0.3 : 0.3)));
    if (d.count >= s.n) return stepDone(d, "", ev);
    return ev;
  }
  if (s.type === "mix" && (a === "left" || a === "right")) {
    if (a === d.dir) return [sndEv("bump", a === "left" ? -0.6 : 0.6)];
    d.dir = a; d.count++; ev.push(sndEv(s.sound || "whisk", a === "left" ? -0.6 : 0.6));
    if (d.count >= s.n) return stepDone(d, "All mixed!", ev);
    return ev;
  }
  if (s.type === "pour") {
    if (a === "space" && !d.holding) { d.holding = true; d.lastBand = -1; return [sndEv("pour_" + Math.min(9, Math.floor(d.level * 10)))]; }
    if (a === "release" && d.holding) {
      d.holding = false;
      if (d.level < D.pourLow) return [sayEv("A little more. Hold Space again.", "chef")];
      if (d.level > D.pourHigh) mistake(d, 8, "Just a bit too full, but that's okay.", ev);
      return stepDone(d, d.level <= D.pourHigh ? "Just right!" : "", ev);
    }
    return ev;
  }
  if (s.type === "cook" && a === "space") {
    if (d.t < d.cookAt) { if (d.t < d.cookAt * 0.7) return mistake(d, 6, "Not yet! Wait for the bell.", ev); return [sayEv("Almost... wait for the bell.", "chef")]; }
    if (d.t <= d.cookAt + d.window) return stepDone(d, "Perfectly cooked!", ev);
    mistake(d, 15, "A little too long, but still tasty.", ev); return stepDone(d, "", ev);
  }
  if (s.type === "chop" && a === "space") {
    const off = Math.min(Math.abs(d.t - (d.nextBeat - d.beat)), Math.abs(d.nextBeat - d.t));
    ev.push(sndEv("chop", d.count % 2 ? -0.3 : 0.3));
    if (off > D.chopSlack * (d.opts.difficulty === "Easy" ? 2 : 1)) { d.quality = Math.max(0, d.quality - 3); }
    d.count++;
    if (d.count >= s.n) return stepDone(d, "Nicely chopped!", ev);
    return ev;
  }
  return ev;
}
function cafeStatus(d) {
  const c = cust(d), base = "Day " + d.save.day + ". Customer " + Math.max(1, d.idx + 1) + " of " + d.queue.length + ". " + d.coins + " coins today.";
  if (!c || d.phase === "intro") return base;
  const r = dish(d), s = step(d);
  let t = base + " " + PEOPLE[c.who].name + " wants " + c.items.map(id => aOr(recipe(id).name)).join(" and ") + ".";
  if (r && s && d.phase === "step") t += " Making " + r.name + ", step " + (d.stepIx + 1) + " of " + r.steps.length + ": " + s.text;
  if (isFinite(c.patience)) t += " Patience: " + Math.max(0, Math.round(100 * c.patience / c.patienceMax)) + " percent.";
  return t;
}
// On-screen buttons. Their order and number stay the same; only the words change.
function cafeButtons(d) {
  const s = d.phase === "step" ? step(d) : null;
  const opt = i => s && s.type === "pick" && d.options[i] ? (i + 1) + ": " + d.options[i] : "Choice " + (i + 1);
  let main = "Space";
  if (d.phase === "serve") main = "Serve";
  else if (s) main = { tap: "Tap (Space)", pour: d.holding ? "Pouring... let go" : "Hold to pour (Space)", cook: "Take it off (Space)", chop: "Chop (Space)", mix: "Space", pick: "Space" }[s.type];
  else if (d.phase === "intro" || d.phase === "order") main = "Go on (Space)";
  return [{ action: "space", label: main, hold: !!(s && s.type === "pour") }, { action: "left", label: "Stir left" }, { action: "right", label: "Stir right" },
    { action: "1", label: opt(0) }, { action: "2", label: opt(1) }, { action: "3", label: opt(2) }];
}
// Recipe book text, for learning the steps away from the stove.
function recipeText(r) { return cap(r.name) + ": " + r.price + " coins. " + r.steps.map((s, i) => (i + 1) + ". " + s.text.replace(/ (Press|Hold) .*$/, "")).join(" "); }

var HELP_TEXT = `HOW TO PLAY SONA CAFE

You run a cozy little cafe. Customers come in and order. Make each dish step by
step, serve it, and earn coins and tips. Spend coins in the shop on new recipes
and upgrades. Every screen talks. Use headphones if you can: sounds come from
the left or right.

THE STEPS
Pick: choose the right ingredient with 1, 2 or 3.
Tap: press Space, like cracking an egg or grinding beans.
Stir: press Left, then Right, back and forth.
Pour: hold Space. The tone rises as the cup fills. A bell rings when it is
full enough. Let go then, before it spills.
Cook: listen to the sizzle and press Space when the bell rings.
Chop: press Space with the beat of the ticks.
Serve: press Space when the dish is ready.

KEYS
Space: the main action.  Left and Right: stir.  1, 2, 3: pick.
R: repeat.  S: status.  Escape: pause and go back.
F1: help.  F2: voice on or off.  F3: sound effects.  F4: music.
Every action also has a button.

SETTINGS
Difficulty: Easy (great for young kids), Normal or Chef. Timers: turn them off
and customers wait as long as you need. Voice, sounds, music, pictures, large
text and high contrast.

SIGN IN AND SAVING
Make a player to save your cafe: coins, day, recipes, upgrades and settings.
It saves after every customer.

Sona Cafe is free software under the GNU Affero General Public License,
version 3 or later. Copyright (C) 2026 Carol and Josh (jhdrummer3).
All characters, recipes, pictures and music are original.`;
