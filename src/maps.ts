import type { AreaDef } from './types'

// North is -Z. A traversable 28 x 32 rectangle with the last two units
// clipped at the corners. The Quay also has the ferry access in ferry.ts. All solids use the same anchors as their meshes.
export const MAPS: AreaDef[] = [
  {
    name: 'Kite Quay', subtitle: 'The port of borrowed names',
    spawn: { x: 0, z: 10.6 }, returnSpawn: { x: 0, z: -11.6 },
    obstacles: [
      { id: 'plum', x: -7.3, z: 10.6, r: 1.45 },
      { id: 'house', x: -12, z: 5.8, r: 2.7 },
      { id: 'house', x: -12, z: 1.6, r: 2.7 },
      { id: 'stall', x: 6.4, z: 8.1, r: 1.58 },
      { id: 'house', x: 11.6, z: 8.9, r: 2.8 },
      { id: 'wind', x: -10.7, z: -6.4, r: 1.96 },
      { id: 'well', x: 3.4, z: 0.4, r: 1.42 },
      { id: 'plum', x: 10.8, z: -2.8, r: 1.5 },
      { id: 'house', x: 10, z: -11, r: 2.62 },
      { id: 'stall', x: -6.8, z: -12.2, r: 1.57 }
    ],
    props: [
      { kind: 'memory', id: 'ledger', x: -7.5, z: -5.8, r: .58 },
      { kind: 'crane', id: 'redCrane', x: -9.3, z: 10, r: .45 },
      { kind: 'chest', id: 'cache0', x: 8.7, z: 2.4, r: .58 },
      { kind: 'mooring', id: 'lastBoat', x: 10.5, z: 24.9, r: .35 },
      { kind: 'gate', id: 'toGarden', x: 0, z: -14.5, r: .78 }
    ],
    units: [
      { kind: 'scribe', id: 'itsuki', x: 2.8, z: 9.4, yaw: -1.08 },
      { kind: 'ferry', id: 'ume', x: -5.9, z: 1.8, yaw: .88 },
      { kind: 'wraith', id: 'q1', x: -3.4, z: -6.4, yaw: .3 },
      { kind: 'wraith', id: 'q2', x: .9, z: -7.5, yaw: -.4 },
      { kind: 'wisp', id: 'q3', x: -1.2, z: -9.8 }
    ]
  },
  {
    name: 'Glassreed Walk', subtitle: 'The garden under salt',
    spawn: { x: 0, z: 11.4 }, returnSpawn: { x: 0, z: -11.6 },
    obstacles: [
      { id: 'ruin', x: -7.6, z: 11.8, r: 1.38 },
      { id: 'ruin', x: 7.55, z: 11.8, r: 1.42 },
      { id: 'pool', x: -3.7, z: 5.8, r: 1.68 },
      { id: 'pool', x: 4.2, z: 4.8, r: 1.84 },
      { id: 'reed', x: -11.6, z: -.7, r: 1.56 },
      { id: 'reed', x: 11.6, z: -1.4, r: 1.65 },
      { id: 'ruin', x: -4.3, z: -3.65, r: 1.3 },
      { id: 'reed', x: 3.6, z: -4.2, r: 1.45 },
      { id: 'pool', x: -9.5, z: -10.4, r: 2.1 },
      { id: 'ruin', x: 9, z: -10, r: 1.55 }
    ],
    props: [
      { kind: 'gate', id: 'toPost', x: -4.81, z: 10.32, r: .74 },
      { kind: 'gate', id: 'toQuay', x: 0, z: 14.75, r: .75 },
      { kind: 'memory', id: 'reedEast', x: 9.4, z: -2.6, r: .56 },
      { kind: 'memory', id: 'reedWest', x: -9.25, z: -2.4, r: .56 },
      { kind: 'crane', id: 'watchPost', x: -11.9, z: -13.3, r: .45 },
      { kind: 'chest', id: 'cache1', x: -12, z: -6.7, r: .6 },
      { kind: 'gate', id: 'toBelfry', x: 0, z: -14.65, r: .75 }
    ],
    units: [
      { kind: 'wraith', id: 'e1', x: 7.4, z: 1.1, yaw: -.72 },
      { kind: 'wisp', id: 'e2', x: 10.65, z: -4.85, yaw: -.68 },
      { kind: 'wraith', id: 'w1', x: -7.6, z: 2.45, yaw: .72 },
      { kind: 'wisp', id: 'w2', x: -8.8, z: -4.45, yaw: .62 },
      { kind: 'wraith', id: 'g1', x: 0, z: -7.65 },
      { kind: 'wisp', id: 'g2', x: 4.1, z: -11.45, yaw: -.38 },
      { kind: 'wisp', id: 'g3', x: -4.1, z: -11.45, yaw: .38 }
    ]
  },
  {
    name: 'Hollow Belfry', subtitle: 'The last toll',
    spawn: { x: 0, z: 11.4 }, returnSpawn: { x: 0, z: -10.8 },
    obstacles: [
      { id: 'column', x: -9, z: 10, r: 1.48 },
      { id: 'column', x: 9, z: 10, r: 1.48 },
      { id: 'incense', x: -7, z: 3.5, r: 1.14 },
      { id: 'incense', x: 7, z: 3.5, r: 1.14 },
      { id: 'column', x: -11.2, z: -3.5, r: 1.48 },
      { id: 'column', x: 11.2, z: -3.5, r: 1.48 },
      { id: 'column', x: -7.3, z: -11.7, r: 1.48 },
      { id: 'column', x: 7.3, z: -11.7, r: 1.48 }
    ],
    props: [
      { kind: 'gate', id: 'toWalk', x: 0, z: 14.7, r: .78 },
      { kind: 'bell', id: 'bell', x: 0, z: -13, r: 2.02 },
      { kind: 'chest', id: 'cache2', x: 11.5, z: 5.5, r: .6 }
    ],
    units: [
      { kind: 'warden', id: 'kami', x: 0, z: -4.7 },
      { kind: 'wisp', id: 'b1', x: -3.8, z: -5.8, yaw: .42 },
      { kind: 'wisp', id: 'b2', x: 3.8, z: -5.8, yaw: -.42 }
    ]
  },
  {
    name: 'The Sunken Post', subtitle: 'Letters beneath the tide',
    spawn: { x: 0, z: 11.35 }, returnSpawn: { x: 0, z: 11.35 },
    obstacles: [
      { id: 'tidepool', x: -5.5, z: 6.9, r: 3.24 },
      { id: 'tidepool', x: 5.82, z: 4.7, r: 3.17 },
      { id: 'tidepool', x: -6.6, z: -4.5, r: 3.51 },
      { id: 'tidepool', x: 5.87, z: -7.38, r: 3.41 },
      { id: 'wreck', x: .03, z: -1.44, r: 1.68 },
      { id: 'lily', x: -11.7, z: 11.8, r: 1.7 },
      { id: 'lily', x: 10.97, z: 12.72, r: 1.53 },
      { id: 'postbox', x: -11.97, z: 3.48, r: .9 },
      { id: 'postbox', x: 11.67, z: -1.27, r: .88 },
      { id: 'wreck', x: -8.4, z: -12.68, r: 1.57 },
      { id: 'lily', x: 11.65, z: -12.4, r: 1.62 }
    ],
    props: [
      { kind: 'gate', id: 'fromPost', x: 0, z: 14.62, r: .74 },
      { kind: 'memory', id: 'lanternTide', x: 8.9, z: 9.16, r: .63 },
      { kind: 'memory', id: 'lanternMoon', x: -9.65, z: 1.18, r: .63 },
      { kind: 'memory', id: 'lanternWind', x: 11.29, z: -7.2, r: .63 },
      { kind: 'chest', id: 'cache3', x: -11.58, z: -9.53, r: .57 },
      { kind: 'memory', id: 'lostMail', x: -.8, z: -13.22, r: .62 }
    ],
    units: [
      { kind: 'wraith', id: 'p1', x: -.7, z: 3.15 },
      { kind: 'wisp', id: 'p2', x: 4.9, z: .25, yaw: -.28 },
      { kind: 'wisp', id: 'p3', x: -5.15, z: .3, yaw: .47 },
      { kind: 'wraith', id: 'd1', x: .36, z: -8.78 },
      { kind: 'wraith', id: 'd2', x: -3.9, z: -9.3, yaw: .39 },
      { kind: 'wisp', id: 'd3', x: 2.15, z: -12.35 }
    ]
  }
]
