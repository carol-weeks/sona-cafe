# Sona Cafe

A cozy cooking game for blind and sighted players. You run a little cafe:
customers come in and order, you make each dish step by step, serve it, and
earn coins and tips. Spend them on new recipes and upgrades for your cafe.

Every screen talks: Chef Pepper gives every instruction, and each customer has
a voice of their own. Sounds tell you what is happening: a rising tone while you
pour, a sizzle while you cook, and a bell when it is ready. Every action works
with the keyboard and with on-screen buttons. You can turn the voice off in
Settings.

## How to cook

- Pick: choose the right ingredient with 1, 2 or 3.
- Tap: press Space to crack an egg, grind beans or cut.
- Stir: press Left, then Right, back and forth.
- Pour: hold Space; the tone rises as the cup fills, a bell rings when it is
  full enough, then let go before it spills. On a phone, press and hold the big
  button; with a screen reader, double tap to start and again to stop.
- Cook: listen to the sizzle and press Space when the bell rings.
- Chop: press Space with the beat.
- Serve: press Space.

R repeats, S tells the status, Escape closes the cafe. F1 help, F2 voice, F3
sound effects, F4 music.

## The cafe

13 recipes: coffee, hot cocoa, pancakes, tea, lemonade, grilled cheese, a
strawberry banana smoothie, waffles, tomato soup, garden salad, cupcakes,
chocolate chip cookies and cheese pizza. 6 upgrades: Shiny Stove, Big Tip Jar,
Comfy Chairs, Fancy Cups, Cafe Radio and Glowing Sign. Ten regular customers,
from Grandma Rosie to Little Theo. A recipe book reads every recipe's steps.

Settings: difficulty (Easy is great for young kids, Normal, Chef), timers on or
off (off: customers wait as long as you need), voice, character voices, voice
speed, sound effects, music, pictures, large text and high contrast.

## Sign in and saving

Make a player with your name and an optional password, or play as a guest. The
home screen has "Sign in and save progress": save now, change your password,
switch players, or keep a guest's cafe by making a player. Your cafe saves after
every customer: day, coins, recipes, upgrades and settings.

## Install on any Linux

    curl -fsSL https://raw.githubusercontent.com/sona-groop/sona-cafe/main/scripts/build-linux.sh | bash

Or, in a copy of this repo: `bash scripts/build-linux.sh`. With Nix (Sona,
NixOS) it builds with Nix and adds Sona Cafe to your Nix profile. Elsewhere it
needs GJS with GTK 3 and GStreamer, tells you the install command if they are
missing, and puts the game in your home folder with a menu entry. No root
needed, and your saved cafe is kept.

## Play it

- Linux (GTK 3 with GJS): `nix-build`, then `result/bin/sona-cafe`.
- Android: `cd mobile/android && nix-shell sdk.nix --run ./build.sh`.
- Windows: `nix-shell -p curl unzip zip nsis librsvg imagemagick python3 --run windows/build.sh`.
- Any web browser, iPhone and iPad too: https://sona-groop.github.io/sona-cafe/
  (also https://carol-weeks.github.io/sona-cafe/). On an iPhone choose Share,
  then Add to Home Screen.

The game rules, sounds and pictures are shared by every version in `www/`.
Every sound and tune is made by the game as 24-bit, 48,000 Hz stereo sound.

## Tests

- `node tests/test_cafe.js`: a perfect cook plays 8 days at every difficulty,
  with timers on and off, and a random cook never gets stuck.
- `electron tests/web_smoke.js`: cooks a whole day in the web app with keys and
  buttons, then shops and checks saving.
- `SONA_CAFE_SELFTEST=1 SONA_CAFE_SILENT=1 result/bin/sona-cafe` opens every
  page of the Linux app on a hidden screen.

## About

All characters, recipes, pictures and music are original. Sona Cafe is a
cooking game of the same kind as other phone cooking games, but it copies no
other game's name, characters, art or levels.

## License

Sona Cafe is free software under the GNU Affero General Public License, version
3 or later. See LICENSE.
Copyright (C) 2026 Carol and Josh (jhdrummer3).
