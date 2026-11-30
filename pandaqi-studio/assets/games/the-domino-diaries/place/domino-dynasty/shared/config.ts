
import { SettingType, TextConfig, TextWeight, TextStyle, Vector2, MapperPreset, CVal } from "@pandaqi/pq-game-material"
import { dominoPicker } from "../game/dominoPicker"

export const CONFIG = 
{
    _settings:
    {
        addText:
        {
            type: SettingType.CHECK,
            label: "Add Text",
            value: false,
            remark: "Adds text that explains what a tile does on the tile itself."
        },

        sets:
        {
            type: SettingType.GROUP,

            base:
            {
                type: SettingType.CHECK,
                value: true,
                label: "Base Game"
            },

            roles:
            {
                type: SettingType.CHECK,
                value: true,
                label: "Role Tiles"
            },

            goblin:
            {
                type: SettingType.CHECK,
                label: "Goblin Grandma",
                value: false,
            },

            proximity:
            {
                type: SettingType.CHECK,
                label: "Proximity Papa",
                value: false,
            },

            direction:
            {
                type: SettingType.CHECK,
                label: "Direction Daddy",
                value: false,
            },

            machine:
            {
                type: SettingType.CHECK,
                label: "Machine Mama",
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
        fileName: "Domino Dynasty",
    },

    // assets
    _resources:
    {    
        base: "/the-domino-diaries/place/domino-dynasty/assets/",
        files:
        {
            caslon:
            {
                path: "fonts/LibreCaslonText-Regular.woff2",
            },

            caslon_bold:
            {
                key: "besley",
                path: "fonts/LibreCaslonText-Bold.woff2",
                textConfig: new TextConfig({ weight: TextWeight.BOLD })
            },

            caslon_italic:
            {
                key: "besley",
                path: "fonts/LibreCaslonText-Italic.woff2",
                textConfig: new TextConfig({ style: TextStyle.ITALIC })
            },

            dumbledor:
            {
                path: "fonts/Dumbledor1.woff2",
            },

            // contains both background terrains and all path variations (normal + directed)
            terrains:
            {
                path: "terrains.webp",
                frames: new Vector2(5,3)
            },

            icons:
            {
                path: "icons.webp",
                frames: new Vector2(6,4),
            },

            // contains the backgrounds for ROLE + MISSION + EVENT tiles
            templates:
            {
                path: "templates.webp",
                frames: new Vector2(7,1),
            },

            misc:
            {
                path: "misc.webp",
                frames: new Vector2(4,1),
            },
        },
    },

    rulebook:
    {

    },

    generation:
    {
        numStartingDominoesPerPlayer: 2,
        // the picker keeps some dominoes whose two paths do not meet; this constant was never declared,
        // so that branch never ran. Value is a starting point—tune to taste.
        pathNonMatchProb: 0.2,
        numDominoes:
        {
            base: 44,
            proximity: 22,
            direction: 16,
            machine: 22,
            goblin: 16,
        },

        numMissions:
        {
            base: 26,
            proximity: 10,
            direction: 10,
            machine: 10,
            goblin: 10
        },

        percMissionRewards: 0.33,
        percMissionPenalties: 0.33,
        percMissionShush: 0.33,

        targetMissionValue: 2.5,
        targetMissionMaxError: 1,

        numMissionReqsDist:
        {
            1: 0.25,
            2: 0.5,
            3: 0.25
        },

        pathPercentageDirected: 1.0,
        pathDist:
        {
            deadend: 0.15,
            straight: 0.25,
            corner: 0.25,
            tsplit: 0.2,
            all: 0.15
        }
    },

    _material:
    {
        dominoes:
        {
            picker: () => dominoPicker,
            mapper: MapperPreset.DOMINO
        }
    },

    _drawing:
    {    
        fonts:
        {
            heading: "dumbledor",
            body: "caslon",
        },

        dominoes:
        {
            missionTemplateFrame: 5, // 0-4 are for the 5 player roles
            eventTemplateFrame: 6,

            main:
            {
                size: new CVal(new Vector2(0.65), "sizeUnit"),
                sizeCapital: new CVal(new Vector2(0.975), "sizeUnit")
            },

            mission:
            {
                fontSize: new CVal(0.062, "sizeUnit"),
                posFlavorText: new CVal(new Vector2(0.075, 0.175), "size"),
                sizeFlavorText: new CVal(new Vector2(0.835, 0.5), "size"),

                requirements:
                {
                    pos: new CVal(new Vector2(0.5, 0.48), "size"),
                    size: new CVal(new Vector2(0.195), "sizeUnit"), // this is PER icon/requirement

                    posIcon: new CVal(new Vector2(-0.38, 0), "size"), // this is RELATIVE to (0,0) in center of requirement row
                    posText: new CVal(new Vector2(0.45, 0), "size"),
                    fontSize: new CVal(0.07, "sizeUnit")
                },

                consequence:
                {
                    posHeader: new CVal(new Vector2(0.5, 0.8), "size"),
                    posText: new CVal(new Vector2(0.5, 0.885), "size"),
                    sizeText: new CVal(new Vector2(0.835, 0.185), "size"),
                    sizeHeader: new CVal(new Vector2(0.35), "sizeUnit"),
                },

                shushIcon:
                {
                    pos: new CVal(new Vector2(0.9, 0.14), "size"),
                    size: new CVal(new Vector2(0.175), "sizeUnit")
                }
            },

            events:
            {
                fontSizeHeader: new CVal(0.135, "sizeUnit"),
                posHeader: new CVal(new Vector2(0.5, 0.33), "size"),
                fontSizeBody: new CVal(0.075, "sizeUnit"),
                posBody: new CVal(new Vector2(0.5, 0.6), "size")
            },

            setText:
            {
                size: new CVal(0.075, "sizeUnit"),
                color: "#121212",
                alpha: 0.75
            },

            powerText:
            {
                fontSize: new CVal(0.0645, "sizeUnit"),
                color: "#FEFEFE",
                rectColor: "#121212",
                rectAlpha: 0.7   
            }

        },
    }
}