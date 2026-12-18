// SPDX-License-Identifier: AGPL-3.0-or-later
// Sona Cafe: pictures, drawn with a small "pen" that the Linux app (Cairo) and the
// web app (canvas) both provide: rect, circle, ring, line, poly, text.
// Copyright (C) 2026 Carol and Josh (jhdrummer3). All drawings are original.
// Pictures are only for sighted players: everything in them is also spoken.
"use strict";
var INK = [0.2, 0.13, 0.1], WHITE = [1, 1, 1], BLACK = [0.05, 0.05, 0.05], CREAM = [1, 0.96, 0.88], WOOD = [0.62, 0.4, 0.24], DARKWOOD = [0.42, 0.26, 0.15];
function person(p, who, x, y, s, mood) {
  const P = PEOPLE[who] || PEOPLE.chef;
  p.rect(x - 34 * s, y + 30 * s, 68 * s, 50 * s, P.shirt);
  p.circle(x, y + 30 * s, 34 * s, P.shirt);
  p.circle(x, y - 10 * s, 32 * s, P.skin);
  if (who === "chef") { p.rect(x - 26 * s, y - 52 * s, 52 * s, 16 * s, WHITE); for (const dx of [-18, 0, 18]) p.circle(x + dx * s, y - 58 * s, 13 * s, WHITE); }
  else { p.circle(x, y - 26 * s, 30 * s, P.hair); p.rect(x - 32 * s, y - 28 * s, 64 * s, 10 * s, P.hair); if (who === "rosie") p.circle(x, y - 50 * s, 12 * s, P.hair); if (who === "hazel" || who === "june" || who === "priya") { p.rect(x - 36 * s, y - 24 * s, 10 * s, 40 * s, P.hair); p.rect(x + 26 * s, y - 24 * s, 10 * s, 40 * s, P.hair); } }
  p.circle(x, y - 6 * s, 26 * s, P.skin);
  for (const d of [-1, 1]) { p.circle(x + d * 10 * s, y - 10 * s, 4 * s, INK); p.circle(x + d * 9 * s, y - 11 * s, 1.3 * s, WHITE); }
  p.circle(x - 17 * s, y + 2 * s, 5 * s, [1, 0.6, 0.6]); p.circle(x + 17 * s, y + 2 * s, 5 * s, [1, 0.6, 0.6]);
  if (mood === "sad") for (let i = -3; i <= 3; i++) p.circle(x + i * 3 * s, y + 14 * s - (1 - (i * i) / 9) * 4 * s, 1.6 * s, INK);
  else for (let i = -3; i <= 3; i++) p.circle(x + i * 3 * s, y + 8 * s + (1 - (i * i) / 9) * 5 * s, 1.6 * s, INK);
  if (who === "rosie") { p.ring(x - 10 * s, y - 10 * s, 7 * s, INK, 1.5 * s); p.ring(x + 10 * s, y - 10 * s, 7 * s, INK, 1.5 * s); }
  if (who === "gus" || who === "omar") p.rect(x - 12 * s, y + 4 * s, 24 * s, 4 * s, P.hair);
}
// Each dish or drink, centered at x, y, about 2*r across.
function food(p, id, x, y, r) {
  const mug = (c, top) => { p.rect(x - r * 0.55, y - r * 0.5, r * 1.1, r * 1.1, c); p.ring(x + r * 0.7, y + r * 0.05, r * 0.25, c, r * 0.12); p.rect(x - r * 0.5, y - r * 0.5, r, r * 0.18, top); };
  const glass = (c, fill) => { p.poly([[x - r * 0.5, y - r * 0.7], [x + r * 0.5, y - r * 0.7], [x + r * 0.38, y + r * 0.7], [x - r * 0.38, y + r * 0.7]], [0.85, 0.93, 1]); p.poly([[x - r * 0.46, y - r * 0.7 + r * 1.4 * (1 - fill)], [x + r * 0.46, y - r * 0.7 + r * 1.4 * (1 - fill)], [x + r * 0.38, y + r * 0.68], [x - r * 0.38, y + r * 0.68]], c); };
  const plate = () => { p.circle(x, y + r * 0.45, r * 0.95, [0.9, 0.9, 0.95]); p.circle(x, y + r * 0.45, r * 0.75, WHITE); };
  if (id === "coffee") { mug([0.95, 0.95, 0.95], [0.4, 0.22, 0.1]); }
  else if (id === "cocoa") { mug([0.85, 0.3, 0.3], [0.5, 0.3, 0.2]); for (const d of [-0.25, 0.05, 0.3]) p.rect(x + d * r - r * 0.09, y - r * 0.62, r * 0.18, r * 0.16, WHITE); }
  else if (id === "tea") { mug([0.5, 0.75, 0.6], [0.75, 0.45, 0.15]); p.line(x, y - r * 0.5, x + r * 0.2, y - r * 0.9, INK, 1.5); p.rect(x + r * 0.15, y - r * 0.95, r * 0.18, r * 0.15, [1, 0.85, 0.3]); }
  else if (id === "lemonade") { glass([1, 0.95, 0.4], 0.8); p.circle(x + r * 0.45, y - r * 0.65, r * 0.25, [1, 0.9, 0.2]); }
  else if (id === "smoothie") { glass([0.98, 0.5, 0.6], 0.85); p.line(x + r * 0.1, y - r * 1, x + r * 0.25, y + r * 0.2, [0.3, 0.7, 0.9], r * 0.08); }
  else if (id === "pancakes") { plate(); for (let i = 0; i < 3; i++) p.rect(x - r * 0.6, y + r * 0.1 - i * r * 0.22, r * 1.2, r * 0.2, [0.9, 0.7, 0.4]); p.poly([[x - r * 0.4, y - r * 0.4], [x + r * 0.4, y - r * 0.4], [x + r * 0.2, y + r * 0.1], [x - r * 0.3, y]], [0.75, 0.45, 0.1]); }
  else if (id === "waffles") { plate(); p.rect(x - r * 0.6, y - r * 0.3, r * 1.2, r * 0.7, [0.92, 0.72, 0.38]); for (let i = 1; i < 4; i++) { p.line(x - r * 0.6 + i * r * 0.3, y - r * 0.3, x - r * 0.6 + i * r * 0.3, y + r * 0.4, [0.75, 0.5, 0.2], 2); p.line(x - r * 0.6, y - r * 0.3 + i * r * 0.18, x + r * 0.6, y - r * 0.3 + i * r * 0.18, [0.75, 0.5, 0.2], 2); } p.circle(x, y - r * 0.35, r * 0.25, WHITE); }
  else if (id === "grilledcheese") { plate(); p.poly([[x - r * 0.7, y + r * 0.3], [x - r * 0.05, y - r * 0.5], [x - r * 0.05, y + r * 0.3]], [0.88, 0.62, 0.25]); p.poly([[x + r * 0.05, y + r * 0.3], [x + r * 0.05, y - r * 0.5], [x + r * 0.7, y + r * 0.3]], [0.88, 0.62, 0.25]); p.rect(x - r * 0.6, y + r * 0.22, r * 1.2, r * 0.1, [1, 0.8, 0.2]); }
  else if (id === "soup") { p.circle(x, y + r * 0.1, r * 0.85, [0.95, 0.95, 0.95]); p.circle(x, y + r * 0.05, r * 0.7, [0.85, 0.25, 0.15]); p.circle(x - r * 0.2, y - r * 0.05, r * 0.08, [0.95, 0.85, 0.6]); }
  else if (id === "salad") { p.circle(x, y + r * 0.1, r * 0.85, [0.8, 0.9, 1]); for (let i = 0; i < 7; i++) p.circle(x + Math.cos(i * 0.9) * r * 0.4, y + Math.sin(i * 0.9) * r * 0.35, r * 0.25, [0.35, 0.75, 0.3]); p.circle(x + r * 0.2, y, r * 0.12, [0.9, 0.2, 0.2]); p.circle(x - r * 0.3, y + r * 0.2, r * 0.1, [0.6, 0.85, 0.5]); }
  else if (id === "cupcake") { p.poly([[x - r * 0.5, y], [x + r * 0.5, y], [x + r * 0.35, y + r * 0.7], [x - r * 0.35, y + r * 0.7]], [0.4, 0.6, 0.95]); p.circle(x, y - r * 0.15, r * 0.55, [1, 0.7, 0.85]); p.circle(x, y - r * 0.6, r * 0.13, [0.9, 0.1, 0.2]); }
  else if (id === "cookies") { for (const [dx, dy] of [[-0.35, 0.1], [0.35, 0.1], [0, -0.3]]) { p.circle(x + dx * r, y + dy * r, r * 0.42, [0.85, 0.62, 0.32]); for (let k = 0; k < 4; k++) p.circle(x + dx * r + Math.cos(k * 1.7) * r * 0.2, y + dy * r + Math.sin(k * 1.7) * r * 0.2, r * 0.06, [0.3, 0.15, 0.05]); } }
  else if (id === "pizza") { p.circle(x, y, r * 0.9, [0.88, 0.62, 0.3]); p.circle(x, y, r * 0.75, [0.85, 0.25, 0.15]); p.circle(x, y, r * 0.68, [1, 0.85, 0.4]); for (let k = 0; k < 4; k++) p.line(x, y, x + Math.cos(k * Math.PI / 2) * r * 0.9, y + Math.sin(k * Math.PI / 2) * r * 0.9, [0.8, 0.55, 0.25], 2); }
  else p.circle(x, y, r * 0.7, [0.9, 0.8, 0.6]);
}
function bar(p, x, y, w, h, frac, col, ink) { p.rect(x, y, w, h, [0.85, 0.82, 0.78]); p.rect(x, y, w * Math.max(0, Math.min(1, frac)), h, col); }
// The whole cafe.
function cafeDraw(d, p, w, h, contrast) {
  const ink = contrast ? WHITE : INK;
  p.rect(0, 0, w, h, contrast ? BLACK : [0.98, 0.9, 0.8]);
  if (!contrast) { for (let i = 0; i < w; i += 40) p.rect(i, 0, 20, h * 0.62, [0.96, 0.86, 0.74]); p.rect(w * 0.06, h * 0.08, w * 0.22, h * 0.26, [0.7, 0.88, 1]); p.line(w * 0.17, h * 0.08, w * 0.17, h * 0.34, WHITE, 3); p.text("Sona Cafe", w * 0.62, h * 0.12, Math.min(28, w / 22), [0.6, 0.3, 0.2], "center"); }
  const c = d.idx >= 0 && d.idx < d.queue.length ? d.queue[d.idx] : null;
  const s = Math.min(w / 700, h / 380);
  if (c && d.phase !== "intro") person(p, c.who, w * 0.2, h * 0.5, s * 1.1, d.phase === "left" ? "sad" : "");
  person(p, "chef", w * 0.82, h * 0.52, s * 0.9);
  p.rect(0, h * 0.62, w, h * 0.38, contrast ? [0.2, 0.2, 0.2] : WOOD); p.rect(0, h * 0.62, w, h * 0.04, contrast ? [0.4, 0.4, 0.4] : DARKWOOD);
  p.text(d.coins + " coins today", 12, h - 12, Math.max(12, 16 * s), contrast ? [1, 1, 0.3] : CREAM, "left");
  if (c && isFinite(c.patience) && d.phase !== "intro") { p.text("Patience", w * 0.06, h * 0.045, Math.max(11, 13 * s), ink, "left"); bar(p, w * 0.06 + Math.max(11, 13 * s) * 5.2, h * 0.02, w * 0.18, 10, c.patience / c.patienceMax, c.patience / c.patienceMax < 0.3 ? [0.9, 0.2, 0.2] : [0.3, 0.75, 0.3], ink); }
  if (!c) return;
  const r = c.item < c.items.length ? recipe(c.items[c.item]) : recipe(c.items[c.items.length - 1]);
  const cx = w * 0.5, cy = h * 0.5, R = Math.min(w, h) * 0.17;
  const st = d.phase === "step" ? step(d) : null;
  if (d.phase === "serve" || d.phase === "paid") c.items.forEach((id, i) => food(p, id, cx + (i - (c.items.length - 1) / 2) * R * 2.3, cy, R));
  else if (st && st.type === "pour") {
    p.poly([[cx - R * 0.6, cy - R], [cx + R * 0.6, cy - R], [cx + R * 0.5, cy + R * 0.9], [cx - R * 0.5, cy + R * 0.9]], [0.85, 0.93, 1]);
    const lv = Math.min(1, d.level), top = cy + R * 0.9 - R * 1.85 * lv;
    p.rect(cx - R * 0.5, top, R, cy + R * 0.9 - top, d.level > dif(d).pourHigh ? [0.9, 0.45, 0.3] : [0.65, 0.45, 0.3]);
    const goal = cy + R * 0.9 - R * 1.85 * dif(d).pourLow; p.line(cx - R * 0.75, goal, cx + R * 0.75, goal, [0.2, 0.6, 0.2], 3);
    if (d.holding) p.rect(cx - R * 0.08, cy - R * 1.6, R * 0.16, Math.max(0, top - cy + R * 1.6), [0.65, 0.45, 0.3]);
  } else if (st && st.type === "cook") {
    p.rect(cx - R * 1.1, cy + R * 0.5, R * 2.2, R * 0.35, [0.25, 0.25, 0.28]); p.circle(cx, cy + R * 0.3, R * 0.9, [0.3, 0.3, 0.33]); food(p, r.id, cx, cy, R * 0.7);
    const frac = d.t / d.cookAt; p.ring(cx, cy - R * 1.25, R * 0.3, ink, 3);
    p.line(cx, cy - R * 1.25, cx + Math.sin(Math.min(1, frac) * 2 * Math.PI) * R * 0.28, cy - R * 1.25 - Math.cos(Math.min(1, frac) * 2 * Math.PI) * R * 0.28, d.rang ? [0.9, 0.2, 0.2] : ink, 3);
  } else if (st && st.type === "pick") {
    d.options.forEach((o, i) => { const x = cx + (i - (d.options.length - 1) / 2) * R * 1.6; p.rect(x - R * 0.7, cy - R * 0.6, R * 1.4, R * 1.2, contrast ? [0.15, 0.15, 0.15] : CREAM); p.text((i + 1) + "", x, cy - R * 0.15, R * 0.4, ink, "center"); p.text(o, x, cy + R * 0.35, Math.min(R * 0.24, R * 2.4 / Math.max(4, o.length)), ink, "center"); });
  } else if (st && st.type === "mix") {
    p.circle(cx, cy + R * 0.2, R * 0.95, [0.8, 0.85, 0.95]); p.circle(cx, cy + R * 0.15, R * 0.75, [0.98, 0.9, 0.7]);
    const a = d.count * 1.3; p.line(cx, cy + R * 0.15, cx + Math.cos(a) * R * 0.6, cy + R * 0.15 + Math.sin(a) * R * 0.4, [0.6, 0.6, 0.65], 4);
    bar(p, cx - R, cy + R * 1.3, R * 2, 10, d.count / st.n, [0.3, 0.75, 0.3], ink);
  } else if (st && (st.type === "chop" || st.type === "tap")) {
    p.rect(cx - R * 1.1, cy - R * 0.2, R * 2.2, R * 1.1, [0.85, 0.65, 0.4]); food(p, r.id, cx - R * 0.3, cy + R * 0.3, R * 0.45);
    p.poly([[cx + R * 0.4, cy - R * 0.9 + (d.flashKnife ? R * 0.5 : 0)], [cx + R * 1.1, cy - R * 0.9], [cx + R * 1.1, cy - R * 0.6], [cx + R * 0.4, cy - R * 0.6]], [0.8, 0.82, 0.85]);
    bar(p, cx - R, cy + R * 1.2, R * 2, 10, d.count / st.n, [0.3, 0.75, 0.3], ink);
  } else food(p, r.id, cx, cy, R);
  if (st) p.text(cap(r.name) + ": step " + (d.stepIx + 1) + " of " + r.steps.length, cx, h * 0.93, Math.max(12, 17 * s), contrast ? WHITE : CREAM, "center");
  if (d.over) { p.rect(w * 0.2, h * 0.3, w * 0.6, h * 0.35, contrast ? BLACK : CREAM); p.text("★".repeat(d.stars || 0) || "Closed", w / 2, h * 0.5, 40, [0.95, 0.65, 0.1], "center"); }
}
// A small picture of one dish, for the recipe book and shop.
function dishPic(p, id, w, h, contrast) { p.rect(0, 0, w, h, contrast ? BLACK : CREAM); food(p, id, w / 2, h / 2, Math.min(w, h) * 0.38); }
