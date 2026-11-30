// EMBERFALL — input.js
// One job: keyboard state, mouse position (screen + world), and click events.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: null, // {x, y} consumed once by the game loop
    pressedKeys: new Set(), // edge-triggered, consumed once

    down(codes) {
      return codes.some((c) => input.keys.has(c));
    },
    pressed(codes) {
      return codes.some((c) => input.pressedKeys.has(c));
    },
    consumeClick() {
      const c = input.clicked;
      input.clicked = null;
      return c;
    },
    consumePressed() {
      input.pressedKeys.clear();
    },
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressedKeys.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    const r = canvas.getBoundingClientRect();
    input.clicked = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  return input;
}
