
import { SettingType, TextConfig, TextStyle, TextWeight, Vector2, Bounds, MapperPreset, CVal } from "@pandaqi/pq-game-material"
import { cardPicker } from "../game/cardPicker"
import { AnimalType } from "./dict"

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
                value: true,
                label: "Base Game"
            },

            busyZoo:
            {
                type: SettingType.CHECK,
                label: "Busy Zoo",
                value: false,
                remark: "A small expansion that adds special zoo cards."
            },

            wildAnimals:
            {
                type: SettingType.CHECK,
                label: "Wild Animals",
                value: false,
                remark: "An expansion that adds special animal powers."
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
        fileName: "Lucky Lions",
    },

    // assets
    _resources:
    {    
        base: "/the-luck-legends/roll/lucky-lions/assets/",
        files:
        {
            berylium:
            {
                path: "fonts/Berylium-Regular.woff2",
                loadIf: ["sets.busyZoo", "sets.wildAnimals"]
            },

            berylium_italic:
            {
                key: "berylium",
                path: "fonts/Berylium-Italic.woff2",
                textConfig: new TextConfig({ style: TextStyle.ITALIC }),
                loadIf: ["sets.busyZoo", "sets.wildAnimals"]

            },

            berylium_bold:
            {
                key: "berylium",
                path: "fonts/Berylium-Bold.woff2",
                textConfig: new TextConfig({ weight: TextWeight.BOLD }),
                loadIf: ["sets.busyZoo", "sets.wildAnimals"]
            },

            bamboo:
            {
                path: "fonts/BambooGothic-Book.woff2",
                loadIf: ["sets.expansion"]
            },

            card_templates:
            {
                path: "card-templates.webp",
                frames: new Vector2(3,1)
            },

            animals:
            {
                path: "animals.webp",
                frames: new Vector2(5,1)
            },

            misc:
            {
                path: "misc.webp",
                frames: new Vector2(4,2)
            },
        },
    },

    rulebook:
    {
        numPlayerBounds: new Bounds(2,5),
        numCardsPerPlayer: 6,
        itemSize: new Vector2(375, 525),
        zooMarketSize: 3,
        numPointsToWin: 10,
    },

    generation:
    {
        animalFreqDefaultBase: 6,
        animalFreqsBase:
        {
            [AnimalType.LION]: 9
        },
        animalFreqDefaultWild: 2,
        animalFreqsWild:
        {

        },

        peopleIconPercentage: 0.25,

        zooCardsNumBase: 26,
        zooCycleNumFreqsBase:
        {
            2: 0.05,
            3: 0.25,
            4: 0.45,
            5: 0.25,
        },

        zooCardsNumBusy: 13,
        zooCycleNumFreqsBusy:
        {
            3: 0.15,
            4: 0.35,
            5: 0.5
        },

        zooCardScoreFreqs:
        {
            1: 0.4,
            2: 0.4,
            3: 0.2
        }
    },

    _material:
    {
        cards:
        {
            itemSize: new Vector2(375, 525),
            picker: () => cardPicker,
            mapper: MapperPreset.CARD
        }
    },

    _drawing:
    {
        fonts:
        {
            heading: "bamboo",
            body: "berylium"
        },

        cards:
        {
            zooBackgroundColor: "#197714",
            animalBackgroundColor: "#cc7020",
            backgroundTextureAlpha: 0.5,

            cycle:
            {
                startingAngle: 0,
                pos: new CVal(new Vector2(0.5), "size"),
                size: new CVal(new Vector2(0.75), "sizeUnit"),
                animalRadius: new CVal(0.3, "sizeUnit"), // should be slightly smaller than 0.5*size
                iconDims: new CVal(new Vector2(0.175), "sizeUnit"),
                peopleIconDims: new CVal(new Vector2(0.2), "sizeUnit"),
                rotateAnimals: false,
            },

            score:
            {
                fontSize: new CVal(0.13, "sizeUnit"),
                textBoxPos: new CVal(new Vector2(0.795, 0.1375), "size"),
                textColor: "#023d00"
            },

            power:
            {
                textBoxPos: new CVal(new Vector2(0.5, 0.85), "size"),
                textBoxDims: new CVal(new Vector2(0.85), "sizeUnit"),
                textDims: new CVal(new Vector2(0.75, 0.25), "size"), // should be slightly smaller than textBoxDims
                fontSize: new CVal(0.05, "sizeUnit"),
                textColor: "#FFFFFF"
            },

            animal:
            {
                iconPos: new CVal(new Vector2(0.5), "size"),
                iconDims: new CVal(new Vector2(0.5), "sizeUnit")
            }
        },
    },
}