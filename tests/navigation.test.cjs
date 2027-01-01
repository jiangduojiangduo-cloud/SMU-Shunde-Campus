// Exercise the actual packaged mesh, collision grid and navigation flood fill.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { inflateSync } = require('node:zlib');
const { loadGame, html } = require('./runtime.cjs');

const { run } = loadGame();
const data = inflateSync(Buffer.from(html.split('type="text/plain">')[1].split('</script>')[0], 'base64'));
const { floorAt, push, STEP, perimeter, reachable, AREA, NOTES } = run(`buffer => {
  D = {};
  for (const [key, Type] of Object.entries({pos:Float32Array, nor:Int8Array, aux:Uint8Array,
       idx:Uint32Array, tree:Float32Array, lamp:Float32Array})) {
    const [offset, size] = META.parts[key];
    D[key] = new Type(buffer, offset, size);
  }
  buildCollision();
  const initial = D.idx.length;
  addBoxes();
  buildCollision(initial);
  findLand();
  const reachable = (x, y) => !!LAND[landId(x,y)];
  return { floorAt, push, STEP, perimeter:META.perimeter, reachable, AREA, NOTES };
}`)(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));

function samples(path, spacing, visit) {
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i-1], dx = path[i][0]-x, dy = path[i][1]-y;
    const len = Math.hypot(dx, dy), count = Math.ceil(len/spacing);
    for (let j = 0; j <= count; j++) visit(x+dx*j/count, y+dy*j/count, -dy/len, dx/len);
  }
}

function walk(path) {
  let z = 0;
  samples(path, .1, (x, y) => {
    const p = { x, y, z };
    push(p);
    const h = floorAt(x, y, z+STEP);
    assert.ok(Math.hypot(p.x-x, p.y-y) < .005, 'obstruction at '+[x,y]);
    assert.ok(h >= 0 && Math.abs(h-z) <= STEP, 'missing deck or large step at '+[x,y]);
    z = h;
  });
}

test('continuous wall collision at ground and jump height', () => {
  assert.deepEqual(perimeter[0], perimeter.at(-1));
  samples(perimeter, .35, (x, y, nx, ny) => {
    for (const z of [.2, 1.1]) {
      const p = { x:x+nx*.16, y:y+ny*.16, z }, origin = { ...p };
      push(p);
      assert.ok(Math.hypot(p.x-origin.x,p.y-origin.y) > .001, 'wall gap at '+[x,y]);
    }
  });
  for (const [x,y] of [[175,505],[-485,0],[620,0],[10,-405]]) assert.ok(!reachable(x,y));
});

test('north gate, objectives and notes remain accessible', () => {
  walk([[175.5,476],[175.5,443]]);
  for (const { x, y, zh } of [...AREA, ...NOTES]) {
    let found = false;
    for (let dx=-3; dx<=3; dx++) for (let dy=-3; dy<=3; dy++) found ||= reachable(x+dx,y+dy);
    assert.ok(found, zh);
  }
});

// The project keeps its full OSM build input outside git.
const osm = join(__dirname, '../data/osm_campus.json');
test('all campus bridges follow their survey points, both ways', { skip: !existsSync(osm) }, () => {
  const bridges = JSON.parse(readFileSync(osm, 'utf8')).elements
    .filter(e => e.tags?.bridge && e.tags.highway !== 'trunk')
    .map(e => [e.id, e.geometry.map(p => [(p.lon-113.222)*102630, (p.lat-22.789)*110750])]);
  assert.equal(bridges.length, 16);
  for (const [, path] of bridges) {
    walk(path);
    walk(path.slice().reverse());
  }
  const spans = new Map(bridges);
  const exit = [...spans.get(1580076556), ...spans.get(1580076555).slice(0,-2).reverse()];
  walk(exit);
  walk(exit.reverse());
  walk([spans.get(1580069565).at(-1), [420.4,-333.2]]);
});
