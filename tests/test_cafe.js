// SPDX-License-Identifier: AGPL-3.0-or-later
// Sona Cafe tests: a perfect cook earns stars every day at every difficulty, a
// random cook never gets stuck, the shop works, and sounds are 24-bit 48 kHz stereo.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = path.join(__dirname, "..", "www");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(["cafe.js", "sounds.js", "draw.js"].map(f => fs.readFileSync(path.join(W, f), "utf8")).join("\n;\n") +
  "\n;this.A={RECIPES,UPGRADES,DIFFICULTY,PEOPLE,newSave,fixSave,newDay,cafeStart,cafeTick,cafeKey,cafeButtons,cafeStatus,cafeDraw,dishPic,recipeText,buy,makeRng,dif,step,SK};", ctx);
const A = ctx.A; let fails = 0;
const bad = m => { fails++; if (fails < 30) console.log("FAIL " + m); };
const pen = { rect() {}, circle() {}, ring() {}, line() {}, poly() {}, text(s) { if (/undefined|NaN/.test(String(s))) bad("drawn " + s); } };
const check = evs => { for (const e of evs) if (e.say !== undefined && (!e.say || /undefined|NaN/.test(e.say))) bad("said: " + e.say); };
function play(diff, timers, smart, seed, save) {
  const rng = A.makeRng(seed), d = A.newDay(save, { voice: true, rate: 1, difficulty: diff, timers: timers }, rng);
  check(A.cafeStart(d));
  let t = 0, lastChop = -1;
  while (!d.over && t < 4000) {
    check(A.cafeTick(d, 0.05)); t += 0.05;
    if (Math.floor(t * 20) % 9 === 0) { A.cafeDraw(d, pen, 800, 420, false); A.cafeStatus(d); }
    if (A.cafeButtons(d).length !== 6) bad("buttons");
    let a = null;
    if (smart) {
      if (d.phase === "serve") a = "space";
      if (d.phase === "step" && d.wait <= 0) {
        const s = A.step(d), D = A.dif(d);
        if (s.type === "pick") a = String(d.options.indexOf(s.what) + 1);
        if (s.type === "tap") a = "space";
        if (s.type === "mix") a = d.dir === "left" ? "right" : "left";
        if (s.type === "pour") a = !d.holding ? (d.level < D.pourLow ? "space" : null) : (d.level >= (D.pourLow + D.pourHigh) / 2 ? "release" : null);
        if (s.type === "cook" && d.t >= d.cookAt + 0.1) a = "space";
        if (s.type === "chop" && d.beats !== lastChop && d.t - (d.nextBeat - d.beat) < 0.06 && d.beats > 0) { a = "space"; lastChop = d.beats; }
      }
    } else if (rng() < 0.08) a = ["space", "release", "left", "right", "1", "2", "3", "4", "repeat", "status"][Math.floor(rng() * 10)];
    if (a) check(A.cafeKey(d, a));
  }
  if (!d.over) bad("day stuck " + diff + " timers " + timers + (smart ? " smart" : " random") + " phase " + d.phase);
  return d;
}
let days = 0;
for (const diff of Object.keys(A.DIFFICULTY)) for (const timers of [true, false]) {
  // A perfect cook plays 8 days, buying everything it can.
  const save = A.newSave();
  for (let day = 0; day < 8; day++) {
    const d = play(diff, timers, true, day * 31 + 7, save); days++;
    if (d.lost) bad("perfect cook lost a customer " + diff);
    if (d.stars < 3) bad("perfect cook day stars " + d.stars + " " + diff + " " + d.summary);
    for (const r of A.RECIPES) A.buy(save, "recipe", r.id);
    for (const u of A.UPGRADES) A.buy(save, "upgrade", u.id);
  }
  if (save.day !== 9 || save.coins < 0) bad("save day " + save.day);
  if (diff === "Normal" && timers) console.log("After 8 perfect days: " + save.unlocked.length + " recipes, " + save.upgrades.length + " upgrades, " + save.coins + " coins left, " + save.totalCoins + " earned.");
  for (let k = 0; k < 3; k++) { play(diff, timers, false, 900 + k, A.newSave()); days++; }
}
const s = A.newSave(); if (A.buy(s, "recipe", "pizza") === "") bad("bought without coins"); s.coins = 500; if (A.buy(s, "recipe", "pizza") !== "" || s.coins !== 350) bad("shop");
for (const r of A.RECIPES) { if (!/coins/.test(A.recipeText(r))) bad("recipe text"); A.dishPic(pen, r.id, 100, 100, false); }
let sounds = 0;
for (const n of A.SK.SOUND_NAMES) { const b = A.SK.makeSound(n); let pk = 0; for (const v of b.l) pk = Math.max(pk, Math.abs(v)); if (pk < 0.02) bad("silent " + n); sounds++; }
for (const n of A.SK.MUSIC_NAMES) A.SK.makeMusic(n);
const v = new DataView(A.SK.wavBytes(A.SK.makeSound("sizzle")).buffer);
if (v.getUint16(22, true) !== 2 || v.getUint32(24, true) !== 48000 || v.getUint16(34, true) !== 24) bad("wav format");
console.log(days + " cafe days played, " + A.RECIPES.length + " recipes, " + sounds + " sounds, " + A.SK.MUSIC_NAMES.length + " tunes. " + (fails ? fails + " problems." : "All good."));
process.exit(fails ? 1 : 0);
