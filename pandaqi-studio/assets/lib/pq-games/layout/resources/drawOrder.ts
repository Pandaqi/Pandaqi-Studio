import type { LayoutCombo } from "./resourceGroup";
import { isZero } from "../../tools/numbers/checks";
import type { ResourceShape } from "./resourceShape";
import type { LayoutOperation } from "../layoutOperation";

// Decides the order in which a group hands its children to a renderer.
//
// Three rules, in this order:
//  1. A group may supply its own `order` hook, which returns a reordered array (or the same one).
//  2. `depth` sorts children from low to high. This is the default behaviour and costs nothing when no
//     child uses depth.
//  3. With `batching` enabled, children with the same draw style are drawn consecutively, so the canvas
//     keeps one fill/stroke/alpha state instead of switching per element.
//
// Rule 3 genuinely reorders the elements, so it is opt-in AND enforced: the reorder only happens when
// every child's painted box is known and no two boxes overlap. Painting two elements that do not overlap
// in either order produces the same pixels, so the guard turns "please only use this on non-overlapping
// groups" from a comment into something the renderer checks. Measured on the four boards this was written
// for, unguarded batching changed 1.5%–76% of the pixels, which is exactly the kind of mistake a comment
// does not prevent.
//
// Everything here is pure: no renderer, no DOM, no globals. The input array is never mutated.

export interface DrawOrderHook
{
    (combos:LayoutCombo[]) : LayoutCombo[];
}

export interface DrawOrderOptions
{
    order?: DrawOrderHook | null,
    batching?: boolean,
}

// The canvas state a batch would keep alive between two elements. Two children with the same key only
// differ in where they are drawn, which is a transform, not a state change.
export const getComboBatchKey = (combo:LayoutCombo) : string =>
{
    if(combo.batchKey) { return combo.batchKey; }

    const op = combo.operation;
    if(!op) { return ""; }

    const kind = op.isGroup() ? "g" : op.isText() ? "t" : op.isImage() ? "i" : op.isShape() ? "s" : "?";
    return [
        kind,
        op.hasFill() ? op.fill.toCSS() : "-",
        op.hasStroke() ? op.stroke.toCSS() : "-",
        op.strokeWidth,
        op.strokeType,
        op.strokeAlign,
        op.alpha,
        op.composite,
        op.getTint(),
        op.hasEffects() ? op.effects.length : 0,
    ].join("|");
}

interface Box
{
    x0:number, y0:number, x1:number, y1:number
}

// The area a child can paint, in canvas coordinates, or `null` when that area cannot be stated reliably.
// Anything that paints outside the element's own box (effects, masks, clips), anything that is not a
// leaf (a group paints wherever its children paint) and anything inline (it draws in the middle of
// somebody else's box) returns `null`, which vetoes batching instead of guessing.
const getComboBox = (combo:LayoutCombo) : Box =>
{
    const op = combo.operation;
    if(!op || op.inline) { return null; }
    if(op.isGroup() || op.isDebugEnabled()) { return null; }
    if(op.hasEffects() || op.hasMask() || op.hasClip()) { return null; }

    // `sizeResult` only exists once the operation has been laid out. A caller that orders children before
    // calculating them (anything that does not ask for batching) gets "unknown", not a bogus box.
    if(!op.sizeResult || !op.transformResult) { return null; }

    let x0 = 0;
    let y0 = 0;
    let x1 = op.sizeResult.x;
    let y1 = op.sizeResult.y;

    // A shape's path lives in its own coordinates (a rectangle at (100, 200)), so its size alone says
    // nothing about where it paints.
    if(op.isShape())
    {
        const dims = (op.resource as ResourceShape).shape.getDimensions();
        x0 = dims.position.x;
        y0 = dims.position.y;
        x1 = x0 + dims.size.x;
        y1 = y0 + dims.size.y;
    }

    const m = op.transformResult.m;
    const xs = [m[0] * x0 + m[2] * y0 + m[4], m[0] * x1 + m[2] * y0 + m[4], m[0] * x0 + m[2] * y1 + m[4], m[0] * x1 + m[2] * y1 + m[4]];
    const ys = [m[1] * x0 + m[3] * y0 + m[5], m[1] * x1 + m[3] * y0 + m[5], m[1] * x0 + m[3] * y1 + m[5], m[1] * x1 + m[3] * y1 + m[5]];
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

// Sweep over one depth layer's children sorted by their left edge: boxes that do not overlap in x cannot
// overlap at all, so each box only has to be compared with the few that start before it ends.
const layerIsSeparated = (layer:LayoutCombo[]) : boolean =>
{
    const count = layer.length;
    if(count <= 1) { return false; } // nothing to gain, and no pair to check

    const boxes:Box[] = new Array(count);
    for(let i = 0; i < count; i++)
    {
        const box = getComboBox(layer[i]);
        if(!box) { return false; }
        boxes[i] = box;
    }

    const sorted = boxes.map((box, index) => index);
    sorted.sort((a, b) => boxes[a].x0 - boxes[b].x0);

    for(let i = 0; i < count; i++)
    {
        const a = boxes[sorted[i]];
        for(let j = i + 1; j < count; j++)
        {
            const b = boxes[sorted[j]];
            if(b.x0 >= a.x1) { break; } // sorted by x0: every later box is even further right
            if(a.y0 < b.y1 && b.y0 < a.y1) { return false; }
        }
    }

    return true;
}

// Batching never crosses a depth boundary, so separation is decided per depth layer: one overlapping pair
// in the background must not switch batching off for everything painted in front of it. Returns the depths
// whose children may be reordered, or null when no layer qualifies.
const getBatchableDepths = (combos:LayoutCombo[]) : Set<number> =>
{
    const layers = new Map<number, LayoutCombo[]>();
    for(const combo of combos)
    {
        const depth = combo.operation?.depth ?? 0;
        let layer = layers.get(depth);
        if(!layer) { layer = []; layers.set(depth, layer); }
        layer.push(combo);
    }

    const depths = new Set<number>();
    for(const [depth, layer] of layers)
    {
        if(layerIsSeparated(layer)) { depths.add(depth); }
    }
    return depths.size > 0 ? depths : null;
}

const usesDepth = (combos:LayoutCombo[]) =>
{
    for(const combo of combos)
    {
        if(combo.operation && !isZero(combo.operation.depth)) { return true; }
    }
    return false;
}

export const orderCombosForDrawing = (combos:LayoutCombo[], options:DrawOrderOptions = {}) : LayoutCombo[] =>
{
    const ordered = (options.order ? options.order(combos) : combos) ?? combos;
    const batchDepths = (options.batching ?? false) ? getBatchableDepths(ordered) : null;
    const batch = batchDepths != null;

    // the common case: insertion order, no allocation, no sort
    if(!batch && !usesDepth(ordered)) { return ordered; }

    const depthOf = (combo:LayoutCombo) => combo.operation?.depth ?? 0;
    const keyed = ordered.map((combo, index) => {
        const depth = depthOf(combo);
        return {
            combo,
            index,
            depth,
            // an unsafe layer gets the same (empty) key for every child, which the stable sort keeps in
            // insertion order; only the layers that passed the separation check are grouped by style
            key: batch && batchDepths.has(depth) ? getComboBatchKey(combo) : "",
        };
    });

    keyed.sort((a, b) =>
    {
        if(a.depth !== b.depth) { return a.depth - b.depth; }
        if(a.key !== b.key) { return a.key < b.key ? -1 : 1; }
        return a.index - b.index; // stable: same depth + same style keeps insertion order
    });

    return keyed.map((entry) => entry.combo);
}
