// Synthesizes crisp 16-bit PCM WAV SFX files into public/sfx/ (zero external downloads)
import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve("public/sfx");
fs.mkdirSync(outDir, { recursive: true });

const SAMPLE_RATE = 44100;

function writeWav(filename, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  // RIFF header
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20);  // AudioFormat 1
  buffer.writeUInt16LE(1, 22);  // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(path.join(outDir, filename), buffer);
}

// 1. Soft UI Whoosh (0.28s filtered noise burst)
{
  const dur = 0.28;
  const n = Math.floor(SAMPLE_RATE * dur);
  const samples = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const env = Math.sin(Math.PI * t) ** 1.5;
    const white = Math.random() * 2 - 1;
    const cutoff = 0.04 + 0.16 * Math.sin(Math.PI * t);
    lp = lp + cutoff * (white - lp);
    samples[i] = lp * env * 0.55;
  }
  writeWav("whoosh.wav", samples);
}

// 2. Crisp UI Click (0.06s pitch-drop pop)
{
  const dur = 0.06;
  const n = Math.floor(SAMPLE_RATE * dur);
  const samples = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / dur / SAMPLE_RATE;
    const freq = 950 * Math.exp(-t * 45) + 180;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.exp(-t * 60);
    samples[i] = Math.sin(phase) * env * 0.65;
  }
  writeWav("click.wav", samples);
}

// 3. Bubble Pop (0.10s upward-then-soft pop for pills/checkmarks)
{
  const dur = 0.10;
  const n = Math.floor(SAMPLE_RATE * dur);
  const samples = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 420 + 520 * (1 - Math.exp(-t * 50));
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.exp(-t * 36) * Math.min(1, t / 0.005);
    samples[i] = Math.sin(phase) * env * 0.5;
  }
  writeWav("pop.wav", samples);
}

// 4. Bass Thump (0.24s warm sub hit for scene landings)
{
  const dur = 0.24;
  const n = Math.floor(SAMPLE_RATE * dur);
  const samples = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 135 * Math.exp(-t * 18) + 48;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.exp(-t * 14) * Math.min(1, t / 0.004);
    samples[i] = Math.sin(phase) * env * 0.7;
  }
  writeWav("thump.wav", samples);
}

// 5. Success Chime (0.45s warm 2-note major 5th chime for "Submitted ✓")
{
  const dur = 0.45;
  const n = Math.floor(SAMPLE_RATE * dur);
  const samples = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const n1 = Math.sin(2 * Math.PI * 587.33 * t) * Math.exp(-t * 7); // D5
    const t2 = Math.max(0, t - 0.08);
    const n2 = t >= 0.08 ? Math.sin(2 * Math.PI * 880 * t2) * Math.exp(-t2 * 6) : 0; // A5
    samples[i] = (n1 * 0.4 + n2 * 0.45) * Math.min(1, t / 0.008);
  }
  writeWav("chime.wav", samples);
}

console.log("Generated 5 SFX WAVs in public/sfx/");
