import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { parse } from "@pandaqi/pq-rules-aid/parser";

// Specs for every decision tree in the live site: each rules page owns one, it parses cleanly,
// its front matter is complete, every link resolves and every {rule: ...} chip names a real heading.
// These are the invariants a tree needs to open and render inside pq-rulebook's rules aid.

const contentDir = resolve(import.meta.dir, "../../content");

const walk = (dir:string, ext:string) : string[] =>
{
    const out:string[] = [];
    for(const entry of readdirSync(dir, { withFileTypes: true }))
    {
        const path = join(dir, entry.name);
        if(entry.isDirectory()) { out.push(...walk(path, ext)); }
        else if(entry.name.endsWith(ext)) { out.push(path); }
    }
    return out;
};

const rel = (file:string) => relative(contentDir, file).split("\\").join("/");

const isRulesPage = (file:string) => /^type:\s*"?rules"?\s*$/m.test(readFileSync(file, "utf8").slice(0, 400));

const rulebookPages = walk(contentDir, ".md")
    .filter(file => (basename(file) === "_index.md" || basename(file) === "_index.nl.md") && isRulesPage(file));

const treeFiles = walk(contentDir, ".ruletree");

const treeForRulebook = (md:string) =>
{
    const dir = dirname(md);
    const nl = md.endsWith(".nl.md");
    const expected = nl ? "turn.nl.ruletree" : (existsSync(join(dir, "round.ruletree")) ? "round.ruletree" : "turn.ruletree");
    return join(dir, expected);
};

const markdownOfTree = (tree:string) =>
    join(dirname(tree), basename(tree).includes(".nl.") ? "_index.nl.md" : "_index.md");

const markdownHeadings = (text:string) =>
{
    const slugs = new Set<string>();
    const counts = new Map<string, number>();
    for(const line of text.replace(/\r\n/g, "\n").split("\n"))
    {
        const match = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
        if(!match) { continue; }
        let slug = githubSlug(match[2]);
        const count = counts.get(slug) ?? 0;
        counts.set(slug, count + 1);
        if(count > 0) { slug += "-" + count; }
        slugs.add(slug);
    }
    return slugs;
};

// Hugo's default (GitHub-style) heading IDs: strip inline markdown and HTML, lowercase, drop
// punctuation, then turn every space into a hyphen. "Rounds & Turns" therefore becomes "rounds--turns".
const githubSlug = (heading:string) =>
{
    let text = heading.trim();
    text = text.replace(/<[^>]+>/g, "");
    text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
    text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
    text = text.replace(/[`*~]/g, "");
    text = text.replace(/(^|[\s(])_+|_+(?=[\s).,!?:;]|$)/g, "$1");
    text = text.toLowerCase();
    text = text.replace(/[^\p{L}\p{N}\s_-]/gu, "");
    return text.replace(/\s/g, "-");
};

const REQUIRED_META = ["title", "slug", "start", "theme", "direction", "players", "time", "complexity", "tags", "source"];

describe("live rulebook decision trees", () =>
{
    test("every rulebook page has its tree file and exactly one ruletree shortcode", () =>
    {
        const problems:string[] = [];
        expect(rulebookPages.length).toBeGreaterThanOrEqual(77);

        for(const md of rulebookPages)
        {
            const tree = treeForRulebook(md);
            const text = readFileSync(md, "utf8");
            const shortcodes = text.match(/\{\{<\s*ruletree\b[^>]*>\}\}/g) ?? [];
            if(!existsSync(tree)) { problems.push(`${rel(md)}: missing ${basename(tree)}`); continue; }
            if(shortcodes.length !== 1) { problems.push(`${rel(md)}: ${shortcodes.length} ruletree shortcodes`); continue; }
            if(!shortcodes[0].includes(`src="${basename(tree)}"`)) { problems.push(`${rel(md)}: shortcode does not point at ${basename(tree)}`); }
        }
        expect(problems).toEqual([]);
    });

    test("every tree file belongs to a rulebook page", () =>
    {
        expect(treeFiles.length).toBe(rulebookPages.length);
        for(const tree of treeFiles) { expect(existsSync(markdownOfTree(tree))).toBe(true); }
    });

    test("every tree parses without errors or warnings", () =>
    {
        const problems:string[] = [];
        for(const tree of treeFiles)
        {
            const result = parse(readFileSync(tree, "utf8"));
            for(const diagnostic of result.diagnostics)
            {
                problems.push(`${rel(tree)}:${diagnostic.line} ${diagnostic.severity} ${diagnostic.code}`);
            }
        }
        expect(problems).toEqual([]);
    });

    test("front matter is complete, valid and unique", () =>
    {
        const problems:string[] = [];
        const slugs = new Map<string, string>();
        const slugOf = (tree:string) => parse(readFileSync(tree, "utf8")).doc.meta.slug;
        for(const tree of treeFiles)
        {
            const { doc } = parse(readFileSync(tree, "utf8"));
            const meta = doc.meta;
            for(const key of REQUIRED_META)
            {
                if(!meta[key] || meta[key].trim().length === 0) { problems.push(`${rel(tree)}: missing "${key}"`); }
            }
            if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug ?? "")) { problems.push(`${rel(tree)}: bad slug "${meta.slug}"`); }
            // The Dutch tree of a game shares its English sibling's slug: both describe the same tree.
            if(meta.slug === slugOf(tree.replace(/\.nl\.ruletree$/, ".ruletree")) && tree.includes(".nl."))
            {
                // fine
            }
            else if(slugs.has(meta.slug)) { problems.push(`${rel(tree)}: slug "${meta.slug}" also used by ${slugs.get(meta.slug)}`); }
            else { slugs.set(meta.slug, rel(tree)); }
            if(!["light", "medium", "heavy"].includes(meta.complexity ?? "")) { problems.push(`${rel(tree)}: complexity "${meta.complexity}"`); }
            if(!["down", "right", "up", "left"].includes(meta.direction ?? "")) { problems.push(`${rel(tree)}: direction "${meta.direction}"`); }
            if(meta.theme !== "pandaqi") { problems.push(`${rel(tree)}: theme "${meta.theme}"`); }
            if(!/^https:\/\/pandaqi\.com\//.test(meta.source ?? "")) { problems.push(`${rel(tree)}: source "${meta.source}"`); }
            if(!doc.nodes.some(node => node.id === meta.start)) { problems.push(`${rel(tree)}: start node "${meta.start}" does not exist`); }
        }
        expect(problems).toEqual([]);
    });

    test("every node is reachable from the start node", () =>
    {
        const problems:string[] = [];
        for(const tree of treeFiles)
        {
            const { doc } = parse(readFileSync(tree, "utf8"));
            const start = doc.meta.start;
            const next = new Map<string, string[]>();
            for(const edge of doc.edges)
            {
                if(!next.has(edge.from)) { next.set(edge.from, []); }
                next.get(edge.from)!.push(edge.to);
            }
            const seen = new Set<string>([start]);
            const queue = [start];
            while(queue.length > 0)
            {
                const id = queue.shift()!;
                for(const to of next.get(id) ?? [])
                {
                    if(seen.has(to)) { continue; }
                    seen.add(to);
                    queue.push(to);
                }
            }
            for(const node of doc.nodes)
            {
                if(!seen.has(node.id)) { problems.push(`${rel(tree)}: @${node.id} is unreachable from @${start}`); }
            }
        }
        expect(problems).toEqual([]);
    });

    test("every rule chip points at a real heading in its rulebook", () =>
    {
        const problems:string[] = [];
        let checked = 0;
        for(const tree of treeFiles)
        {
            const md = markdownOfTree(tree);
            const headings = markdownHeadings(readFileSync(md, "utf8"));
            const { doc } = parse(readFileSync(tree, "utf8"));
            for(const node of doc.nodes)
            {
                if(!node.rule) { continue; }
                checked++;
                if(!headings.has(node.rule)) { problems.push(`${rel(tree)}: @${node.id} {rule: ${node.rule}} is not a heading in ${rel(md)}`); }
            }
        }
        expect(checked).toBeGreaterThan(400);
        expect(problems).toEqual([]);
    });
});
