const bodyParts = [
  { bounds: [-.76, .76, .5, 1.48, -.42, .42], color: '#87cec4', name: 'body' },
  { bounds: [-.53, .53, 1.48, 2.12, -.31, .31], color: '#d9f77a' },
  { bounds: [-.46, -.22, 2.12, 2.43, -.08, .07], color: '#aaa0e8' },
  { bounds: [-.64, -.25, 0, .54, -.3, .48], color: '#a6b5c9' },
  { bounds: [.25, .64, 0, .54, -.3, .48], color: '#a6b5c9' },
];
const tuckedArm = [{ bounds: [.28, .62, .7, 1.32, .15, .41], color: '#a89be6' }];
const extendedArm = [
  { bounds: [.68, 1.18, 1.09, 1.32, .15, .41], color: '#a89be6', name: 'arm' },
  { bounds: [1.03, 1.36, .7, 1.32, .15, .41], color: '#c9bdf7', name: 'tool' },
];
const toolArmPivot = [.73, 1.2, .28];

function projectRobot(parts, degrees) {
  const radians = degrees * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return parts.flatMap(part => projectRobotPart(part, cos, sin))
    .sort((a, b) => a.depth - b.depth);
}

function projectRobotPart(part, cos, sin) {
  const [left, right, bottom, top, back, front] = part.bounds;
  const corners = [
    [left, bottom, back], [right, bottom, back], [right, top, back], [left, top, back],
    [left, bottom, front], [right, bottom, front], [right, top, front], [left, top, front],
  ];
  const faces = [
    { indices: [4, 5, 6, 7], normal: [0, 0, 1] },
    sin >= 0
      ? { indices: [0, 4, 7, 3], normal: [-1, 0, 0] }
      : { indices: [1, 5, 6, 2], normal: [1, 0, 0] },
  ];
  return faces.map(({indices, normal}) => {
    const vertices = indices.map(index => corners[index]);
    const center = [0, 1, 2].map(axis => vertices.reduce((sum, vertex) => sum + vertex[axis], 0) / vertices.length);
    const points = vertices.map(([x, y, z]) => [280 + (x * cos + z * sin) * 85, 242 - y * 85]);
    return {points, center, normal, depth: center[2] * cos - center[0] * sin, part};
  });
}

function traceRobotFace(ctx, points) {
  const [[startX, startY], ...rest] = points;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  for (const [x, y] of rest) ctx.lineTo(x, y);
  ctx.closePath();
}
