import { Bounds } from "../numbers/bounds";

const tinySimpleHash = (s:string = "") =>
{
    for(var i=0,h=9;i<s.length;)
    {
        h=Math.imul(h^s.charCodeAt(i++),9**9);
    }
    return h^h>>>9
}

// @SOURCE: https://stackoverflow.com/questions/521295/seeding-the-random-number-generator-in-javascript
export const seedRandom = (seed:string = "") =>
{
    let a = tinySimpleHash(seed);
    return () : number => 
    {
        a |= 0;
        a = a + 0x9e3779b9 | 0;
        let t = a ^ a >>> 16;
        t = Math.imul(t, 0x21f0aaad);
        t = t ^ t >>> 15;
        t = Math.imul(t, 0x735a2d97);
        return ((t = t ^ t >>> 15) >>> 0) / 4294967296;
    }
}

export const signRandom = () : number =>
{
    return Math.random() <= 0.5 ? -1 : 1;
}

// A random seed is the *absence* of a fixed seed, so this must never come back empty: `(0.25).toString(36)`
// is "0.9", which contains no letters at all and used to be stripped down to "". An empty seed is exactly
// the value that means "deterministic", so a generation would silently repeat the same material forever.
// Digits are kept for that reason, and the loop keeps drawing until the requested length is reached.
export const getRandomSeedString = (bounds:Bounds = new Bounds(3,6)) : string =>
{
    const randomSeedLength = bounds.randomInteger();
    let seed = "";
    while(seed.length < randomSeedLength)
    {
        seed += Math.random().toString(36).replace(/[^a-z0-9]+/g, '');
    }
	return seed.slice(0, randomSeedLength);
}