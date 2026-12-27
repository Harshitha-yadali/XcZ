// Builds the page-walkthrough Reel: the real job page from the site scrolls by
// like a phone screen recording while each detail is outlined and captioned,
// ending on the "Comment LINK" card.
//
//   node page-reel.mjs <card.json> <capture.json> <output-dir>
//
// capture.json is the output of capture.mjs (screenshot path, size, section
// boxes). Scene lengths can be stretched to fit a voiceover; see sceneScript().
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BG, COMP, HERE, MINT, MUTED, SAFE, TEXT, createWriter, fitText, mint, tsrct } from './build.mjs';

const FRAME = { width: 1080, height: 1920 };
// Where on screen the outlined section is centred: above the caption panel.
const FOCUS_Y = 700;
// The caption panel's bottom edge, at the bottom of the Reel safe area.
const CAPTION_BOTTOM = SAFE.y + SAFE.height - 10;
const SCROLL_MS = 500;

/**
 * The scenes in order: which page section each one outlines, its on-screen
 * caption, the line a voiceover speaks, and its length when there is no
 * voiceover. With one, each scene lasts exactly as long as its line, so the
 * narration runs without gaps.
 */
export function sceneScript(card) {
  // Spoken text reads "Bangalore, Onsite", not the brackets shown on screen.
  const spokenLocation = card.location.replace(/\s*\((.*)\)$/, ', $1');
  return [
    { section: ['title'], label: 'NOW HIRING', value: card.role, sub: card.company, say: `${card.company} is hiring: ${card.role}.`, silentMs: 4000 },
    { section: ['package'], label: 'PACKAGE', value: card.salary, say: `The package is ${card.salary}.`, silentMs: 3500 },
    { section: ['location'], label: 'LOCATION', value: card.location, say: `Location: ${spokenLocation}.`, silentMs: 3500 },
    { section: ['audience', 'experience'], label: 'WHO CAN APPLY', value: card.eligible, sub: `Experience: ${card.experience}`, say: `Open to ${card.eligible} graduates. Experience needed: ${card.experience}.`, silentMs: 4500 },
    { section: ['description'], label: 'JOB DESCRIPTION', value: 'Full details on the job page', say: 'Check the full job description on the page.', silentMs: 5500, scrollThrough: true },
    { cta: true, say: "Comment LINK and we'll send you the apply link.", silentMs: 4000 },
  ];
}

/** The box around every listed section that the capture found, or null. */
function boxOf(capture, names) {
  const boxes = names.map((name) => capture.sections[name]).filter(Boolean);
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return { x, y, width: Math.max(...boxes.map((box) => box.x + box.width)) - x, height: Math.max(...boxes.map((box) => box.y + box.height)) - y };
}

/**
 * Lays out the Reel. `durationsMs` gives each scene's length (same order as
 * sceneScript); omit it for the silent lengths. Returns the actions, the page
 * group's id (the screenshot is added to it afterwards), the scene starts and
 * the sound-effect cues as [name, timeMs] pairs.
 */
export function buildPageActions(card, capture, durationsMs) {
  const { actions, group, rect, text, keyframes, enter, allocateId } = createWriter();
  const scenes = sceneScript(card).map((scene, index) => ({ ...scene, durationMs: durationsMs?.[index] ?? scene.silentMs }));
  const totalMs = scenes.reduce((sum, scene) => sum + scene.durationMs, 0);
  const fullRange = { start: 0, duration: totalMs };
  const maxScroll = Math.max(0, capture.height - FRAME.height);
  const clampScroll = (value) => Math.round(Math.min(maxScroll, Math.max(0, value)));
  const W = SAFE.width;

  rect('Background', null, 0, 0, [FRAME.width, FRAME.height], { fillColor: BG }, fullRange);
  const pageId = group('Job page', null, 0, 0, fullRange);

  const scrollPoints = [[0, 0]];
  let scroll = 0;
  let start = 0;
  const starts = [];
  const cues = [];
  for (const scene of scenes) {
    starts.push(start);
    const range = { start, duration: scene.durationMs };
    const local = { start: 0, duration: scene.durationMs };

    if (scene.cta) {
      // A riser builds into the card and an impact lands with it.
      cues.push(['short-riser', Math.max(0, start - 900)], ['soft-impact', start + 200]);
      const veil = rect('Dim page', null, 0, 0, [FRAME.width, FRAME.height], { fillColor: [BG[0], BG[1], BG[2], 0.9] }, range);
      keyframes(veil, 'opacity', [[0, 0], [400, 100]]);

      const recap = fitText(`${card.role} at ${card.company}`, 52, 'SemiBold', W, 3);
      const recapHeight = recap.lines * 64;
      const PANEL_HEIGHT = 300;
      const top = SAFE.y + (SAFE.height - recapHeight - 60 - PANEL_HEIGHT) / 2;
      const ctaId = group('Call to action', null, SAFE.x, top, range);
      text('Recap', ctaId, 0, 0, [W, recapHeight], recap.text, { fontStyle: 'SemiBold', fontSize: 52, leading: 64, color: TEXT, align: 'center' }, local);
      rect('CTA panel', ctaId, 0, recapHeight + 60, [W, PANEL_HEIGHT], { fillColor: MINT, roundness: 18 }, local);
      text('CTA keyword', ctaId, 0, recapHeight + 110, [W, 110], 'Comment "LINK"', { fontStyle: 'Bold', fontSize: 88, leading: 110, color: BG, align: 'center', centerLines: 1 }, local);
      text('CTA detail', ctaId, 0, recapHeight + 236, [W, 64], "and we'll DM you the apply link", { fontStyle: 'SemiBold', fontSize: 42, leading: 64, color: BG, align: 'center', centerLines: 1 }, local);
      enter(ctaId, 200, { x: SAFE.x, y: top, dy: 80, durationMs: 500 });
      start += scene.durationMs;
      continue;
    }

    // Scroll so the section sits at the focus line, then outline it.
    const box = boxOf(capture, scene.section);
    if (box) {
      const target = clampScroll(scene.scrollThrough ? box.y - 320 : box.y + box.height / 2 - FOCUS_Y);
      // Hold the previous position until this scene starts, then move.
      if (target !== scroll) {
        if (start > 0) scrollPoints.push([start, -scroll]);
        scrollPoints.push([start + SCROLL_MS, -target]);
        cues.push(['air-whoosh', start]);
      }
      scroll = target;
      if (scene.scrollThrough) {
        // Keep moving down through a long section for the rest of the scene.
        const end = clampScroll(target + Math.min(Math.max(0, box.height - 700), 1000));
        if (end !== scroll) {
          // The move above may have been skipped; make sure this glide starts from a key in this scene.
          if (scrollPoints.at(-1)[0] < start) scrollPoints.push([start, -scroll]);
          scrollPoints.push([start + scene.durationMs - 100, -end]);
        }
        scroll = end;
      } else {
        const PAD = 14;
        const outline = rect(`Outline: ${scene.label}`, pageId, box.x - PAD, box.y - PAD, [box.width + PAD * 2, box.height + PAD * 2], {
          fillColor: mint(0.1), roundness: 26, strokeEnabled: true, strokeColor: MINT, strokeWidth: 8,
        }, range);
        keyframes(outline, 'opacity', [[0, 0], [SCROLL_MS - 100, 0], [SCROLL_MS + 150, 100]]);

        // A tap ripple on the section, like a finger pressing it, with a pop.
        const RING = 140;
        const ripple = rect(`Tap: ${scene.label}`, pageId, box.x + box.width / 2, box.y + box.height / 2, [RING, RING], {
          fillColor: mint(0.25), roundness: RING / 2, strokeEnabled: true, strokeColor: MINT, strokeWidth: 6,
        }, range, [RING / 2, RING / 2]);
        keyframes(ripple, 'opacity', [[0, 0], [SCROLL_MS - 1, 0], [SCROLL_MS, 90], [SCROLL_MS + 550, 0]]);
        keyframes(ripple, 'scaleX', [[SCROLL_MS, 40], [SCROLL_MS + 550, 230]]);
        keyframes(ripple, 'scaleY', [[SCROLL_MS, 40], [SCROLL_MS + 550, 230]]);
        cues.push(['soft-pop', start + SCROLL_MS]);
      }
    }

    // Caption panel, bottom-anchored in the safe area.
    const valueSize = scene.value.length > 40 ? 46 : scene.value.length > 22 ? 56 : 72;
    const valueLeading = Math.round(valueSize * 1.16);
    const value = fitText(scene.value, valueSize, 'Bold', W - 80, 3);
    const sub = scene.sub ? fitText(scene.sub, 36, 'Medium', W - 80, 1) : null;
    const valueHeight = value.lines * valueLeading + 8;
    const panelHeight = 36 + 40 + 14 + valueHeight + (sub ? 10 + 46 : 0) + 34;
    const panelY = CAPTION_BOTTOM - panelHeight;
    const captionId = group(`Caption: ${scene.label}`, null, SAFE.x, panelY, range);
    rect('Caption panel', captionId, 0, 0, [W, panelHeight], { fillColor: [BG[0], BG[1], BG[2], 0.95], roundness: 24, strokeEnabled: true, strokeColor: mint(0.45), strokeWidth: 2 }, local);
    text('Caption label', captionId, 40, 36, [W - 80, 40], scene.label, { fontStyle: 'SemiBold', fontSize: 30, color: MINT, tracking: 100, centerLines: 1 }, local);
    text('Caption value', captionId, 40, 36 + 40 + 14, [W - 80, valueHeight], value.text, { fontStyle: 'Bold', fontSize: valueSize, leading: valueLeading, color: TEXT }, local);
    if (sub) text('Caption detail', captionId, 40, 36 + 40 + 14 + valueHeight + 10, [W - 80, 46], sub.text, { fontStyle: 'Medium', fontSize: 36, color: MUTED, centerLines: 1 }, local);
    enter(captionId, 150, { x: SAFE.x, y: panelY, dy: 60, durationMs: 400 });

    start += scene.durationMs;
  }

  if (scrollPoints.length > 1) keyframes(pageId, 'positionY', scrollPoints);
  return { actions, pageId, imageId: allocateId(), totalMs, starts, cues };
}

export function buildPageReel(card, capture, outputDir, durationsMs) {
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

  const { actions, pageId, imageId, totalMs, starts, cues } = buildPageActions(card, capture, durationsMs);

  tsrct(`project create --project "${project}"`);
  editDocument((document) => { document.duration = totalMs / 1000; });
  tsrct(`project import-font --project "${project}" --file "${path.join(HERE, 'assets', 'Inter-Variable.ttf')}"`);
  tsrct(`project import-asset --project "${project}" --file "${capture.file}" --asset-id page --kind image`);

  writeFileSync(actionsFile, JSON.stringify(actions));
  tsrct(`project apply --project "${project}" --actions "${actionsFile}"`);

  // Image layers are document edits, not actions. The screenshot goes last in
  // the page group so the outlines draw over it.
  editDocument((document) => {
    document.composition.layers.find((layer) => layer.id === pageId).layers.push({
      type: 'Image', id: imageId, name: 'Page screenshot', activeRange: { start: 0, duration: totalMs },
      transform: { anchorPoint: [0, 0], position: [0, 0], scale: [100, 100], rotation: 0, opacity: 100 },
      source: { assetId: 'page', fit: 'contain' },
    });
  });

  const encoder = process.env.TSRCT_FFMPEG ? ` --encoder-backend external-ffmpeg-command --ffmpeg-path "${process.env.TSRCT_FFMPEG}"` : '';
  tsrct(`export --project "${project}" --output "${video}"${encoder}`);
  return { project, video, totalMs, starts, cues };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cardFile, captureFile, outputDir] = process.argv.slice(2);
  if (!cardFile || !captureFile || !outputDir) {
    console.error('Usage: node page-reel.mjs <card.json> <capture.json> <output-dir>');
    process.exit(1);
  }
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
  console.log(JSON.stringify(buildPageReel(read(cardFile), read(captureFile), outputDir)));
}
