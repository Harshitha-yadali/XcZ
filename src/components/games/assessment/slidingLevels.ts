import type { PuzzleDef } from './slidingEngine';

/**
 * Ten levels, three puzzles each. Skip moves on to the next puzzle of the same level.
 * Every puzzle was made by a generator and solved by `solve`; the test re-checks `min`.
 */
export const SLIDING_LEVELS: PuzzleDef[][] = [
  // Level 1
  [
    { map: ['ae.f', '.e@.', 'bcdd', 'b...'], hole: [3, 3], min: 2 },
    { map: ['@..b', 'ehdf', 'ah.g', 'c..g'], hole: [2, 3], min: 2 },
    { map: ['d.gg', 'c.@f', 'ee..', 'b.aa'], hole: [1, 3], min: 2 },
  ],
  // Level 2
  [
    { map: ['g.ee', 'd.cc', 'dfb.', 'hfb.', 'h@aa'], hole: [1, 0], min: 3 },
    { map: ['eegg', 'bb@.', 'bba.', '.dc.', '.dff'], hole: [3, 4], min: 3 },
    { map: ['dcc.', 'h.ii', 'h..e', 'g.@f', 'aabb'], hole: [3, 0], min: 3 },
  ],
  // Level 3
  [
    { map: ['hdgi', 'hd@i', 'e.cc', '.aa.', 'b.f.'], hole: [2, 4], min: 4 },
    { map: ['dbb.', '.bb.', 'agge', 'a.@.', 'ccff'], hole: [3, 0], min: 4 },
    { map: ['gaad', '@aa.', 'cccb', 'f.e.', 'f.e.'], hole: [0, 4], min: 4 },
  ],
  // Level 4
  [
    { map: ['ggg.', 'bbb.', 'eddd', 'e.aa', '.caa', 'ff.@'], hole: [3, 0], min: 6 },
    { map: ['gddc', '.@e.', 'ihej', '.haa', 'bhaa', 'b.ff'], hole: [1, 5], min: 6 },
    { map: ['@.ii', 'gaad', '.aad', 'efbd', 'ecb.', 'hc..'], hole: [1, 5], min: 6 },
  ],
  // Level 5
  [
    { map: ['hB.', 'cAf', 'gda', 'eb.', 'i@.'], hole: [2, 0], min: 6 },
    { map: ['@bd', '.b.', 'aeB', 'acf', '.cA'], hole: [1, 4], min: 6 },
    { map: ['B.c', 'b.e', 'b.A', 'fa@', 'dgg'], hole: [1, 0], min: 6 },
  ],
  // Level 6
  [
    { map: ['iha', '@Aa', 'fe.', '.gB', 'cdb'], hole: [0, 4], min: 8 },
    { map: ['hba', '@bB', 'e.c', 'efg', '.Ad'], hole: [2, 4], min: 9 },
    { map: ['bbA', '@dc', '..c', 'eBf', 'gaf'], hole: [1, 4], min: 9 },
  ],
  // Level 7
  [
    { map: ['.ddd', 'gg@.', 'jaac', 'jaac', 'hibe', 'hff.'], hole: [3, 5], min: 10 },
    { map: ['fddd', '@.ch', 'iaah', 'gaa.', 'gbbe', '.bbe'], hole: [2, 5], min: 10 },
    { map: ['hhhk', 'gc.e', 'gdi.', 'ldif', 'aa@j', 'aa.b'], hole: [3, 0], min: 8 },
  ],
  // Level 8
  [
    { map: ['BBBgg', '.d@hC', 'cbbjC', '.bbA.', 'ff.Ai', 'eaaAi', 'eaaDk'], hole: [2, 6], min: 10 },
    { map: ['BBBee', 'D.f@h', 'A.f.g', 'ACcaa', 'ACcaa', 'ddcbb', 'dd.bb'], hole: [4, 6], min: 10 },
    { map: ['BBBCh', '@..Ch', 'dffaa', 'dffaa', 'd.DgA', 'bb.gA', 'ceeeA'], hole: [0, 6], min: 11 },
  ],
  // Level 9
  [
    { map: ['.bb', 'a.c', 'fdc', 'fd@', 'eeA'], hole: [2, 0], min: 13 },
    { map: ['ee@', '.aa', 'cd.', 'cbA', 'ghf'], hole: [0, 4], min: 11 },
    { map: ['dde', 'ga@', 'faA', '.hb', '.cc'], hole: [0, 4], min: 12 },
  ],
  // Level 10
  [
    { map: ['iDhhh', 'iDgCC', 'aagdB', 'aa.dB', '.ffbB', 'cc.@e', '.AAAe'], hole: [0, 0], min: 15 },
    { map: ['eAAAh', 'eff.d', 'i.aad', 'bbaa.', 'bbc.B', 'DCC@B', 'DgggB'], hole: [0, 0], min: 14 },
    { map: ['B..CC', 'B@i.d', 'B.aad', 'gbaad', 'gbeeh', 'Dbeec', 'DAAAf'], hole: [4, 6], min: 15 },
  ],
];

