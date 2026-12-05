
import { TYPES } from "./dict"
import { cardPicker } from "../game/cardPicker"
import { CVal, SettingType, Vector2, Bounds } from "@pandaqi/pq-game-material"

export const CONFIG = 
{
    _settings:
    {
        cardSet:
        {
            type: SettingType.ENUM,
            values: ["starter", "beginner", "amateur", "advanced", "expert", "random"],
            value: "starter",
            label: "Card Set",
        },

        textPlacement:
        {
            type: SettingType.ENUM,
            values: ["bottom", "top"],
            value: "bottom",
            remark: "Text is always mirrored, this just determines which side is the regular one (top/bottom)."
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
        fileName: "Cookie Smasher",
    },

    possibleNumbers: [1,2,3,4,5,6,7,8,9],
    possibleTypes: Object.keys(TYPES),
    possibleCards: [], // automatically filled with allowed cards during generation

    // assets
    _resources:
    {    
        base: "/swiftsmash-saga/tap/cookie-smasher/assets/",
        files:
        {
            palette:
            {
                path: "fonts/PaletteMosaic-Regular.woff2"
            },

            pettingill:
            {
                path: "fonts/PettingillCF-Bold.woff2"
            },

            types:
            {
                path: "types.webp",
                frames: new Vector2(5,1)
            },

            types_tinted:
            {
                path: "types-tinted.webp",
                frames: new Vector2(5,1)
            },

            misc:
            {
                path: "misc.webp",
                frames: new Vector2(5,1)
            },

            starter:
            {
                path: "starter.webp",
                frames: new Vector2(5,2),
                cardSet: true,
            },

            beginner:
            {
                path: "beginner.webp",
                frames: new Vector2(5,2),
                cardSet: true,
            },

            amateur:
            {
                path: "amateur.webp",
                frames: new Vector2(5,2),
                cardSet: true,
            },

            advanced:
            {
                path: "advanced.webp",
                frames: new Vector2(5,2),
                cardSet: true,
            },

            expert:
            {
                path: "expert.webp",
                frames: new Vector2(5,2),
                cardSet: true,
            }
        },
    },

    // how generation/balancing happens
    generation:
    {
        randomSetSize: 10, // all sets are 10 cards exactly
        defaultCardFrequency: 3,
    },

    rulebook:
    {
        itemSize: new Vector2(480, 672)
    },

    _material:
    {
        cards:
        {
            itemSize: new Vector2(480, 672),
            picker: () => cardPicker,
            mapper:
            {
                autoStroke: true,
                sizeElement: new Vector2(1, 1.4),
                size: 
                { 
                    small: new Vector2(4,4),
                    regular: new Vector2(3,3),
                    large: new Vector2(2,2)
                }, 
            },
        }
    },

    _drawing:
    {
        fonts:
        {
            heading: "palette",
            body: "pettingill"
        },

        cards:
        {
            wonkyRect:
            {
                pointOffset: new Bounds(0.1, 0.15), // relative to box Y height
                triangleGap: 0.02, // relative to sizeUnit of box
                triangleSize: new Bounds(0.06, 0.1), // roughly x3 to x5 of triangleGap?
            },

            icons:
            {
                fontSizeNumber: new CVal(0.13, "sizeUnit"),
                fontSizeName: new CVal(0.065, "sizeUnit"),
                trapeziumShortSideShrinkFactor: 0.75,
                gapToIllustration: 0.05, // relative to sizeUnit

                trapeziumHeight: 0.625, // preferably roughly as large as bgSize.y of illustration
            },

            illustration:
            {
                sizeFactor: new CVal(0.55, "sizeUnit"),
                bgSize: new Vector2(0.65, 0.6), // should always be bigger than sizeFactor above

                addShadow: true,
                shadowRadius: 0.01, // relative to spriteSize
                shadowOffset: new Vector2(0.02), // relative to spriteSize
            },

            power:
            {
            gapIconAndText: 0.05, // relative to sizeUnit
            padding: 0.08, // relative to sizeUnit
            fontSize: new CVal(0.075, "sizeUnit"),
            lineHeight: 0.9,
            iconHeight: 0.55, // relative to text+image container for power
            inlineIconHeight: 0.9, // icon within text, relative to font size = capital letter height
            },

            bg:
            {
                color: "#FEFEFE"
            },

            outline:
            {
                size: 0.036, // relative to sizeUnit
                color: "#000000"
            }
        }
    }
}