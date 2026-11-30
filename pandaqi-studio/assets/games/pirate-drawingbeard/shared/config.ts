import { seedRandom, SettingType, Vector2, getSetting } from "@pandaqi/pq-game-material";
import type { GameConfigGame } from "@pandaqi/pq-game-material";
import { TILE_DICT, DISCRETE_LISTS } from "../game/dict" 

export const CONFIG =  
{
	_settings:
	{
		playerCount:
		{
			type: SettingType.NUMBER,
			min: 1,
			max: 6,
			value: 4
		},

		useRealMaterial:
		{
			type: SettingType.CHECK,
			label: "Use Real Material",
			value: false,
			remark: "Enable if you're reusing the printed out material sheet."
		},

		createPremadeGame:
		{
			type: SettingType.CHECK,
			label: "Create PDF",
			value: false,
			remark: "Downloads a PDF with a board and hint cards for offline play."
		},

		fastGeneration:
		{
			type: SettingType.CHECK,
			label: "Fast Generation",
			value: false,
			remark: "Produces a game much faster, but can lead to more unfair or chaotic games"
		},

		hints:
		{
			type: SettingType.GROUP,

			rotation:
			{
				type: SettingType.CHECK,
				label: "Rotation Hints",
				value: false,
			},

			special:
			{
				type: SettingType.CHECK,
				label: "Special Hints",
				value: false,
			},

			symbols:
			{
				type: SettingType.CHECK,
				label: "Symbol Hints",
				value: false,
			},

			networks:
			{
				type: SettingType.CHECK,
				label: "Network Hints",
				remark: "Not playable with real/reused material.",
				value: false,
			},

			multiHints:
			{
				type: SettingType.CHECK,
				label: "Multi Hints",
				remark: "Players receive 1 hint by default. This allows up to 3. Can make generation faster.",
				value: false,
			},

			advancedHints:
			{
				type: SettingType.CHECK,
				label: "Advanced Hints",
				remark: "Adds many types of hints that are really hard to figure out.",
				value: false,
			}

		}
	},

	size: new Vector2(297*3.8, 210*3.8),

	// typed so the entry can attach the renderer + resource loader it builds: this game brings its own
	// renderer and PDF code
	_game: {} as GameConfigGame,

	_resources:
	{
		base: "/pirate-drawingbeard/assets/",
		files:
		{
			tile_types:
			{
				path: "tile_types.webp",
				frames: new Vector2(8,2)
			},
		
			tile_types_inkfriendly:
			{
				path: "tile_types_inkfriendly.webp",
				frames: new Vector2(8,2)
			},
		
			symbols:
			{
				path: "symbols.webp",
				frames: new Vector2(4,1)
			},
		
			symbols_inkfriendly:
			{
				path: "symbols_inkfriendly.webp",
				frames: new Vector2(4,1)
			},
		
			hint_cards:
			{
				path: "hint_cards.webp",
				frames: new Vector2(2,1)
			},
		
			// @TODO: the assets below are ALSO used by hint visualizer, but they grab it through the phaser instance---this will BREAK DOWN once I remove the Phaser dependency entirely!!!
			hint_base:
			{
				path: "hint_base.webp",
				frames: new Vector2(8,8)
			},
		
			hint_base_inkfriendly:
			{
				path: "hint_base_inkfriendly.webp",
				frames: new Vector2(8,8)
			},
		
			hint_tile_type:
			{
				path: "hint_tile_type.webp",
				frames: new Vector2(8,2)
			},
		
			hint_tile_type_inkfriendly:
			{
				path: "hint_tile_type_inkfriendly.webp",
				frames: new Vector2(8,2)
			},
		
			hint_quadrant:
			{
				path: "hint_quadrant.webp",
				frames: new Vector2(4,1)
			},
		
			hint_quadrant_inkfriendly:
			{
				path: "hint_quadrant_inkfriendly.webp",
				frames: new Vector2(4,1)
			},
		
			hint_bearings:
			{
				path: "hint_bearings.webp",
				frames: new Vector2(4,1)
			},
		
			hint_bearings_inkfriendly:
			{
				path: "hint_bearings_inkfriendly.webp",
				frames: new Vector2(4,1)
			},
		
			hint_symbols:
			{
				path: "hint_symbols.webp",
				frames: new Vector2(4,1)
			},
		
			hint_symbols_inkfriendly:
			{
				path: "hint_symbols_inkfriendly.webp",
				frames: new Vector2(4,1)
			},
		},
	},

	seed: '',
	fontFamily: "chelsea",
	playerCount: 4,
	addBot: false,
	numGens: 0,

	debugging: false, // @DEBUGGING (should be false)
	debugHintText: true,
	debugTreasureLocation: true,
	useInterface: true, // @DEBUGGING (should be true)

	invertHintGrid: true,

	generateMap: true,
	generateHints: true,

	pixelwidth: 0,
	pixelheight: 0,
	width: 8,
	height: 4,

	minHintsPerPlayer: 1,
	maxHintsPerPlayer: 1,
	minImpactPerHint: 3,

	minTilesLeftPerHint: 10, // when viewing the hint on its own, how many tiles does it leave/remove on the full map?
	minTilesRemovedPerHint: 3,

	cellSize: 100,
	oX: 0,
	oY: 0,
	totalTileCount: 0,

	rng: {} as Record<string,any>,

	typesIncluded: [],

	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
	waterOnlyAtEdges: true,

	initialize(game:any)
	{
		// read the settings the framework collected (V1 kept them in localStorage and passed the parsed object in here)
		const setting = (path:string) => getSetting(path, CONFIG);

		this.seed = setting("defaults.seed") ?? "";
		this.playerCount = setting("playerCount") ?? 4;
		this.addBot = (this.playerCount <= 2);
		if(this.addBot) { this.playerCount += 1; }

		this.pixelwidth = game.visualizer.size.x;
    	this.pixelheight = game.visualizer.size.y;

		this.expansions = {
			rot: setting("hints.rotation") ?? false,
			networks: setting("hints.networks") ?? false,
			symbols: setting("hints.symbols") ?? false,
			special: setting("hints.special") ?? false,
		}

		this.maxHintsPerPlayer = 1;
		if(setting("hints.multiHints")) { this.maxHintsPerPlayer = 3; }
		if(this.addBot) { this.maxHintsPerPlayer = Math.max(this.maxHintsPerPlayer, 3); }

		this.advancedHints = setting("hints.advancedHints");
		this.inkFriendly = game.visualizer.inkFriendly;
		this.useRealMaterial = setting("useRealMaterial");
		this.createPremadeGame = setting("createPremadeGame");
		if(this.createPremadeGame) { this.useInterface = true; }

		this.fastGeneration = setting("fastGeneration");
		if(this.fastGeneration) 
		{ 
			this.minImpactPerHint = 1; 
			this.maxHintsPerPlayer = Math.max(this.maxHintsPerPlayer, 3); 
			this.minTilesLeftPerHint = 7;
		}

		this.typesIncluded = Object.keys(TILE_DICT).slice();

    	if(this.useInterface) { this.debugging = false; }

    	this.cellSize = Math.min(Math.floor(this.pixelwidth/this.width), Math.floor(this.pixelheight/this.height))

    	this.oX = (this.pixelwidth - this.width*this.cellSize) * 0.5;
    	this.oY = (this.pixelheight - this.height*this.cellSize) * 0.5;

    	this.totalTileCount = (this.width * this.height);

    	// Dynamically set all options for row/column
    	const columns = [];
    	for(let i = 0; i < this.width; i++) 
		{
    		columns.push(this.alphabet[i]);
    	}
    	DISCRETE_LISTS.column = columns;

    	const rows = [];
    	for(let i = 0; i < this.height; i++)
    	{
    		rows.push(i);
    	}
    	DISCRETE_LISTS.row = rows;
	},

	createRandomNumberGenerators(finalSeed:string, randomSeed:string)
	{
		this.rng = {};
		this.rng.general = seedRandom(finalSeed + "-general");
		this.rng.map = seedRandom(finalSeed + "-map");
		this.rng.hints = seedRandom(finalSeed + "-hints-" + randomSeed);
		this.rng.actions = seedRandom(finalSeed + "-actions");
	},

	getImageIDFromHint(hint)
	{
		return hint.id + "_" + hint.numericID;
	},
};