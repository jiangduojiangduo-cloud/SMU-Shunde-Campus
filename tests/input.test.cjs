// Run with node --test tests/input.test.cjs after rebuilding docs/index.html.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./runtime.cjs');

function setup() {
  const game = loadGame();
  game.run('playing=true; MP.on=true; menu=()=>{}; let count=0; choose=()=>({id:1,go(){count++}})');
  return game;
}

for (const interrupt of ['chat', 'pause', 'blur']) {
  test(interrupt + ' cancels an interaction before the next tick', () => {
    const { press, tick, win, run } = setup();
    press('KeyE');
    if (interrupt === 'blur') win.fire('blur');
    else press(interrupt === 'chat' ? 'KeyT' : 'Escape');
    if (interrupt === 'pause') run('playing=true');
    tick();
    if (interrupt === 'chat') run('MP.closeChat()');
    tick();
    assert.equal(run('count'), 0);
  });
}

test('a lost touch release does not leave the joystick engaged', () => {
  const { element, win, run } = setup();
  const p = { pointerId: 1, pointerType: 'touch', clientX: 40, clientY: 40 };
  element('#c').fire('pointerdown', p);
  win.fire('pointermove', { ...p, clientY: 100 });
  assert.equal(run('stick.y'), 1);
  win.fire('blur');
  assert.equal(run('stick.y'), 0);
  assert.equal(run('touches.size'), 0);
});

for (const online of [true, false]) {
  test('backgrounding clears inputs and pauses only offline, online=' + online, () => {
    const { doc, run, press } = setup();
    run('MP.on=' + online);
    press('KeyW');
    doc.hidden = true;
    doc.fire('visibilitychange');
    assert.equal(run('playing'), online);
    assert.equal(run('keys.size'), 0);
  });
}

test('touch controls stay inactive in chat and work again after closing it', () => {
  const { element, press, tick, run } = setup();
  press('KeyT');
  for (const id of ['#t-use', '#t-jump', '#t-crouch']) element(id).fire('pointerdown');
  tick();
  assert.equal(run('count'), 0);
  assert.equal(run('touchJump || me.crouch || useKey'), false);
  run('MP.closeChat()');
  element('#t-use').fire('pointerdown');
  tick();
  assert.equal(run('count'), 1);
});

test('key repeats cannot restore interrupted controls', () => {
  const { press, win, run } = setup();
  press('KeyW');
  press('KeyE');
  win.fire('blur');
  press('KeyW', true);
  press('KeyE', true);
  assert.equal(run('keys.size'), 0);
  assert.equal(run('useKey'), false);
});

test('one E press triggers one action', () => {
  const { press, tick, run } = setup();
  press('KeyE');
  tick();
  tick();
  assert.equal(run('count'), 1);
});

for (const cancel of [true, false]) {
  test(cancel ? 'chat cancels a charged throw' : 'releasing E throws the ball', () => {
    const { run, press, tick, win } = setup();
    run('LV={def:{},st:{},t:0}; BALL={held:true,p:0}');
    press('KeyE');
    tick();
    assert.equal(run('BALL.ch'), true);
    if (cancel) press('KeyT');
    else win.fire('keyup', { code: 'KeyE' });
    tick();
    assert.equal(run('BALL.held'), cancel);
    assert.equal(run('BALL.p'), 0);
  });
}
