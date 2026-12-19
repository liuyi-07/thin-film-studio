import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_STATE, encodeState, decodeState, MAX_ANGLE, MAX_LAYERS, MAX_THICKNESS, cloneState } from '../src/state.js';

test('default state encodes to a compact hash', () => {
  assert.equal(encodeState(DEFAULT_STATE), 'l=sio2:300,si&a=20&p=u');
});

test('encode -> decode round-trips arbitrary valid states', () => {
  const samples = [
    { layers: [{ material: 'tio2', thickness: 56.25 }, { material: 'sio2', thickness: 94.04 }], substrate: 'si', angleDeg: 10.5, polarization: 's' },
    { layers: [], substrate: 'au', angleDeg: 0, polarization: 'u' },
    { layers: [{ material: 'h2o', thickness: 320 }], substrate: 'air', angleDeg: 85, polarization: 'p' },
    { layers: [{ material: 'ag', thickness: 0 }], substrate: 'sio2', angleDeg: 45, polarization: 'p' },
  ];
  for (const s of samples) {
    const back = decodeState('#' + encodeState(s));
    assert.ok(back);
    assert.equal(back.substrate, s.substrate);
    assert.equal(back.polarization, s.polarization);
    assert.equal(back.angleDeg, s.angleDeg);
    assert.equal(back.layers.length, s.layers.length);
    for (let i = 0; i < s.layers.length; i++) {
      assert.equal(back.layers[i].material, s.layers[i].material);
      assert.ok(Math.abs(back.layers[i].thickness - s.layers[i].thickness) <= 0.05);
    }
  }
});

test('decode clamps values and falls back for bad optional fields', () => {
  const s = decodeState('#l=sio2:99999,si&a=170&p=x');
  assert.equal(s.layers[0].thickness, MAX_THICKNESS);
  assert.equal(s.angleDeg, MAX_ANGLE);
  assert.equal(s.polarization, 'u');
  const neg = decodeState('#l=sio2:-20,si&a=-5');
  assert.equal(neg.layers[0].thickness, 0);
  assert.equal(neg.angleDeg, 0);
});

test('decode rejects malformed or unknown input', () => {
  for (const h of ['', '#', '#foo=bar', '#l=unknown:10,si', '#l=sio2:abc,si', '#l=sio2:10,unknown', '#l=sio2:10,si,extra', '#l=' + 'sio2:10,'.repeat(13) + 'si']) {
    assert.equal(decodeState(h), null, `expected null for ${h}`);
  }
  assert.equal(decodeState(undefined), null);
  assert.equal(decodeState('l=sio2:10,unknown'), null);
});

test('missing layer list falls back to the default specimen', () => {
  const s = decodeState('#a=33');
  assert.equal(s.angleDeg, 33);
  assert.deepEqual(s.layers, [{ material: 'sio2', thickness: 300 }]);
  assert.equal(s.substrate, 'si');
});

test('decode caps the number of layers and cloneState is independent', () => {
  const ok = '#l=' + 'tio2:10,'.repeat(MAX_LAYERS) + 'si';
  assert.equal(decodeState(ok).layers.length, MAX_LAYERS);
  const tooMany = '#l=' + 'tio2:10,'.repeat(MAX_LAYERS + 1) + 'si';
  assert.equal(decodeState(tooMany), null);
  const copy = cloneState(DEFAULT_STATE);
  copy.layers[0].thickness = 1;
  assert.equal(DEFAULT_STATE.layers[0].thickness, 300);
});
