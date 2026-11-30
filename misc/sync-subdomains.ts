#!/usr/bin/env bun
/**
 * Builds the three sites that live under `pandaqi-studio/static` from the projects beside this
 * repository, and replaces the copies there:
 *
 *   Pandaqi Tutorials   ../Pandaqi Tutorials/pandaqi-tutorials   hugo --minify
 *   Pandaqi Blog        ../Pandaqi Blog/pandaqi-blog             hugo --minify
 *   Pandaqi Game Buddy  ../Pandaqi Game Buddy                    bun run build:site
 *
 *   bun misc/sync-subdomains.ts             build and copy
 *   bun misc/sync-subdomains.ts --dry-run   build, report what would change, write nothing
 *   bun misc/sync-subdomains.ts --if-stale  do nothing when no source changed since the last sync
 *
 * A project that is not on this machine is skipped and the copy in `static` is left alone, so a
 * clone without the sibling repositories still builds. Set `PQ_SIBLINGS` to keep them elsewhere.
 *
 * The output is committed. `pandaqi-studio/audit/githooks/pre-push` runs this before every push and
 * stops the push when the output changed, so the commit that ships carries the current subdomains.
 */
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";

const cli = new Set(process.argv.slice(2));
const dryRun = cli.has("--dry-run");
const ifStale = cli.has("--if-stale");

const repo = join(import.meta.dir, "..");
const staticDir = join(repo, "pandaqi-studio", "static");
const siblings = process.env.PQ_SIBLINGS ?? join(repo, "..");
const hugoBin = process.env.HUGO ?? "hugo";
const bunBin = process.env.BUN ?? "bun";

interface Target {
  /** Folder name under `pandaqi-studio/static`. */
  name: string;
  label: string;
  project: string;
  /** A successful build must contain this, so a failed or empty build never replaces a good copy. */
  entry: string;
  build: (project: string, out: string, log: string) => Promise<void>;
}

const targets: Target[] = [
  {
    name: "tutorials",
    label: "Pandaqi Tutorials",
    project: join(siblings, "Pandaqi Tutorials", "pandaqi-tutorials"),
    entry: "index.html",
    build: hugoBuild,
  },
  {
    name: "blog",
    label: "Pandaqi Blog",
    project: join(siblings, "Pandaqi Blog", "pandaqi-blog"),
    entry: "index.html",
    build: hugoBuild,
  },
  {
    name: "game-buddy",
    label: "Pandaqi Game Buddy",
    project: join(siblings, "Pandaqi Game Buddy"),
    entry: "index.html",
    build: gameBuddyBuild,
  },
];

async function run(command: string[], cwd: string, log: string): Promise<void> {
  let child: ReturnType<typeof Bun.spawn>;
  try {
    child = Bun.spawn(command, { cwd, stdout: "pipe", stderr: "pipe" });
  } catch {
    throw new Error(`could not start \`${command[0]}\`; is it installed and on PATH?`);
  }
  const [stdout, stderr] = await Promise.all([
    Bun.readableStreamToText(child.stdout),
    Bun.readableStreamToText(child.stderr),
  ]);
  const code = await child.exited;
  writeFileSync(log, `$ ${command.join(" ")}\n\n${stdout}${stderr}`);
  if (code !== 0) throw new Error(`\`${command.join(" ")}\` exited with ${code}`);
}

async function hugoBuild(project: string, out: string, log: string): Promise<void> {
  await run(
    [hugoBin, "--minify", "--cleanDestinationDir", "--logLevel", "warn", "--destination", out],
    project,
    log,
  );
}

async function gameBuddyBuild(project: string, out: string, log: string): Promise<void> {
  if (!existsSync(join(project, "node_modules"))) {
    await run([bunBin, "install", "--frozen-lockfile"], project, log);
  }
  await run([bunBin, "run", "build:site"], project, log);
  mkdirSync(out, { recursive: true });
  cpSync(join(project, "dist"), out, {
    recursive: true,
    // The offline single file is a 6 MB download, not part of the hosted site; it has never
    // been in `static` and adding it would double the size of every sync.
    filter: (source) => basename(source) !== "pq-game-buddy.html",
  });
}

function git(cwd: string, command: string[]): string | null {
  try {
    const result = Bun.spawnSync(["git", "-C", cwd, ...command], { stdout: "pipe", stderr: "ignore" });
    return result.exitCode === 0 ? result.stdout.toString().trim() : null;
  } catch {
    return null;
  }
}

function toolVersion(command: string[]): string {
  try {
    const result = Bun.spawnSync(command, { stdout: "pipe", stderr: "ignore" });
    return result.exitCode === 0 ? result.stdout.toString().trim() : "missing";
  } catch {
    return "missing";
  }
}

function sha(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Hashes the files that differ from HEAD, including untracked files. `git status` alone only lists
 * changed paths, so editing a file twice would otherwise leave the same fingerprint and skip a
 * rebuild. Hashing changed files is much cheaper than diffing binary images.
 */
function changedPaths(project: string): string[] {
  const paths = new Set<string>();
  for (const command of [
    ["diff", "HEAD", "--name-only", "-z"],
    ["ls-files", "--others", "--exclude-standard", "-z"],
  ]) {
    try {
      const result = Bun.spawnSync(["git", "-C", project, ...command], {
        stdout: "pipe",
        stderr: "ignore",
      });
      if (result.exitCode !== 0) continue;
      for (const path of result.stdout.toString().split("\0")) {
        // Hugo leaves this lock behind; it is a build artifact, not source.
        if (path && basename(path) !== ".hugo_build.lock") paths.add(path);
      }
    } catch {
      // A project without git history still gets a stable HEAD-less fingerprint below.
    }
  }
  return [...paths].sort();
}

function projectFingerprint(project: string): string {
  const head = git(project, ["rev-parse", "HEAD"]) ?? "no HEAD";
  const entries = changedPaths(project).map((path) => {
    const file = join(project, path);
    try {
      return statSync(file).isFile() ? `${path}:${sha(readFileSync(file))}` : `${path}:directory`;
    } catch {
      return `${path}:deleted`;
    }
  });
  return sha(`${head}\n${entries.join("\n")}`);
}

/** Everything that changes what a build contains: the tool versions, the script and each project. */
function sourceFingerprint(): string {
  const projects: Record<string, string> = {};
  for (const target of targets) {
    projects[target.name] = existsSync(target.project) ? projectFingerprint(target.project) : "missing";
  }
  return sha(
    JSON.stringify({
      script: sha(readFileSync(import.meta.path, "utf8")),
      hugo: toolVersion([hugoBin, "version"]),
      bun: toolVersion([bunBin, "--version"]),
      projects,
    }),
  );
}

/** The last sync belongs to this clone, not to the repository: it records what this machine built. */
function stampFile(): string {
  const dir = git(repo, ["rev-parse", "--absolute-git-dir"]) ?? join(repo, ".git");
  return join(dir, "pq-subdomains.json");
}

function readStamp(): string | null {
  try {
    const stamp = JSON.parse(readFileSync(stampFile(), "utf8")) as { fingerprint?: string };
    return stamp.fingerprint ?? null;
  } catch {
    return null;
  }
}

function listFiles(dir: string, prefix = ""): Map<string, string> {
  const files = new Map<string, string>();
  for (const entry of readdirSync(join(dir, prefix), { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      for (const [path, file] of listFiles(dir, rel)) files.set(path, file);
    } else {
      files.set(rel, join(dir, rel));
    }
  }
  return files;
}

/**
 * Copies what differs and deletes what disappeared, so a sync writes the few changed pages instead
 * of rewriting 150 MB of images and fonts on every run. With `write` false it only counts.
 */
function syncTree(
  built: string,
  destination: string,
  write: boolean,
): { added: number; changed: number; removed: number; total: number } {
  const before = existsSync(destination) ? listFiles(destination) : new Map<string, string>();
  const after = listFiles(built);
  let added = 0;
  let changed = 0;
  let removed = 0;
  for (const [rel, file] of after) {
    const old = before.get(rel);
    const same =
      old !== undefined && statSync(old).size === statSync(file).size && readFileSync(old).equals(readFileSync(file));
    if (same) continue;
    if (old) changed += 1;
    else added += 1;
    if (!write) continue;
    const target = join(destination, rel);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(file, target);
  }
  for (const [rel, file] of before) {
    if (after.has(rel)) continue;
    removed += 1;
    if (write) rmSync(file, { force: true });
  }
  return { added, changed, removed, total: after.size };
}

const fingerprint = sourceFingerprint();
const present = targets.filter((target) => existsSync(target.project));
const absent = targets.filter((target) => !existsSync(target.project));

for (const target of absent) {
  console.log(`[sync] ${target.label}: not found at ${target.project}; leaving static/${target.name} alone.`);
}

if (present.length === 0) {
  console.log("[sync] no source projects found; nothing to sync.");
  process.exit(0);
}

if (
  ifStale &&
  present.every((target) => existsSync(join(staticDir, target.name, target.entry))) &&
  readStamp() === fingerprint
) {
  console.log("[sync] the available subdomains are up to date with their sources.");
  process.exit(0);
}

const staging = mkdtempSync(join(tmpdir(), "pq-subdomains-"));
let exitCode = 0;

try {
  let failed = false;
  await Promise.all(
    present.map(async (target) => {
      const out = join(staging, target.name);
      const log = join(staging, `${target.name}.log`);
      const started = Date.now();
      try {
        await target.build(target.project, out, log);
        if (!existsSync(join(out, target.entry))) throw new Error(`the build wrote no ${target.entry}`);
        console.log(
          `[sync] ${target.label}: ${listFiles(out).size} files in ${((Date.now() - started) / 1000).toFixed(0)}s`,
        );
      } catch (error) {
        failed = true;
        console.error(`\n[sync] ${target.label} failed: ${(error as Error).message}`);
        if (existsSync(log)) {
          const text = readFileSync(log, "utf8").trim();
          if (text) console.error(text.split("\n").slice(-20).join("\n"));
        }
      }
    }),
  );

  if (failed) {
    console.error("[sync] nothing was written; fix the build and run again.");
    exitCode = 1;
  } else {
    for (const target of present) {
      const built = join(staging, target.name);
      const destination = join(staticDir, target.name);
      const delta = syncTree(built, destination, !dryRun);
      if (dryRun) {
        console.log(
          `[sync] ${target.label}: would change ${delta.added + delta.changed + delta.removed} files ` +
            `(${delta.added} added, ${delta.changed} changed, ${delta.removed} removed)`,
        );
      } else {
        console.log(
          `[sync] ${target.label}: ${delta.added + delta.changed} written, ${delta.removed} removed ` +
            `(${delta.total} files in ${relative(repo, destination)})`,
        );
      }
    }
    if (!dryRun) {
      try {
        writeFileSync(
          stampFile(),
          `${JSON.stringify({ fingerprint, saved: new Date().toISOString() }, null, 2)}\n`,
        );
      } catch {
        console.warn("[sync] could not save the freshness stamp; the next run will rebuild.");
      }
    }
  }
} finally {
  rmSync(staging, { recursive: true, force: true });
}

process.exit(exitCode);
