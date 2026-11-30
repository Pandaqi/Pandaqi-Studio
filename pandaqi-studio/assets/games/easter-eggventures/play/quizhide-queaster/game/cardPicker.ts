import { EGGS_SHARED } from "games/easter-eggventures/shared/dictShared";
import { CONFIG } from "../shared/config";
import { CardType } from "../shared/dict";
import Card from "./card";
import { getSetting, shuffle } from "@pandaqi/pq-game-material";


export const cardPicker = () : Card[] =>
{
    const cards = [];
    generateClueCards(cards);
    generateScoreCards(cards);
    return cards;
}

const generateClueCards = (cards) =>
{        
    if(getSetting("sets.base", CONFIG))
    {
        const range = CONFIG.generation.clueCardBoundsBase;
        for(let i = range.min; i <= range.max; i++)
        {
            cards.push(new Card(CardType.CLUE, { num: i }));
        }
    }

    if(getSetting("sets.cluesRooms", CONFIG))
    {
        const range = CONFIG.generation.clueCardBoundsExpansion;
        for(let i = range.min; i <= range.max; i++)
        {
            cards.push(new Card(CardType.CLUE, { num: i }));
        }
    }
}

const generateScoreCards = (cards) =>
{
    if(!getSetting("sets.base", CONFIG)) { return; }

    const numScoreCards = CONFIG.generation.numScoreCards;
    for(let i = 0; i < numScoreCards; i++)
    {
        const scoringRules = generateRandomScoringRules();
        cards.push(new Card(CardType.SCORE, { scoringValues: scoringRules }));
    }
}

const generateRandomScoringRules = () =>
{
    const numEggs = CONFIG.generation.maxNumEggs;
    const eggTypes = Object.keys(EGGS_SHARED).slice(0, numEggs);
    const values:Record<string,number> = {};
    for(const type of eggTypes) { values[type] = 0; }

    const invalidRuleset = (values:Record<string,number>) =>
    {
        const stats = { positive: 0, negative: 0, zero: 0 };
        for(const [key,freq] of Object.entries(values))
        {
            if(freq > 0) { stats.positive++; }
            else if(freq < 0) { stats.negative++; }
            else { stats.zero++; }
        }

        const noPositives = stats.positive <= 0;
        const noNegatives = stats.negative <= 0;
        const tooManyZeroes = stats.zero >= (0.25 * eggTypes.length);
        return noPositives || noNegatives || tooManyZeroes;
    }

    const minNumIterations = numEggs + CONFIG.generation.scoringRuleIterationRandomness.randomInteger();
    let counter = 0;
    const typesCopy = eggTypes.slice();
    const maxValuePerEgg = CONFIG.generation.maxValuePerEgg;
    const avgScore = CONFIG.generation.scoringCardAverageScore;
    while(counter < minNumIterations || invalidRuleset(values))
    {
        if(typesCopy.length <= 2) { break; }

        const tempTypes = shuffle(typesCopy.slice());
        const onlyAdd = counter < avgScore;

        // each iteration, we bump one value higher and one value lower
        // (so each score card is always balanced to be 0, if you add all together)
        const rand1 = tempTypes.pop();
        const rand2 = tempTypes.pop();
        values[rand1] += 1;
        if(!onlyAdd) { values[rand2] -= 1; }

        // remove values that are already extreme from being changed further
        if(Math.abs(values[rand1]) >= maxValuePerEgg) { typesCopy.splice(typesCopy.indexOf(rand1), 1); }
        if(Math.abs(values[rand2]) >= maxValuePerEgg) { typesCopy.splice(typesCopy.indexOf(rand2), 1); }

        counter++;
    }

    return values;
}