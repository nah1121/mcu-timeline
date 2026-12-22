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
- `posters.js`: poster paths and cast for each title, so visitors need no API key.

Never commit a TMDB key. `config.js` is ignored by git for that reason.

## Credit

This product uses the TMDB API but is not endorsed or certified by TMDB. Posters and images belong to their owners. This is an unofficial fan project, not affiliated with Marvel or Disney.
