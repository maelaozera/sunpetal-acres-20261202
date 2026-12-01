// Sunpetal Acres — the hand-in program (Node 22, standard library only). The
// game is this directory's game/ folder: plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network
// request). This program copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library. Put 3 or 4 PNG or JPEG screenshots of
// the game in screenshots/ (the first by name is the cover) and run it.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in
// all, or a path under game/ over 1000 bytes; game/ counts beside /output's
// own 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of `dir`, one line each, where
 * buildDossier itself stops at the first: a cap overrun or a file breaking a
 * rule. It reads only directory listings, file sizes and each screenshot's
 * first 8 bytes, never a file's whole contents.
 */
function dossierRefusals(dir: string): string[] {
  const found: string[] = [];
  const format = (value: number): string => value.toLocaleString('en-US');

  const gameDir = join(dir, 'game');
  let gameEntries = 0;
  let gameBytes = 0;
  const walk = (path: string, rel: string): void => {
    let entries;
    try {
      entries = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel} cannot be read`);
      return;
    }
    for (const entry of entries) {
      const entryRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
      gameEntries += 1;
      if (Buffer.byteLength(entryRel) > caps.game_path_max_bytes) {
        found.push(`dossier cap: game/${entryRel} is a path of ${format(Buffer.byteLength(entryRel))} bytes (max ${format(caps.game_path_max_bytes)})`);
      }
      const full = join(path, entry.name);
      let stat;
      try {
        stat = lstatSync(full);
      } catch {
        found.push(`dossier: game/${entryRel} cannot be read`);
        continue;
      }
      if (stat.isDirectory()) walk(full, entryRel);
      else if (stat.isFile()) gameBytes += stat.size;
      else found.push(`dossier: game/${entryRel} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    walk(gameDir, '');
    if (gameEntries > caps.game_max_files) {
      found.push(`dossier cap: game/ has ${format(gameEntries)} files and directories (max ${format(caps.game_max_files)})`);
    }
    if (gameBytes > caps.game_max_bytes) {
      found.push(`dossier cap: game/'s files come to ${format(gameBytes)} bytes (max ${format(caps.game_max_bytes)})`);
    }
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) {
      found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    } else if (lstatSync(indexPath).size > 1048576) {
      found.push(`dossier cap: game/index.html is ${format(lstatSync(indexPath).size)} bytes (max 1,048,576)`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shots.length === 0) {
      found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    if (shots.length > (caps.screenshots?.max ?? 4)) {
      found.push(`dossier cap: screenshots/ has ${format(shots.length)} files (max ${format(caps.screenshots?.max ?? 4)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const path = join(shotsDir, name);
      const size = lstatSync(path).size;
      if (size > (caps.screenshots?.max_bytes ?? 262144)) {
        found.push(`dossier cap: screenshots/${name} is ${format(size)} bytes (max ${format(caps.screenshots?.max_bytes ?? 262144)})`);
      }
      const head = readFileSync(path).subarray(0, 8);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return found;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal found, then buildDossier's own words. */
function refusalReport(dir: string, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
