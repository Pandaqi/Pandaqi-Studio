import { CONFIG_NAIVIGATION_SHARED } from "games/naivigation/shared/configShared";
import { TerrainType } from "games/naivigation/shared/dictShared";
import { cardPicker, tilePicker } from "../game/generators";
import { SettingType, Vector2, CVal, Bounds, mergeObjects } from "@pandaqi/pq-game-material";
import type { GameConfigGame } from "@pandaqi/pq-game-material";

export const CONFIG = 
{
    _settings:
    {
        addTextOnTiles:
        {
            type: SettingType.CHECK,
            remark: "Map tiles explain themselves with text on them.",
            label: "Add text on tiles",
            value: false,
        },

        vehiclesAsPawns:
        {
            type: SettingType.CHECK,
            value: true,
            label: "Create vehicles as pawns",
            remark: "If enabled, you can fold the vehicle to place it on the board standing up." 
        },

        sets:
        {
            type: SettingType.GROUP,

            vehicleTiles:
            {
                type: SettingType.CHECK,
                value: true,
                label: "Vehicle Pawns",
            },

            mapTiles:
            {
                type: SettingType.CHECK,
                value: true,
                label: "Map Tiles",
            },

            vehicleCards:
            {
                type: SettingType.CHECK,
                value: true,
                label: "Vehicle Cards",
            },

            specialCards:
            {
                type: SettingType.CHECK,
                value: true,
                label: "Special Cards",
                remark: "Refers to the (unique) health, time, GPS, or action cards for this game."
            },
        },
        
        expansions:
        {
            type: SettingType.GROUP,

            supertilesSlipstreams:
            {
                type: SettingType.CHECK,
                label: "Supertiles & Slipstreams",
                value: false,
            },

            windstormsWeather:
            {
                type: SettingType.CHECK,
                label: "Windstorms & Weather",
                value: false,
            },

            islandsTreasures:
            {
                type: SettingType.CHECK,
                label: "Islands & Treasures",
                value: false,
            },

            piratesCannons:
            {
                type: SettingType.CHECK,
                label: "Pirates & Cannons",
                value: false,
            },
        }
    },

    _debug:
    {
        filterAssets: [], // @DEBUGGING (should be empty)
        omitFile: false, // @DEBUGGING (should be false)
        singleDrawPerType: false, // @DEBUGGING (should be false)
        onlyGenerate: false, // @DEBUGGING (should be false)
    },

    // typed so the entry can attach the resource loader it builds (a rulebook page has no loadGame to do it)
    _game:
    {
        fileName: "Naivigation: Singing Sails",
    } as GameConfigGame,

    // assets
    _resources:
    {    
        base: "/naivigation/visit/singing-sails/assets/",
        files:
        {
            misc:
            {
                path: "misc.webp",
                frames: new Vector2(5,2)
            },

            vehicle_cards:
            {
                path: "vehicle-cards.webp",
                frames: new Vector2(5,2)
            },

            map_tiles:
            {
                path: "map-tiles.webp",
                frames: new Vector2(8,2)
            },

            weather_cards:
            {
                path: "weather-cards.webp",
                frames: new Vector2(7,1)
            },

            terrains:
            {
                loadIf: ["sets.mapTiles", "expansions.supertilesSlipstreams", "expansions.islandsTreasures", "expansions.piratesCannons"]
            }
        },
    },

    generation:
    {
        percentageEnemyIcon: 0.125,
        percentageWaterCurrent: 0.35,
        numCardsPerWeatherType: 2,
        
        terrainDist:
        {
            [TerrainType.NONE]: { perc: 0, filterCollectibles: "include" },
            [TerrainType.SEA]: { perc: 0.55, filterCollectibles: "exclude" },
            [TerrainType.GRASS]: { perc: 0.45, filterCollectibles: "exclude", filterInclude: ["empty"] }, // this basically forces all special types to be on water tiles
        },

        tiles:
        {
            custom:
            {
                windBounds: new Bounds(0,4),
                numTreasures: 10
            }
        }
    },

    _material:
    {
        cards:
        {
            picker: () => cardPicker
        },

        tiles: 
        {
            picker: () => tilePicker
        }
    },

    _drawing:
    {
        cards:
        {
            weather:
            {
                fontSize: new CVal(0.25, "sizeUnit")
            }
        },

        tiles:
        {
            enemyIcon:
            {
                pos: new CVal(new Vector2(0.1), "sizeUnit"),
                size: new CVal(new Vector2(0.175), "sizeUnit")
            },

            waterCurrent:
            {
                size: new CVal(new Vector2(1.0), "size"),
                textPos: new CVal(new Vector2(0.5), "size"),
                fontColor: "#000000",
                fontSize: new CVal(0.4, "sizeUnit")
            },

            treasure:
            {
                fontSize: new CVal(0.053, "sizeUnit"),
                textBoxDims: new CVal(new Vector2(0.7, 0.33), "size"),
                conditionPos: new CVal(new Vector2(0.5, 0.41), "size"),
                bonusPos: new CVal(new Vector2(0.5, 0.72), "size"),
                iconOffset: new CVal(new Vector2(0.125, 0.135), "size"),
                harborIconSize: new CVal(new Vector2(0.1), "sizeUnit")
            },

            custom:
            {
                fontSize: new CVal(0.3, "sizeUnit"),
                strokeWidth: new CVal(0.08, "tiles.custom.fontSize"),
            }
        }
    }
}

mergeObjects(CONFIG, CONFIG_NAIVIGATION_SHARED, false);