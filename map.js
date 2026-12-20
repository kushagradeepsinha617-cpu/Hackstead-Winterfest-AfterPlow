const blocks = [
  [20, 20, 116, 82], [168, 18, 110, 100], [324, 20, 115, 96], [473, 21, 106, 108],
  [22, 189, 112, 99], [168, 210, 105, 72], [329, 202, 110, 85], [474, 214, 105, 70],
];
const buildings = [[42, 35, 53, 33], [186, 36, 74, 42], [355, 38, 56, 38], [499, 47, 63, 44],
  [43, 239, 69, 28], [195, 223, 51, 43], [341, 226, 31, 41], [493, 231, 60, 34]];

export function drawMap(canvas, frame, follow) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / 600, canvas.height / 310);

  function line(points, color, thickness, dash = []) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dash);
    for (const [index, point] of points.entries()) {
      if (index === 0) ctx.moveTo(...point);
      else ctx.lineTo(...point);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function box(x, y, w, h, fill, radius = 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function text(label, x, y, color = '#233648', weight = '700', size = 16, align = 'center') {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y);
  }
  function dot(x, y, color, label) {
    box(x - 11, y - 11, 22, 22, '#fff', 11);
    box(x - 8, y - 8, 16, 16, color, 8);
    if (label) text(label, x, y, '#fff', '800', 12);
  }

  box(0, 0, 600, 310, '#e5eaf0');
  for (const block of blocks) box(...block, '#f3f6fa', 13);
  for (const building of buildings) box(...building, '#d8e1e9', 7);
  for (const x of [54, 118, 203, 268, 364, 429, 510, 560]) {
    box(x, 101 - (x % 23), 9, 9, '#c5d8d3', 5);
    box(x - 8, 207 + (x % 12), 9, 9, '#c5d8d3', 5);
  }
  box(0, 137, 600, 38, frame.road ? '#3d6170' : '#b4c2d1');
  line([[0, 156], [600, 156]], frame.road ? '#a0c3cd' : '#ecf0f4', 2, [7, 13]);
  text('MAIN STREET', 60, 156, frame.road ? '#fff' : '#233648', '800', 11);

  const east = [[513, 85], [513, 114], [455, 114], [455, 238], [308, 238]];
  const west = [[83, 210], [145, 210], [145, 238], [308, 238]];
  ctx.globalAlpha = follow ? 0.32 : 1;
  line(west, '#fff', 11);
  line(west, frame.routes[1] ? '#007965' : '#ae4338', 6, frame.routes[1] ? [] : [7, 8]);
  dot(145, 228, frame.routes[1] ? '#007965' : '#ae4338', frame.routes[1] ? '✓' : '×');
  dot(83, 210, '#253c55', 'W');
  text('West Stop', 80, 192);
  text('West Ramp', 145, 264, '#415a72', '700', 13);
  ctx.globalAlpha = 1;
  line(east, '#fff', 13);
  line(east, frame.routes[0] ? '#007965' : '#ae4338', follow ? 8 : 6, frame.routes[0] ? [] : [7, 8]);
  dot(455, 151, frame.routes[0] ? '#007965' : '#ae4338', frame.routes[0] ? '✓' : '×');
  dot(513, 85, '#253c55', 'M');
  text('Maya’s home', 513, 62);
  box(468, 117, 103, 24, '#fff', 5);
  text('East Ramp', 520, 129, '#415a72', '700', 13);
  if (frame.road) {
    box(350, 145, 49, 22, '#f6ba61', 4);
    text('PLOW', 375, 156, '#272718', '800', 11);
  }

  box(287, 220, 43, 39, '#223d59', 9);
  text('✚', 308, 240, '#fff', '800', 21);
  text('Warming center', 309, 281);
}
