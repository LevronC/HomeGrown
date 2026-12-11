import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { LabelBus, projectLabels } from '@/components/overlays/sceneLabels';

const size = { width: 1440, height: 900 };

function setup(anchorAt: [number, number, number] | null, distanceFactor?: number) {
  const camera = new THREE.PerspectiveCamera(40, size.width / size.height, 1, 1000);
  camera.position.set(0, 0, 100);
  camera.lookAt(0, 0, 0);
  const bus = new LabelBus();
  const writes: string[] = [];
  const style = new Proxy({} as Record<string, string>, {
    set(target, key, value) {
      writes.push(String(key));
      target[key as string] = value;
      return true;
    },
  });
  const el = { style } as unknown as HTMLElement;
  bus.labels.set('a', { el, distanceFactor, zIndexRange: [10, 0] });
  if (anchorAt) {
    const anchor = new THREE.Group();
    anchor.position.set(...anchorAt);
    bus.anchors.set('a', anchor);
  }
  return { camera, bus, el, style, writes, written: new WeakMap<HTMLElement, string>() };
}

describe('scene labels (drei <Html center distanceFactor> replacement)', () => {
  it('puts a centred anchor at the middle of the screen, scaled like drei', () => {
    const { camera, bus, style, written } = setup([0, 0, 0], 100);
    projectLabels(bus, camera, size, written);
    expect(style.display).toBe('block');
    const [, x, y, scale] = style.transform.match(/translate3d\(([-\d.e]+)px,([-\d.e]+)px,0\) scale\(([-\d.e]+)\)/)!.map(Number);
    expect(x).toBeCloseTo(720, 6);
    expect(y).toBeCloseTo(450, 6);
    // drei objectScale: 1 / (2 tan(fov/2) dist), times distanceFactor.
    expect(scale).toBeCloseTo(100 / (2 * Math.tan((40 * Math.PI) / 360) * 100), 9);
  });

  it('maps camera distance onto the z-index range like drei', () => {
    const { camera, bus, style, written } = setup([0, 0, 0], 100);
    projectLabels(bus, camera, size, written);
    const a = (0 - 10) / (1000 - 1);
    expect(Number(style.zIndex)).toBe(Math.round(a * 100 + (0 - a * 1000)));
  });

  it('follows world position off-centre', () => {
    const { camera, bus, style, written } = setup([10, 5, 0], 100);
    projectLabels(bus, camera, size, written);
    const ndc = new THREE.Vector3(10, 5, 0).project(camera);
    const [, x, y] = style.transform.match(/translate3d\(([-\d.e]+)px,([-\d.e]+)px/)!.map(Number);
    expect(x).toBeCloseTo(ndc.x * 720 + 720, 6);
    expect(y).toBeCloseTo(-ndc.y * 450 + 450, 6);
  });

  it('hides labels behind the camera or without an anchor', () => {
    const behind = setup([0, 0, 200], 100);
    projectLabels(behind.bus, behind.camera, size, behind.written);
    expect(behind.style.display).toBe('none');
    const orphan = setup(null, 100);
    projectLabels(orphan.bus, orphan.camera, size, orphan.written);
    expect(orphan.style.display).toBe('none');
  });

  it('writes nothing when a label has not moved', () => {
    const { camera, bus, writes, written } = setup([0, 0, 0], 100);
    projectLabels(bus, camera, size, written);
    const first = writes.length;
    projectLabels(bus, camera, size, written);
    expect(first).toBeGreaterThan(0);
    expect(writes.length).toBe(first);
  });
});

describe('scene labels: visibility and choreography state from the scene', () => {
  it('hides a label whose anchor sits in an invisible group, and shows it again', () => {
    const { camera, bus, style, written } = setup([0, 0, 0], 100);
    const parent = new THREE.Group();
    parent.add(bus.anchors.get('a')!);
    parent.visible = false;
    projectLabels(bus, camera, size, written);
    expect(style.display).toBe('none');
    parent.visible = true;
    projectLabels(bus, camera, size, written);
    expect(style.display).toBe('block');
  });

  it('mirrors the anchor labelState to data-state', () => {
    const { camera, bus, el, written } = setup([0, 0, 0], 100);
    (el as unknown as { dataset: Record<string, string> }).dataset = {};
    bus.anchors.get('a')!.userData.labelState = 'out';
    projectLabels(bus, camera, size, written);
    expect(el.dataset.state).toBe('out');
    bus.anchors.get('a')!.userData.labelState = 'in';
    projectLabels(bus, camera, size, written);
    expect(el.dataset.state).toBe('in');
  });
});
