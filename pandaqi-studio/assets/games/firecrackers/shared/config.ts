
import { CVal, SettingType, TextConfig, TextWeight, Vector2 } from "@pandaqi/pq-game-material"
import { cardPicker } from "../game/cardPicker"

export const CONFIG = 
{
    _settings:
    {
        scoreCards:
        {
            type: SettingType.CHECK,
            value: false,
            label: "Add Scoreworks",
            remark: "An expansion that adds cards to randomize how scoring works at the end of the game."
        },

        packs:
        {
            type: SettingType.MULTI,
            label: "Packs",
            values: ["black", "red", "orange", "yellow", "green", "turquoise", "blue", "purple", "pink", "brown", "white"],
            value: ["black", "red", "yellow", "green", "blue", "brown"],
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
        fileName: "Firecrackers",
    },

    // assets
    _resources:
    {    
        base: "/firecrackers/assets/",
        files:
        {
            fourth:
            {
                path: "fonts/2Peas4thofJuly.woff2"
            },

            neuton:
            {
                path: "fonts/Neuton-Regular.woff2"
            },

            neuton_bold:
            {
                key: "neuton",
                path: "fonts/Neuton-ExtraBold.woff2",
                textConfig: new TextConfig({ weight: TextWeight.BOLD })
            },

            misc:
            {
                path: "misc.webp",
                frames: new Vector2(4,1)
            },

            types:
            {
                path: "types.webp",
                frames: new Vector2(9,2),
            },

            types_bg:
            {
                path: "types_bg.webp",
                frames: new Vector2(4,1),
            },
        },
    },

    // how generation/balancing happens
    generation:
    {
        defNumberDistribution: { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 },
        coinsPerNumber: { 0: 1, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3 },
        defCoinsPerAction: 1,
        defActionPercentages: { 0: 0, 1: 0, 2: 0.5, 3: 0.5, 4: 0.5, 5: 0.5 },
        starterDeck: {
            highPlayerCountThreshold: 7,
            numColors: 3,
            numColorsHighPlayerCount: 4,
            colorFreq: 1,
            numBlack: 2,
            numBlackHighPlayerCount: 1
        }
    },

    _material:
    {
        cards:
        {
            picker: () => cardPicker,
            mapper:
            {
                sizeElement: new Vector2(1, 1.4),
                size: { 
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
            heading: "fourth",
            body: "neuton"
        },

        cards:
        {            
            shared:
            {
                glowRadius: new CVal(0.015, "sizeUnit"),
                glowColor: "#FFFFFFCC",
                colorDarkInkFriendly: "#FFFFFF",
                colorLightInkFriendly: "#111111",
                colorMidInkFriendly: "#BCBCBC"
            },

            illustration:
            {
                yPos: new CVal(0.5, "sizeY"),
                yPosAction: new CVal(0.33, "sizeY"),
                scale: new CVal(0.775, "sizeUnit"),
                actionScaleDown: 0.75,
                bgAlpha: 0.1,
                bgScale: 1.66,
                bgComposite: "luminosity",
                blackFrames: [0,11,12,13,14,15,16,17]
            },

            coins:
            {
                yPos: new CVal(0.925, "sizeY"),
                scale: new CVal(0.125, "sizeUnit"),
                displayDownScale: 0.875,
                rectDims: new CVal(new Vector2(0.46, 0.1), "size"),
                rectDimsOffset: 0.8,
                rectDimsAction: new CVal(new Vector2(0.7, 0.1), "size"), // X should match innerRectDownScale too
                rectDimsOffsetAction: 0.9,

                shadowBlur: 0.01, // ~coinSize
                shadowOffset: new Vector2(0.0), // ~coinSize
                shadowColor: "#000000FF",

                fontSize: new CVal(0.0395, "sizeUnit"),
                textColor: "#FDFDFD",
                textAlpha: 1.0,
                textRectDarken: 30,
            },

            title:
            {
                yPos: new CVal(0.575, "sizeY"),
                fontSize: new CVal(0.06, "sizeUnit"),
                rectDims: new Vector2(0.925, 1.16), // X should generally match innerRectDownScale right?
            },

            action:
            {
                yPos: new CVal(0.74, "sizeY"),
                fontSize: new CVal(0.0735, "sizeUnit"),
                textDims: new CVal(new Vector2(0.8, 0.35), "size"),
                innerRectDownScale: 0.925, 
                strokeWidth: 0.02, // ~fontSize

                titleGlowRadius: 0.1, // ~fontSize
                titleGlowColor: "#FFFFFF88"
            },

            corners:
            {
                edgeOffsetBig: new CVal(new Vector2(0.15), "sizeUnit"),
                edgeOffsetSmall: new CVal(new Vector2(0.08), "sizeUnit"),
                // star badges are sized from the number they hold; see card.ts drawCorners
                fontSizeBig: new CVal(0.15, "sizeUnit"),
                fontSizeSmall: new CVal(0.055, "sizeUnit"),
                strokeWidth: 0.075, // ~fontSize
                moveSmallStarsToTitle: false
            },

            scoreRule:
            {
                yPosTitle: new CVal(0.15, "sizeY"),
                yPosRule: new CVal(0.5, "sizeY"),
                titleFontSize: new CVal(0.0735, "sizeUnit"),
                ruleFontSize: new CVal(0.06, "sizeUnit"),
                textDims: new CVal(new Vector2(0.8, 0.6), "size"),
            },

            outline:
            {
                size: 0.025, // relative to sizeUnit
                color: "#000000"
            },
        }
    }
}