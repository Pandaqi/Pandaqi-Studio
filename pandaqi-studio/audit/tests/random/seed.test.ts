import { describe, expect, test } from "bun:test";
import { getRandomSeedString } from "../../../assets/lib/pq-games/tools/random/values";

// A seed that is empty is not "random": `setSeed("")` is a deterministic stream, so a generation with no
// seed from the user must never end up there.
describe("random seed strings", () =>
{
    test("a draw without letters in it still produces a seed", () =>
    {
        const original = Math.random;
        try
        {
            // (0.25).toString(36) is "0.9" — all digits, so stripping non-letters used to return ""
            Math.random = () => 0.25;
            expect(getRandomSeedString()).not.toBe("");
        }
        finally { Math.random = original; }
    });

    test("the seed is never shorter than the requested minimum", () =>
    {
        for(let i = 0; i < 20; i++) { expect(getRandomSeedString().length).toBeGreaterThanOrEqual(3); }
    });

    test("separate draws give separate seeds", () =>
    {
        const seeds = new Set<string>();
        for(let i = 0; i < 25; i++) { seeds.add(getRandomSeedString()); }
        expect(seeds.size).toBeGreaterThan(20);
    });
});
