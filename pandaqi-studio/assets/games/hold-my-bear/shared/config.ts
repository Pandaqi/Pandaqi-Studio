
import { CVal, SettingType, Vector2, Bounds } from "@pandaqi/pq-game-material"
import { cardPicker } from "../game/cardPicker"

export const CONFIG = 
{
    _settings:
    {
        addBearIcons:
        {
            type: SettingType.CHECK,
            value: true,
            label: "Add Bear Icons",
            remark: "Adds icons on the Bear card to remind you of its abilities."
        },

        animalsBase:
        {
            type: SettingType.MULTI,
            values: ["bear", "ferret", "tiger", "chicken", "dog", "cat", "hamster", "vole"],
            value: ["bear", "ferret", "tiger", "hamster", "vole"],
            label: "Animals (Base Game)",
        },

        animalsExpansion:
        {
            type: SettingType.MULTI,
            label: "Animals (Expansion)",
            values: ["turtle", "beaver", "badger", "giraffe", "ape", "bat", "walrus", "fish", "bison", "kangaroo", "rabbit", "sheep", "squid", "aardvark"],
            value: []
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
        fileName: "Hold my Bear",
    },

    // assets
    _resources:
    {    
        base: "/hold-my-bear/assets/",
        files:
        {
            icons:
            {
                path: "icons.webp",
                frames: new Vector2(8,1)
            },

            icons_expansion:
            {
                path: "icons-expansion.webp",
                expansion: true,
                frames: new Vector2(8,2)
            },

            animals:
            {
                path: "animals.webp",
                frames: new Vector2(8,1)
            },

            animals_expansion:
            {
                path: "animals-expansion.webp",
                expansion: true,
                frames: new Vector2(8,2)
            },

            bear_icons:
            {
                path: "bear-icons.webp",
                frames: new Vector2(4,1)
            },

            bg:
            {
                path: "bg.webp"
            },

            bg_power:
            {
                path: "bg-power.webp",
                expansion: true,
            },

            decoration:
            {
                path: "decoration.webp",
                frames: new Vector2(4,1)
            },

            ciscopic:
            {
                key: "Ciscopic",
                expansion: true,
                path: "fonts/Ciscopic-Regular.woff2"
            },

            sloval:
            {
                key: "Sloval",
                path: "fonts/sloval-Regular.woff2"
            }
        },
    },

    // how generation/balancing happens
    generation:
    {
        numberDistribution: [3,2,1,1,1] // 3x1, 2x2, 1xother
    },

    _material:
    {
        cards:
        {
            itemSize: new Vector2(480, 672),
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
            heading: "Sloval",
            body: "Ciscopic"
        },

        cards:
        {
            icons:
            {
                offset: new CVal(new Vector2(0.135, 0.135), "sizeUnit"),
                fontSize: new CVal(0.2, "sizeUnit"),
                scaleFactor: new CVal(0.18, "sizeUnit"),
                bgScaleFactor: 2.6, // relative to icon scaleFactor (above)
                bgOffset: new CVal(new Vector2(0.135, 0.18), "sizeUnit"),
                textShadow: true, // (shadow is SLOW, but looks much better/more legible)
            },

            bearIcons:
            {
                yPos: new CVal(0.72, "sizeY"),
                size: new CVal(0.215, "sizeUnit"),
                padding: 0.035, // ~bearIconSize
            },

            illustration:
            {
                sizeFactor: new CVal(0.8, "sizeUnit"),
                splatNum: new Bounds(6, 9),
                splatAlphaBounds: new Bounds(0.05, 0.1),
                splatRadiusBounds: new Bounds(0.05, 0.2), // relative to sizeUnit; basically sphere around center card
                splatDimsBounds: new Bounds(0.4, 0.6), // relative to sizeUnit
            },

            power:
            {
                width: 0.915, // relative to width of card
                yPos: 0.72, // relative to height of card
                fontSize: new CVal(0.055, "sizeUnit"),
                textBoxSidePadding: 0.875, // size of text box relative to full width of bg
            },

            outline:
            {
                size: 0.036, // relative to sizeUnit
                color: "#000000"
            }
        }
    }
}