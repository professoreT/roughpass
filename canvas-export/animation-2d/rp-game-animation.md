---
title: 'Rough Pass: Game Animation and Economy of Motion'
---

Spend your drawings where the player needs to see that the action worked.

*This page matches [Game Animation and Economy of Motion on Rough Pass](https://roughpass.xyz/game-animation.html), where the demo is interactive. Rough Pass is optional practice; your assignments stay in Canvas.*

## 1. Try it

A hand presses a switch (the <strong>purple mark</strong>). Both versions hit it on the same frame. One spends its drawings on the press. The other holds three poses.

![Two hands press a switch at a purple mark. The top one pulls back, shoots forward, squashes on contact and eases back. The bottom one jumps between three held poses: ready, contact and back.](rp-game-animation-1.gif)

**The idea:** Keep the contact on the same frame as the game event. Then add drawings only where they make the press easier to read: the wind-up and the squash.

## 2. Do it in your app

Animate a 15-frame button press at 12 fps. The hand touches the switch on frame 4.

### Adobe Animate

1. Make a new document at 12 fps. Draw a switch on a locked <strong>switch</strong> layer.
2. On a <strong>hand</strong> layer, draw three poses: ready on frame 1, contact on frame 4, back to ready on frame 10. Hold each with <kbd>F5</kbd> to frame 15.
3. Play it. This is the sparse version.
4. Now add a pull-back on frame 2 and a squash on frame 5 with <kbd>F7</kbd>. Contact stays on frame 4.
5. Play both. Which press reads better?

### Tahoma2D

1. Make a new scene at 12 fps. Draw a switch in column 1 and fill it to frame 15.
2. In column 2, draw ready on frame 1, contact on frame 4, ready on frame 10. Fill the gaps with <strong>Cells › Fill In Empty Cells</strong>.
3. Play it. This is the sparse version.
4. Now draw a pull-back on frame 2 and a squash on frame 5. Contact stays on frame 4.
5. Play both. Which press reads better?

### Procreate Dreams

1. Make a new movie at 12 fps. Draw a switch on its own track.
2. On a Flipbook track, draw ready, contact and ready. Make them last 3, 6 and 6 frames.
3. Play it. This is the sparse version.
4. Now add a pull-back before contact and a squash after it, keeping contact on frame 4.
5. Play both. Which press reads better?

Export each pose or the strip as PNGs for your game engine.

## 3. Check

- ☐ Contact happens on frame 4 in both versions.
- ☐ The extra drawings are on the wind-up and the squash.
- ☐ The player can tell when they can press again.

More practice, the paper version and extra detail: [Game Animation and Economy of Motion on Rough Pass](https://roughpass.xyz/game-animation.html).
