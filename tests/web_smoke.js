// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests the phone, Windows and web app on a hidden display: electron tests/web_smoke.js
// (TOON_URL or CAFE_URL: test the page from a web address). Speech is a list; sound is muted.
const { app, BrowserWindow } = require("electron");
const fs = require("fs"), os = require("os"), path = require("path");
app.commandLine.appendSwitch("mute-audio");
app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), "cafe-")));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 420, height: 860, show: false });
  const errors = [];
  win.webContents.on("console-message", (e, level, message) => { const m = e.message || message, l = e.level !== undefined ? e.level : level; if (l === "error" || l === 3 || l === "warning" || l === 2) errors.push(m); });
  let out;
  try {
    if (process.env.CAFE_URL) await win.loadURL(process.env.CAFE_URL); else await win.loadFile(path.join(__dirname, "..", "www", "index.html"));
    out = await win.webContents.executeJavaScript(`(async () => {
      const tick = ms => new Promise(r => setTimeout(r, ms));
      const btns = () => [...document.querySelectorAll("#main button")];
      const go = t => { const b = btns().find(b => b.textContent === t) || btns().find(b => b.textContent.startsWith(t)); if (!b) throw new Error("no button " + t + " on " + document.title); b.click(); };
      const ok = (c, m) => { if (!c) throw new Error(m); };
      const said = []; window.speechSynthesis.speak = u => said.push(u.text); window.speechSynthesis.cancel = () => {};
      const key = (k, type) => document.dispatchEvent(new KeyboardEvent(type || "keydown", { key: k, bubbles: true }));
      const press = k => { key(k); key(k, "keyup"); };
      const saved = () => JSON.parse(localStorage.getItem("sonacafe"));
      go("New player"); const ins = document.querySelectorAll("#main input"); ins[0].value = "Sam"; ins[1].value = ins[2].value = "pw1"; go("Make my player"); await tick(300);
      ok(document.title.startsWith("Sam's Sona Cafe"), "signed in: " + document.title);
      go("Sign out"); go("Sam"); document.querySelector("#main input").value = "nope"; go("Sign in"); await tick(200); ok(document.title.startsWith("Password"), "wrong password refused");
      document.querySelector("#main input").value = "pw1"; go("Sign in"); await tick(200);
      go("Settings"); const ds = document.querySelector("#s_difficulty"); ds.value = "Easy"; ds.dispatchEvent(new Event("change")); go("Back");
      ok(saved().users.Sam.settings.difficulty === "Easy", "difficulty saved");
      go("Open the cafe");
      ok(document.title.startsWith("Day 1") && day, "day started");
      let guard = 0, usedButtonPour = false;
      while (!day.over && guard++ < 3000) {
        await tick(40);
        const d = day; if (!d) break;
        if (d.phase === "serve") { key(" "); key(" ", "keyup"); continue; }
        if (d.phase !== "step" || d.wait > 0) continue;
        const s = step(d), D = dif(d);
        if (s.type === "pick") press(String(d.options.indexOf(s.what) + 1));
        else if (s.type === "tap") { key(" "); key(" ", "keyup"); }
        else if (s.type === "mix") press(d.dir === "left" ? "ArrowRight" : "ArrowLeft");
        else if (s.type === "pour") {
          if (!usedButtonPour) {   // pour once with the on-screen button: press, hold, let go
            const b = document.querySelector(".acts button.main"); b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
            while (day && day.phase === "step" && day.level < (D.pourLow + D.pourHigh) / 2) await tick(20);
            b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "touch" })); b.click(); usedButtonPour = true;
          } else if (!d.holding && d.level < D.pourLow) key(" ");
          else if (d.holding && d.level >= (D.pourLow + D.pourHigh) / 2) key(" ", "keyup");
        }
        else if (s.type === "cook" && d.t > d.cookAt + 0.1) { key(" "); key(" ", "keyup"); }
        else if (s.type === "chop" && d.beats > 0 && d.t - (d.nextBeat - d.beat) < 0.1 && d.lastChop !== d.beats) { d.lastChop = d.beats; key(" "); key(" ", "keyup"); }
      }
      ok(day && day.over, "day finished: " + (day && day.phase));
      ok(day.stars >= 2 && day.lost === 0, "good day: " + day.summary);
      ok(usedButtonPour, "poured with the button");
      const coins = day.coins;
      await tick(4300); ok(document.title.startsWith("Closing time"), "closing page: " + document.title);
      const sv = saved().users.Sam.save; ok(sv.day === 2 && sv.coins === coins, "cafe saved: day " + sv.day + ", coins " + sv.coins);
      go("Shop before the next day"); ok(document.title === "Shop - Sona Cafe", "shop");
      const tea = btns().find(b => b.textContent.startsWith("Recipe: tea")); tea.click();
      ok(saved().users.Sam.save.unlocked.indexOf("tea") >= 0 || coins < 15, "bought tea");
      go("Back"); go("Recipe book"); go("pancakes"); ok(said.some(t => /Pancakes: 7 coins/.test(t)), "recipe read"); go("Back");
      go("My cafe"); ok(document.body.textContent.includes("customers served"), "stats"); go("Back");
      go("Sign in and save progress"); ok(document.body.textContent.includes("signed in as Sam"), "account"); go("Save now"); go("Back");
      go("Settings"); const tm = document.querySelector("#s_timers"); tm.checked = false; tm.dispatchEvent(new Event("change")); go("Back");
      go("Open the cafe"); ok(day && day.opts.timers === false, "day 2 with timers off"); await tick(200);
      press("Escape"); ok(document.title.includes("Sona Cafe") && !day, "escape closes the cafe");
      go("Help"); ok(document.body.textContent.includes("THE STEPS"), "help"); go("Back");
      return "OK: a whole day cooked with keys and buttons, " + coins + " coins, " + said.length + " messages spoken";
    })()`);
  } catch (e) { out = "FAIL " + e.message; }
  console.log(out);
  if (errors.length) console.log("Console problems:\n" + errors.join("\n"));
  app.exit(out.startsWith("OK") && !errors.length ? 0 : 1);
});
