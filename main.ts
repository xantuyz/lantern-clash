// LANTERN CLASH — entry hand-in (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, so the judge reads exactly the game that is handed in.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
}

interface FoundFile { rel: string; bytes: number }

/** Every plain file under `dir`, relative paths, depth-first. */
function walkFiles(dir: string): FoundFile[] {
  const found: FoundFile[] = [];
  const queue: string[] = [''];
  while (queue.length > 0) {
    const rel = queue.pop()!;
    const abs = rel === '' ? dir : join(dir, rel);
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const child = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) queue.push(child);
      else if (entry.isFile()) found.push({ rel: child, bytes: lstatSync(join(dir, child)).size });
      else found.push({ rel: child, bytes: -1 });
    }
  }
  return found;
}

/**
 * Every cap problem buildDossier would refuse, in plain words, so a failed
 * local run says what to fix instead of only the first refusal.
 */
function scanProblems(): string[] {
  const problems: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');
  const gameDir = join(outputDir, 'game');
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing from the output');
    return problems;
  }
  const gameFiles = walkFiles(gameDir);
  const badKind = gameFiles.filter((f) => f.bytes < 0);
  for (const f of badKind) problems.push(`game/${f.rel} is not a plain file`);
  const totalBytes = gameFiles.reduce((sum, f) => sum + Math.max(0, f.bytes), 0);
  if (gameFiles.length > caps.game_max_files) {
    problems.push(`game/ holds ${fmt(gameFiles.length)} entries (max ${fmt(caps.game_max_files)})`);
  }
  if (totalBytes > caps.game_max_bytes) {
    problems.push(`game/ is ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
  }
  for (const f of gameFiles) {
    if (Buffer.byteLength(f.rel) > caps.game_path_max_bytes) {
      problems.push(`game/${f.rel} has a path over ${fmt(caps.game_path_max_bytes)} bytes`);
    }
  }
  const index = gameFiles.find((f) => f.rel === 'index.html');
  if (!index) problems.push('game/index.html is missing');
  else if (index.bytes > 1024 * 1024) problems.push(`game/index.html is ${fmt(index.bytes)} bytes (max 1 MiB)`);

  const shotsDir = join(outputDir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing from the output');
    return problems;
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) problems.push('screenshots/ holds no image (3 or 4 are needed)');
  if (shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (max 4)`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > 262144) problems.push(`screenshots/${name} is ${fmt(size)} bytes (max 256 KiB)`);
    const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
    if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

try {
  copyEntry();
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log(`dossier written: ${join(outputDir, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
    for (const line of scanProblems()) console.error(`  ${line}`);
    console.error(`  (buildDossier stopped at: ${err.message})`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
