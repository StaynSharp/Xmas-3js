import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from '../assets/three.module.js';
import { canton } from '../canton.js';
import { collectionFor, sites } from '../collection.js';
import { t } from '../i18n.js';

const axes = ['x', 'y', 'z'];
const maxSceneCoordinate = 30;

function assertFiniteScene(scene, context) {
  scene.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(scene);
  const size = bounds.getSize(new Vector3());

  for (const axis of axes) {
    assert.ok(Number.isFinite(bounds.min[axis]), `${context}: finite min ${axis}`);
    assert.ok(Number.isFinite(bounds.max[axis]), `${context}: finite max ${axis}`);
    assert.ok(bounds.max[axis] > bounds.min[axis], `${context}: non-empty ${axis} bounds`);
    assert.ok(Math.abs(bounds.min[axis]) < maxSceneCoordinate, `${context}: min ${axis} stays in scene limits`);
    assert.ok(Math.abs(bounds.max[axis]) < maxSceneCoordinate, `${context}: max ${axis} stays in scene limits`);
    assert.ok(size[axis] < maxSceneCoordinate, `${context}: ${axis} span stays in scene limits`);
  }

  scene.traverse(node => {
    const positions = node.geometry?.attributes?.position?.array;
    if (positions) {
      for (const value of positions) {
        assert.ok(Number.isFinite(value), `${context}: finite vertex positions`);
        assert.ok(Math.abs(value) < maxSceneCoordinate, `${context}: vertex positions stay in scene limits`);
      }
    }

    for (const matrix of [node.matrix, node.matrixWorld]) {
      if (!matrix) continue;
      for (const value of matrix.elements) {
        assert.ok(Number.isFinite(value), `${context}: finite object matrix`);
        assert.ok(Math.abs(value) < maxSceneCoordinate, `${context}: object matrix stays in scene limits`);
      }
    }

    if (node.instanceMatrix) {
      for (const value of node.instanceMatrix.array) {
        assert.ok(Number.isFinite(value), `${context}: finite instance matrix`);
        assert.ok(Math.abs(value) < maxSceneCoordinate, `${context}: instance matrix stays in scene limits`);
      }
    }
  });
}

test('all collection destinations resolve by GeoNames ID with English and Chinese labels', async () => {
  assert.equal(sites.length, 115);
  assert.equal(new Set(sites.map(([key]) => key)).size, sites.length, 'collection keys are unique');
  assert.equal(new Set(sites.map(([, id]) => id)).size, sites.length, 'GeoNames IDs are unique');

  for (const [key, id, city, lat, lon, label, reference] of sites) {
    const model = await collectionFor({ label: `Unrelated place, ${city}`, lat, lon, id });
    assert.ok(model, `GeoNames ID ${id} resolves ${city}`);
    assert.equal(model.skyline, `collection-${id}`, `stable collection key for ${city}`);
    assert.equal(model.label, label, `English label for ${city}`);
    assert.equal(model.reference, reference, `source reference for ${city}`);
    assert.equal(model.source, 'procedural', `source type for ${city}`);
    assert.equal(t(model.label, 'en'), label, `English translation for ${city}`);
    assert.ok(t(model.label, 'zh'), `Chinese label registered for ${city}`);
    assert.notEqual(t(model.label, 'zh'), model.label, `Chinese label translated for ${city}`);
    assert.ok(Number.isInteger(key) && key >= 0, `valid catalog key for ${city}`);
  }
});

test('collection matching rejects wrong IDs and distant namesakes', async () => {
  for (const [, id, city, lat, lon] of sites) {
    assert.equal(
      await collectionFor({ label: city, lat, lon, id: id + 10_000_000 }),
      null,
      `wrong GeoNames ID does not fall back to the name ${city}`
    );
    assert.equal(
      await collectionFor({ label: city, lat: lat + 0.5, lon }),
      null,
      `distant namesake ${city} does not receive this collection model`
    );
  }
});

test('every collection build has finite, bounded XYZ geometry and transforms', async () => {
  for (const [, id, city, lat, lon] of sites) {
    const model = await collectionFor({ label: city, lat, lon, id });
    const scene = model.build();
    assert.ok(scene.children.length > 0, `${city} has renderable geometry`);
    assertFiniteScene(scene, `${city} (${id})`);
  }
});

test('Canton Tower builder creates a bounded lattice model', () => {
  const scene = canton();
  const lattice = scene.children.find(child => child.userData.lattice);
  assert.ok(lattice, 'Canton Tower has its lattice structure');
  assert.ok(lattice.geometry.attributes.position.count > 0, 'lattice contains vertices');
  assertFiniteScene(scene, 'Canton Tower');
});
