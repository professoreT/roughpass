// Rough Pass 2D character rig · one side-view figure reused across animation demos.
// A pose gives the hip, a torso lean, each foot as heel + toe points on the ground plane,
// and each arm as a swing angle. The rig solves knees with two-bone IK so feet stay
// exactly where the pose puts them. Facing right. Units are logical canvas pixels.
(() => {
  if (window.RoughPassRig) return;

  const INK = '#182338';
  const LIMB = 56; // thigh and shin length
  const ARM = [32, 30]; // upper arm, forearm
  const palette = {
    skin: '#efc9ad', shirt: '#a996dc', hair: '#2b2440',
    nearPants: '#2d3a55', farPants: '#7a879c',
    nearShoe: '#d9f77a', farShoe: '#c3ccd8',
  };

  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const rotate = ([x, y], angle) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
  const fromAngle = (length, angle) => [Math.sin(angle) * length, Math.cos(angle) * length]; // 0 = straight down, + = forward

  // Two-bone IK. Knee (or elbow) bends toward +x when bendForward is true.
  function joint(root, end, upper, lower, bendForward = true) {
    const dx = end[0] - root[0];
    const dy = end[1] - root[1];
    const reach = Math.min(Math.hypot(dx, dy), upper + lower - .01);
    const along = (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach);
    const out = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
    const ux = dx / Math.hypot(dx, dy) || 0;
    const uy = dy / Math.hypot(dx, dy) || 1;
    const base = [root[0] + ux * along, root[1] + uy * along];
    const a = [base[0] - uy * out, base[1] + ux * out];
    const b = [base[0] + uy * out, base[1] - ux * out];
    return (a[0] > b[0]) === bendForward ? a : b;
  }

  // Ankle sits above the heel, rotated with the foot.
  function footFrame({heel, toe}) {
    const angle = Math.atan2(toe[1] - heel[1], toe[0] - heel[0]);
    return {angle, ankle: add(heel, rotate([6, -12], angle))};
  }

  function limb(ctx, points, color, width, style) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    if (style.ghost) {
      ctx.strokeStyle = style.ghost;
      ctx.lineWidth = Math.max(2, width * .35);
      ctx.stroke();
      return;
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function blob(ctx, draw, fill, style, outline = 3) {
    ctx.beginPath();
    draw();
    if (style.ghost) {
      ctx.strokeStyle = style.ghost;
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = outline;
    ctx.stroke();
  }

  function shoe(ctx, foot, fill, style) {
    const {angle} = footFrame(foot);
    const shape = [[-3, 0], [31, 0], [31, -6], [22, -12], [10, -16], [-1, -14], [-5, -7]];
    blob(ctx, () => {
      shape.forEach((point, index) => {
        const [x, y] = add(foot.heel, rotate(point, angle));
        if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.closePath();
    }, fill, style, 2.5);
    if (!style.ghost) {
      // Sole line makes heel strike and toe roll easy to read.
      ctx.beginPath();
      ctx.moveTo(...add(foot.heel, rotate([-3, 0], angle)));
      ctx.lineTo(...add(foot.heel, rotate([31, 0], angle)));
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  function leg(ctx, hip, foot, near, style) {
    const {ankle} = footFrame(foot);
    const knee = joint(hip, ankle, LIMB, LIMB, true);
    limb(ctx, [hip, knee, ankle], near ? palette.nearPants : palette.farPants, near ? 17 : 15, style);
    shoe(ctx, foot, near ? palette.nearShoe : palette.farShoe, style);
    return {knee, ankle};
  }

  function arm(ctx, shoulder, swing, near, style) {
    const elbow = add(shoulder, fromAngle(ARM[0], swing));
    const hand = add(elbow, fromAngle(ARM[1], swing + .45));
    limb(ctx, [shoulder, elbow, hand], near ? palette.shirt : '#8e7cc0', near ? 12 : 11, style);
    blob(ctx, () => ctx.arc(hand[0], hand[1], 6.5, 0, Math.PI * 2), palette.skin, style, 2.5);
  }

  // pose: {hip, lean, feet: {near, far}, arms: {near, far}}
  // style: {ghost: false | css color, alpha: 1}
  function drawFigure(ctx, pose, style = {}) {
    const look = {ghost: false, alpha: 1, ...style};
    ctx.save();
    ctx.globalAlpha = look.alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const lean = pose.lean ?? .06;
    const chest = add(pose.hip, rotate([0, -58], lean));
    const shoulder = add(chest, rotate([2, 4], lean));
    const head = add(chest, rotate([6, -30], lean));

    arm(ctx, shoulder, pose.arms.far, false, look);
    leg(ctx, pose.hip, pose.feet.far, false, look);
    // Torso as an outlined capsule, then the pelvis.
    limb(ctx, [pose.hip, chest], palette.shirt, 30, look);
    blob(ctx, () => ctx.arc(pose.hip[0], pose.hip[1], 14, 0, Math.PI * 2), palette.nearPants, look, 3);
    const joints = leg(ctx, pose.hip, pose.feet.near, true, look);
    // Head with a hair cap and an eye that faces the direction of travel.
    blob(ctx, () => ctx.arc(head[0], head[1], 21, 0, Math.PI * 2), palette.skin, look);
    if (!look.ghost) {
      ctx.beginPath();
      ctx.arc(head[0], head[1], 21, Math.PI * .95, Math.PI * 1.85);
      ctx.lineTo(head[0] - 4, head[1] - 4);
      ctx.closePath();
      ctx.fillStyle = palette.hair;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(head[0] + 11, head[1] + 1, 3, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
    arm(ctx, shoulder, pose.arms.near, true, look);
    ctx.restore();
    return {chest, head, ...joints};
  }

  window.RoughPassRig = {drawFigure, footFrame, palette, INK, LIMB};
})();
