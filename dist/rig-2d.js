// Rough Pass 2D character rig · one neutral side-view figure reused across animation demos.
// Style: a plain black-and-white study figure (white shapes, black outline), so teaching
// overlays such as marks, trails and the measured part carry the only color.
// A pose gives the hip, a torso lean, each foot as heel + toe points on the ground plane,
// and each arm as a swing angle. The rig solves knees with two-bone IK so feet stay
// exactly where the pose puts them. Facing right. Units are logical canvas pixels.
(() => {
  if (window.RoughPassRig) return;

  const INK = '#141414';
  const LIMB = 56; // thigh and shin length
  const ARM = [40, 37]; // upper arm, forearm: hands hang to mid-thigh
  const NEAR = '#ffffff';
  const FAR = '#d2d2d2'; // the far-side limbs sit a step back in grey so the two legs never merge
  const palette = {near: NEAR, far: FAR};

  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const rotate = ([x, y], angle) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
  const fromAngle = (length, angle) => [Math.sin(angle) * length, Math.cos(angle) * length]; // 0 = straight down, + = forward

  // Two-bone IK. Knee (or elbow) bends toward +x when bendForward is true.
  // bend: true = toward +x (knees), false = toward -x, 'down' = the lower of the two (elbows in a reach).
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
    if (bendForward === 'down') return a[1] > b[1] ? a : b;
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
    limb(ctx, [hip, knee, ankle], near ? NEAR : FAR, near ? 16 : 15, style);
    // A demo may highlight the part it measures (for example the planted shoe).
    shoe(ctx, foot, near ? (style.accent?.nearShoe ?? NEAR) : FAR, style);
    return {knee, ankle};
  }

  // An arm either swings (a number, radians from straight down) or reaches ({hand: [x, y]}).
  function arm(ctx, shoulder, swing, near, style) {
    let elbow;
    let hand;
    if (typeof swing === 'number') {
      elbow = add(shoulder, fromAngle(ARM[0], swing));
      hand = add(elbow, fromAngle(ARM[1], swing + .45));
    } else {
      hand = swing.hand;
      elbow = joint(shoulder, hand, ARM[0], ARM[1], 'down');
      // Out of reach: the hand stops at full stretch along the line to the target.
      const reach = Math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1]);
      if (reach > ARM[0] + ARM[1]) {
        const scale = (ARM[0] + ARM[1]) / reach;
        hand = [shoulder[0] + (hand[0] - shoulder[0]) * scale, shoulder[1] + (hand[1] - shoulder[1]) * scale];
      }
    }
    limb(ctx, [shoulder, elbow, hand], near ? NEAR : FAR, near ? 11 : 10, style);
    blob(ctx, () => ctx.arc(hand[0], hand[1], 6.5, 0, Math.PI * 2), near ? NEAR : FAR, style, 2.5);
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
    limb(ctx, [pose.hip, chest], NEAR, 30, look);
    blob(ctx, () => ctx.arc(pose.hip[0], pose.hip[1], 14, 0, Math.PI * 2), NEAR, look, 3);
    const joints = leg(ctx, pose.hip, pose.feet.near, true, look);
    // Plain round head. A short nose line shows which way the figure faces.
    blob(ctx, () => ctx.arc(head[0], head[1], 21, 0, Math.PI * 2), NEAR, look);
    if (!look.ghost) {
      ctx.beginPath();
      ctx.moveTo(head[0] + 19, head[1] - 2);
      ctx.lineTo(head[0] + 26, head[1] + 4);
      ctx.lineTo(head[0] + 19, head[1] + 6);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    arm(ctx, shoulder, pose.arms.near, true, look);
    ctx.restore();
    return {chest, head, shoulder, ...joints};
  }

  // Where the shoulder sits for a pose, without drawing (for planning reaches).
  function shoulderOf(pose) {
    const lean = pose.lean ?? .06;
    return add(add(pose.hip, rotate([0, -58], lean)), rotate([2, 4], lean));
  }

  window.RoughPassRig = {drawFigure, footFrame, shoulderOf, palette, INK, LIMB, ARM};
})();
