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

- **Scores:** Split view (games beside a game panel), Cards and Stat matrix views. NFL and college football go week by week, NHL and NBA day by day. Live games refresh every 20 seconds (every 5 minutes when nothing is live), and pause while the app is in the background.
- **Game panel:** quarter or period scores, team stats, player stats with Show all, scoring summary and game info. NHL also has a full skater and goalie box score.
- **Player pages:** tap a player's name or photo to see their bio, season stats and last 10 games.
- **Standings and playoffs:** division standings, playoff picture and a bracket with tappable games (NFL, NHL, NBA). College football has the playoff bracket, rankings and conference standings.
- **Favorite team:** pick a team with the star. It's pinned to the top and highlighted everywhere.
- **Phone app:** add any page to the Home Screen for its own icon and full screen. One sport button in the top row switches between the sports.

## Files

- `index.html`: the NFL page. Each other sport has its own folder with an `index.html`.
- `sports.css`: the sport switch, shared by every page.
- `player.js` and `player.css`: the player pages, shared by every page.
- `manifest.webmanifest` and `icon-*.png` in each folder: Home Screen name and icons.

Each page is one self-contained HTML file with its own styles and script, with no build step. Add `?demo` to any page's address to see it with sample data.

## Editing

1. In GitHub Desktop, press **Fetch origin** then **Pull** before you change anything.
2. Edit, commit, then **Push origin**. GitHub Pages updates in about a minute.
3. After changing `player.js` or `player.css`, raise the `?v=` number where each page loads them, so phones fetch the new copy.

## iPhone notes

- Anything tappable needs its own click handler or a real button, because iPhone Safari ignores taps on plain text otherwise.
- Avoid blur effects on small or scrolling panels, and rebuild a panel each time it's shown, because iPhone Safari can draw it blank.
- Wide tables scroll inside their own box with the first column pinned, so the page never gets wider than the screen.
