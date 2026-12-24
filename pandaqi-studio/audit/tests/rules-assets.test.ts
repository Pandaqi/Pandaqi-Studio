import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

// Specs for the icon sheets pq-rulebook fills its rules tables with. `sheetURL` is a CSS background
// URL: a file name relative to the rulebook page, or `base + sheetURL` when a base is given. A typo
// there is invisible in the source and only shows up as a console 404 and blank icons on the live page.

const studioDir = resolve(import.meta.dir, "../..");
const assetsDir = join(studioDir, "assets", "games");
const contentDir = join(studioDir, "content");
const staticDir = join(studioDir, "static");

const walk = (dir:string, name:string) : string[] =>
{
    const out:string[] = [];
    for(const entry of readdirSync(dir, { withFileTypes: true }))
    {
        const path = join(dir, entry.name);
        if(entry.isDirectory()) { out.push(...walk(path, name)); }
        else if(entry.name === name) { out.push(path); }
    }
    return out;
};

const rel = (file:string) => relative(studioDir, file).split("\\").join("/");

const ruleEntryFiles = () =>
    walk(assetsDir, "main.ts").filter(file => /[\\/]rules[\\/]main\.ts$/.test(file));

// Reads the `config: { ... }` block that holds a sheetURL. Returns the literal `base`, null when the
// block has no base, or undefined when the base is an expression (resolved from the game's config at
// runtime, so this static check leaves it alone).
const baseOfConfigBlock = (text:string, sheetIndex:number) : string | null | undefined =>
{
    const configAt = text.lastIndexOf("config:", sheetIndex);
    if(configAt < 0) { return null; }
    const open = text.indexOf("{", configAt);
    if(open < 0 || open > sheetIndex) { return null; }
    let depth = 0;
    for(let i = open; i < text.length; i++)
    {
        if(text[i] === "{") { depth++; }
        else if(text[i] === "}") { depth--; if(depth === 0) {
            const block = text.slice(open, i + 1);
            const baseLine = block.match(/\bbase\s*:\s*([^,\n]+)/);
            if(!baseLine) { return null; }
            const literal = baseLine[1].trim().match(/^"([^"]+)"$/);
            return literal ? literal[1] : undefined;
        } }
    }
    return null;
};

const sheetConfigs = () =>
{
    const out:{ file:string, sheet:string, base:string|null, url:string, exists:boolean }[] = [];
    for(const file of ruleEntryFiles())
    {
        const text = readFileSync(file, "utf8");
        const gamePath = relative(join(studioDir, "assets"), file).split("\\").slice(0, -2).join("/");
        for(const match of text.matchAll(/sheetURL\s*:\s*"([^"]+)"/g))
        {
            const sheet = match[1];
            const base = baseOfConfigBlock(text, match.index ?? 0);
            if(base === undefined) { continue; }
            const url = base ? base + sheet : `/${gamePath}/rules/${sheet}`;
            const candidates = base
                ? [join(contentDir, url), join(staticDir, url)]
                : [join(contentDir, gamePath, "rules", sheet)];
            out.push({ file, sheet, base, url, exists: candidates.some(candidate => existsSync(candidate)) });
        }
    }
    return out;
};

describe("rules table icon sheets", () =>
{
    test("every literal sheetURL / base combination points at an existing asset", () =>
    {
        const configs = sheetConfigs();
        expect(configs.length).toBeGreaterThanOrEqual(14);
        const missing = configs.filter(config => !config.exists)
            .map(config => `${rel(config.file)}: ${config.url}`);
        expect(missing).toEqual([]);
    });
});
