import test from 'node:test';
import assert from 'node:assert/strict';
import { skylineFor, loadSkyline } from '../destinations.js';
import { cities } from '../greeting.js';

test('the 100 featured cities each have one distinct skyline', () => {
  const scenes = cities.map(skylineFor).filter(Boolean);
  assert.equal(scenes.length, 100);
  assert.equal(new Set(scenes.map((scene) => scene.skyline)).size, 100);
});
test('districts and namesakes cannot borrow the major city skyline', () => {
  for (const place of [
    { label: 'Kowloon', lat: 22.32, lon: 114.17 },
    { label: 'London, Canada', lat: 42.98, lon: -81.25 },
    { label: 'Xuhui', lat: 31.22, lon: 121.46 },
    { label: 'London' },
  ])
    assert.equal(skylineFor(place), null);
});

test('every regional skyline has finite geometry and fits the arrival camera', async () => {
  const { Box3 } = await import('../assets/three.module.js');
  for (const model of cities.map(skylineFor).filter((item) => item?.region)) {
    const { build } = await loadSkyline(model);
    const scene = build(model.skyline);
    const bounds = new Box3().setFromObject(scene);
    assert.ok(bounds.max.y > 15 && bounds.max.y < 31, model.skyline);
    assert.ok(bounds.min.x < 0 && bounds.max.x > 0, model.skyline);
    scene.traverse((node) => {
      if (!node.isMesh && !node.isPoints && !node.isLine) return;
      assert.ok(node.material?.isMaterial, model.skyline);
      assert.ok(node.geometry.attributes.position.array.every(Number.isFinite), model.skyline);
      assert.ok(node.matrixWorld.elements.every(Number.isFinite), model.skyline);
    });
  }
});
