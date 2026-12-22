// Refreshes posters.js from TMDB. Needs TMDB_KEY (or TMDB_TOKEN) in the environment.
// Titles keep the TMDB id they already have; a title added to index.html is searched for.
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const KEY = (process.env.TMDB_KEY || "").trim(), TOKEN = (process.env.TMDB_TOKEN || "").trim();
if (!KEY && !TOKEN) { console.error("TMDB_KEY is not set. Add it under Settings > Secrets and variables > Actions."); process.exit(1); }

const html = readFileSync("index.html", "utf8");
const list = vm.runInNewContext(html.match(/const DATA = (\[[\s\S]*?\n\]);/)[1]);
const box = { window: {} };
vm.runInNewContext(readFileSync("posters.js", "utf8"), box);
const old = box.window.TMDB_DATA;

async function get(path, params = {}, tries = 4) {
  const u = new URL("https://api.themoviedb.org/3" + path);
  if (!TOKEN) u.searchParams.set("api_key", KEY);
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  for (let i = 1; ; i++) {
    let r;
    try { r = await fetch(u, { headers: TOKEN ? { Authorization: "Bearer " + TOKEN } : {}, signal: AbortSignal.timeout(15000) }); }
    catch { r = { ok: false, status: 0 }; }
    if (r.ok) return r.json();
    if (r.status === 401) { console.error("TMDB refused the key."); process.exit(1); }
    if (i >= tries || r.status === 404) throw new Error(`${path}: ${r.status}`);
    await new Promise(s => setTimeout(s, 1000 * i));
  }
}
const norm = s => (s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const seasonOf = d => +(/Season (\d+)/.exec(d.sub || "") || /^S(\d+)/.exec(d.sub || "") || [])[1] || 0;
async function find(d) {
  const film = ["Film", "One-Shot", "Special"].includes(d.k);
  for (const kind of film ? ["movie", "tv"] : ["tv", "movie"]) {
    const res = (await get(`/search/${kind}`, { query: d.ti })).results || [];
    const same = res.filter(r => norm(r.title || r.name) === norm(d.ti));
    const hit = same.find(r => (r.release_date || r.first_air_date || "").slice(0, 4) === d.d.slice(0, 4)) || same[0];
    if (hit) return `${kind}/${hit.id}${kind === "tv" && seasonOf(d) ? "/" + seasonOf(d) : ""}`;
  }
  return null;
}
async function look(d) {
  const t = (old[d.id] && old[d.id].t) || await find(d);
  if (!t) return null;
  const [kind, id, season] = t.split("/");
  const base = await get(`/${kind}/${id}`, kind === "movie" ? { append_to_response: "release_dates" } : {});
  const s = season ? await get(`/tv/${id}/season/${season}`) : null;
  const cast = (await get(season ? `/tv/${id}/season/${season}/aggregate_credits` : kind === "tv" ? `/tv/${id}/aggregate_credits` : `/movie/${id}/credits`)).cast || [];
  const e = { t, p: (s && s.poster_path) || base.poster_path || "", b: base.backdrop_path || "", c: cast.slice(0, 20).map(x => x.name).filter(Boolean) };
  // the list uses US dates; TMDB's own date is the first one anywhere
  const us = ((base.release_dates || { results: [] }).results.find(r => r.iso_3166_1 === "US") || { release_dates: [] }).release_dates.filter(r => r.type > 1).map(r => r.release_date.slice(0, 10)).sort()[0];
  const date = s ? s.air_date : us || base.release_date || base.first_air_date;
  if (date) e.d = date;
  if (kind === "movie" && base.runtime) e.r = base.runtime;
  return e;
}

const next = {}, failed = [], queue = [...list];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let d; (d = queue.shift());) {
    try { next[d.id] = await look(d); if (!next[d.id]) failed.push(d.id + " (not found)"); }
    catch (e) { failed.push(d.id + " " + e.message); }
    // never lose a picture we already had
    const o = old[d.id];
    if (!next[d.id]) { if (o) next[d.id] = o; else delete next[d.id]; }
    else if (o) for (const k of ["p", "b"]) next[d.id][k] ||= o[k];
  }
}));
if (failed.length) console.log("Kept as they were:", failed.join(", "));
if (failed.length > list.length / 10) { console.error("Too many failures, nothing written."); process.exit(1); }

const changed = list.filter(d => JSON.stringify(old[d.id]) !== JSON.stringify(next[d.id])).map(d => d.id);
writeFileSync("posters.js", `/* Written by scripts/update-posters.mjs. t: TMDB id, p: poster, b: backdrop, c: main cast,
   d: release date, r: runtime. This product uses the TMDB API but is not endorsed or certified by TMDB. */
window.TMDB_DATA = {\n${list.filter(d => next[d.id]).map(d => `${JSON.stringify(d.id)}:${JSON.stringify(next[d.id])}`).join(",\n")}\n};\n`);
console.log(`${list.length} titles checked, ${changed.length} changed${changed.length && changed.length < 40 ? ": " + changed.join(", ") : ""}`);
