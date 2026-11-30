
import { getSetting, shuffle, rangeInteger } from "@pandaqi/pq-game-material";
import { CONFIG } from "../shared/config";
import { TILES } from "../shared/dict";
import Tile from "./tile";

export const tilePicker = () : Tile[] =>
{
    const tiles = [];

    // the crucial arrow tiles
    if(getSetting("sets.base", CONFIG))
    {
        for(let i = 0; i < CONFIG.generation.numArrowTiles; i++)
        {
            tiles.push(new Tile("arrow"));
        }
    }

    // then all remaining tiles
    // first we collect all the types we want in a list, we actually create the tiles in a separate loop
    // why? because the Gemshards expansion can handle 1--4 icons per tile, while base game only does 1
    const typesNeeded = [];
    for(const [key,data] of Object.entries(TILES))
    {
        const setIncluded = CONFIG._settings.sets[data.set ?? "base"].value;
        if(!setIncluded) { continue; }

        let freq = data.freq ?? CONFIG.generation.defFreq;
        if(data.points) { freq = CONFIG.generation.numTilesPerGemstoneValue[data.points] ?? freq; }

        for(let i = 0; i < freq; i++)
        {
            typesNeeded.push(key);
        }
    }

    shuffle(typesNeeded);
    
    const allowMultiTiles = getSetting("sets.gemShards", CONFIG);
    while(typesNeeded.length > 0)
    {
        let num = allowMultiTiles ? rangeInteger(1,4) : 1;
        num = Math.min(num, typesNeeded.length);            

        const keys = typesNeeded.splice(0, num);
        tiles.push(new Tile(keys));
    }

    return tiles;
}