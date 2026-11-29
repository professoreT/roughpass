const easingPresets = {
  linear: { name: 'Linear', value: t => t },
  in: { name: 'Ease In', value: t => t * t },
  out: { name: 'Ease Out', value: t => t * (2 - t) },
  'in-out': { name: 'Ease In Out', value: t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2 },
};
