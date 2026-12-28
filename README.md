# Scores

A phone-friendly scores app for NFL, NHL, NBA, WNBA, college football and men's and women's college basketball, using ESPN's free data feeds. It runs on GitHub Pages:

- NFL: `/NFL-scores/`
- NHL: `/NFL-scores/nhl/`
- NBA: `/NFL-scores/nba/`
- WNBA: `/NFL-scores/wnba/`
- College football: `/NFL-scores/ncaaf/`
- Men's college basketball: `/NFL-scores/ncaam/`
- Women's college basketball: `/NFL-scores/ncaaw/`

## What it does

- **Scores:** Split view (games beside a game panel), Cards and Stat matrix views. NFL and college football go week by week with the arrows. NHL, NBA, WNBA and college basketball go day by day, and a calendar button next to the arrows jumps straight to any date. Live games refresh every 20 seconds (every 5 minutes when nothing is live), and pause while the app is in the background.
- **College games:** college football and basketball show AP rankings next to team names and open on a Top 25 filter, with a button for every game.
- **Game panel:** quarter, half or period scores, team stats, player stats with Show all, scoring summary and game info. NHL also has a full skater and goalie box score. On a phone the panel covers the list: swipe right, or use the browser's back gesture or the Back button, to return to the games.
- **Highlights:** ESPN's highlight clips for the game, with thumbnails. Tap one to play it in the panel.
- **Play-by-play:** every play of the game, by quarter, half or period (or all at once), with a Scoring plays only switch. Football plays are grouped by drive.
- **Player pages:** tap a player's name or photo to see their bio, season stats and last 10 games.
- **Standings and playoffs:**
  - NFL, NHL and NBA: standings, playoff picture and a bracket with tappable games.
  - WNBA: league-wide playoff picture (the top 8 make it), bracket and conference tables.
  - College football: playoff bracket, rankings and conference standings.
  - College basketball: AP and Coaches polls, and the NCAA tournament bracket by region and Final Four. Until a new tournament is set (Selection Sunday), the bracket shows last year's final results.
- **Favorite teams:** pick as many teams as you like with the star. Their games are pinned to the top of each day or week and they're highlighted everywhere. Saved on the device. A single favorite saved by an older version carries over.
- **Phone app:** add any page to the Home Screen for its own icon and full screen. One sport button in the top row switches between the sports.

## Files

- `index.html`: the NFL page. Each other sport has its own folder with an `index.html`: `nhl/`, `nba/`, `wnba/`, `ncaaf/`, `ncaam/` and `ncaaw/`.
- `sports.css`: the sport switch, shared by every page.
- `player.js` and `player.css`: the player pages, shared by every page.
- `playbyplay.js` and `playbyplay.css`: the highlights and play-by-play sections of the game panel, shared by every page.
- `swipeback.js`: swipe right (or the browser back gesture) to close the game panel on a phone, shared by every page.
- `manifest.webmanifest`, `favicon.png` and `icon-*.png` in each folder: Home Screen name and icons.

Each page is one self-contained HTML file with its own styles and script, with no build step. Add `?demo` to any page's address to see it with sample data.

The basketball pages share most of their code. `wnba/`, `ncaam/` and `ncaaw/` started as copies of `nba/`, and `ncaam/` and `ncaaw/` differ only in the ESPN league and the names they save settings under. When you fix something in one, check whether the others need the same change.

## Data

Everything comes from ESPN's public site API (`site.api.espn.com`) in the browser: scoreboards, game summaries (box scores, plays, drives and highlight clips), standings, rankings and teams. The NCAA tournament is one request, `scoreboard?dates=<year>&groups=100`.

## Editing

1. In GitHub Desktop, press **Fetch origin** then **Pull** before you change anything.
2. Edit, commit, then **Push origin**. GitHub Pages updates in about a minute.
3. After changing `player.js`, `player.css`, `playbyplay.js` or `playbyplay.css`, raise the `?v=` number where each page loads them (`swipeback.js` too), so phones fetch the new copy.
4. Phones keep pages for about 10 minutes. If a change doesn't show, close the tab or Home Screen app and reopen it.

## iPhone notes

- Anything tappable needs its own click handler or a real button, because iPhone Safari ignores taps on plain text otherwise.
- Avoid blur effects on small or scrolling panels, and rebuild a panel each time it's shown, because iPhone Safari can draw it blank.
- Wide tables scroll inside their own box with the first column pinned, so the page never gets wider than the screen.
- The date picker is a real `<input type="date">` laid invisibly over the calendar button, so a tap opens the phone's own picker.
