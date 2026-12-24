import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

// Specs for how the live studio wires up the rules aid now that pq-rulebook 1.1 ships the built-in
// UI: every rulebook page with a tree uses the library's `/rules-aid/global` entry through the
// shared vendor bundles, and the temporary theme-side fallback for 1.0.0 is gone.

const studioDir = resolve(import.meta.dir, "../..");
const assetsDir = join(studioDir, "assets");
const themeDir = join(studioDir, "themes", "pandaqi-woodland");
const contentDir = join(studioDir, "content");

const read = (path:string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const rel = (file:string) => relative(studioDir, file).split("\\").join("/");

const walk = (dir:string, match:(name:string) => boolean) : string[] =>
{
    const out:string[] = [];
    for(const entry of readdirSync(dir, { withFileTypes: true }))
    {
        const path = join(dir, entry.name);
        if(entry.isDirectory()) { out.push(...walk(path, match)); }
        else if(match(entry.name)) { out.push(path); }
    }
    return out;
};

const isRulesPage = (file:string) => /^type:\s*"?rules"?\s*$/m.test(read(file).slice(0, 400));
const hasTreeHost = (file:string) => /ruletree|<pq-rules-aid|data-rules-aid/.test(read(file));

const rulebookPages = walk(contentDir, (name) => name === "_index.md").filter(isRulesPage);
const treePages = rulebookPages.filter(hasTreeHost);
const entryForPage = (md:string) => join(assetsDir, "games", relative(contentDir, dirname(md)), "main.ts");

const ruleEntries = walk(join(assetsDir, "games"), (name) => name === "main.ts")
    .filter(file => /[\\/]rules[\\/]main\.ts$/.test(file));

describe("rules-aid wiring (pq-rulebook 1.1 built-in UI)", () =>
{
    test("pq-rulebook 1.1+ is installed and ships the built-in UI and the with-aid entry", () =>
    {
        const pkg = JSON.parse(read(join(studioDir, "package.json")));
        const range = pkg.dependencies["@pandaqi/pq-rulebook"] as string;
        const requested = range.match(/^\^(\d+)\.(\d+)\.\d+$/);
        expect(requested, range).not.toBeNull();
        expect(Number(requested![1]) > 1 || (Number(requested![1]) === 1 && Number(requested![2]) >= 1)).toBe(true);

        const pkgDir = join(studioDir, "node_modules/@pandaqi/pq-rulebook");
        const installed = JSON.parse(read(join(pkgDir, "package.json")));
        const [major, minor] = installed.version.split(".").map(Number);
        expect(major > 1 || (major === 1 && minor >= 1), installed.version).toBe(true);

        const css = read(join(pkgDir, "dist/theme/style.css"));
        expect(css).toContain(".rulebook-aid-launch-button");
        expect(css).toContain(".rulebook-aid-toolbar-button");

        const entry = join(pkgDir, "dist/rules-aid/global.js");
        expect(existsSync(entry)).toBe(true);
        expect(read(entry)).toContain("registerRulesAidAdapter");
        expect(read(join(pkgDir, "dist/rules-aid/register.js"))).toContain("mountRulebookTrees");
    });

    test("the temporary theme-side fallback for pq-rulebook 1.0 is gone", () =>
    {
        expect(existsSync(join(assetsDir, "lib/rulebook-with-aid.ts"))).toBe(false);
        expect(existsSync(join(themeDir, "assets/css/rulebook-aid.css"))).toBe(false);

        const sources = [
            ...walk(join(assetsDir, "lib"), (name) => name.endsWith(".ts")),
            ...walk(join(assetsDir, "js"), (name) => name.endsWith(".js")),
            ...walk(join(themeDir, "layouts"), (name) => name.endsWith(".html")),
            ...ruleEntries,
        ];
        for(const file of sources)
        {
            const text = read(file);
            expect(text, rel(file)).not.toContain("rulebook-with-aid");
            expect(text, rel(file)).not.toContain("loadRulebookWithAid");
        }

        const pageStyles = read(join(themeDir, "layouts/_partials/func/load-page-styles.html"));
        expect(pageStyles).not.toContain("rulebook-aid.css");
        expect(pageStyles).not.toContain("data-rules-aid-ui-styles");
        // The tree's own stylesheet is still linked only on pages with a tree host.
        expect(pageStyles).toContain("has-rules-aid.html");
        expect(pageStyles).toContain("/lib/pq-rules-aid/style.css");
    });

    test("every rulebook page with a tree uses the library's with-aid entry", () =>
    {
        expect(treePages.length).toBe(rulebookPages.length);
        expect(treePages.length).toBeGreaterThan(70);

        for(const md of treePages)
        {
            const entry = entryForPage(md);
            if(!existsSync(entry)) { continue; } // default entry; checked below
            const text = read(entry);
            expect(text, rel(entry)).toMatch(/import\s*\{[^}]*\bloadRulebook\b[^}]*\}\s*from\s*["']@pandaqi\/pq-rulebook\/rules-aid\/global["']/);
            expect(text, rel(entry)).toContain("loadRulebook(");
            expect(text, rel(entry)).not.toMatch(/\bloadRulebookWithAid\b/);
        }

        // Every custom rulebook entry belongs to a rules page with a tree and uses the with-aid entry.
        const mapped = new Set(treePages.map(entryForPage));
        expect(ruleEntries.length).toBeGreaterThan(40);
        for(const entry of ruleEntries)
        {
            expect(mapped.has(entry), rel(entry)).toBe(true);
            const text = read(entry);
            expect(text, rel(entry)).toMatch(/from\s+["']@pandaqi\/pq-rulebook\/rules-aid\/global["']/);
            expect(text, rel(entry)).not.toMatch(/\bloadRulebookWithAid\b/);
        }

        // Default entries: the with-aid one for tree pages, the plain one for pages without a tree.
        const defaultAid = read(join(assetsDir, "lib/rulebook-default-aid.ts"));
        expect(defaultAid).toMatch(/import\s*\{\s*loadRulebook\s*\}\s*from\s*["']@pandaqi\/pq-rulebook\/rules-aid\/global["']/);
        expect(defaultAid).toContain("loadRulebook()");
        expect(defaultAid).not.toContain("@pandaqi/pq-rules-aid");

        const defaultPlain = read(join(assetsDir, "lib/rulebook-default.ts"));
        expect(defaultPlain).toMatch(/import\s*\{\s*loadRulebook\s*\}\s*from\s*["']@pandaqi\/pq-rulebook["']/);
        expect(defaultPlain).not.toContain("rules-aid");

        const loadAssets = read(join(themeDir, "layouts/_partials/func/load-assets.html"));
        expect(loadAssets).toContain("has-rules-aid.html");
        expect(loadAssets).toMatch(/cond\s+\$has_aid\s+"\/lib\/rulebook-default-aid\.ts"\s+"\/lib\/rulebook-default\.ts"/);
    });

    test("the rules-aid entry shim registers the shared adapter and passes the translated labels", () =>
    {
        const shims = read(join(themeDir, "layouts/_partials/func/js-shims.html"));
        expect(shims).toContain('"@pandaqi/pq-rulebook/rules-aid/global"');
        expect(shims).toContain('"js/shims/pq-rulebook-rules-aid.js"');

        const shimPath = join(assetsDir, "js/shims/pq-rulebook-rules-aid.js");
        expect(existsSync(shimPath)).toBe(true);
        const shim = read(shimPath);
        expect(shim).toContain("PQ_RULEBOOK");
        expect(shim).toContain("PQ_RULES_AID_RULEBOOK");
        expect(shim).toContain("registerRulesAidMounter");
        expect(shim).toContain("mountRulebookTrees");
        expect(shim).toContain("rulesAid");
        for(const key of ["aidLabel", "aidHint", "aidTitle", "aidClose"])
        {
            expect(shim, key).toContain(key);
        }
        expect(shim).toMatch(/module\.exports\s*=\s*\{[^}]*loadRulebook/);

        // Shared bundles the shim reads from.
        expect(read(join(assetsDir, "js/shims/pq-rulebook.js"))).toContain("window.PQ_RULEBOOK");
        expect(read(join(assetsDir, "js/shims/pq-rules-aid-rulebook.js"))).toContain("window.PQ_RULES_AID_RULEBOOK");
        expect(read(join(assetsDir, "lib/vendor/pq-rulebook-global.ts"))).toContain("@pandaqi/pq-rulebook/global");
        expect(read(join(assetsDir, "lib/vendor/pq-rules-aid-global.ts"))).toContain("mountRulebookTrees");

        // The page template that carries the labels the shim reads.
        const list = read(join(themeDir, "layouts/rules/list.html"));
        const labels = [
            ["data-aid-label", "rules_aid_open"],
            ["data-aid-hint", "rules_aid_hint"],
            ["data-aid-title", "rules_aid_title"],
            ["data-aid-close", "rules_aid_close"],
        ];
        for(const [attr, key] of labels)
        {
            expect(list, attr).toContain(`${attr}="{{ $T.${key} }}"`);
            for(const lang of ["en", "nl"])
            {
                expect(read(join(themeDir, `data/i18n/${lang}.toml`)), `${lang} ${key}`).toContain(`${key} =`);
            }
        }
    });
});
