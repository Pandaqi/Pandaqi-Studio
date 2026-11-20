import "../text/setup";

import { describe, expect, test } from "bun:test";
import { captureConsole, FakeElement, newCanvas, shapeRect, spyAllContexts, spyAllContextsAsync } from "./helpers";
import { Circle, Color, DropShadowEffect, LayoutOperation, Path, RendererPandaqiWebGPU, ResourceGroup, ResourceShape, ResourceText, StrokeAlign, StrokeType, TextConfig, Vector2 } from "./lib";

// The canvas renderer is the default one, so the properties it used to ignore (depth, dashed
// strokes, several HTML-only properties) are pinned here next to the mask path.

const rectClip = () => new Path([
    new Vector2(0, 0), new Vector2(100, 0), new Vector2(100, 50), new Vector2(0, 50),
]);

describe("canvas masks", () =>
{
    test("a mask is drawn before the operation and constrains it with source-in", () =>
    {
        const maskEvents:string[] = [];
        const maskResource:any = {
            getSize: () => new Vector2(100, 50),
            getCSSUrl: () => "url(mask)",
            // a mask paints itself; a real ResourceImage draws its pixels here
            toCanvas: (ctx:any) => { maskEvents.push("mask"); ctx.fill(); },
        };

        const op = new LayoutOperation({
            resource: shapeRect(100, 50),
            size: new Vector2(100, 50),
            pivot: Vector2.ZERO,
            fill: "#ff0000",
            mask: {
                resource: maskResource,
                operation: new LayoutOperation({ size: new Vector2(100, 50), pivot: Vector2.ZERO }),
            },
        });

        const spy = spyAllContexts(() => op.applyToCanvas(newCanvas()));

        expect(maskEvents).toEqual(["mask"]);
        // first fill = the mask itself, second = the actual operation, composited source-in
        expect(spy.fills.length).toBe(2);
        expect(spy.fills[0].composite).toBe("source-over");
        expect(spy.fills[1].composite).toBe("source-in");
    });

    test("an operation without a mask never forces the temporary-canvas path", () =>
    {
        const op = new LayoutOperation({ resource: shapeRect(100, 50), size: new Vector2(100, 50), pivot: Vector2.ZERO, fill: "#ff0000" });
        const spy = spyAllContexts(() => op.applyToCanvas(newCanvas()));

        expect(op.hasMask()).toBeFalsy();
        expect(spy.fills.length).toBe(1);
        expect(spy.fills[0].composite).toBe("source-over");
    });
});

describe("canvas clipping", () =>
{
    test("an absolute clip is applied at the canvas origin", () =>
    {
        const op = new LayoutOperation({
            resource: shapeRect(100, 50),
            pos: new Vector2(10, 20),
            size: new Vector2(100, 50),
            pivot: Vector2.ZERO,
            fill: "#ff0000",
            clip: rectClip(),
            clipRelative: false,
        });

        const spy = spyAllContexts(() => op.applyToCanvas(newCanvas()));
        expect(spy.clips.length).toBe(1);
        expect(spy.clips[0].transform.e).toBe(0);
        expect(spy.clips[0].transform.f).toBe(0);
    });

    test("a circle clip works even though a Circle stores center/radius instead of points", () =>
    {
        const op = new LayoutOperation({
            resource: shapeRect(100, 50),
            size: new Vector2(100, 50),
            pivot: Vector2.ZERO,
            fill: "#ff0000",
            clip: new Circle({ center: new Vector2(50, 25), radius: 40 }),
        });

        const spy = spyAllContexts(() => op.applyToCanvas(newCanvas()));
        expect(spy.clips.length).toBe(1);
    });

    test("a relative clip is applied with the operation's transform active", () =>
    {
        const op = new LayoutOperation({
            resource: shapeRect(100, 50),
            pos: new Vector2(10, 20),
            size: new Vector2(100, 50),
            pivot: Vector2.ZERO,
            fill: "#ff0000",
            clip: rectClip(),
            clipRelative: true,
        });

        const spy = spyAllContexts(() => op.applyToCanvas(newCanvas()));
        expect(spy.clips.length).toBe(1);
        // shapes apply their -0.5 pivot correction, so the top-left pivot lands at pos + half a size
        expect(spy.clips[0].transform.e).toBe(60);
        expect(spy.clips[0].transform.f).toBe(45);
    });
});

describe("canvas depth", () =>
{
    test("group children are drawn from low to high depth", () =>
    {
        const group = new ResourceGroup();
        const order:string[] = [];
        const makeResource = (label:string) => ({ toCanvas: () => { order.push(label); } }) as any;

        group.add(makeResource("high"), new LayoutOperation({ depth: 10 }));
        group.add(makeResource("low"), new LayoutOperation({ depth: 0 }));
        group.add(makeResource("middle"), new LayoutOperation({ depth: 5 }));

        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        op.applyToCanvas(newCanvas());

        expect(order).toEqual(["low", "middle", "high"]);
    });

    test("without depth the original insertion order is untouched", () =>
    {
        const group = new ResourceGroup();
        const order:string[] = [];
        const makeResource = (label:string) => ({ toCanvas: () => { order.push(label); } }) as any;

        group.add(makeResource("first"));
        group.add(makeResource("second"));

        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        op.applyToCanvas(newCanvas());

        expect(order).toEqual(["first", "second"]);
    });
});

describe("group draw order", () =>
{
    const recorder = (group:ResourceGroup) =>
    {
        const order:string[] = [];
        const add = (label:string) => group.add({ toCanvas: () => { order.push(label); } } as any);
        return { order, add };
    };

    test("a group's own order hook decides the drawing order", () =>
    {
        const group = new ResourceGroup();
        const r = recorder(group);
        r.add("a"); r.add("b"); r.add("c");

        // z-index style hoisting: whatever the hook returns is what gets drawn, in that order
        group.setOrder((combos) => combos.slice().reverse());

        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        op.applyToCanvas(newCanvas());

        expect(r.order).toEqual(["c", "b", "a"]);
    });

    test("batching draws children with the same style consecutively", () =>
    {
        const group = new ResourceGroup();
        const order:string[] = [];
        const add = (label:string, fill:string, x:number) => group.add(
            { toCanvas: () => { order.push(label); } } as any,
            new LayoutOperation({ fill: fill, size: new Vector2(10, 10), pos: new Vector2(x, 0), pivot: Vector2.ZERO }),
        );

        // separated children: batching is only allowed to reorder boxes that cannot overlap
        add("red-1", "#ff0000", 0);
        add("blue-1", "#0000ff", 20);
        add("red-2", "#ff0000", 40);
        add("blue-2", "#0000ff", 60);

        group.setBatch(true);

        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        op.applyToCanvas(newCanvas());

        // same style groups together, insertion order inside each group is kept
        expect(order).toEqual(["red-1", "red-2", "blue-1", "blue-2"]);
    });

    test("one overlapping layer does not switch batching off for a separated one", () =>
    {
        const group = new ResourceGroup();
        const order:string[] = [];
        const add = (label:string, fill:string, depth:number, x:number) => group.add(
            { toCanvas: () => { order.push(label); } } as any,
            new LayoutOperation({ fill: fill, size: new Vector2(10, 10), pos: new Vector2(x, 0), pivot: Vector2.ZERO, depth: depth }),
        );

        // depth 10: separated, so this layer may be grouped by style
        add("front-red-1", "#ff0000", 10, 0);
        add("front-blue-1", "#0000ff", 10, 20);
        add("front-red-2", "#ff0000", 10, 40);
        // depth 0: every child sits on the same spot, so this layer keeps its insertion order
        add("back-red", "#ff0000", 0, 0);
        add("back-blue", "#0000ff", 0, 0);

        group.setBatch(true);

        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        op.applyToCanvas(newCanvas());

        expect(order.indexOf("back-blue")).toBe(order.indexOf("back-red") + 1);
        expect(order.indexOf("front-red-2")).toBeLessThan(order.indexOf("front-blue-1"));
    });

    test("batching refuses to reorder children whose boxes overlap", () =>
    {
        const group = new ResourceGroup();
        const order:string[] = [];
        const add = (label:string, fill:string) => group.add(
            { toCanvas: () => { order.push(label); } } as any,
            new LayoutOperation({ fill: fill, size: new Vector2(10, 10), pivot: Vector2.ZERO }),
        );

        add("red-1", "#ff0000");
        add("blue-1", "#0000ff");
        add("red-2", "#ff0000");

        group.setBatch(true);

        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        op.applyToCanvas(newCanvas());

        // the picture is only guaranteed to be identical when the children cannot cover each other
        expect(order).toEqual(["red-1", "blue-1", "red-2"]);
    });

    test("batching never reorders a child whose extent cannot be stated", () =>
    {
        const group = new ResourceGroup();
        const order:string[] = [];
        const add = (label:string, fill:string, x:number, effects:any[] = []) => group.add(
            { toCanvas: () => { order.push(label); } } as any,
            new LayoutOperation({ fill: fill, size: new Vector2(10, 10), pos: new Vector2(x, 0), pivot: Vector2.ZERO, effects: effects }),
        );

        add("red-1", "#ff0000", 0);
        add("blue-1", "#0000ff", 20, [new DropShadowEffect()]);
        add("red-2", "#ff0000", 40);

        group.setBatch(true);

        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        op.applyToCanvas(newCanvas());

        // an effect paints outside the element's own box, so "they do not overlap" cannot be proven
        expect(order).toEqual(["red-1", "blue-1", "red-2"]);
    });

    test("batching never crosses a depth boundary", () =>
    {
        const group = new ResourceGroup();
        const order:string[] = [];
        const add = (label:string, fill:string, depth:number, x:number) => group.add(
            { toCanvas: () => { order.push(label); } } as any,
            new LayoutOperation({ fill: fill, size: new Vector2(10, 10), pos: new Vector2(x, 0), pivot: Vector2.ZERO, depth: depth }),
        );

        add("back-red", "#ff0000", 0, 0);
        add("front-blue", "#0000ff", 5, 20);
        add("back-blue", "#0000ff", 0, 40);

        group.setBatch(true);

        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        op.applyToCanvas(newCanvas());

        expect(order.slice(0, 2).sort()).toEqual(["back-blue", "back-red"]);
        expect(order[2]).toBe("front-blue");
    });
});

describe("webgpu backend", () =>
{
    test("falls back to the canvas renderer when the browser has no WebGPU", async () =>
    {
        const renderer = new RendererPandaqiWebGPU();
        expect(RendererPandaqiWebGPU.isSupported()).toBe(false);

        const group = new ResourceGroup();
        group.add(shapeRect(50, 50), new LayoutOperation({ fill: "#ff0000", size: new Vector2(50, 50), pivot: Vector2.ZERO }));

        const spy = await spyAllContextsAsync(async () => {
            await renderer.finishDraw({ size: new Vector2(100, 100), group: group });
        });

        // the fallback drew the shape instead of returning an empty canvas
        expect(spy.fills.length).toBe(1);
    });
});

describe("shape run batching", () =>
{
    const drawGroup = (group:ResourceGroup, canvasSize = 200) =>
    {
        const op = new LayoutOperation({ resource: group, size: new Vector2(100, 100), pivot: Vector2.ZERO });
        return spyAllContexts(() => op.applyToCanvas(newCanvas(canvasSize, canvasSize)));
    };

    const addStrokeRect = (group:ResourceGroup, stroke:any = "#000000", width = 2) =>
    {
        group.add(shapeRect(100, 50), new LayoutOperation({ stroke: stroke, strokeWidth: width, pivot: Vector2.ZERO }));
    };

    const addFillRect = (group:ResourceGroup, fill:any = "#00ff00", x = 0) =>
    {
        group.add(shapeRect(100, 50), new LayoutOperation({ fill: fill, pos: new Vector2(x, 0), pivot: Vector2.ZERO }));
    };

    // Stroke runs are off on purpose: measured on a real board, one merged stroke of ~15 short lines was
    // 7-8% slower than the same lines drawn one by one, and it cannot be pixel-identical where those lines
    // cross. This test pins that policy down, so enabling it again is a deliberate act.
    test("stroke-only shapes are never merged", () =>
    {
        const group = new ResourceGroup();
        for(let i = 0; i < 5; i++) { addStrokeRect(group); }

        const spy = drawGroup(group);
        expect(spy.strokes.length).toBe(5);
    });

    test("a different fill colour starts a new run", () =>
    {
        const group = new ResourceGroup();
        addFillRect(group, "#00ff00", 0);
        addFillRect(group, "#ff0000", 150);
        addFillRect(group, "#00ff00", 300);

        const spy = drawGroup(group, 4000);
        expect(spy.fills.length).toBe(3);
    });

    test("a run restarts once its bounds cover too much of the canvas", () =>
    {
        const group = new ResourceGroup();
        for(let i = 0; i < 5; i++) { addFillRect(group, "#00ff00", i * 500); }

        // spread over a 200x200 canvas, one merged fill would cover a page-sized area
        const spy = drawGroup(group);
        expect(spy.fills.length).toBeGreaterThan(1);
    });

    test("a scaled shape is never merged, because its geometry is not a pure translation", () =>
    {
        const group = new ResourceGroup();
        for(let i = 0; i < 3; i++)
        {
            group.add(shapeRect(100, 50), new LayoutOperation({ fill: "#00ff00", pos: new Vector2(i * 150, 0), pivot: Vector2.ZERO, scale: new Vector2(2, 2) }));
        }

        const spy = drawGroup(group, 4000);
        expect(spy.fills.length).toBe(3);
    });

    test("a translucent fill is never merged, because overlaps would blend twice", () =>
    {
        const group = new ResourceGroup();
        for(let i = 0; i < 3; i++) { addFillRect(group, "#00ff0080"); }

        const spy = drawGroup(group);
        expect(spy.fills.length).toBe(3);
    });

    test("consecutive fill-only shapes of one colour become a single fill call", () =>
    {
        const group = new ResourceGroup();
        for(let i = 0; i < 5; i++) { addFillRect(group, "#00ff00", i * 150); }

        // a big canvas, so a handful of fills stays far below the run's area bound
        const spy = drawGroup(group, 4000);
        expect(spy.fills.length).toBe(1);
    });

    test("fills that touch each other are never merged", () =>
    {
        const group = new ResourceGroup();
        for(let i = 0; i < 5; i++) { addFillRect(group, "#00ff00", i * 100); }

        // sharing a pixel would be antialiased twice unmerged and once merged, so these stay separate
        const spy = drawGroup(group, 4000);
        expect(spy.fills.length).toBe(5);
    });

    test("a shape that both fills and strokes keeps its own calls", () =>
    {
        const group = new ResourceGroup();
        for(let i = 0; i < 2; i++)
        {
            group.add(shapeRect(100, 50), new LayoutOperation({ fill: "#00ff00", stroke: "#000000", strokeWidth: 2, pivot: Vector2.ZERO }));
        }

        const spy = drawGroup(group);
        expect(spy.fills.length).toBe(2);
        expect(spy.strokes.length).toBe(2);
    });
});

describe("canvas stroke type", () =>
{
    test("a dashed circle stroke has a point path to walk", () =>
    {
        const op = new LayoutOperation({
            resource: new ResourceShape(new Circle({ center: new Vector2(50, 25), radius: 40 })),
            size: new Vector2(100, 50),
            pivot: Vector2.ZERO,
            stroke: "#000000",
            strokeWidth: 4,
            strokeType: StrokeType.DASHED,
        });

        const spy = spyAllContexts(() => op.applyToCanvas(newCanvas()));
        expect(spy.dashes[spy.dashes.length - 1]).toEqual([8, 8]);
        expect(spy.strokes.length).toBeGreaterThan(0);
    });

    test("a dashed shape sets a dash pattern on the context", () =>
    {
        const op = new LayoutOperation({
            resource: shapeRect(100, 50),
            size: new Vector2(100, 50),
            pivot: Vector2.ZERO,
            stroke: "#000000",
            strokeWidth: 4,
            strokeType: StrokeType.DASHED,
        });

        const spy = spyAllContexts(() => op.applyToCanvas(newCanvas()));
        expect(spy.dashes[spy.dashes.length - 1]).toEqual([8, 8]);
    });

    test("a regular shape clears the dash", () =>
    {
        const op = new LayoutOperation({
            resource: shapeRect(100, 50),
            size: new Vector2(100, 50),
            pivot: Vector2.ZERO,
            stroke: "#000000",
            strokeWidth: 4,
            strokeType: StrokeType.REGULAR,
        });

        const spy = spyAllContexts(() => op.applyToCanvas(newCanvas()));
        expect(spy.dashes[spy.dashes.length - 1]).toEqual([]);
    });
});

describe("HTML properties", () =>
{
    test("position, rotation, scale, skew and pivot all reach the element", async () =>
    {
        const node:any = new FakeElement("div");
        node.style.transform = "";

        const op = new LayoutOperation({
            pos: new Vector2(10, 20),
            rot: 0.5,
            scale: new Vector2(2, 3),
            skew: new Vector2(0.1, 0.2),
            size: new Vector2(100, 50),
            pivot: new Vector2(0, 1),
            fill: "#ff0000",
            stroke: "#000000",
            strokeWidth: 3,
            strokeType: StrokeType.DASHED,
        });

        await op.applyToHTML(node);

        expect(node.style.opacity).toBe("1");
        expect(node.style.backgroundColor).toBe(new Color("#ff0000").toCSS());
        expect(node.style.borderStyle).toBe(StrokeType.DASHED);
        expect(node.style.borderWidth).toBe("3px");
        expect(node.style.borderColor).toBe(new Color("#000000").toCSS());
        expect(node.style.transformOrigin).toBe("0% 100%");

        expect(node.style.transform).toContain("rotate(0.5rad)");
        expect(node.style.transform).toContain("translate(10, 20)");
        expect(node.style.transform).toContain("scale(2, 3)");
        expect(node.style.transform).toContain("skew(0.1rad, 0.2rad)");
    });

    test("a mask element gets its url, size and no-repeat", async () =>
    {
        const node:any = new FakeElement("div");
        node.style.transform = "";

        const maskResource:any = {
            getCSSUrl: () => "url(mask.png)",
            getSize: () => new Vector2(40, 20),
        };

        const op = new LayoutOperation({
            size: new Vector2(100, 50),
            pivot: Vector2.ZERO,
            fill: "#ff0000",
            mask: { resource: maskResource, operation: new LayoutOperation({ size: new Vector2(40, 20) }) },
        });

        await op.applyToHTML(node);

        expect(node.style.maskImage).toBe("url(mask.png)");
        expect(node.style.webkitMaskImage).toBe("url(mask.png)");
        expect(node.style.maskRepeat).toBe("no-repeat");
        expect(node.style.maskSize).toBe("40px 20px");
    });

    test("text uses a real HTML text stroke instead of the SVG-only property", async () =>
    {
        const node:any = new FakeElement("span");
        node.style.transform = "";

        const text = new ResourceText({ text: "hello", textConfig: new TextConfig({}) });
        const op = new LayoutOperation({ fill: "#ff0000", stroke: "#000000", strokeWidth: 2, size: new Vector2(100, 50), pivot: Vector2.ZERO });

        await op.applyToHTML(node, text);

        expect(node.style.color).toBe(new Color("#ff0000").toCSS());
        expect(node.style.webkitTextStroke).toBe("2px " + new Color("#000000").toCSS());
        expect(node.style.stroke).toBe(new Color("#000000").toCSS());
    });

    test("an unmasked element does not get mask properties", async () =>
    {
        const node:any = new FakeElement("div");
        node.style.transform = "";

        const op = new LayoutOperation({ size: new Vector2(10, 10), pivot: Vector2.ZERO, fill: "#ff0000" });
        await op.applyToHTML(node);

        expect(node.style.maskImage).toBe(undefined);
        expect(node.style.maskSize).toBe(undefined);
    });
});
