import { Color } from "../color/color";
import type { LayoutOperation } from "../layoutOperation";
import type { PaintedStyle } from "../operation/styleOperation";
import { StrokeAlign } from "../values";
import type { Path } from "../../geometry/path";
import type { ResourceShape } from "./resourceShape";

// Merging a run of shapes into ONE fill call.
//
// A page can contain thousands of primitives that differ only in geometry: the terrain of a board, the
// route network of Timely Transports, the rivers of Kangaruse. Drawing them one by one costs a state
// change and a path allocation each; drawing a consecutive run of them as a single Path2D costs one.
//
// The merged call is only *exactly* the same picture under a few conditions, so this module is written as
// a whitelist rather than a "looks similar" heuristic:
//
//  - the shape may only fill (see MERGE_STROKES below);
//  - the colour is a plain `Color`, not a gradient or pattern: those are anchored to the canvas or to the
//    shape's own box, and a merged path has neither;
//  - the colour and the operation are fully opaque (`alpha` and colour alpha both 1). Two translucent
//    fills of the same colour blend twice where they overlap, a merged path blends once;
//  - nothing that composites the element as a unit is involved (effects, mask, clip, tint, debug overlay,
//    a non-default alpha/blend mode) - those need their own surface anyway;
//  - the transform is a pure translation. Stroke width, dashes and antialiasing are applied in the
//    transform's space, so painting the merged path at identity is only correct when nothing is scaled,
//    rotated or skewed. Shapes placed with `pos` only (the normal board layout) qualify;
//  - and the members of a run must not touch each other: see `runAcceptsShape`. Two shapes that share an
//    edge are *not* interchangeable with one merged path, because the shared edge is antialiased twice
//    when they are drawn separately and once when they are merged - which changes pixels by up to dozens
//    of levels wherever the fill meets a different colour.
//
// Runs are formed from *consecutive* children in final draw order, so the merged call paints at exactly the
// same point in the stack; and since every member is opaque, the same colour, and clear of every other
// member, the order *within* the run cannot be seen.
//
// Everything a run needs to compare itself with the next child is a number or a reference, never a
// formatted colour string: this test runs for every child of every group, and building keys like
// "s|#000000|1.5|solid|1" per shape made whole boards measurably slower than not batching at all.
//
// A run also stores a *snapshot* of its style and of its first shape's position instead of reading them
// back from the operation when it flushes: games routinely share one operation object between many
// children and move it between `group.add()` calls, so by flush time that object describes the NEXT child.
// It also means a run of exactly one shape never has to build a Path2D at all - which matters, because
// most runs on a real board are one shape long.

const TRANSLATION_ONLY:number[] = [1, 0, 0, 1];

// A merged path that covers most of the canvas rasterizes worse than the many small paths it replaced, so a
// run ends once its bounds cover a share of the canvas instead of growing into one page-sized path. This is
// a safeguard, not the fix for the Timely Transports regression: measured at 5% and 25% of the canvas that
// board stayed just as slow, because the cost there was the merged stroke itself and not its extent.
const MAX_COVERED_SHARE = 0.05;

// Merging strokes is off, and that is a measurement rather than an assumption. On the canvas these games
// render with, a run of ~15 two-point lines - already bounded to a small share of the page - made Timely
// Transports 7-8% slower than drawing the same lines one by one (paired A/B on one board, median of 15
// alternating reps: 1.075 with stroke runs, 1.005 with fills only). Merging strokes also cannot be
// bit-identical: separate strokes blend their antialiased edges twice where they cross each other, a merged
// one blends once. Flip this only after re-measuring on the target engine.
const MERGE_STROKES = false;

export const getShapeRunAreaLimit = (width:number, height:number) : number =>
{
    if(!(width > 0) || !(height > 0)) { return Infinity; }
    return width * height * MAX_COVERED_SHARE;
}

export interface ShapeRun
{
    mode: "fill"|"stroke",
    path: Path2D,
    style: PaintedStyle,
    shape: Path,
    offsetX: number,
    offsetY: number,
    colorNumber: number,
    strokeWidth: number,
    strokeAlign: StrokeAlign,
    strokeType: string,
    count: number,
    areaLimit: number,
    boundsKnown: boolean,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
}

export const newShapeRun = () : ShapeRun =>
{
    return {
        mode: null,
        path: null,
        style: null,
        shape: null,
        offsetX: 0,
        offsetY: 0,
        colorNumber: 0,
        strokeWidth: 0,
        strokeAlign: StrokeAlign.MIDDLE,
        strokeType: null,
        count: 0,
        areaLimit: Infinity,
        boundsKnown: false,
        minX: 0,
        minY: 0,
        maxX: 0,
        maxY: 0,
    };
}

// Does this operation paint nothing but one plain, opaque shape, moved by translation only?
export const getShapeBatchMode = (op:LayoutOperation) : "fill"|"stroke" =>
{

    if(!op || op.inline) { return null; }
    if(!op.isShape() || op.isDebugEnabled()) { return null; }
    if(op.hasEffects() || op.hasMask() || op.hasClip() || op.hasTint()) { return null; }
    if(op.alpha < 1 || op.composite !== "source-over") { return null; }

    const m = op.transformResult.m;
    if(m[0] !== TRANSLATION_ONLY[0] || m[1] !== TRANSLATION_ONLY[1] || m[2] !== TRANSLATION_ONLY[2] || m[3] !== TRANSLATION_ONLY[3]) { return null; }

    const hasFill = op.hasFill();
    const hasStroke = op.hasStroke();
    if(hasFill === hasStroke) { return null; } // both or neither: nothing to batch
    if(hasStroke && !MERGE_STROKES) { return null; }

    if(hasFill)
    {
        const fill = op.fill.get();
        if(!(fill instanceof Color) || fill.getAlpha() < 1) { return null; }
        return "fill";
    }

    const stroke = op.stroke.get();
    if(!(stroke instanceof Color) || stroke.getAlpha() < 1) { return null; }
    if(op.strokeAlign === StrokeAlign.INSIDE) { return null; }
    return "stroke";
}

// Scratch box, rewritten by every `getShapeBox` call: this runs per child of every group, and the callers
// below only ever need one box at a time.
export interface ShapeBox { x0:number, y0:number, x1:number, y1:number, known:boolean }
const SHAPE_BOX:ShapeBox = { x0: 0, y0: 0, x1: 0, y1: 0, known: false };

// The area a shape paints, in canvas coordinates. Exact for a line or a plain point path (whose points are
// walked anyway), and the operation's own box for a rectangle or a circle - close enough, because the box
// only decides where a run ends and never what it paints.
const getShapeBox = (op:LayoutOperation) : ShapeBox =>
{
    const box = SHAPE_BOX;
    const shape:any = (op.resource as ResourceShape).shape;
    const m = op.transformResult.m;
    const dx = m[4];
    const dy = m[5];

    const points:any[] = shape?.points;
    if(Array.isArray(points) && points.length > 0)
    {
        box.x0 = box.x1 = points[0].x + dx;
        box.y0 = box.y1 = points[0].y + dy;
        for(let i = 1; i < points.length; i++)
        {
            const x = points[i].x + dx;
            const y = points[i].y + dy;
            if(x < box.x0) { box.x0 = x; }
            if(x > box.x1) { box.x1 = x; }
            if(y < box.y0) { box.y0 = y; }
            if(y > box.y1) { box.y1 = y; }
        }
        box.known = true;
        return box;
    }

    const start:any = shape?.start;
    const end:any = shape?.end;
    if(start && end && typeof start.x === "number")
    {
        box.x0 = Math.min(start.x, end.x) + dx;
        box.x1 = Math.max(start.x, end.x) + dx;
        box.y0 = Math.min(start.y, end.y) + dy;
        box.y1 = Math.max(start.y, end.y) + dy;
        box.known = true;
        return box;
    }

    const size = op.sizeResult;
    if(size)
    {
        box.x0 = dx;
        box.y0 = dy;
        box.x1 = dx + size.x;
        box.y1 = dy + size.y;
        box.known = true;
        return box;
    }

    box.known = false;
    return box;
}

const copyBoxToRun = (run:ShapeRun, box:ShapeBox) =>
{
    run.boundsKnown = box.known;
    run.minX = box.x0;
    run.minY = box.y0;
    run.maxX = box.x1;
    run.maxY = box.y1;
}

export const startShapeRun = (run:ShapeRun, op:LayoutOperation, mode:"fill"|"stroke", areaLimit = Infinity) : ShapeRun =>
{
    const m = op.transformResult.m;
    const color = (mode === "fill" ? op.fill : op.stroke).get() as Color;

    run.mode = mode;
    run.path = null;
    run.style = {
        fill: op.fill,
        stroke: op.stroke,
        strokeWidth: op.strokeWidth,
        strokeAlign: op.strokeAlign,
        strokeType: op.strokeType,
    };
    run.shape = (op.resource as ResourceShape).shape;
    run.offsetX = m[4];
    run.offsetY = m[5];
    run.colorNumber = color.toHEXNumber();
    run.strokeWidth = op.strokeWidth;
    run.strokeAlign = op.strokeAlign;
    run.strokeType = op.strokeType;
    run.count = 1;
    run.areaLimit = areaLimit;
    copyBoxToRun(run, getShapeBox(op));
    return run;
}

// Same style as the run? Requires `getShapeBatchMode(op)` to have returned the same mode already.
export const runMatchesShape = (run:ShapeRun, op:LayoutOperation, mode:"fill"|"stroke") : boolean =>
{
    if(run.mode !== mode) { return false; }

    const color = (mode === "fill" ? op.fill : op.stroke).get() as Color;
    if(color.toHEXNumber() !== run.colorNumber) { return false; }

    if(mode === "fill") { return true; }
    return op.strokeWidth === run.strokeWidth && op.strokeAlign === run.strokeAlign && op.strokeType === run.strokeType;
}

// May this shape join the run? Only if it stays clear of everything the run already covers - one shared
// pixel, and the merged call would antialias that edge once instead of twice - and if the run would still
// stay within its share of the canvas. A shape whose box cannot be determined is never accepted, because
// "cannot prove it is clear" has to mean "keep it separate".
export const runAcceptsShape = (run:ShapeRun, op:LayoutOperation) : boolean =>
{
    if(!run.boundsKnown) { return false; }

    const box = getShapeBox(op);
    if(!box.known) { return false; }

    const pad = 1 + (run.mode === "stroke" ? Math.abs(run.strokeWidth) : 0);
    const clear = box.x1 + pad < run.minX || box.x0 - pad > run.maxX
        || box.y1 + pad < run.minY || box.y0 - pad > run.maxY;
    if(!clear) { return false; }

    const minX = Math.min(run.minX, box.x0);
    const minY = Math.min(run.minY, box.y0);
    const maxX = Math.max(run.maxX, box.x1);
    const maxY = Math.max(run.maxY, box.y1);
    if((maxX - minX) * (maxY - minY) > run.areaLimit) { return false; }

    run.minX = minX;
    run.minY = minY;
    run.maxX = maxX;
    run.maxY = maxY;
    return true;
}

// Appends one shape as its own subpath. A line or a plain point path is written straight onto the merged
// path: building its own Path2D first only to copy that geometry over costs an allocation and a copy per
// element.
const addShapePath = (path:Path2D, shape:Path, dx:number, dy:number) =>
{
    const points:any[] = (shape as any)?.points;
    if(Array.isArray(points) && points.length > 0)
    {
        for(let i = 0; i < points.length; i++)
        {
            const x = points[i].x + dx;
            const y = points[i].y + dy;
            if(i === 0) { path.moveTo(x, y); }
            else { path.lineTo(x, y); }
        }
        return;
    }

    const start:any = (shape as any)?.start;
    const end:any = (shape as any)?.end;
    if(start && end && typeof start.x === "number")
    {
        path.moveTo(start.x + dx, start.y + dy);
        path.lineTo(end.x + dx, end.y + dy);
        return;
    }

    path.addPath(shape.toPath2D(), { a: 1, b: 0, c: 0, d: 1, e: dx, f: dy } as any);
}

// Adds a shape to the run, building the merged path the first time a second member joins.
export const pushShapeToRun = (run:ShapeRun, op:LayoutOperation) =>
{
    if(!run.path)
    {
        run.path = new Path2D();
        addShapePath(run.path, run.shape, run.offsetX, run.offsetY);
    }

    const m = op.transformResult.m;
    addShapePath(run.path, (op.resource as ResourceShape).shape, m[4], m[5]);
    run.count++;
}
