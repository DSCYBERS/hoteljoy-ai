type Part = { x: number; y: number; z: number; w: number; h: number; d: number; color: string };

// One draw call for the slabs, glazing, mullions, balconies and pool furniture.
export function hotelModel(level: number) {
  const parts: Part[] = [];
  function block(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    parts.push({ x, y, z, w, h, d, color });
  }
  block(0, -.35, 0, 12.8, .65, 9.6, "#aaa491");
  block(0, -.02, 0, 12.95, .13, 9.72, "#e7ddc6");
  block(1.1, .07, 3, 7.35, .08, 2.6, "#628f87");
  block(1.1, .12, 3, 7, .04, 2.3, "#94c8c2");
  for (let i = 0; i < 5; i++) {
    block(-3.65, .16, 1.2 + i * .64, 1.1, .18, .38, "#9f795d");
    block(-3.57, .27, 1.2 + i * .64, .94, .08, .34, "#ffefcd");
  }
  for (let f = 0; f < 3; f++) {
    const y = f * 1.46 + .16;
    const width = 9.7 - f * 1.1;
    const x = f * .32;
    const color = f === level ? "#f0c68e" : "#d7cdb8";
    block(x, y, -1.3, width + .6, .22, 4.85, color);
    block(x, y + .74, -1.61, width - .63, 1.32, 3.55, f === level ? "#9c7952" : "#45605a");
    for (let i = 0; i <= 12; i++) {
      const px = x - width / 2 + i * width / 12;
      block(px, y + .76, .47, .1, 1.38, .22, "#dcc7a4");
      block(px, y + .36, .99, .035, .54, .034, "#82735b");
    }
    block(x, y + .62, 1, width, .045, .05, "#b69e7b");
    block(x, y + 1.42, -1.3, width + .64, .18, 4.9, color);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) block(x + side * (width / 2 - .18), y + .78, -3.22 + i * .63, .13, 1.35, .12, "#cab69a");
    }
  }
  // Timber pergola over the roof terrace.
  for (const x of [-2.4, 2.4]) for (const z of [-2.8, -.4]) block(x, 4.92, z, .13, 1, .13, "#8d704c");
  for (let i = 0; i < 19; i++) block(-2.65 + i * .3, 5.43, -1.6, .13, .14, 3.12, "#ba9870");
  for (let i = 0; i < 3; i++) {
    block(-5 + i * 3.9, .33, -4, 2.5, .55, .65, "#848570");
    block(-5 + i * 3.9, .7, -4, 2.35, .42, .57, "#537364");
  }
  return parts;
}
