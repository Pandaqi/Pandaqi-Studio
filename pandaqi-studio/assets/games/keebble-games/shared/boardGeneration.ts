
import { getSetting, rand } from "@pandaqi/pq-game-material";import { Color, MaterialVisualizer, Vector2, TextConfig, shuffle, getWeighted, Rectangle, ResourceGroup, LayoutOperation, ResourceShape, Line, ResourceText, StrokeAlign, DropShadowEffect } from "@pandaqi/pq-game-material"
import Cell from "./cell"
import { CONFIG } from "./config"
import { KEEBBLE_TYPES } from "./dict"
import Edge from "./edge"

export const boardPicker = () : BoardGeneration =>
{
	return new BoardGeneration();
}

interface GenerationData
{
	walls?: any[],
	cellsFlat?: Cell[],
	cells?: Cell[][]
}

export class BoardGeneration
{
	cfg: Record<string,any>
	gen: GenerationData
	playerColors: Color[]
	baseCellBackgroundHue: number

	constructor()
	{
		this.setup()
		this.generate();
	}

	async draw(vis:MaterialVisualizer) : Promise<HTMLCanvasElement>
	{
		const group = vis.prepareDraw();

		const cfg = CONFIG;
		this.baseCellBackgroundHue = rand() * 360;
		cfg.cellSizeX = vis.size.x / cfg.numCellsX;
		cfg.cellSizeY = vis.size.y / cfg.numCellsY;
		cfg.cellSize = new Vector2(cfg.cellSizeX, cfg.cellSizeY);
		cfg.cellSizeUnit = Math.min(cfg.cellSizeX, cfg.cellSizeY);

		cfg.spriteSize = cfg.cellSizeUnit - 2 * cfg.spriteMargin;
		cfg.letterFontSize = cfg.cellSizeUnit - 2*cfg.letterMargin;
		cfg.maxLetterStrokeOffset = 0.12*cfg.letterFontSize;
		cfg.handFontSize = 0.25*cfg.letterFontSize;

		// Text configs
		cfg.letterTextConfig = new TextConfig({
			font: cfg.fontFamily,
			size: cfg.letterFontSize
		}).alignTopLeft()

		cfg.handTextConfig = new TextConfig({
			font: cfg.fontFamily,
			size: cfg.handFontSize
		}).alignTopLeft()

		this.visualizeBackground(vis, group);
		this.visualizeGrid(vis, group);
		this.visualizeCells(vis, group);
		this.visualizeWalls(vis, group);
		return await vis.finishDraw(group);
	}

	setup()
	{
		const cfg = CONFIG;
		if(getSetting("expansions.scrabbleScoring", cfg))
		{
			cfg.showLetterValues = true;
		}

		if(cfg._game.fileName == "Keebble: Knickknack") 
		{ 
			cfg.createStartingHands = false; 
			cfg.addStartingCell = false;
			cfg.showLetterValues = true;
		}

		cfg.spriteAlpha = 1.0;
		if(cfg.forPrinting) { cfg.spriteAlpha = 0.3; }

		// @NOTE: My setting-enum shortcode automatically lowercases the values; nice, but should not forget this
		if(cfg.boardSize == "small") 
		{ 
			cfg.numCellsY = 4;
			cfg.backpackGridSize.x -= 1;
		}

		if(cfg.boardSize == "large") 
		{
			cfg.numCellsX = 16;
			cfg.backpackGridSize.x += 1;
			cfg.backpackGridSize.y += 1;
		}

		cfg.totalNumCells = cfg.numCellsX * cfg.numCellsY;

		this.createFullLetterDictionary(cfg);
		this.determinePlayerColors(cfg);
		this.createExpansionSetup(cfg);
	}

	createFullLetterDictionary(cfg)
	{
		let obj = {};
		cfg.letterDictionary = obj;

		for(const [letter, score] of Object.entries(cfg.scrabbleScores))
		{
			obj[letter] = {
				score: score,
				// @ts-ignore
				prob: (1.0 / score)
			}
		}
	}

	    determinePlayerColors(cfg)
	{
		const colors = [];

		// settings live under _settings now; `numPlayers` is the shared name, `playerCount` is the
		// Keebble board's older key
		const numPlayers = getSetting("numPlayers", cfg) ?? getSetting("playerCount", cfg) ?? 4;
		const hueDistBetweenPlayers = 360.0 / numPlayers;
		for(let i = 0; i < numPlayers; i++)
		{
			const hue = i*hueDistBetweenPlayers;
			const col = new Color(hue, 70, 70);
			colors.push(col);
		}

		this.playerColors = colors;
	}

	createExpansionSetup(cfg)
	{
		// Celldance needs the special cells, so reading them through the settings API also keeps the
		// checkbox in sync (the old code read a V1 top-level object that no longer exists).
		if(getSetting("expansions.cellDance", cfg))
		{
			const specialCells = cfg._settings?.expansions?.specialCells;
			if(specialCells) { specialCells.value = true; }
		}

		const typesCopy = structuredClone(cfg.typesOriginal);
		cfg.types = typesCopy;
		for(const [type,data] of Object.entries(typesCopy as Record<string, any>))
		{
			const needsExpansion = data.expansion;
			if(!needsExpansion) { continue; }

			const expansionIncluded = getSetting("expansions." + data.expansion, cfg);
			if(expansionIncluded) { continue; }

			delete typesCopy[type];
		}
	}

	generate()
	{
		this.gen = {};

		const [cells, cellsFlat] = this.getAllCells();
		this.gen.cells = cells;
		this.gen.cellsFlat = cellsFlat;
		
		this.pickStartingCell();
		this.assignRandomStartingHands();
		this.placeRandomLetters();
		this.placeRandomSpecialCells();
		this.placeWalls();
	}

	placeWalls()
	{
		this.gen.walls = [];

		if(!getSetting("addWalls", CONFIG)) { return; }

		const edges = this.getAllEdges();
		shuffle(edges);
		const min = CONFIG.numWalls.min * edges.length;
		const max = CONFIG.numWalls.max * edges.length;
		const numWalls = Math.floor( rand() * (max - min) + min);
		
		for(let i = 0; i < numWalls; i++)
		{
			this.gen.walls.push(edges.pop());
		}
	}

	getCenterCells()
	{
		const cX1 = Math.floor(0.5 * CONFIG.numCellsX);
		const cX2 = Math.ceil(0.5 * CONFIG.numCellsX);
		const cY1 = Math.floor(0.5 * CONFIG.numCellsY);
		const cY2 = Math.ceil(0.5 * CONFIG.numCellsY);

		return [
			this.gen.cells[cX1][cY1],
			this.gen.cells[cX2][cY1],
			this.gen.cells[cX2][cY2],
			this.gen.cells[cX1][cY2]
		]
	}

	getEdgeCells()
	{
		const arr = [];
		for(const cell of this.gen.cellsFlat)
		{
			if(cell.x == 0 || cell.x == (CONFIG.numCellsX-1)) { arr.push(cell); }
			else if(cell.y == 0 || cell.y == (CONFIG.numCellsY-1)) { arr.push(cell); }
		}
		return arr;
	}

	pickStartingCell()
	{
		if(!CONFIG.addStartingCell) { return; }

		const centerCells = this.getCenterCells();
		shuffle(centerCells);
		centerCells.pop().setType("start");
	}

	getAllCells()
	{
		const grid = [];
		
		for(let x = 0; x < CONFIG.numCellsX; x++)
		{
			grid[x] = [];

			for(let y = 0; y < CONFIG.numCellsY; y++)
			{
				grid[x][y] = new Cell(x,y);
			}
		}

		return [grid, grid.flat()];
	}

	getAllEdges()
	{
		const edges = [];
		for(let x = 1; x < CONFIG.numCellsX; x++)
		{
			for(let y = 1; y < CONFIG.numCellsY; y++)
			{
				const pos = new Vector2(x, y);
				
				if(y < (CONFIG.numCellsY-1)) 
				{
					const posDown = new Vector2(x, y + 1);
					edges.push(new Edge(pos, posDown, 0.0))
				}
				
				if(x < (CONFIG.numCellsX-1))
				{
					const posRight = new Vector2(x + 1, y);
					edges.push(new Edge(pos, posRight, 0.5*Math.PI))
				}
			}
		}

		return edges;
	}

	getEmptyCells()
	{
		const list = this.gen.cellsFlat;
		const arr = [];
		for(let i = 0; i < list.length; i++)
		{
			if(!list[i].isEmpty()) { continue; }
			arr.push(list[i]);
		}
		return arr;
	}

	getFixedScore(letter:string)
	{
		return CONFIG.letterDictionary[letter].score;
	}

	getRandomLetter()
	{
		return getWeighted(CONFIG.letterDictionary);
	}

	getTotalForKey(obj, key)
	{
		let sum = 0;
		for(const [elem, val] of Object.entries(obj))
		{
			// @ts-ignore
			if(!(key in val)) { val[key] = 1.0; }
			sum += val[key];
		}
		return sum;
	}

	getRandomType()
	{
		return getWeighted(CONFIG.types);
	}

	scaleToBoardSize(val:number)
	{
		return val * CONFIG.totalNumCells;
	}

	placeRandomLetters()
	{
		const max = this.scaleToBoardSize(CONFIG.numLetters.max);
		const min = this.scaleToBoardSize(CONFIG.numLetters.min);
		const numLetters = Math.floor(rand() * (max - min) + min);
		const letters = [];
		for(let i = 0; i < numLetters; i++)
		{
			letters.push(this.getRandomLetter());
		}

		const locations = this.getEmptyCells();
		shuffle(locations);
		while(letters.length)
		{
			const cell = locations.pop();
			cell.setLetter(letters.pop());
			this.removeNeighbors(cell, locations);
		}		
	}

	placeRandomSpecialCells()
	{
		if(!getSetting("expansions.specialCells", CONFIG)) { return; }

		const max = this.scaleToBoardSize(CONFIG.numSpecial.max);
		const min = this.scaleToBoardSize(CONFIG.numSpecial.max);
		const numCells = Math.floor(rand() * (max - min) + min);
		const types = [];
		for(let i = 0; i < numCells; i++)
		{
			types.push(this.getRandomType());
		}

		const locations = this.getEmptyCells();
		shuffle(locations);
		while(types.length && locations.length)
		{
			const cell = locations.pop();
			cell.setType(types.pop());
			this.removeNeighbors(cell, locations);
		}
	}

	removeNeighbors(cell:Cell, list:Cell[])
	{
		let removed = 0;
		for(let i = 0; i < list.length; i++)
		{
			const l = list[i];
			if(!cell.isNeighborWith(l)) { continue; }
			list.splice(i, 1);
			removed++;
			if(removed >= CONFIG.disallowedNeighborsOnPlacement) { break; }
		}
	}

	getRandomStartHand(size:number)
	{
		const hand = [];
		for(let i = 0; i < size; i++)
		{
			hand.push(this.getRandomLetter());
		}
		return hand;
	}

	assignRandomStartingHands()
	{
		if(!CONFIG.createStartingHands) { return; }

		const min = CONFIG.startHandSize.min;
		const max = CONFIG.startHandSize.max;
		const size = Math.floor(rand() * (max - min) + min);

		const numPlayers = getSetting("numPlayers", CONFIG) ?? getSetting("playerCount", CONFIG) ?? 4;
		const hands = [];
		for(let i = 0; i < numPlayers; i++)
		{
			hands.push(this.getRandomStartHand(size));
		}

		const locations = this.getEdgeCells();
		shuffle(locations);
		while(hands.length)
		{
			const c = locations.pop();
			const h = hands.pop();
			const playerNum = hands.length;
			c.setHand(playerNum, h)
			this.removeNeighbors(c, locations);
		}
	}

	cellToRect(c:Cell, randomness = 0) : Rectangle
	{
		const pixelPos = this.toPixelPos(c.getPos());
		const pixelSize = CONFIG.cellSize;

		if(c.hasHand()) { randomness = 0; }
		const wonkyOffset = this.getWonkyOffset(randomness);
		pixelPos.add(wonkyOffset);

		return new Rectangle().fromTopLeft(pixelPos, pixelSize);
	}

	edgeToCenterPos(e:Edge)
	{
		return this.toPixelPos( e.getCenterPos() );
	}

	getCellBackgroundColor(c:Cell = undefined) : Color
	{
		if(c)
		{
			if(c.hasHand()) { return this.playerColors[c.getPlayerNum()]; }
			if(c.getType()) { return CONFIG.types[c.getType()].col; }
		}
		
		const baseHue = this.baseCellBackgroundHue;
		const hue = baseHue + (rand()-0.5)*CONFIG.cellBackgroundHueVariation;
		return new Color(hue, 30, 80);
	}

	visualizeBackground(vis:MaterialVisualizer, group:ResourceGroup)
	{
		if(vis.inkFriendly) { return; }

		const cells = this.gen.cellsFlat.slice();
		shuffle(cells);
		const randOffset = CONFIG.baseCellBackgroundRandomness * CONFIG.cellSizeUnit;

		const bgRect = new Rectangle().fromTopLeft(Vector2.ZERO, vis.size);
		const op = new LayoutOperation({
			fill: this.getCellBackgroundColor()
		});
		group.add(new ResourceShape(bgRect), op);
		
		for(const cell of cells)
		{
			const rect = this.cellToRect(cell, randOffset);
			const col = this.getCellBackgroundColor(cell);
			const op = new LayoutOperation({
				fill: col
			})
			group.add(new ResourceShape(rect), op);
		}
	}

	visualizeGrid(vis:MaterialVisualizer, group:ResourceGroup)
	{
		// vertical lines
		const lw = CONFIG.lineWidth;
		const col = CONFIG.gridColor;
		const alpha = CONFIG.gridAlpha;
		const op = new LayoutOperation({
			stroke: col,
			strokeWidth: lw,
			alpha: alpha,
		})

		for(let x = 1; x < CONFIG.numCellsX; x++)
		{
			const xPixels = x * CONFIG.cellSizeX;
			const line = new Line(new Vector2(xPixels, 0), new Vector2(xPixels, vis.size.y));
			group.add(new ResourceShape(line), op);
		}

		// horizontal lines
		for(let y = 1; y < CONFIG.numCellsY; y++)
		{
			const yPixels = y * CONFIG.cellSizeY;
			const line = new Line(new Vector2(0, yPixels), new Vector2(vis.size.x, yPixels));
			group.add(new ResourceShape(line), op);
		}
	}

	toPixelPos(pos:Vector2) : Vector2
	{
		return new Vector2(CONFIG.cellSizeX * pos.x, CONFIG.cellSizeY * pos.y);
	}

	toCenteredPixelPos(pos:Vector2)
	{
		return this.toPixelPos(pos.clone().add(new Vector2(0.5)));
	}

	toOffsetPixelPos(startPos:Vector2, offsetPos:Vector2, cellSize:Vector2)
	{
		return new Vector2(
			startPos.x + offsetPos.x * cellSize.x,
			startPos.y + offsetPos.y * cellSize.y
		);
	}

	visualizeCells(vis:MaterialVisualizer, group:ResourceGroup)
	{
		const cells = this.gen.cellsFlat.slice();

		while(cells.length)
		{
			const c = cells.pop();

			this.visualizeLetter(vis, group, c);
			this.visualizeHand(vis, group, c);
			this.visualizeType(vis, group, c);
		}
	}

	getFrameForType(type:string)
	{
		return CONFIG.types[type].frame;
	}

	getWonkyOffset(maxOffset = 100, cutoff = 0.66) : Vector2
	{
		let randAngle = rand() * 2 * Math.PI;
		let randValue = cutoff + rand()*(1.0 - cutoff);
		let dist = randValue * maxOffset;
		return new Vector2(
			Math.cos(randAngle) * dist,
			Math.sin(randAngle) * dist
		);
	}

	visualizeLetter(vis:MaterialVisualizer, group:ResourceGroup, c:Cell)
	{
		if(!c.getLetter()) { return; }
		const pixelPos = this.toCenteredPixelPos(c.getPos());
		const letter = c.getLetter().toUpperCase();

		const randOffset = this.getWonkyOffset(CONFIG.maxLetterStrokeOffset);
		const resText = new ResourceText({ text: letter, textConfig: CONFIG.letterTextConfig });
		const textDims = new Vector2(3*CONFIG.letterTextConfig.size);
		const op = new LayoutOperation({
			pos: pixelPos,
			size: textDims,
			fill: "#FFFFFF",
			stroke: "#000000",
			strokeWidth: 12, // trying to match the thickness of the sprite strokes
			strokeAlign: StrokeAlign.OUTSIDE,
			effects: [new DropShadowEffect({ offset: randOffset.scale(0.5), color: "#00000099", blur: 0 })]
		})
		group.add(resText, op);

		if(CONFIG.showLetterValues)
		{
			const txt = this.getFixedScore(c.getLetter());
			const posBottomRight = this.toPixelPos(c.getPos().add(new Vector2(0.85)));
			const resText = new ResourceText({ text: txt, textConfig: CONFIG.handTextConfig });
			const op = new LayoutOperation({
				pos: posBottomRight,
				fill: "#000000"
			})
			group.add(resText, op);
		}
	}

	visualizeHand(vis:MaterialVisualizer, group:ResourceGroup, c:Cell)
	{
		if(!c.hasHand()) { return; }

		const startPos = this.toPixelPos(c.getPos());
		const w = CONFIG.backpackGridSize.x;
		const h = CONFIG.backpackGridSize.y;

		const cellX = (CONFIG.cellSizeX / w);
		const cellY = (CONFIG.cellSizeY / h);
		const backpackCellSize = new Vector2(cellX, cellY);

		const displayAsGrid = getSetting("expansions.tinyBackpacks", CONFIG)
		if(displayAsGrid)
		{
			const col = CONFIG.backpackGridColor;
			const alpha = CONFIG.backpackGridAlpha;
			const lw = CONFIG.backpackLineWidth;

			const op = new LayoutOperation({
				stroke: col,
				strokeWidth: lw,
				alpha: alpha
			});

			// vertical lines
			for(let x = 1; x < w; x ++)
			{
				const pixelX = startPos.x + cellX * x;
				const line = new Line(new Vector2(pixelX, startPos.y), new Vector2(pixelX, startPos.y + CONFIG.cellSize.y));
				group.add(new ResourceShape(line), op);
			}

			// horizontal lines
			for(let y = 1; y < h; y ++)
			{
				const pixelY = startPos.y + cellY * y;
				const line = new Line(new Vector2(startPos.x, pixelY), new Vector2(startPos.x + CONFIG.cellSizeX, pixelY));
				group.add(new ResourceShape(line), op);
			}
		}

		// place letters from top left into those cells
		const displayLettersAsGrid = displayAsGrid || CONFIG.forPrinting
		const textDims = new Vector2(CONFIG.cellSizeX, 2*CONFIG.handTextConfig.size);
		if(displayLettersAsGrid)
		{
			const hand = c.getHand();
			for(let i = 0; i < hand.length; i++)
			{
				const col = (i % w);
				const row = Math.floor(i / w);
				const offsetPos = new Vector2( (col+0.5), (row+0.5) );
				const pixelPos = this.toOffsetPixelPos(startPos, offsetPos, backpackCellSize);

				const resText = new ResourceText({ text: hand[i], textConfig: CONFIG.handTextConfig });
				const op = new LayoutOperation({
					pos: pixelPos,
					size: textDims,
					fill: "#000000"
				})
				group.add(resText, op);
			}

			return;
		}

		// otherwise, place centered
		const pixelPos = this.toCenteredPixelPos(c.getPos());
		const txt = c.getHandAsText();
		const resText = new ResourceText({ text: txt, textConfig: CONFIG.handTextConfig });
		const op = new LayoutOperation({
			pos: pixelPos,
			size: textDims,
			fill: "#000000"
		});
		group.add(resText, op);
	}

	visualizeType(vis:MaterialVisualizer, group:ResourceGroup, c:Cell)
	{
		if(!c.getType()) { return; }
		
		const pixelPos = this.toCenteredPixelPos(c.getPos());
		const resSpecial = vis.getResource("special_cells");
		const op = new LayoutOperation({
			pos: pixelPos,
			size: new Vector2(CONFIG.spriteSize),
			alpha: CONFIG.spriteAlpha,
			frame: this.getFrameForType(c.getType())
		});
		group.add(resSpecial, op);
	}

	visualizeWalls(vis:MaterialVisualizer, group:ResourceGroup)
	{
		const resSpecial = vis.getResource("special_cells");

		for(const wall of this.gen.walls)
		{
			const pixelPos = this.edgeToCenterPos(wall);
			const op = new LayoutOperation({
				pos: pixelPos,
				size: new Vector2(CONFIG.spriteSize),
				rot: wall.getRotation(),
				frame: KEEBBLE_TYPES.wall.frame
			});
			group.add(resSpecial, op);
		}
	}
}

