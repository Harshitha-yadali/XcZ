// Makes the finished Reel for one job: capture the live job page, record the
// voiceover, build the walkthrough video and mix the two.
//
//   node make-reel.mjs <card.json> <job-page-url> <output-dir>
//
// Falls back step by step so a job always gets a Reel: no ELEVENLABS_API_KEY
// (or a failed request) gives a silent Reel, and a page that cannot be
// captured gives the designed card Reel from build.mjs instead.
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HERE, buildReel } from './build.mjs';
import { capturePage } from './capture.mjs';
import { buildPageReel, sceneScript } from './page-reel.mjs';

// "Liam - Energetic, Social Media Creator": a built-in ElevenLabs voice, so it
// works on the free plan (library and cloned voices need a paid one).
const DEFAULT_VOICE_ID = 'TX3LPaxmHKxFdv7VOQHJ';
// A short lead-in and tail around each spoken line, so the lines follow one
// another without a noticeable gap.
const VOICE_DELAY_MS = 200;
const BREATH_MS = 250;
// Sound effects sit well under the voice. Their files peak at -12 dB.
const SFX_GAIN = { 'air-whoosh': 1.4, 'soft-pop': 1.6, 'short-riser': 1.2, 'soft-impact': 1.8 };

const seconds = (file) => Number(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${file}"`).toString());

/** One MP3 per scene line, with its length; null when there is no key or a request fails. */
async function recordVoice(lines, workDir, { apiKey, voiceId }) {
  if (!apiKey) return null;
  try {
    const clips = [];
    for (const [index, line] of lines.entries()) {
      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId || DEFAULT_VOICE_ID}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: line, model_id: 'eleven_multilingual_v2' }),
      });
      if (!response.ok) throw new Error(`ElevenLabs ${response.status}: ${(await response.text()).slice(0, 300)}`);
      const raw = path.join(workDir, `voice-${index + 1}.mp3`);
      writeFileSync(raw, Buffer.from(await response.arrayBuffer()));
      // The service pads each line with silence at both ends; trim it so the
      // lines can sit close together.
      const file = path.join(workDir, `voice-${index + 1}.wav`);
      const trim = 'silenceremove=start_periods=1:start_threshold=-45dB';
      execSync(`ffmpeg -y -loglevel error -i "${raw}" -af "${trim},areverse,${trim},areverse" "${file}"`, { stdio: 'inherit' });
      clips.push({ file, ms: Math.round(seconds(file) * 1000) });
    }
    return clips;
  } catch (error) {
    console.warn('Voiceover failed, making a silent Reel:', error.message);
    return null;
  }
}

/** Returns the path of the finished MP4 (H.264 + AAC, fast start), ready for Instagram. */
export async function makeReel(card, jobUrl, workDir, voice = {}) {
  mkdirSync(workDir, { recursive: true });
  const script = sceneScript(card);
  const clips = await recordVoice(script.map((scene) => scene.say), workDir, voice);

  let video;
  let starts;
  let cues = [];
  try {
    // The page shows the city without the "(Onsite)" suffix the card adds.
    const capture = await capturePage(jobUrl, path.join(workDir, 'page.png'), { role: card.role, city: card.location.replace(/\s*\(.*\)$/, '') });
    ({ video, starts, cues } = buildPageReel(card, capture, workDir, clips?.map((clip) => clip.ms + VOICE_DELAY_MS + BREATH_MS)));
  } catch (error) {
    console.warn('Page walkthrough failed, making the card Reel instead:', error.message);
    ({ video } = buildReel(card, workDir));
    // The card Reel has its own fixed scenes, so the lines simply follow one another.
    let at = 0;
    starts = (clips || []).map((clip) => { const start = at; at += clip.ms + BREATH_MS; return start; });
  }

  // Instagram expects an AAC audio track and the moov atom at the front. Voice
  // lines and sound effects are placed at their times and mixed; the voice is
  // levelled to social-media loudness first so the effects stay beneath it. The
  // result is 48 kHz stereo, which every phone and player handles.
  const output = path.join(workDir, 'instagram.mp4');
  const tracks = [
    ...(clips || []).map((clip, index) => ({ file: clip.file, atMs: starts[index] + VOICE_DELAY_MS, voice: true })),
    ...cues.map(([name, atMs]) => ({ file: path.join(HERE, 'assets', 'sfx', `${name}.wav`), atMs, gain: SFX_GAIN[name] })),
  ];
  if (tracks.length) {
    const inputs = tracks.map((track) => `-i "${track.file}"`).join(' ');
    const placed = tracks.map((track, index) => `[${index + 1}:a]aresample=48000,adelay=${Math.round(track.atMs)}:all=1${track.voice ? '' : `,volume=${track.gain}`}[t${index}]`);
    const labels = (wanted) => tracks.map((track, index) => (Boolean(track.voice) === wanted ? `[t${index}]` : '')).join('');
    const voiceCount = tracks.filter((track) => track.voice).length;
    const sfxCount = tracks.length - voiceCount;
    const buses = [];
    if (voiceCount) buses.push(`${labels(true)}amix=inputs=${voiceCount}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[voice]`);
    if (sfxCount) buses.push(`${labels(false)}amix=inputs=${sfxCount}:normalize=0[sfx]`);
    const master = voiceCount && sfxCount ? '[voice][sfx]amix=inputs=2:normalize=0,alimiter=limit=0.75,apad[a]' : `[${voiceCount ? 'voice' : 'sfx'}]apad[a]`;
    execSync(
      `ffmpeg -y -loglevel error -i "${video}" ${inputs} -filter_complex "${[...placed, ...buses, master].join(';')}" -map 0:v -map "[a]" -t ${seconds(video).toFixed(2)} -c:v copy -c:a aac -ac 2 -b:a 160k -movflags +faststart "${output}"`,
      { stdio: 'inherit' },
    );
  } else {
    execSync(
      `ffmpeg -y -loglevel error -i "${video}" -f lavfi -i anullsrc=channel_layout=stereo:sample_rate=48000 -shortest -c:v copy -c:a aac -movflags +faststart "${output}"`,
      { stdio: 'inherit' },
    );
  }
  return output;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cardFile, jobUrl, outputDir] = process.argv.slice(2);
  if (!cardFile || !jobUrl || !outputDir) {
    console.error('Usage: node make-reel.mjs <card.json> <job-page-url> <output-dir>');
    process.exit(1);
  }
  const card = JSON.parse(readFileSync(cardFile, 'utf8'));
  console.log(await makeReel(card, jobUrl, outputDir, { apiKey: process.env.ELEVENLABS_API_KEY, voiceId: process.env.ELEVENLABS_VOICE_ID }));
}
