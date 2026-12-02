// Coral Coast Grand Prix - input.js
// Keyboard and mouse input: arrows/WASD to drive, Space to boost,
// R to restart instantly, M to mute, Enter/click to start.

var Input = (function () {
  var keys = {};
  var pressed = {};
  var clicks = [];
  var canvas = null;

  function keyName(e) {
    var k = e.key;
    if (k === ' ') return 'space';
    return (k || '').toLowerCase();
  }

  function onKeyDown(e) {
    var k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(e.key.toLowerCase()) >= 0) {
      e.preventDefault();
    }
    if (!keys[k]) pressed[k] = true;
    keys[k] = true;
  }

  function onKeyUp(e) {
    keys[keyName(e)] = false;
  }

  function onClick(e) {
    if (!canvas) return;
    var r = canvas.getBoundingClientRect();
    clicks.push({
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height)
    });
  }

  function attach(c) {
    canvas = c;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('click', onClick);
  }

  function state() {
    return {
      up: !!(keys['arrowup'] || keys['w']),
      down: !!(keys['arrowdown'] || keys['s']),
      left: !!(keys['arrowleft'] || keys['a']),
      right: !!(keys['arrowright'] || keys['d']),
      boost: !!(keys['space'])
    };
  }

  function wasPressed(k) {
    return !!pressed[k];
  }

  function consumeClicks() {
    var out = clicks;
    clicks = [];
    return out;
  }

  function endFrame() {
    pressed = {};
  }

  return {
    attach: attach,
    state: state,
    wasPressed: wasPressed,
    consumeClicks: consumeClicks,
    endFrame: endFrame
  };
})();
