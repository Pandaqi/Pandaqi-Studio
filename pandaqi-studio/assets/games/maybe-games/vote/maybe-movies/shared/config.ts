import { CONFIG_SHARED } from "games/maybe-games/shared/configShared";
import { SettingType, Vector2, Bounds, CVal, mergeObjects } from "@pandaqi/pq-game-material";
import { cardPicker } from "../game/cardPicker";
import { votePicker } from "../game/votePicker";


export const CONFIG:Record<string,any> = 
{
    _settings:
    {
        sets:
        {
            type: SettingType.GROUP,

            base:
            {
                type: SettingType.CHECK,
                value: true,
                label: "Base Set",
            },

            breakingChanges:
            {
                type: SettingType.CHECK,
                label: "Breaking Changes",
                value: false,
            },

            blockbusterBudgets:
            {
                type: SettingType.CHECK,
                label: "Blockbuster Budgets",
                value: false,
            },
        }
    },

    _debug:
    {
        omitFile: false, // @DEBUGGING (should be false)
        singleDrawPerType: false, // @DEBUGGING (should be false)
        onlyGenerate: false, // @DEBUGGING (should be false)
    },

    _game:
    {
        fileName: "Maybe Movies",
    },

    // assets
    _resources:
    {    
        base: "/maybe-games/vote/maybe-movies/assets/",
        files:
        {
            rialto:
            {
                key: "rialto",
                path: "fonts/RialtoNF.woff2"
            },

            card_templates:
            {
                path: "card_templates.webp",
                frames: new Vector2(5,1)
            },

            misc:
            {
                path: "misc.webp",
                frames: new Vector2(8,2)
            },
        },
    },

    generation:
    {
        numVoteCards: 60,
        numChangeCards: 12,
        numMovieCards: 44,
        numBlockbusterCards: 16,
        costIconNumDist:
        {
            1: 0.6,
            2: 0.3,
            3: 0.1
        },

        costMaxDistBetweenFreqs: 3,
        profitModifier: new Bounds(0.66, 1.75),
        profitBounds: new Bounds(1,5),
        comboNumBounds:
        {
            yes: new Bounds(2,4),
            no: new Bounds(1,2)
        }
    },

    rulebook:
    {
        numPlayerBounds: new Bounds(2,5),
        marketSize: 6,
        numStartingVotesPerPlayer: 10,
        minProposalSize: 1,
        numCardsToMovieMade: 1, // should probably always be the same as minProposalSize right?
        useWildcardSetsRule: true,
        numIconsNeededForWildcard: 2,
    },

    _material:
    {
        cards:
        {
            itemSize: new Vector2(375, 525),
            picker: () => cardPicker
        },

        votes:
        {
            itemSize: new Vector2(375, 525),
            picker: () => votePicker
        }
    },

    _drawing:
    {
        fonts:
        {
            heading: "rialto"
        },

        cards:
        {
            shared:
            {
                dropShadowRadius: new CVal(0.02, "sizeUnit")
            },

            movie:
            {
                cost:
                {
                    iconOffset: new CVal(new Vector2(0.0575), "sizeUnit"),
                    iconDims: new CVal(new Vector2(0.2), "sizeUnit"),
                    textBoxDims: new CVal(new Vector2(0.95, 0.4), "size"),
                    fontSize: new CVal(0.07, "sizeUnit"),
                    textColor: "#332211"
                },

                profit:
                {
                    fontSize: new CVal(0.2, "sizeUnit"),
                    textColor: "#143D00"
                },

                text:
                {
                    fontSizeSub: new CVal(0.045, "sizeUnit"),
                    fontSize: new CVal(0.1, "sizeUnit"),
                    textPosSub: new CVal(new Vector2(0.5, 0.375), "size"),
                    textPos: new CVal(new Vector2(0.5, 0.5), "size")
                }
            }
        },

        votes:
        {
            details:
            {
                fontSize: new CVal(0.4, "sizeUnit"),
                iconDims: new CVal(new Vector2(0.375), "sizeUnit"),
                textColors:
                {
                    yes: "#143D00",
                    no: "#540000",
                    change: "#563300"
                },
                textPos: new CVal(new Vector2(0.325, 0.5), "size"), 
                iconPos: new CVal(new Vector2(0.675, 0.5), "size"),
            }
        }
    }
}

mergeObjects(CONFIG, CONFIG_SHARED);