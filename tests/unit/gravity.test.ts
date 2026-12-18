// Landscape play: DeviceMotion (device frame) → camera/screen frame for every screen orientation (SPEC 6, 17).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { deviceToScreen, Gravity, normAngle } from '../../src/ar/gravity';

const near = (v: THREE.Vector3, x: number, y: number, z: number) => {
  expect(v.x).toBeCloseTo(x, 9);
  expect(v.y).toBeCloseTo(y, 9);
  expect(v.z).toBeCloseTo(z, 9);
};

/** Feed one DeviceMotion sample (accelerationIncludingGravity, device frame) into a Gravity. */
const feed = (g: Gravity, x: number, y: number, z: number) =>
  (g as unknown as { onMotion: (e: unknown) => void }).onMotion({ accelerationIncludingGravity: { x, y, z } });

describe('normAngle', () => {
  it('snaps to 0/90/180/270, also for window.orientation = -90', () => {
    expect([0, 90, 180, 270, -90, -180, 360, 450].map(normAngle)).toEqual([0, 90, 180, 270, 270, 180, 0, 90]);
  });
});

describe('deviceToScreen', () => {
  // Phone held upright in front of the user, screen vertical: a (pointing away from the Earth) must be screen-up
  // in every orientation. Device x = the phone's own right edge in natural portrait, y = its top edge.
  it('0: portrait, top edge up', () => near(deviceToScreen(new THREE.Vector3(0, 9.8, 0), 0), 0, 9.8, 0));
  it('90: turned counter-clockwise, right edge up', () => near(deviceToScreen(new THREE.Vector3(9.8, 0, 0), 90), 0, 9.8, 0));
  it('180: upside down, bottom edge up', () => near(deviceToScreen(new THREE.Vector3(0, -9.8, 0), 180), 0, 9.8, 0));
  it('270: turned clockwise, left edge up', () => near(deviceToScreen(new THREE.Vector3(-9.8, 0, 0), 270), 0, 9.8, 0));
  it('-90 (iOS window.orientation) equals 270', () => near(deviceToScreen(new THREE.Vector3(-9.8, 0, 0), -90), 0, 9.8, 0));

  it('screen-right edge raised gives +x on screen in every orientation', () => {
    // Screen-right is the device's +x, −y, −x, +y edge at 0, 90, 180, 270.
    near(deviceToScreen(new THREE.Vector3(3, 0, 9), 0), 3, 0, 9);
    near(deviceToScreen(new THREE.Vector3(0, -3, 9), 90), 3, 0, 9);
    near(deviceToScreen(new THREE.Vector3(-3, 0, 9), 180), 3, 0, 9);
    near(deviceToScreen(new THREE.Vector3(0, 3, 9), 270), 3, 0, 9);
  });

  it('keeps z and length, and does not modify its input', () => {
    const v = new THREE.Vector3(1, 2, 3);
    for (const a of [0, 90, 180, 270]) {
      const r = deviceToScreen(v, a);
      expect(r.z).toBe(3);
      expect(r.length()).toBeCloseTo(v.length(), 12);
    }
    near(v, 1, 2, 3);
  });
});

describe('Gravity in landscape', () => {
  it('gCamera is the same physical direction before and after rotating the phone', () => {
    let angle = 0;
    const g = new Gravity(() => angle);
    // Phone flat over the table, screen-right edge slightly raised.
    feed(g, 2, 0, 9.6);              // portrait: screen-right = device +x
    const before = g.gCamera()!;
    angle = 90;
    feed(g, 0, -2, 9.6);             // turned counter-clockwise: screen-right = device −y
    near(g.gCamera()!, before.x, before.y, before.z);
    angle = 270;
    feed(g, 0, 2, 9.6);              // turned clockwise: screen-right = device +y
    near(g.gCamera()!, before.x, before.y, before.z);
    expect(before.x).toBeLessThan(0); // gravity pulls toward the lowered left edge
  });

  it('sign calibration works in landscape and survives a rotation', () => {
    let angle = 90;
    const g = new Gravity(() => angle);
    const nCam = new THREE.Vector3(0, 0, 1); // plate normal toward the camera, phone looking straight down
    feed(g, 0.5, -0.3, 9.7);
    g.addCalibration(nCam);
    angle = 0;
    feed(g, -0.3, 0.5, 9.7);
    g.addCalibration(nCam);
    g.finishCalibration(false);
    expect(g.calibration).toBe('ok');
    expect(g.sign).toBe(1);

    // A browser that reports inverted values is caught in landscape too.
    const inv = new Gravity(() => 270);
    feed(inv, 0.4, 0.2, -9.7);
    inv.addCalibration(nCam);
    inv.finishCalibration(false);
    expect(inv.calibration).toBe('inverted');
    expect(inv.gCamera()!.z).toBeLessThan(0); // corrected: gravity points away from the camera, into the table
  });
});
