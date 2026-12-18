// SPDX-License-Identifier: AGPL-3.0-or-later
// Sona Cafe for Linux: GTK 3, run with GJS. Copyright (C) 2026 Carol and Josh (jhdrummer3).
// A cozy cooking game for blind and sighted players. The rules, sounds and
// pictures are shared with the phone, Windows and web app (in ../www).
imports.gi.versions.Gtk = "3.0";
imports.gi.versions.Gdk = "3.0";
imports.gi.versions.Atk = "1.0";
const { Gtk, Gdk, GLib, Gio, Atk } = imports.gi;
const Cairo = imports.cairo;
const System = imports.system;
let Gst = null;
try { imports.gi.versions.Gst = "1.0"; Gst = imports.gi.Gst; Gst.init(null); } catch (e) { Gst = null; }

const APP_ID = "org.sona.Cafe";
const NAME = "Sona Cafe";
const HERE = GLib.path_get_dirname(System.programPath || System.programInvocationName);
const WWW = GLib.getenv("SONA_CAFE_WWW") || GLib.build_filenamev([HERE, "..", "www"]);
const SILENT = !!GLib.getenv("SONA_CAFE_SILENT");   // tests: no speech, no sound
function readText(path) { const [, bytes] = GLib.file_get_contents(path); return new TextDecoder().decode(bytes); }
const NS = (0, eval)(["cafe.js", "sounds.js", "draw.js"].map(f => readText(GLib.build_filenamev([WWW, f]))).join("\n;\n") +
  "\n;({ VERSION, PEOPLE, RECIPES, UPGRADES, DIFFICULTY, HELP_TEXT, newSave, fixSave, newDay, cafeStart, cafeTick, cafeKey, cafeButtons, cafeStatus, cafeDraw, dishPic, recipeText, buy, recipe, customersToday, makeRng, SK })");

// ---- Settings and players ---------------------------------------------------------------
const CONFIG_DIR = GLib.build_filenamev([GLib.get_user_config_dir(), "sona-cafe"]);
const PROFILES = GLib.build_filenamev([CONFIG_DIR, "profiles.json"]);
const DEFAULTS = { speech: true, speakMenus: null, voices: true, rate: 165, sounds: true, effectsVolume: 90, music: true, musicVolume: 30,
  difficulty: "Normal", timers: true, pictures: true, large: false, contrast: false };
function loadStore() { try { const st = JSON.parse(readText(PROFILES)); st.users = st.users || {}; return st; } catch (e) { return { last: null, users: {} }; } }
function saveStore(st) { try { GLib.mkdir_with_parents(CONFIG_DIR, 0o700); GLib.file_set_contents(PROFILES, JSON.stringify(st, null, 1)); GLib.chmod(PROFILES, 0o600); } catch (e) { /* not saved */ } }
function hashPin(pin, salt) { return GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, salt + ":" + pin, -1); }
function screenReaderRunning() { try { const [, out] = GLib.spawn_command_line_sync("pgrep -f -i -c /linda-|orca"); return parseInt(new TextDecoder().decode(out), 10) > 0; } catch (e) { return false; } }
function fillSettings(s) {
  s = s || {};
  for (const k in DEFAULTS) if (!(k in s)) s[k] = DEFAULTS[k];
  for (const k of Object.keys(s)) if (!(k in DEFAULTS)) delete s[k];
  // Instructions are always spoken (unless the voice is off). Reading each button
  // as you move is on, unless a screen reader already does that.
  if (s.speakMenus === null) s.speakMenus = !screenReaderRunning();
  if (!NS.DIFFICULTY[s.difficulty]) s.difficulty = "Normal";
  return s;
}

// ---- Speech and sound ---------------------------------------------------------------------
class Speaker {
  constructor() { this.pipe = null; this.proc = null; if (SILENT) return; try { this.proc = Gio.Subprocess.new(["python3", GLib.build_filenamev([HERE, "speak_helper.py"])], Gio.SubprocessFlags.STDIN_PIPE); this.pipe = this.proc.get_stdin_pipe(); } catch (e) { this.proc = null; } }
  send(line) { if (!this.pipe) return; try { this.pipe.write_all(new TextEncoder().encode(line + "\n"), null); } catch (e) { this.pipe = null; } }
  say(text, urgent, rate, pitch) { this.send("SAY " + Math.round(rate || 165) + " " + (urgent ? 1 : 0) + " " + Math.round(pitch || 0) + " " + String(text).replace(/\s+/g, " ")); }
  stop() { this.send("STOP"); }
  close() { this.stop(); if (this.proc) this.proc.force_exit(); }
}
class Audio {
  constructor(settings) {
    this.settings = settings; this.playing = new Set(); this.musicBin = null; this.song = null; this.wait = 0;
    this.dir = GLib.build_filenamev([GLib.get_user_cache_dir(), "sona-cafe", "sounds-" + NS.VERSION]);
    this.ok = Gst !== null && Gst.ElementFactory.find("playbin") !== null;
    this.pan = this.ok && Gst.ElementFactory.find("audiopanorama") !== null;
    if (this.ok) { if (SILENT) this.ok = false; try { this.maker = Gio.Subprocess.new(["gjs", GLib.build_filenamev([HERE, "makesounds.js"]), this.dir, WWW], Gio.SubprocessFlags.NONE); } catch (e) { this.maker = null; } }
  }
  path(name) { return GLib.build_filenamev([this.dir, name + ".wav"]); }
  has(name) { return GLib.file_test(this.path(name), GLib.FileTest.EXISTS); }
  bin(name, pan, vol) {
    const pb = Gst.ElementFactory.make("playbin", null); if (!pb) return null;
    pb.set_property("uri", GLib.filename_to_uri(this.path(name), null)); pb.set_property("volume", Math.max(0, Math.min(1.5, vol)));
    if (this.pan && pan) { const p = Gst.ElementFactory.make("audiopanorama", null); p.set_property("panorama", Math.max(-1, Math.min(1, pan))); pb.set_property("audio-filter", p); }
    return pb;
  }
  play(name, pan, vol) {
    if (!this.ok || !this.settings.sounds || this.playing.size > 20 || !this.has(name)) return;
    const pb = this.bin(name, pan || 0, (vol === undefined ? 1 : vol) * this.settings.effectsVolume / 100); if (!pb) return;
    const bus = pb.get_bus(); bus.add_signal_watch();
    bus.connect("message", (_b, msg) => { if (msg.type === Gst.MessageType.EOS || msg.type === Gst.MessageType.ERROR) { pb.set_state(Gst.State.NULL); bus.remove_signal_watch(); this.playing.delete(pb); } });
    this.playing.add(pb); pb.set_state(Gst.State.PLAYING);
  }
  music(name) {
    if (!this.ok) return;
    if (this.song === name && this.musicBin) return;
    this.stopMusic(); this.song = name;
    if (!name || !this.settings.music) return;
    if (!this.has("music_" + name)) { if (!this.wait) this.wait = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 700, () => { this.wait = 0; const s = this.song; this.song = null; if (s) this.music(s); return false; }); return; }
    const pb = this.bin("music_" + name, 0, this.settings.musicVolume / 100); if (!pb) return;
    const bus = pb.get_bus(); bus.add_signal_watch();
    bus.connect("message", (_b, msg) => { if (msg.type === Gst.MessageType.EOS) pb.seek_simple(Gst.Format.TIME, Gst.SeekFlags.FLUSH, 0); });
    this.musicBin = pb; this.musicBus = bus; pb.set_state(Gst.State.PLAYING);
  }
  musicVolume() { if (this.musicBin) this.musicBin.set_property("volume", this.settings.musicVolume / 100); }
  stopMusic() { if (this.musicBin) { this.musicBin.set_state(Gst.State.NULL); this.musicBus.remove_signal_watch(); this.musicBin = null; } }
  refreshMusic() { const s = this.song; this.stopMusic(); this.song = null; if (s) this.music(s); }
  stopAll() { for (const pb of this.playing) pb.set_state(Gst.State.NULL); this.playing.clear(); this.stopMusic(); if (this.maker) this.maker.force_exit(); }
}
function cairoPen(cr) {
  const set = c => cr.setSourceRGB(c[0], c[1], c[2]);
  return {
    rect(x, y, w, h, c) { set(c); cr.rectangle(x, y, w, h); cr.fill(); },
    circle(x, y, r, c) { set(c); cr.newSubPath(); cr.arc(x, y, Math.max(0.5, r), 0, 2 * Math.PI); cr.fill(); },
    ring(x, y, r, c, w) { set(c); cr.setLineWidth(w || 2); cr.newSubPath(); cr.arc(x, y, Math.max(0.5, r), 0, 2 * Math.PI); cr.stroke(); },
    line(x1, y1, x2, y2, c, w) { set(c); cr.setLineWidth(w || 2); cr.setLineCap(Cairo.LineCap.ROUND); cr.moveTo(x1, y1); cr.lineTo(x2, y2); cr.stroke(); },
    poly(pts, c) { set(c); cr.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) cr.lineTo(p[0], p[1]); cr.closePath(); cr.fill(); },
    text(s, x, y, size, c, align) { set(c); cr.selectFontFace("Sans", Cairo.FontSlant.NORMAL, Cairo.FontWeight.BOLD); cr.setFontSize(Math.max(8, size)); const ext = cr.textExtents(s); cr.moveTo(align === "center" ? x - ext.width / 2 : x, y); cr.showText(s); }
  };
}

// ---- The window --------------------------------------------------------------------------------
class Win {
  constructor(app) {
    this.store = loadStore(); this.user = null; this.signedIn = false;
    this.settings = fillSettings({});
    this.speaker = new Speaker(); this.audio = new Audio(this.settings);
    this.rng = NS.makeRng ? NS.makeRng(Date.now() & 0xffffffff) : null;
    this.win = new Gtk.ApplicationWindow({ application: app, title: NAME, default_width: 1000, default_height: 760 });
    this.css = new Gtk.CssProvider();
    Gtk.StyleContext.add_provider_for_screen(Gdk.Screen.get_default(), this.css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);
    const outer = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    this.stack = new Gtk.Stack({ vexpand: true });
    this.status = new Gtk.Label({ label: "", wrap: true, xalign: 0, margin: 8, selectable: true });
    this.status.get_style_context().add_class("status");
    outer.pack_start(this.stack, true, true, 0); outer.pack_start(this.status, false, false, 0);
    this.win.add(outer);
    this.held = new Set();
    this.win.connect("key-press-event", (_w, ev) => this.onKey(ev));
    this.win.connect("key-release-event", (_w, ev) => this.onKeyUp(ev));
    this.win.connect("set-focus", (_w, widget) => this.onFocus(widget));
    this.win.connect("delete-event", () => { this.quit(); return false; });
    this.applyStyle();
    this.signInPage(true);
    this.win.show_all();
  }
  say(text, urgent, who) {
    if (!text) return;
    this.lastText = text; this.lastWho = who; this.status.set_text(text);
    if (!this.settings.speech) return;
    const p = who && this.settings.voices ? NS.PEOPLE[who] : null;
    this.speaker.say(text, urgent, this.settings.rate * (p ? p.rate : 1), p ? p.pitch : 0);
  }
  name(widget, name, desc) {
    const acc = widget.get_accessible();
    if (acc) { if (name) Atk.Object.prototype.set_name.call(acc, name); if (desc) Atk.Object.prototype.set_description.call(acc, desc); }
    if (desc) widget.set_tooltip_text(desc);
    return widget;
  }
  button(label, fn, desc, spoken) {
    const b = Gtk.Button.new_with_mnemonic(label);
    b.connect("clicked", () => { this.audio.play("click", 0, 0.5); fn(); });
    this.name(b, spoken || label.replace(/_/g, ""), desc);
    return b;
  }
  label(text, cls) { const l = new Gtk.Label({ label: text, wrap: true, xalign: 0 }); if (cls) l.get_style_context().add_class(cls); return l; }
  page(id, title, widgets, focus) {
    if (id !== "play") this.stopDay();
    const old = this.stack.get_child_by_name(id); if (old) this.stack.remove(old);
    const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 8, margin: 18 });
    box.pack_start(this.label(title, "title"), false, false, 0);
    for (const w of widgets) box.pack_start(w, false, false, 0);
    const scroll = new Gtk.ScrolledWindow({ hscrollbar_policy: Gtk.PolicyType.NEVER }); scroll.add(box);
    this.stack.add_named(scroll, id); scroll.show_all(); this.stack.set_visible_child_name(id);
    this.pageId = id; this.win.set_title(title + " - " + NAME);
    if (focus) { this.quiet = true; focus.grab_focus(); this.quiet = false; }
  }
  onFocus(widget) {
    if (!widget || this.quiet || !this.settings.speech || !this.settings.speakMenus) return;
    const acc = widget.get_accessible(); let text = acc ? Atk.Object.prototype.get_name.call(acc) || "" : "";
    if (widget instanceof Gtk.CheckButton) text += widget.get_active() ? ", on" : ", off";
    if (widget instanceof Gtk.Scale) text += ", " + Math.round(widget.get_value());
    const desc = acc ? Atk.Object.prototype.get_description.call(acc) : ""; if (desc) text += ". " + desc;
    if (text) { this.audio.play("click", 0, 0.3); this.speaker.say(text, true, this.settings.rate); }
  }
  applyStyle() {
    const size = this.settings.large ? 24 : 17;
    const colors = this.settings.contrast
      ? "window, scrolledwindow, viewport, box, label { background: #000; color: #fff; } button { background: #000; color: #ff0; border: 3px solid #ff0; } button:focus { background: #ff0; color: #000; } button label { background: transparent; color: inherit; }"
      : "window, viewport { background: #fff4e6; } button { background: #fffaf2; border: 2px solid #a0522d; border-radius: 14px; } button:focus { background: #ffd8a8; outline: 4px solid #1c71d8; } .status { background: #f3e3d0; }";
    this.css.load_from_data(`* { font-size: ${size}px; } .title { font-size: ${size + 10}px; font-weight: bold; } button { padding: 10px; } .big { font-size: ${size + 4}px; font-weight: bold; } ${colors}`);
  }
  persist() { if (this.user) saveStore(this.store); }
  profile() { return this.user ? this.store.users[this.user] : null; }
  cafe() { const p = this.profile(); if (!p) { this.guestSave = NS.fixSave(this.guestSave); return this.guestSave; } p.save = NS.fixSave(p.save); return p.save; }
  entry(labelText, secret) {
    const box = new Gtk.Box({ spacing: 8 }), e = new Gtk.Entry({ visibility: !secret }), l = Gtk.Label.new_with_mnemonic(labelText);
    l.set_mnemonic_widget(e); this.name(e, labelText.replace(/_/g, "").replace(/:$/, ""));
    box.pack_start(l, false, false, 0); box.pack_start(e, true, true, 0); return [box, e];
  }
  // ---- sign in
  signInPage(first) {
    this.signedIn = false; this.audio.music("title");
    const names = Object.keys(this.store.users).sort((a, b) => (b === this.store.last) - (a === this.store.last) || a.localeCompare(b));
    const people = names.map(n => this.button(n.replace(/_/g, "__"), () => this.signIn(n), (this.store.users[n].salt ? "Has a password. " : "") + "Day " + NS.fixSave(this.store.users[n].save).day, "Play as " + n));
    const fresh = this.button("_New player", () => this.newProfilePage(), "Make a player to save your cafe");
    this.page("signin", "Who is cooking today?", [this.label(names.length ? "Choose your name. Your cafe, coins, recipes and settings are saved for you." : "Make a new player to save your cafe, or play as a guest."),
      ...people, fresh, this.button("Play as a _guest", () => this.useProfile(null), "Nothing is saved"), this.button("_Help", () => this.helpPage(() => this.signInPage())), this.button("_Quit", () => this.quit())], people[0] || fresh);
    this.audio.play("door");
    this.say((first ? "Welcome to " + NAME + "! " : "") + "Who is cooking today? Choose your name, make a new player, or play as a guest. Use Tab or the arrow keys to move, and Enter to choose. Press F1 for help.", false, "chef");
  }
  signIn(name) {
    const u = this.store.users[name]; if (!u.salt) { this.useProfile(name); return; }
    const [box, e] = this.entry("_Password:", true);
    const ok = this.button("_Sign in", () => { if (hashPin(e.get_text(), u.salt) === u.hash) this.useProfile(name); else { this.audio.play("wrong"); this.say("That password is not right. Try again.", true); e.set_text(""); e.grab_focus(); } });
    e.connect("activate", () => ok.clicked());
    this.page("password", "Password for " + name, [box, ok, this.button("_Back", () => this.signInPage())], e);
    this.say("Type the password for " + name + ", then press Enter.", true, "chef");
  }
  newProfilePage(keepGuest) {
    const [nb, name] = this.entry("_Name:", false), [pb, pin] = this.entry("_Password (you can leave it empty):", true), [pb2, pin2] = this.entry("_Type the password again:", true);
    const make = this.button("_Make my player", () => {
      const n = name.get_text().trim(); let err = "";
      if (!n) err = "Type your name first."; else if (n.length > 30) err = "Use a shorter name, 30 letters or fewer.";
      else if (Object.keys(this.store.users).some(k => k.toLowerCase() === n.toLowerCase())) err = "There is already a player called " + n + ".";
      else if (pin.get_text() !== pin2.get_text()) err = "The two passwords are not the same.";
      if (err) { this.audio.play("wrong"); this.say(err, true); return; }
      const salt = pin.get_text() ? GLib.uuid_string_random() : "";
      this.store.users[n] = { salt: salt, hash: salt ? hashPin(pin.get_text(), salt) : "", settings: fillSettings({}), save: keepGuest && !this.user && this.guestSave ? this.guestSave : NS.newSave() };
      this.useProfile(n, true);
    });
    this.page("newprofile", "New player", [nb, pb, pb2, make, this.button("_Back", () => this.signInPage())], name);
    this.say("Let's make your player. Type your name. A password is only needed if you want one. Then press Make my player.", true, "chef");
  }
  useProfile(name, fresh) {
    this.user = name; this.signedIn = true;
    if (name) { const u = this.store.users[name]; u.settings = fillSettings(u.settings); u.save = NS.fixSave(u.save); this.settings = u.settings; this.store.last = name; saveStore(this.store); }
    else { this.settings = fillSettings({}); this.guestSave = NS.newSave(); }
    this.audio.settings = this.settings; this.audio.refreshMusic(); this.applyStyle();
    this.homePage(name ? (fresh ? "Welcome, " + name + "! Your cafe is ready." : "Welcome back, " + name + "!") : "Hi there, guest! Your cafe won't be saved.");
  }
  // ---- home
  homePage(greet) {
    this.audio.music("title");
    const s = this.cafe();
    const open = this.button("_Open the cafe: day " + s.day, () => this.startDay(), NS.customersToday(s) + " customers today");
    this.page("home", (this.user ? this.user + "'s " : "") + "Sona Cafe", [this.label("Day " + s.day + ". " + s.coins + " coins. " + s.unlocked.length + " recipes. " + s.upgrades.length + " upgrades.", "big"), open,
      this.button("_Shop: recipes and upgrades", () => this.shopPage()), this.button("_Recipe book", () => this.bookPage()), this.button("My _cafe", () => this.statsPage()),
      this.button("Sign _in and save progress", () => this.accountPage()), this.button("Se_ttings", () => this.settingsPage()), this.button("_Help", () => this.helpPage(() => this.homePage())),
      this.button(this.user ? "Sign _out" : "Sign in", () => this.signInPage()), this.button("_Quit", () => this.quit())], open);
    this.say((greet ? greet + " " : "") + "This is your cafe. Day " + s.day + ", and you have " + s.coins + " coins. Choose Open the cafe to start the day, or visit the shop and the recipe book.", true, "chef");
  }
  // ---- a day of cooking
  startDay() {
    const s = this.cafe();
    const d = NS.newDay(s, { voice: this.settings.speech, rate: this.settings.rate / 165, difficulty: this.settings.difficulty, timers: this.settings.timers }, NS.makeRng(Date.now() & 0xffffffff));
    const da = new Gtk.DrawingArea({ height_request: 360, hexpand: true, can_focus: true });
    this.name(da, "Cafe kitchen. Space is the main action, Left and Right stir, 1, 2 and 3 pick.");
    da.connect("draw", (_w, cr) => { if (this.day === d && this.settings.pictures) NS.cafeDraw(d, cairoPen(cr), da.get_allocated_width(), da.get_allocated_height(), this.settings.contrast); cr.$dispose(); return false; });
    const box = new Gtk.FlowBox({ selection_mode: Gtk.SelectionMode.NONE, max_children_per_line: 6, min_children_per_line: 3, homogeneous: true });
    // The buttons stay in place; only their words change, so focus never jumps.
    this.dayBtns = NS.cafeButtons(d).map(def => {
      const b = new Gtk.Button({ label: def.label });
      b.connect("clicked", () => { const st = this.day && this.day.phase === "step" ? NS.cafeButtons(this.day)[0] : null; if (def.action === "space" && st && st.hold) this.act(this.day.holding ? "release" : "space"); else this.act(def.action); });
      this.name(b, def.label); box.add(b); return b;
    });
    const row = new Gtk.Box({ spacing: 8 });
    row.pack_start(this.button("_Repeat", () => this.act("repeat"), "Key R"), false, false, 0);
    row.pack_start(this.button("Stat_us", () => this.act("status"), "Key S"), false, false, 0);
    row.pack_start(this.button("Close the cafe and go _back", () => this.leaveDay(), "Key Escape"), false, false, 0);
    this.page("play", "Day " + s.day + " at Sona Cafe", [da, box, row], da);
    this.day = d; this.dayArea = da; this.dayVer = -1; this.dayDone = false;
    this.audio.music(null);
    this.run(NS.cafeStart(d));
    GLib.timeout_add(GLib.PRIORITY_DEFAULT, 400, () => { if (this.day === d) this.audio.music(d.music); return false; });
    this.last = GLib.get_monotonic_time();
    if (!this.timer) this.timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 50, () => this.tick());
  }
  tick() {
    if (!this.day) { this.timer = 0; return false; }
    const now = GLib.get_monotonic_time(), dt = Math.min(0.2, (now - this.last) / 1e6); this.last = now;
    this.run(NS.cafeTick(this.day, dt)); this.after();
    return true;
  }
  act(a) { if (!this.day) return; this.run(NS.cafeKey(this.day, a)); this.after(); }
  run(evs) { for (const e of evs) { if (e.sound) this.audio.play(e.sound, e.pan); if (e.say) this.say(e.say, e.urgent, e.who); } }
  after() {
    const d = this.day; if (!d) return;
    if (d.btnVer !== this.dayVer) { this.dayVer = d.btnVer; NS.cafeButtons(d).forEach((def, i) => { const b = this.dayBtns[i]; if (b) { b.set_label(def.label); this.name(b, def.label); } }); }
    this.dayArea.queue_draw();
    if (d.served !== this.lastServed) { this.lastServed = d.served; this.persist(); }
    if (d.over && !this.dayDone) { this.dayDone = true; this.persist(); GLib.timeout_add(GLib.PRIORITY_DEFAULT, 4000, () => { if (this.day === d) this.dayEndPage(d); return false; }); }
  }
  stopDay() { this.day = null; }
  leaveDay() {
    const d = this.day;
    if (d && !d.over) { this.say("The cafe is closed early. Coins from today were not counted.", true, "chef"); }
    this.homePage();
  }
  dayEndPage(d) {
    this.audio.music("celebrate"); this.audio.play(d.stars >= 2 ? "fanfare" : "coins");
    const next = this.button("_Shop before the next day", () => this.shopPage());
    this.page("dayend", "Closing time", [this.label(d.summary, "big"), next, this.button("_Open the cafe: day " + this.cafe().day, () => this.startDay()), this.button("_Home", () => this.homePage())], next);
    this.say(d.summary + (this.user ? " Your cafe is saved." : ""), true, "chef");
  }
  // ---- shop, recipe book, my cafe
  shopPage(note) {
    this.audio.music("shop");
    const s = this.cafe(), items = [this.label("You have " + s.coins + " coins.", "big")];
    let first = null;
    for (const r of NS.RECIPES) if (s.unlocked.indexOf(r.id) < 0) { const b = this.button("Recipe: " + r.name + ", " + r.cost + " coins", () => this.buy("recipe", r.id), "Sells for " + r.price + " coins. " + r.steps.length + " steps."); items.push(b); first = first || b; }
    for (const u of NS.UPGRADES) if (s.upgrades.indexOf(u.id) < 0) { const b = this.button("Upgrade: " + u.name + ", " + u.cost + " coins", () => this.buy("upgrade", u.id), u.about); items.push(b); first = first || b; }
    if (!first) items.push(this.label("You bought everything! What a cafe!"));
    const back = this.button("_Back", () => this.homePage()); items.push(this.button("_Open the cafe: day " + s.day, () => this.startDay()), back);
    this.page("shop", "Shop", items, first || back);
    this.say((note ? note + " " : "") + "The shop. You have " + s.coins + " coins. Buy new recipes for your menu, or upgrades for your cafe.", true, "chef");
  }
  buy(kind, id) {
    const s = this.cafe(), err = NS.buy(s, kind, id);
    if (err) { this.audio.play("wrong"); this.say(err, true, "chef"); return; }
    this.persist(); this.audio.play("coins");
    const item = kind === "recipe" ? NS.recipe(id) : NS.UPGRADES.find(u => u.id === id);
    this.shopPage("You bought " + item.name + "!");
  }
  bookPage() {
    this.audio.music("morning");
    const s = this.cafe();
    const items = NS.RECIPES.map(r => this.button(r.name + (s.unlocked.indexOf(r.id) >= 0 ? "" : " (in the shop)"), () => { this.status.set_text(NS.recipeText(r)); this.say(NS.recipeText(r), true, "chef"); }, r.steps.length + " steps, sells for " + r.price + " coins"));
    items.push(this.button("_Back", () => this.homePage()));
    this.page("book", "Recipe book", [this.label("Choose a recipe to hear its steps.")].concat(items), items[0]);
    this.say("The recipe book. Choose a recipe to hear its steps.", true, "chef");
  }
  statsPage() {
    const s = this.cafe();
    const lines = ["Day " + s.day + ".", s.coins + " coins to spend, " + s.totalCoins + " earned in all.", s.served + " customers served, " + s.perfect + " perfect orders.", "Best day: " + s.bestDay + " coins.",
      s.lost + " customers left before their food was ready.", "Recipes: " + s.unlocked.map(id => NS.recipe(id).name).join(", ") + ".", s.upgrades.length ? "Upgrades: " + s.upgrades.map(id => NS.UPGRADES.find(u => u.id === id).name).join(", ") + "." : "No upgrades yet."];
    const back = this.button("_Back", () => this.homePage());
    this.page("stats", "My cafe", lines.map(l => this.label(l)).concat([back]), back);
    this.say(lines.join(" "), true, "chef");
  }
  accountPage() {
    const s = this.cafe(), items = [];
    let text;
    if (this.user) {
      text = "You are signed in as " + this.user + ". Your cafe saves by itself after every customer. Day " + s.day + ", " + s.coins + " coins.";
      items.push(this.label(text), this.button("_Save now", () => { saveStore(this.store); this.audio.play("coins"); this.say("Saved! Your cafe is safe.", true, "chef"); }),
        this.button("_Change my password", () => this.passwordPage()), this.button("S_witch player", () => this.signInPage()), this.button("Make a _new player", () => this.newProfilePage()));
    } else {
      text = "You are playing as a guest, so your cafe is not saved yet. Day " + s.day + ", " + s.coins + " coins. Make a player to keep it.";
      items.push(this.label(text), this.button("_Make a player and keep my cafe", () => this.newProfilePage(true)), this.button("Sign _in", () => this.signInPage()));
    }
    items.push(this.button("_Back", () => this.homePage()));
    this.page("account", "Sign in and save progress", items, items[1]);
    this.say("Sign in and save progress. " + text, true, "chef");
  }
  passwordPage() {
    const u = this.store.users[this.user];
    const [ob, old] = this.entry("_Old password:", true), [pb, pin] = this.entry("_New password (empty for none):", true), [pb2, pin2] = this.entry("_Type the new password again:", true);
    const ok = this.button("_Change password", () => {
      if (u.salt && hashPin(old.get_text(), u.salt) !== u.hash) { this.audio.play("wrong"); this.say("The old password is not right.", true); return; }
      if (pin.get_text() !== pin2.get_text()) { this.audio.play("wrong"); this.say("The two new passwords are not the same.", true); return; }
      u.salt = pin.get_text() ? GLib.uuid_string_random() : ""; u.hash = u.salt ? hashPin(pin.get_text(), u.salt) : "";
      saveStore(this.store); this.say(u.salt ? "Your new password is saved." : "Your password is removed.", true, "chef"); this.accountPage();
    });
    this.page("password2", "Change my password", (u.salt ? [ob] : []).concat([pb, pb2, ok, this.button("_Back", () => this.accountPage())]), u.salt ? old : pin);
    this.say("Change your password. " + (u.salt ? "Type your old password first." : "Type a new password, twice."), true, "chef");
  }
  settingsPage() {
    const st = this.settings;
    const check = (label, key, after) => { const c = Gtk.CheckButton.new_with_mnemonic(label); c.set_active(!!st[key]); this.name(c, label.replace(/_/g, "")); c.connect("toggled", () => { st[key] = c.get_active(); this.persist(); if (after) after(); this.audio.play("click"); }); return c; };
    const scale = (label, key, lo, hi, after) => { const box = new Gtk.Box({ spacing: 8 }), sc = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, lo, hi, 5); sc.set_value(st[key]); sc.set_hexpand(true);
      const l = Gtk.Label.new_with_mnemonic(label); l.set_mnemonic_widget(sc); this.name(sc, label.replace(/_/g, "").replace(/:$/, ""));
      sc.connect("value-changed", () => { st[key] = Math.round(sc.get_value()); this.persist(); if (after) after(); }); box.pack_start(l, false, false, 0); box.pack_start(sc, true, true, 0); return box; };
    const dbox = new Gtk.Box({ spacing: 8 }), combo = new Gtk.ComboBoxText(), dl = Gtk.Label.new_with_mnemonic("_Difficulty:");
    const names = Object.keys(NS.DIFFICULTY); names.forEach(n => combo.append_text(n + (n === "Easy" ? ", great for young kids" : n === "Chef" ? ", for experts" : "")));
    combo.set_active(names.indexOf(st.difficulty)); dl.set_mnemonic_widget(combo); this.name(combo, "Difficulty");
    combo.connect("changed", () => { st.difficulty = names[combo.get_active()]; this.persist(); this.say("Difficulty: " + st.difficulty + ".", true); });
    dbox.pack_start(dl, false, false, 0); dbox.pack_start(combo, false, false, 0);
    this.page("settings", "Settings", [dbox,
      check("_Timers (off: customers wait as long as you need)", "timers"),
      check("_Voice (instructions and customers)", "speech"), check("Read _buttons aloud as I move", "speakMenus"), check("_Character voices", "voices"), scale("Voice _speed:", "rate", 90, 300),
      check("Sound _effects", "sounds"), scale("Effects _volume:", "effectsVolume", 0, 100), check("_Music", "music", () => this.audio.refreshMusic()), scale("M_usic volume:", "musicVolume", 0, 100, () => this.audio.musicVolume()),
      check("Show _pictures", "pictures"), check("_Large text", "large", () => this.applyStyle()), check("_High contrast", "contrast", () => this.applyStyle()),
      this.label(this.user ? "Settings are saved for " + this.user + "." : "You are a guest: settings are not saved."), this.button("_Back", () => this.homePage())], combo);
    this.say("Settings. Difficulty, timers, voice, sounds, music, pictures and text size. Press Escape when you are done.", true, "chef");
  }
  helpPage(back) {
    this.helpBack = back;
    const b = this.button("_Back", back), l = this.label(NS.HELP_TEXT); l.set_selectable(true);
    this.page("help", "Help", [l, b], b);
    this.say("Help. Use the arrow keys to read it. Press Escape to go back. " + NS.HELP_TEXT.split("\n\n").slice(1, 3).join(" "), true, "chef");
  }
  // ---- keys
  keyName(ev) { return Gdk.keyval_name(ev.get_keyval()[1]) || ""; }
  onKey(ev) {
    const name = this.keyName(ev), st = this.settings;
    if (name === "F1") { if (this.pageId !== "help") this.helpPage(this.signedIn ? () => this.homePage() : () => this.signInPage()); return true; }
    if (name === "F2") { st.speech = !st.speech; this.persist(); if (!st.speech) this.speaker.stop(); this.speaker.say(st.speech ? "Voice on." : "Voice off.", true, st.rate); return true; }
    if (name === "F3") { st.sounds = !st.sounds; this.persist(); this.say(st.sounds ? "Sound effects on." : "Sound effects off.", true); return true; }
    if (name === "F4") { st.music = !st.music; this.persist(); this.audio.refreshMusic(); this.say(st.music ? "Music on." : "Music off.", true); return true; }
    if (name === "Escape") {
      this.speaker.stop(); const id = this.pageId;
      if (id === "play") this.leaveDay();
      else if (id === "help") this.helpBack();
      else if (id === "password" || id === "newprofile") this.signInPage();
      else if (id === "password2") this.accountPage();
      else if (id !== "signin" && id !== "home") this.homePage();
      return true;
    }
    if (this.win.get_focus() instanceof Gtk.Entry) return false;
    if (this.pageId === "play" && this.day) {
      if (ev.get_state()[1] & (Gdk.ModifierType.CONTROL_MASK | Gdk.ModifierType.MOD1_MASK)) return false;
      const map = { space: "space", Left: "left", Right: "right", 1: "1", 2: "2", 3: "3", 4: "4", KP_1: "1", KP_2: "2", KP_3: "3", r: "repeat", R: "repeat", s: "status", S: "status" };
      const a = map[name];
      if (a) { if (!this.held.has(name)) { this.held.add(name); this.act(a); } return true; }
      if (name === "Return" && !(this.win.get_focus() instanceof Gtk.Button)) { this.act("space"); return true; }
    }
    return false;
  }
  onKeyUp(ev) {
    const name = this.keyName(ev);
    this.held.delete(name);
    if (name === "space" && this.pageId === "play" && this.day) { this.act("release"); return true; }
    return false;
  }
  quit() { this.audio.stopAll(); this.speaker.close(); this.persist(); this.win.destroy(); }
}

// A check for tests: open every page on a hidden screen, cook a little, then quit.
function selfTest(w) {
  w.useProfile(null);
  w.startDay(); for (let i = 0; i < 80; i++) w.tick();
  for (const a of ["space", "release", "left", "right", "1", "repeat", "status"]) w.act(a);
  w.dayEndPage({ summary: "Test day.", stars: 2 });
  w.cafe().coins = 500; w.shopPage(); w.buy("recipe", "tea"); w.buy("upgrade", "stove");
  if (w.cafe().unlocked.indexOf("tea") < 0 || w.cafe().upgrades.indexOf("stove") < 0) throw new Error("shop did not work");
  w.bookPage(); w.statsPage(); w.accountPage(); w.settingsPage(); w.helpPage(() => {}); w.signInPage(); w.newProfilePage();
  print("SELFTEST OK " + NS.RECIPES.length + " recipes");
  w.quit();
}
const app = new Gtk.Application({ application_id: APP_ID, flags: Gio.ApplicationFlags.FLAGS_NONE });
let main = null;
app.connect("activate", () => {
  if (main) { main.win.present(); return; }
  main = new Win(app);
  if (GLib.getenv("SONA_CAFE_SELFTEST")) GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => { selfTest(main); return false; });
});
app.run([System.programInvocationName].concat(ARGV));
