const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

// Use the bundled event handlers and world tick. Skip title painting, networking and WebGL.
const html = readFileSync(join(__dirname, '../docs/index.html'), 'utf8');
const source = html.split('<script>')[1].split('</script>')[0];
const game = new vm.Script(source.split('MP.init();applyLang();')[0].replace(/^pixText\(\$.*$/m, ''));

function target() {
  const events = {};
  return {
    classList: { add() {}, remove() {} }, focus() {}, blur() {}, setPointerCapture() {},
    addEventListener(type, fn) { (events[type] ??= []).push(fn); },
    fire(type, data = {}) {
      for (const fn of events[type] || []) fn({ preventDefault() {}, ...data });
    }
  };
}

function loadGame() {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, target());
    return elements.get(id);
  }
  const win = target();
  const doc = Object.assign(target(), { querySelector: element, body: target() });
  const ctx = vm.createContext({
    window: win, document: doc, addEventListener: win.addEventListener, innerWidth: 800,
    matchMedia: () => ({ matches: true }), TextEncoder, TextDecoder, setTimeout() {}
  });
  game.runInContext(ctx);
  const run = code => vm.runInContext(code, ctx);
  const press = (code, repeat = false) => win.fire('keydown', { code, repeat });
  return { run, win, doc, element, press, tick: () => run('world(1/60)') };
}

module.exports = { loadGame, html };
