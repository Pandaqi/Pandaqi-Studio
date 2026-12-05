
import { CVal } from "@pandaqi/pq-game-material"
import { MESSAGES } from "./dict"
import { cardPicker } from "../game/cardPicker"
import { drawingPicker } from "../game/drawingPicker"
import { tokenPicker } from "../game/tokenPicker"
import { SettingType, Vector2, Bounds } from "@pandaqi/pq-game-material"

export const CONFIG = 
{
    _settings:
    {
        sets:
        {
            type: SettingType.GROUP,

            includeCards:
            {
                type: SettingType.CHECK,
                value: true,
                label: "Include Word Cards",
            },

            includeDrawings:
            {
                type: SettingType.CHECK,
                label: "Include Cave Drawings",
                value: true
            },

            includeTokens:
            {
                type: SettingType.CHECK,
                label: "Include Choice Tokens",
                value: true,
                remark: "If you already have these, or plan on using something else, you can disable this."
            },
        },

        wordPreferences:
        {
            type: SettingType.GROUP,

            includeGeography:
            {
                type: SettingType.CHECK,
                value: false
            },

            includeNames:
            {
                type: SettingType.CHECK,
                remark: "Includes names of popular people, brands, etcetera",
                value: false,
            },

            includeDifficultWords:
            {
                type: SettingType.CHECK,
                remark: "Raises the max difficulty of words that can appear.",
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
        fileName: "Mammoth Messages",
    },

    packs: {},

    // assets
    _resources:
    {    
        base: "/mammoth-messages/assets/",
        files:
        {
            boblox:
            {
                path: "fonts/BobloxClassic.woff2"
            },

            caveman:
            {
                path: "fonts/Caveman.woff2"
            },

            word_card_template:
            {
                path: "word-card-template.webp"
            },

            misc:
            {
                path: "misc.webp",
                frames: new Vector2(4,1)
            },

            colors:
            {
                path: "colors.webp",
                frames: new Vector2(10,1),
            },

            cave_drawings:
            {
                path: "cave-drawings.webp",
                frames: new Vector2(8,14)
            }
        },
    },

    _material:
    {
        cards:
        {
            picker: () => cardPicker,
            mapper:
            {
                autoStroke: true, // automatically adds thick outline around cards, which is customary and useful for imprecise cutters
                sizeElement: new Vector2(1, 1.5),
                size: 
                { 
                    small: new Vector2(4,4),
                    regular: new Vector2(3,3),
                    large: new Vector2(2,2)
                },
            }, 
        },

        drawings:
        {
            picker: () => drawingPicker,
            mapper:
            {
                autoStroke: true,
                sizeElement: new Vector2(1,1),
                size: 
                {
                    small: new Vector2(8,10),
                    regular: new Vector2(6,8),
                    large: new Vector2(4,5)
                }
            },
        },

        tokens:
        {
            picker: () => tokenPicker,
            mapper:
            {
                autoStroke: true,
                sizeElement: new Vector2(1,1),
                size: 
                {
                    small: new Vector2(8,10),
                    regular: new Vector2(6,8),
                    large: new Vector2(4,5)
                }
            },

        }
    },

    _drawing:
    {
        fonts:
        {
            heading: "boblox",
            body: "caveman"
        },

        // word cards
        cards:
        {
            generation:
            {
                num: 45,
                wordsPerCard: 10,
                
                pqWordsParams: 
                {
                    method: "json",
                    maxWordLength: 12, // longer simply doesn't fit in reasonable font size
                    types: ["nouns"],
                    levels: ["core", "easy"],
                    useAllCategories: true,
                    wordExceptions: [],
                }
            },

            secretMessages:
            {
                num: new Bounds(0,2),
                options: MESSAGES,
                fontSize: new CVal(0.078, "sizeUnit"),
                alpha: 0.65,
                textColor: "#FF5E00"
            },

            words:
            {
                yPos: new CVal(0.17, "sizeY"),
                fontSize: new CVal(0.064, "sizeUnit"),
                fontSizeNumber: new CVal(0.066, "sizeUnit"),

                iconDims: new CVal(0.125, "sizeUnit"),
                iconSymbolDims: 0.9, // ~iconDims
                gapIconToText: new CVal(0.1, "sizeUnit"),

                edgeMargin: new CVal(0.1, "sizeX"),
                strokeWidth: 0.125, // ~fontSize
                dividerDims: new CVal(0.9, "sizeUnit"),
                dividerAlpha: 0.875,
                dividerAlphaInkFriendly: 0.33,
            }
        },

        // cave drawings
        // (same sizes as tokens for now, not sure if that will stay that way)
        drawings:
        {
            iconSize: new CVal(0.9, "sizeUnit"),
        },

        // choice tokens
        tokens:
        {
            generation:
            {
                numberSkip: 2, // it only adds every X number per category
                hardCap: 48
            },

            fontSize: new CVal(0.55, "sizeUnit"),
            textColor: "#FFFFFF",
            strokeColor: "#000000",
            iconDims: 0.9,
            strokeWidth: new CVal(0.025, "sizeUnit"),
        }
    }
}