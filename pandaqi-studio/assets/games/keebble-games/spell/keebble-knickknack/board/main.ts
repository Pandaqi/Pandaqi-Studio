import { CONFIG } from "games/keebble-games/shared/config";
import { SettingType, loadGame } from "@pandaqi/pq-game-material";

const SETTINGS = 
{
    forPrinting:
    {
        type: SettingType.CHECK,
        value: false,
        remark: "If you want to print this PDF and directly play on that."
    },

    addWalls:
    {
        type: SettingType.CHECK,
        value: true,
        remark: "Walls are useful on small boards to allow more words."
    },

    // the shared board code reads expansions.specialCells; a top-level key was silently ignored
    expansions:
    {
        type: SettingType.GROUP,

        specialCells:
        {
            type: SettingType.CHECK,
            remark: "When playing with the special cells expansion.",
            value: false
        },
    },
};

CONFIG._settings = SETTINGS;

loadGame(CONFIG);