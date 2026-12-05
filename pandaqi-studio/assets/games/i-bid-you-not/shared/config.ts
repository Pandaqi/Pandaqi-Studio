
import { SettingType, TextConfig, TextWeight, Vector2, Bounds, CVal } from "@pandaqi/pq-game-material"
import { tilePicker } from "../game/tilePicker"

export const CONFIG = 
{
    _settings:
    {
        sets:
        {
            type: SettingType.GROUP,

            base:
            {
                type: SettingType.CHECK,
                label: "Base Game",
                value: true
            },

            oddInventions:
            {
                type: SettingType.CHECK,
                label: "Odd Inventions",
                value: false
            },

            doubleDevices:
            {
                type: SettingType.CHECK,
                label: "Double Devices",
                value: false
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
        fileName: "I Bid You Not",
    },


    // assets
    _resources:
    {    
        base: "/i-bid-you-not/assets/",
        files:
        {
            digitalt:
            {
                path: "fonts/Digitalt.woff2",
            },

            inter:
            {
                path: "fonts/InterTight-Regular.woff2",
            },

            inter_bold:
            {
                key: "inter",
                path: "fonts/InterTight-Black.woff2",
                textConfig: new TextConfig({ weight: TextWeight.BOLD })
            },

            types:
            {
                path: "tile-types.webp",
                frames: new Vector2(8,3)
            },

            misc:
            {
                path: "misc.webp",
                frames: new Vector2(8,1)
            },
        },
    },

    _material:
    {
        tiles:
        {
            itemSize: new Vector2(256, 256), // for rulebook
            picker: () => tilePicker,
            mapper:             
            {
                autoStroke: true,
                sizeElement: new Vector2(1, 1),
                size: 
                { 
                    small: new Vector2(5,7),
                    regular: new Vector2(3,5),
                    large: new Vector2(2,3)
                },
            }, 
        }
    },

    _drawing:
    {
        fonts:
        {
            heading: "digitalt",
            body: "inter"
        },

        tiles:
        {
            generation:
            {
                defaultFreqPerType: 5,
                staggerBounds: new Bounds(1,4), // a random number between these are picked for advancing a tile's number for copies
                staggerConstant: 0.35, // this can be used to grow/shrink the stagger faster
                priceNumberDistribution: [-7,-5,-3,-2,-1,1,2,3,4,5,6,7,8,9],
                setNumBounds:
                {
                    base: new Bounds(0, 64),
                    oddInventions: new Bounds(-64, -1),
                    doubleDevices: new Bounds(65, 100)
                },
                setStaggerDir:
                {
                    base: 1,
                    oddInventions: -1,
                    doubleDevices: 1
                }
            },

            numbers:
            {
                fontSize: new CVal(0.125, "sizeUnit"),
                starDims: new CVal(new Vector2(0.2), "sizeUnit"),
                textColor: "#FFFFFF",
                strokeColor: "#000000",
                strokeWidth: new CVal(0.0075, "sizeUnit")
            },

            podium:
            {
                pos: new CVal(new Vector2(0.5, 0.585), "size"),
                size: new CVal(new Vector2(1.0), "sizeUnit"),
            },

            type:
            {
                pos: new CVal(new Vector2(0.5, 0.3), "size"),
                size: new CVal(new Vector2(0.475), "sizeUnit")
            },

            spotlight:
            {
                size: new CVal(new Vector2(0.55), "sizeUnit"),
                alpha: 0.5,
                composite: "overlay",
                numBounds: new Bounds(1,3)
            },

            action:
            {
                pos: new CVal(new Vector2(0.5, 0.83), "size"),
                size: new CVal(new Vector2(0.9, 0.4), "size"),
                fontSize: new CVal(0.0575, "sizeUnit"),
                textColor: "#000000",
                rectPosY: new CVal(0.66, "sizeUnit"),
                bgColor: "#FFFFFF",
                rectStrokeColor: "#000000",
                rectStrokeWidth: new CVal(0.01, "sizeUnit")

            },

            priceTag:
            {
                rotBounds: new Bounds(-0.2 * Math.PI, 0.2 * Math.PI),
                size: new CVal(new Vector2(0.25), "sizeUnit"),
                textColor: "#000000",
                fontSize: new CVal(0.075, "sizeUnit"), // @NOTE: probably same or close to label fontSize
                offset: new CVal(0.1525, "sizeUnit"),
                textRotationCompensation: -0.025 * Math.PI // @NOTE: because the price tag drawing is wonky, price tag text needs a slight adjustment to "align"
            },

            label:
            {
                pos: new CVal(new Vector2(0.5, 0.616), "size"),
                size: new CVal(new Vector2(0.75, 0.1), "size"),
                fontSize: new CVal(0.075, "sizeUnit"),
                textColor: "#000000"
            },

            audience:
            {
                pos: new CVal(new Vector2(), "size"),
                size: new CVal(new Vector2(1.0), "size"),
                alpha: 0.5
            }

        },
    }
}