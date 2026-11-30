
import { CVal, SettingType, Vector2 } from "@pandaqi/pq-game-material"
import { cardPicker } from "../game/cardPicker"

export const CONFIG = 
{
    _settings:
    {
        includePowers:
        {
            type: SettingType.CHECK,
            label: "Include Powers",
            value: true,
            remark: "Remove them if you're sure you never want to play with them."
        },

        suits:
        {
            type: SettingType.MULTI,
            values: ["hearts", "spades", "diamonds", "clubs", "hourglasses", "cups", "stars", "cats", "crowns"],
            value: ["hearts", "spades", "diamonds", "clubs"],
            label: "Suits",
        },
    },

    _debug:
    {
        omitFile: false, // @DEBUGGING (should be false)
        singleDrawPerType: false, // @DEBUGGING (should be false)
        onlyGenerate: false, // @DEBUGGING (should be false)
    },

    _game:
    {
        fileName: "Nine Lives: Tricksy Kittens",
    },

    // assets
    _resources:
    {    
        base: "/the-outnumbered-series/count-to/nine-lives-tricksy-kittens/assets/",
        files:
        {
            puss:
            {
                path: "/the-outnumbered-series/count-to/nine-lives/assets/fonts/puss.woff2",
                useAbsolutePath: true
            },

            catcafe:
            {
                path: "/the-outnumbered-series/count-to/nine-lives/assets/fonts/catcafe.woff2",
                useAbsolutePath: true
            },

            misc:
            {
                path: "misc.webp",
                frames: new Vector2(4,1)
            },

            suits:
            {
                path: "suits.webp",
                frames: new Vector2(9,1)
            },

            cats:
            {
                path: "cats.webp",
                frames: new Vector2(9,1),
            },
        },
    },

    // how generation/balancing happens
    generation:
    {
        numbers: [1,2,3,4,5,6,7,8,9],
        cardsPerNumber: 1,
        numbersWithoutPower: [9]
    },

    _material:
    {
        cards:
        {
            itemSize: new Vector2(480, 600), // for rulebook
            picker: () => cardPicker,
            mapper:
            {
                size: { 
                    small: new Vector2(4,4),
                    regular: new Vector2(3,3),
                    large: new Vector2(2,2)
                },
                sizeElement: new Vector2(1, 1.4),
            }
        }
    },

    _drawing:
    {
            fonts:
        {
            heading: "puss",
            body: "catcafe"
        },

        cards:
        {
            shared:
            {
                defaultBGColor: "#FEFEFE",
                shadowColor: "#00000099",
                shadowOffset: new CVal(0.01, "sizeUnit"),
                colorLighten: 62.5,
                colorDarken: 10,
            },

            corners:
            {
                fontSize: new CVal(0.21, "sizeUnit"),
                offsetText: 1.2, // ~0.5 fontSize
                strokeWidth: 0.075, // ~fontSize

                iconSize: 0.575, // ~fontSize
                offsetIcon: 1.0, //~default distance => (0.5 fontSize + 0.5 iconSize)

            },

            bgCats:
            {
                // 1.2 = the 1.0 the pattern always needs plus the 0.2 extra margin at the edge
                patternExtraMargin: new CVal(1.2, "sizeY"),
                patternNumIcons: 12, // again, Y-axis
                patternIconSize: 0.8, // relative to full space reserved for icon (1.0)

                patternAlpha: 0.125,
                patternRotation: -0.166*Math.PI, // = 30 degrees tilt
                patternAlphaInkFriendly: 0.1
            },

            illustration:
            {
                offset: 0.7, // ~rectSizeUnit (from powers, see below)
                size: new CVal(0.5, "sizeUnit"), // placed twice, top and bottom (rotated), so higher than 0.5 will surely clip it on Y-axis
            },

            powers:
            {
                rectSize: new CVal(new Vector2(0.8, 0.25), "sizeUnit"),
                rectBevel: 0.1, // ~rectSizeUnit
                rectStrokeWidth: new CVal(0.01, "sizeUnit"),
                fontSize: new CVal(0.065, "sizeUnit"),
                textPadding: new Vector2(0.05, 0.05) // ~rectSizeUnit
            },

            outline:
            {
                size: 0.025, // relative to sizeUnit
                color: "#000000"
            }
        }
    }
}