import { Color, rand } from "@pandaqi/pq-game-material";

export default (num:number, s:number, l:number) =>
{
    const randHue = rand() * 360;
    const stepSize = 180 / (num - 1);
    const arr = [];
    for(let i = 0; i < num; i++)
    {
        const hue = randHue + i * stepSize;
        const color = new Color(hue, s, l);
        arr.push(color);
    }
    return arr;
}