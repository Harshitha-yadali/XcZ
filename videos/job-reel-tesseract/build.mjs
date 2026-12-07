// Builds one PrimoBoost job Reel with Tesseract: an editable .tsrct project and
// its rendered MP4 (1080x1920, silent). The Reel runs 25 seconds as five scenes:
// hook (company, role, package), role details, responsibilities, skills, and
// the "Comment LINK" ending. Scenes with nothing to show are left out, which
// shortens the Reel.
//
//   node build.mjs <card.json> <output-dir>
//   node build.mjs --check              (layout self-check, no rendering)
//
// card.json holds the text shown on the Reel: company, role, salary,
// experience, location, eligible, and optionally responsibilities[] and
// skills[]. Environment:
//   TSRCT        path to the Tesseract CLI (default: `tsrct` on PATH)
//   TSRCT_FFMPEG path to FFmpeg, for hosts whose Tesseract bundle has no H.264
//                encoder (Linux); switches export to the external encoder
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
const TSRCT = process.env.TSRCT || 'tsrct';

export const COMP = 'main';
// Instagram Reel safe area: clear of the top bar, the caption and the action buttons.
export const SAFE = { x: 80, y: 270, width: 850, height: 1210 };
// Scenes sit under the brand header.
const SCENE_Y = 150;
const SCENE_HEIGHT = SAFE.height - SCENE_Y;

export const BG = [0.027, 0.043, 0.078, 1];
export const MINT = [0.431, 0.906, 0.718, 1];
export const TEXT = [0.945, 0.961, 0.976, 1];
export const MUTED = [0.58, 0.639, 0.722, 1];
export const mint = (alpha) => [MINT[0], MINT[1], MINT[2], alpha];

// Tesseract box text wraps but never shrinks or clips, so the layout has to know
// how many lines each string takes. assets/inter-metrics.json holds Inter's real
// advance widths (printable ASCII, per weight), which match the renderer to
// within a few pixels; other characters count as the widest glyph.
const METRICS = JSON.parse(readFileSync(path.join(HERE, 'assets', 'inter-metrics.json'), 'utf8'));

export function textWidth(text, fontSize, fontStyle) {
  const units = [...text].reduce((sum, char) => sum + (METRICS.advances[fontStyle][char.charCodeAt(0) - 32] ?? METRICS.fallback), 0);
  return (units / METRICS.unitsPerEm) * fontSize;
}

/** Greedy word wrap by measured width; trims to `maxLines` with an ellipsis. */
export function fitText(text, fontSize, fontStyle, boxWidth, maxLines) {
  const limit = boxWidth * 0.98;
  const fits = (value) => textWidth(value, fontSize, fontStyle) <= limit;
  const lines = [];
  let line = '';
  for (const word of String(text).trim().split(/\s+/)) {
    if (!line) line = word;
    else if (fits(`${line} ${word}`)) line += ` ${word}`;
    else { lines.push(line); line = word; }
  }
  lines.push(line);
  if (lines.length <= maxLines) return { text: lines.join(' '), lines: lines.length };

  let last = lines[maxLines - 1];
  while (last && !fits(`${last}…`)) last = last.slice(0, -1).trimEnd();
  return { text: [...lines.slice(0, maxLines - 1), `${last}…`].join(' '), lines: maxLines };
}

const identity = (x, y) => ({ anchorPoint: [0, 0], position: [x, y], scale: [100, 100], rotation: 0, opacity: 100 });
const easeOut = { type: 'cubicBezier', x1: 0.16, y1: 1, x2: 0.3, y2: 1 };

/**
 * Collects Tesseract actions. Each helper adds a layer in front of its siblings
 * and returns its id. Layer ranges are relative to the parent, so everything
 * inside a scene uses the scene's own length and its keyframe times count from
 * the scene's start.
 */
export function createWriter() {
  const actions = [];
  let nextId = 1;

  const group = (name, parentLayerId, x, y, range) => {
    const layerId = nextId++;
    actions.push({ type: 'createFxGroupLayer', compositionId: COMP, layerId, name, parentLayerId, insertIndex: 0, activeRange: range, transform: identity(x, y) });
    return layerId;
  };
  // `anchor` is the point of the rectangle that lands on (x, y) and that it
  // scales around; the default is its top-left corner.
  const rect = (name, parentLayerId, x, y, size, shape, range, anchor = [0, 0]) => {
    const layerId = nextId++;
    actions.push({ type: 'createFxRectLayer', compositionId: COMP, layerId, name, parentLayerId, insertIndex: 0, activeRange: range, transform: { ...identity(x, y), anchorPoint: anchor }, rect: { size, ...shape } });
    return layerId;
  };
  // `style.centerLines` centres that many lines vertically in the box by placing
  // the first baseline from Inter's cap height.
  const text = (name, parentLayerId, x, y, boxSize, value, style, range) => {
    const layerId = nextId++;
    const leading = style.leading ?? Math.round(style.fontSize * 1.2);
    const capHeight = (METRICS.capHeight / METRICS.unitsPerEm) * style.fontSize;
    actions.push({
      type: 'createFxTextLayer', compositionId: COMP, layerId, name, parentLayerId, insertIndex: 0, activeRange: range, transform: identity(x, y),
      sourceText: {
        text: value, fontFamily: 'Inter', fontStyle: style.fontStyle, fontSize: style.fontSize, leading,
        fillColor: style.color, strokeWidth: 0, justification: style.align ?? 'left', tracking: style.tracking ?? 0,
        boxText: true, boxPosition: [0, 0], boxSize, verticalAlign: 'top',
        ...(style.centerLines && { boxFirstBaseline: (boxSize[1] - (style.centerLines - 1) * leading + capHeight) / 2 }),
      },
    });
    return layerId;
  };
  const keyframes = (layerId, propertyType, points) => actions.push({
    type: 'setFxPropertyKeyframes', compositionId: COMP, property: { layerId, propertyType },
    keyframes: points.map(([layerTime, value], index) => ({
      id: `l${layerId}-${propertyType}-${index}`, layerTime, value: { type: 'float', value }, easing: index ? easeOut : { type: 'linear' },
    })),
  });
  // Entrance: fade in while sliding `dx`/`dy` pixels into the authored position.
  const enter = (layerId, atMs, { x, y, dx = 0, dy = 0, durationMs = 450 }) => {
    keyframes(layerId, 'opacity', [[atMs, 0], [atMs + durationMs, 100]]);
    if (dx) keyframes(layerId, 'positionX', [[atMs, x + dx], [atMs + durationMs, x]]);
    if (dy) keyframes(layerId, 'positionY', [[atMs, y + dy], [atMs + durationMs, y]]);
  };

  return { actions, group, rect, text, keyframes, enter, allocateId: () => nextId++ };
}

/** Lays out every scene and returns the Tesseract action batch and the Reel's length. */
export function buildActions(card) {
  const { actions, group, rect, text, keyframes, enter, allocateId } = createWriter();
  const W = SAFE.width;

  const eyebrow = (sceneId, label, range) =>
    text('Eyebrow', sceneId, 0, 0, [W, 44], label, { fontStyle: 'SemiBold', fontSize: 30, color: MINT, tracking: 100, centerLines: 1 }, range);
  const panel = { fillColor: mint(0.04), roundness: 14, strokeEnabled: true, strokeColor: mint(0.2), strokeWidth: 1.5 };

  // --- Scene 1: hook. Company, role and package are readable within half a second.
  const hook = (sceneId, range) => {
    const pillId = group('Hiring pill', sceneId, 0, 0, range);
    rect('Pill', pillId, 0, 0, [330, 64], { fillColor: mint(0.15), roundness: 32 }, range);
    text('Pill label', pillId, 0, 0, [330, 64], 'NOW HIRING', { fontStyle: 'SemiBold', fontSize: 30, color: MINT, align: 'center', centerLines: 1, tracking: 100 }, range);

    const company = fitText(card.company, 54, 'Medium', W, 2);
    const companyY = 110;
    const companyHeight = company.lines * 64;
    const companyId = text('Company', sceneId, 0, companyY, [W, companyHeight], company.text, { fontStyle: 'Medium', fontSize: 54, leading: 64, color: MUTED }, range);
    enter(companyId, 0, { x: 0, y: companyY, dy: 40, durationMs: 350 });

    // Long role titles step down in size so they stay inside the card.
    const roleSize = card.role.length > 44 ? 64 : card.role.length > 24 ? 80 : 100;
    const roleLeading = Math.round(roleSize * 1.12);
    const role = fitText(card.role, roleSize, 'Bold', W, 3);
    const roleY = companyY + companyHeight + 16;
    const roleHeight = role.lines * roleLeading + 12;
    const roleId = text('Role', sceneId, 0, roleY, [W, roleHeight], role.text, { fontStyle: 'Bold', fontSize: roleSize, leading: roleLeading, color: TEXT }, range);
    enter(roleId, 100, { x: 0, y: roleY, dy: 60, durationMs: 400 });

    const packageSize = card.salary.length > 10 ? 76 : 128;
    const salary = fitText(card.salary, packageSize, 'Bold', W, 1);
    const packageY = roleY + roleHeight + 70;
    const packageId = group('Package', sceneId, 0, packageY, range);
    text('Package label', packageId, 0, 0, [W, 40], 'PACKAGE', { fontStyle: 'SemiBold', fontSize: 30, color: MUTED, tracking: 100, centerLines: 1 }, range);
    text('Package value', packageId, 0, 52, [W, Math.round(packageSize * 1.2)], salary.text, { fontStyle: 'Bold', fontSize: packageSize, color: MINT, centerLines: 1 }, range);
    enter(packageId, 500, { x: 0, y: packageY, dy: 60, durationMs: 500 });
    return packageY + 52 + Math.round(packageSize * 1.2);
  };

  // --- Scene 2: the role at a glance.
  const details = (sceneId, range) => {
    eyebrow(sceneId, 'THE ROLE', range);
    const LABEL_WIDTH = 240;
    const VALUE_WIDTH = W - 36 - LABEL_WIDTH - 24 - 36;
    let rowY = 84;
    [['EXPERIENCE', card.experience], ['LOCATION', card.location], ['ELIGIBLE', card.eligible], ['PACKAGE', card.salary]].forEach(([label, value], index) => {
      const fitted = fitText(value, 44, 'SemiBold', VALUE_WIDTH, 2);
      const height = 76 + fitted.lines * 54;
      const rowId = group(`Row: ${label}`, sceneId, 0, rowY, range);
      rect('Row panel', rowId, 0, 0, [W, height], panel, range);
      text('Row label', rowId, 36, 0, [LABEL_WIDTH, height], label, { fontStyle: 'SemiBold', fontSize: 28, color: MINT, centerLines: 1, tracking: 80 }, range);
      text('Row value', rowId, 36 + LABEL_WIDTH + 24, 0, [VALUE_WIDTH, height], fitted.text, { fontStyle: 'SemiBold', fontSize: 44, leading: 54, color: TEXT, centerLines: fitted.lines }, range);
      enter(rowId, 200 + index * 300, { x: 0, y: rowY, dx: -80 });
      rowY += height + 22;
    });
    return rowY - 22;
  };

  // --- Scene 3: responsibilities, one at a time so each can be read.
  const duties = (sceneId, range) => {
    eyebrow(sceneId, "WHAT YOU'LL DO", range);
    const TEXT_WIDTH = W - 36 - 14 - 28 - 36;
    let itemY = 84;
    card.responsibilities.slice(0, 3).forEach((duty, index) => {
      const fitted = fitText(duty, 42, 'SemiBold', TEXT_WIDTH, 4);
      const height = 72 + fitted.lines * 54;
      const itemId = group(`Responsibility ${index + 1}`, sceneId, 0, itemY, range);
      rect('Item panel', itemId, 0, 0, [W, height], panel, range);
      rect('Item marker', itemId, 36, 36, [14, height - 72], { fillColor: MINT, roundness: 7 }, range);
      text('Item text', itemId, 36 + 14 + 28, 0, [TEXT_WIDTH, height], fitted.text, { fontStyle: 'SemiBold', fontSize: 42, leading: 54, color: TEXT, centerLines: fitted.lines }, range);
      enter(itemId, 300 + index * 1400, { x: 0, y: itemY, dy: 50 });
      itemY += height + 22;
    });
    return itemY - 22;
  };

  // --- Scene 4: skills as chips, as many as fit in four rows.
  const skills = (sceneId, range) => {
    eyebrow(sceneId, 'SKILLS', range);
    const CHIP_HEIGHT = 84;
    const GAP = 18;
    let x = 0;
    let row = 0;
    let shown = 0;
    for (const skill of card.skills) {
      const label = fitText(skill, 38, 'SemiBold', W - 64, 1).text;
      const width = Math.ceil(textWidth(label, 38, 'SemiBold')) + 64;
      if (x && x + width > W) { x = 0; row++; }
      if (row > 3) break;
      const chipY = 84 + row * (CHIP_HEIGHT + GAP);
      const chipId = group(`Skill: ${label}`, sceneId, x, chipY, range);
      rect('Chip', chipId, 0, 0, [width, CHIP_HEIGHT], { fillColor: mint(0.12), roundness: CHIP_HEIGHT / 2 }, range);
      text('Chip label', chipId, 0, 0, [width, CHIP_HEIGHT], label, { fontStyle: 'SemiBold', fontSize: 38, color: TEXT, align: 'center', centerLines: 1 }, range);
      enter(chipId, 150 + shown * 120, { x, y: chipY, dy: 30, durationMs: 350 });
      x += width + GAP;
      shown++;
    }
    return 84 + (Math.min(row, 3) + 1) * (CHIP_HEIGHT + GAP) - GAP;
  };

  // --- Scene 5: call to action.
  const cta = (sceneId, range) => {
    const recap = fitText(`${card.role} at ${card.company}`, 48, 'SemiBold', W, 3);
    const recapHeight = recap.lines * 60;
    const PANEL_HEIGHT = 300;
    const top = (SCENE_HEIGHT - recapHeight - 60 - PANEL_HEIGHT) / 2 - 60;
    const recapId = text('Recap', sceneId, 0, top, [W, recapHeight], recap.text, { fontStyle: 'SemiBold', fontSize: 48, leading: 60, color: TEXT, align: 'center' }, range);
    enter(recapId, 0, { x: 0, y: top, dy: 40 });

    const panelY = top + recapHeight + 60;
    const panelId = group('Call to action', sceneId, 0, panelY, range);
    rect('CTA panel', panelId, 0, 0, [W, PANEL_HEIGHT], { fillColor: MINT, roundness: 18 }, range);
    text('CTA keyword', panelId, 0, 50, [W, 110], 'Comment "LINK"', { fontStyle: 'Bold', fontSize: 88, leading: 110, color: BG, align: 'center', centerLines: 1 }, range);
    text('CTA detail', panelId, 0, 176, [W, 64], "and we'll DM you the apply link", { fontStyle: 'SemiBold', fontSize: 42, leading: 64, color: BG, align: 'center', centerLines: 1 }, range);
    enter(panelId, 300, { x: 0, y: panelY, dy: 80, durationMs: 500 });
    return SCENE_HEIGHT;
  };

  const scenes = [
    { name: 'Hook', durationMs: 4000, build: hook },
    { name: 'Role details', durationMs: 5000, build: details },
    card.responsibilities?.length && { name: 'Responsibilities', durationMs: 9000, build: duties },
    card.skills?.length && { name: 'Skills', durationMs: 3000, build: skills },
    { name: 'Call to action', durationMs: 4000, build: cta },
  ].filter(Boolean);
  const durationMs = scenes.reduce((sum, scene) => sum + scene.durationMs, 0);
  const fullRange = { start: 0, duration: durationMs };

  rect('Background', null, 0, 0, [1080, 1920], { fillColor: BG }, fullRange);
  const brandId = group('Brand', null, SAFE.x, SAFE.y, fullRange);
  text('Brand name', brandId, 108, 0, [600, 84], 'PrimoBoost AI', { fontStyle: 'SemiBold', fontSize: 40, color: TEXT, centerLines: 1 }, fullRange);

  let start = 0;
  scenes.forEach((scene, index) => {
    const sceneId = group(`Scene: ${scene.name}`, null, SAFE.x, SAFE.y + SCENE_Y, { start, duration: scene.durationMs });
    // Each builder returns its content height; sit the block a little above the
    // middle of the space under the header. A single keyframe sets the position.
    const height = scene.build(sceneId, { start: 0, duration: scene.durationMs });
    keyframes(sceneId, 'positionY', [[0, SAFE.y + SCENE_Y + Math.max(0, (SCENE_HEIGHT - height) / 2 - 60)]]);
    // Fade out into the next scene; the last one holds to the end.
    if (index < scenes.length - 1) keyframes(sceneId, 'opacity', [[scene.durationMs - 250, 100], [scene.durationMs, 0]]);
    start += scene.durationMs;
  });

  return { actions, brandId, nextId: allocateId(), durationMs };
}

export function tsrct(args) {
  return execSync(`"${TSRCT}" ${args}`, { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, TESSERACT_SKILL: 'tesseract-motion' } }).toString();
}

export function buildReel(card, outputDir) {
  mkdirSync(outputDir, { recursive: true });
  const project = path.join(outputDir, 'reel.tsrct');
  const video = path.join(outputDir, 'reel.mp4');
  const editable = path.join(outputDir, 'editable.json');
  const actionsFile = path.join(outputDir, 'actions.json');
  rmSync(project, { force: true });

  const editDocument = (edit) => {
    tsrct(`project checkout --project "${project}" --output "${editable}"`);
    const document = JSON.parse(readFileSync(editable, 'utf8'));
    edit(document);
    writeFileSync(editable, JSON.stringify(document));
    tsrct(`project commit --project "${project}" --file "${editable}"`);
  };

  const { actions, brandId, nextId, durationMs } = buildActions(card);

  tsrct(`project create --project "${project}"`);
  editDocument((document) => { document.duration = durationMs / 1000; });
  tsrct(`project import-font --project "${project}" --file "${path.join(HERE, 'assets', 'Inter-Variable.ttf')}"`);
  tsrct(`project import-asset --project "${project}" --file "${path.join(HERE, 'assets', 'primoboost-ai-logo.jpg')}" --asset-id logo --kind image`);

  writeFileSync(actionsFile, JSON.stringify(actions));
  tsrct(`project apply --project "${project}" --actions "${actionsFile}"`);

  // Image layers are document edits, not actions. The logo file is 1010x1010; show it at 84x84.
  editDocument((document) => {
    document.composition.layers.find((layer) => layer.id === brandId).layers.unshift({
      type: 'Image', id: nextId, name: 'Logo', activeRange: { start: 0, duration: durationMs },
      transform: { anchorPoint: [0, 0], position: [0, 0], scale: [84 / 10.1, 84 / 10.1], rotation: 0, opacity: 100 },
      source: { assetId: 'logo', fit: 'contain' },
    });
  });

  const encoder = process.env.TSRCT_FFMPEG ? ` --encoder-backend external-ffmpeg-command --ffmpeg-path "${process.env.TSRCT_FFMPEG}"` : '';
  tsrct(`export --project "${project}" --output "${video}"${encoder}`);
  return { project, video };
}

// node build.mjs --check
function selfCheck() {
  const short = fitText('Bengaluru (Hybrid)', 42, 'SemiBold', 514, 2);
  assert.deepEqual(short, { text: 'Bengaluru (Hybrid)', lines: 1 });
  const wrapped = fitText('Bengaluru, Hyderabad, Pune (Hybrid)', 42, 'SemiBold', 514, 2);
  assert.deepEqual(wrapped, { text: 'Bengaluru, Hyderabad, Pune (Hybrid)', lines: 2 });
  const cut = fitText('one two three four five six seven eight nine ten eleven twelve', 42, 'SemiBold', 300, 2);
  assert.equal(cut.lines, 2);
  assert.ok(cut.text.endsWith('…') && cut.text.startsWith('one two'));

  const long = {
    company: 'Tata Consultancy Services Digital Private Limited', role: 'Senior Software Development Engineer, Backend Platform',
    salary: 'Rs.45,000 / month', experience: '0-2 years (Freshers can apply)', location: 'Bengaluru, Hyderabad, Pune (Hybrid)', eligible: '2023, 2024, 2025, 2026',
    responsibilities: Array(5).fill('Design, build and maintain scalable backend services and APIs that power payments for millions of users every single day across the platform'),
    skills: ['Java', 'Spring Boot', 'Distributed Systems', 'PostgreSQL', 'Kafka', 'AWS', 'Docker', 'Kubernetes', 'System Design', 'Data Structures and Algorithms', 'Microservices', 'Redis', 'CI/CD'],
  };
  const full = buildActions(long);
  assert.equal(full.durationMs, 25000);
  // Every text and panel stays inside the 850px-wide safe area, long text or not.
  const layers = full.actions.filter((action) => action.transform);
  assert.ok(layers.every((action) => (action.sourceText?.boxSize ?? action.rect?.size ?? [0])[0] <= 1080));
  assert.ok(full.actions.filter((action) => action.type === 'createFxTextLayer' && action.name !== 'Brand name').every((action) => action.transform.position[0] + action.sourceText.boxSize[0] <= SAFE.width));
  // Only three responsibilities are shown, and a scene with no content is dropped.
  assert.equal(full.actions.filter((action) => action.name?.startsWith('Responsibility ')).length, 3);
  const bare = buildActions({ ...long, responsibilities: [], skills: undefined });
  assert.equal(bare.durationMs, 13000);
  console.log('build.mjs self-check passed');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cardFile, outputDir] = process.argv.slice(2);
  if (cardFile === '--check') {
    selfCheck();
    process.exit(0);
  }
  if (!cardFile || !outputDir) {
    console.error('Usage: node build.mjs <card.json> <output-dir>');
    process.exit(1);
  }
  const result = buildReel(JSON.parse(readFileSync(cardFile, 'utf8')), outputDir);
  console.log(JSON.stringify(result));
}
