# MCU timeline

A cinematic MCU watch-order guide: every film, series and side quest on one glowing timeline.

**Live site:** https://nah1121.github.io/mcu-timeline/

- **Timeline:** an energy line that lights up each title in watch or release order.
- **Posters:** a streaming-style view with side quests branching off the main line.
- **Browse:** search by title, actor or director, with filters and progress per phase.
- **Watched list:** saved in your browser, with an up-next title and a backup file.

It is a static site with no build step. To run it, serve this folder, for example with `python -m http.server`, and open the address it prints.

## Files

- `index.html`: the whole site, including the title list near the top of the script.
- `posters.js`: artwork, cast, dates and runtimes for each title, so visitors need no API key.
- `scripts/update-posters.mjs`: refreshes `posters.js` from TMDB.
- `.github/workflows/update.yml`: runs that every day and publishes any changes.

The updater reads the key from a repository secret named `TMDB_KEY` (Settings > Secrets and variables > Actions). Never commit a key to a file.

To add a title, add a line to `DATA` and its id to `WATCH` in `index.html`. Its artwork and cast arrive with the next update.

## Credit

This product uses the TMDB API but is not endorsed or certified by TMDB. Posters and images belong to their owners. This is an unofficial fan project, not affiliated with Marvel or Disney.
