// Hollowmere — generative music & sound, synthesized live with the Web Audio API.
// Each biome has its own scale, tempo, harmonies and instrument palette.

const midi = n => 440 * Math.pow(2, (n - 69) / 12)
const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11],
  harm: [0, 2, 3, 5, 7, 8, 11], phryg: [0, 1, 3, 5, 7, 8, 10],
}
const R = -1
const rep = (pat, n) => Array.from({ length: n }, (_, i) => pat[i % pat.length])

// chord = semitone offsets relative to the track root (three chord tones)
const TRACKS = {
  title: {
    bpm: 62, root: 50, scale: 'minor', chordBars: 2,
    chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
    pad: { wave: 'triangle', gain: 0.075, octave: 0, cutoff: 850, attack: 1.8, release: 3.2, detune: 9 },
    arp: { wave: 'triangle', gain: 0.045, octave: 12, cutoff: 3200, decay: 1.4, pattern: rep([0, R, R, 2, R, 1, R, 3, R, 2, R, R, 1, R, R, R], 32) },
    lead: { wave: 'sine', gain: 0.06, octave: 12, dur: 2.6, pattern: [R, R, R, R, 7, R, R, R, 8, R, R, R, 7, R, R, R, 5, R, R, R, 4, R, R, R, 2, R, R, R, 3, R, R, R, 4, R, R, R, 5, R, R, R, 4, R, R, R, 2, R, R, R, R, R, R, R, R, R, R, R, 0, R, R, R, R, R, R, R] },
    bass: { wave: 'triangle', gain: 0.085, octave: -12, cutoff: 280, pattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0] },
  },
  crossroads: {
    bpm: 72, root: 50, scale: 'dorian', chordBars: 2,
    chords: [[0, 3, 7], [2, 5, 9], [-3, 0, 5], [-2, 2, 7]],
    pad: { wave: 'triangle', gain: 0.062, octave: 0, cutoff: 760, attack: 1.3, release: 2.6, detune: 7 },
    arp: { wave: 'triangle', gain: 0.058, octave: 12, cutoff: 2800, decay: 0.9, pattern: rep([0, R, 1, 2, R, 3, R, 2, 1, R, 2, R, 3, 2, R, R], 32) },
    lead: { wave: 'sine', gain: 0.062, octave: 12, dur: 1.8, pattern: [R, R, R, R, 4, R, R, R, 3, R, R, 2, R, R, R, R, R, R, R, R, 2, R, R, R, 0, R, R, 1, R, R, R, R, R, R, R, R, 4, R, R, R, 5, R, R, R, 4, R, R, R, 2, R, R, R, R, R, R, R, R, R, R, R, R, R, R, R] },
    bass: { wave: 'triangle', gain: 0.085, octave: -12, cutoff: 260, pattern: rep([1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0], 16) },
    bell: { gain: 0.032, octave: 24, pattern: rep([R, R, R, R, 0, R, R, R, R, R, R, R, 2, R, R, R], 32) },
  },
  forest: {
    bpm: 84, root: 55, scale: 'major', chordBars: 1,
    chords: [[0, 4, 7], [-5, -1, 2], [9, 12, 16], [5, 9, 12]],
    pad: { wave: 'sine', gain: 0.06, octave: 0, cutoff: 1100, attack: 0.9, release: 1.8, detune: 6 },
    arp: { wave: 'triangle', gain: 0.062, octave: 12, cutoff: 3800, decay: 0.6, pattern: [0, 1, 2, 1, 3, 2, 4, 2, 0, 1, 2, 1, 3, 2, 4, 2] },
    lead: { wave: 'sine', gain: 0.06, octave: 12, dur: 0.9, pattern: [R, R, 7, R, R, 8, R, R, 7, R, 4, R, 5, R, R, R, R, R, 4, R, R, 5, R, R, 6, R, 5, R, 4, R, R, R, R, R, 2, R, 4, R, R, 5, R, R, 4, R, 2, R, R, R, R, R, 0, R, R, 2, R, 4, R, R, 2, R, R, R, R] },
    bass: { wave: 'triangle', gain: 0.08, octave: -12, cutoff: 300, pattern: rep([1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], 16) },
    hat: { gain: 0.014, pattern: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0] },
  },
  crystal: {
    bpm: 96, root: 54, scale: 'minor', chordBars: 1,
    chords: [[0, 3, 7], [-4, 0, 3], [-3, 1, 4], [-2, 2, 5]],
    pad: { wave: 'sine', gain: 0.055, octave: 0, cutoff: 1400, attack: 0.7, release: 1.5, detune: 11 },
    arp: { wave: 'triangle', gain: 0.052, octave: 12, cutoff: 5200, decay: 0.38, pattern: [0, 2, 1, 3, 2, 4, 1, 3, 0, 2, 4, 3, 5, 4, 2, 3] },
    bell: { gain: 0.04, octave: 24, pattern: rep([R, 2, R, R, 4, R, R, 3, R, R, 2, R, R, R, 4, R], 16) },
    bass: { wave: 'sawtooth', gain: 0.05, octave: -12, cutoff: 340, pattern: rep([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0], 16) },
    hat: { gain: 0.018, pattern: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1] },
  },
  city: {
    bpm: 78, root: 57, scale: 'minor', chordBars: 2,
    chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
    pad: { wave: 'triangle', gain: 0.07, octave: -12, cutoff: 700, attack: 1.4, release: 2.2, detune: 5 },
    arp: { wave: 'sine', gain: 0.07, octave: 12, cutoff: 3600, decay: 0.8, pattern: [0, R, 2, R, 1, R, 2, 3, R, 2, R, 1, R, 0, R, 1] },
    lead: { wave: 'triangle', gain: 0.052, octave: 12, dur: 1.5, pattern: [R, R, R, R, R, R, 7, R, R, R, 8, R, R, R, 7, R, R, R, 4, R, 5, R, R, R, 4, R, R, R, 2, R, R, R, R, R, R, R, R, R, 5, R, R, R, 4, R, R, R, 2, R, R, R, 0, R, R, R, R, 2, R, R, R, R, R, R, R] },
    bass: { wave: 'sine', gain: 0.095, octave: -12, cutoff: 240, pattern: rep([1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0], 16) },
    rain: 0.024,
  },
  kingdom: {
    bpm: 88, root: 48, scale: 'harm', chordBars: 1,
    chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
    pad: { wave: 'sawtooth', gain: 0.038, octave: 0, cutoff: 620, attack: 0.7, release: 1.2, detune: 8 },
    arp: { wave: 'triangle', gain: 0.06, octave: 12, cutoff: 3400, decay: 0.42, pattern: [0, 1, 2, 3, 2, 1, 4, 3, 2, 1, 0, 1, 2, 3, 4, 2] },
    lead: { wave: 'sawtooth', gain: 0.036, octave: 12, cutoff: 1800, dur: 0.8, pattern: [R, R, 4, R, R, 2, R, R, 3, R, 2, R, 0, R, R, R, R, R, 4, R, 5, R, R, R, 4, R, 3, R, 2, R, R, R, R, R, 7, R, R, 6, R, R, 5, R, 4, R, 5, R, R, R, R, R, 4, R, R, 3, R, 2, R, R, 2, R, 0, R, R] },
    bass: { wave: 'triangle', gain: 0.09, octave: -12, cutoff: 300, pattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0] },
    hat: { gain: 0.014, pattern: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0] },
  },
  abyss: {
    bpm: 60, root: 52, scale: 'phryg', chordBars: 2,
    chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-2, 2, 5]],
    pad: { wave: 'sine', gain: 0.085, octave: -12, cutoff: 560, attack: 2.2, release: 3.4, detune: 14 },
    choir: { gain: 0.045, octave: 12, cutoff: 1100 },
    arp: { wave: 'sine', gain: 0.05, octave: 24, cutoff: 4200, decay: 1.6, pattern: rep([R, R, R, 0, R, R, R, R, R, R, 2, R, R, R, R, R, R, 3, R, R, R, R, R, R, R, R, 1, R, R, R, R, R], 32) },
    lead: { wave: 'sine', gain: 0.04, octave: 12, dur: 2.8, pattern: [R, R, R, R, R, R, R, R, 4, R, R, R, R, R, R, R, R, R, R, R, 1, R, R, R, 0, R, R, R, R, R, R, R, R, R, R, R, R, R, R, R, -2 + 7, R, R, R, R, R, R, R, R, R, R, R, 1, R, R, R, R, R, R, R, 0, R, R, R] },
    bass: { wave: 'sine', gain: 0.12, octave: -12, cutoff: 180, pattern: rep([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], 16) },
  },
  boss: {
    bpm: 132, root: 50, scale: 'harm', chordBars: 1,
    chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-5, -1, 2]],
    pad: { wave: 'sawtooth', gain: 0.036, octave: 0, cutoff: 980, attack: 0.18, release: 0.5, detune: 10 },
    arp: { wave: 'sawtooth', gain: 0.034, octave: 12, cutoff: 2600, decay: 0.22, pattern: [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 4, 3, 2, 1] },
    lead: { wave: 'sawtooth', gain: 0.04, octave: 12, cutoff: 2100, dur: 0.42, pattern: [R, 4, R, 4, 5, R, 4, R, 3, R, 2, R, 3, R, 4, R, R, 5, R, 5, 6, R, 5, R, 4, R, 3, R, 4, R, 2, R, 7, R, 6, R, 5, R, 4, R, 5, R, 4, R, 3, R, 2, R, 4, R, R, 2, R, 3, R, 4, R, 5, R, 4, R, 2, R] },
    bass: { wave: 'sawtooth', gain: 0.085, octave: -12, cutoff: 420, pattern: [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1] },
    kick: { gain: 0.19, pattern: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
    snare: { gain: 0.055, pattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1] },
    hat: { gain: 0.024, pattern: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1] },
  },
}

export class AudioEngine {
  constructor() {
    this.ctx = null; this.ready = false
    this.trackName = null; this.track = null; this.step = 0; this.nextTime = 0
    this.timer = null; this.intensity = 1
    this.muted = false
    try { this.muted = localStorage.getItem('hollowmere.muted') === '1' } catch {}
  }

  init() {
    if (this.ready) return
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      const ctx = this.ctx = new AC()
      this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.72
      this.comp = ctx.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.ratio.value = 4; this.comp.attack.value = 0.005; this.comp.release.value = 0.2
      this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.55
      this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.72
      this.musicBus.connect(this.comp); this.sfxBus.connect(this.comp); this.comp.connect(this.master); this.master.connect(ctx.destination)
      // lush convolution reverb from generated noise
      this.reverb = ctx.createConvolver()
      const len = Math.floor(ctx.sampleRate * 2.8), ir = ctx.createBuffer(2, len, ctx.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch)
        for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (1 - 0.35 * Math.sin(t * 38 + ch)) }
      }
      this.reverb.buffer = ir
      this.reverbGain = ctx.createGain(); this.reverbGain.gain.value = 0.5
      this.reverb.connect(this.reverbGain); this.reverbGain.connect(this.comp)
      // shared white-noise buffer
      const nlen = ctx.sampleRate * 2; this.noiseBuf = ctx.createBuffer(1, nlen, ctx.sampleRate)
      const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1
      // continuous rain / air bed
      this.bed = ctx.createBufferSource(); this.bed.buffer = this.noiseBuf; this.bed.loop = true
      this.bedFilter = ctx.createBiquadFilter(); this.bedFilter.type = 'bandpass'; this.bedFilter.frequency.value = 1400; this.bedFilter.Q.value = 0.6
      this.bedGain = ctx.createGain(); this.bedGain.gain.value = 0
      this.bed.connect(this.bedFilter); this.bedFilter.connect(this.bedGain); this.bedGain.connect(this.musicBus); this.bed.start()
      this.ready = true
      this.timer = setInterval(() => this.schedule(), 55)
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch (err) { console.warn('Audio unavailable', err) }
  }

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}) }
  setMuted(m) {
    this.muted = m
    try { localStorage.setItem('hollowmere.muted', m ? '1' : '0') } catch {}
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.72, this.ctx.currentTime, 0.05)
  }

  // ── instruments ────────────────────────────────────────────────────────────
  voice(freq, t, dur, opts = {}) {
    const { wave = 'sine', gain = 0.06, attack = 0.01, release = 0.2, cutoff = 3000, detune = 0, q = 0.7, send = 0.45, pan = 0, vibrato = 0 } = opts
    const ctx = this.ctx
    freq = Math.max(20, Math.min(14000, freq))
    const o = ctx.createOscillator(); o.type = wave; o.frequency.value = freq; o.detune.value = detune
    const o2 = detune ? ctx.createOscillator() : null
    if (o2) { o2.type = wave; o2.frequency.value = freq; o2.detune.value = -detune }
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = q
    const g = ctx.createGain()
    const peak = Math.max(0.0002, gain)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + Math.min(attack, dur * 0.5))
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.05))
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (p) p.pan.value = pan
    o.connect(f); if (o2) o2.connect(f); f.connect(g)
    if (p) { g.connect(p); p.connect(this.musicBus); if (send > 0) { const sg = ctx.createGain(); sg.gain.value = send; p.connect(sg); sg.connect(this.reverb) } }
    else { g.connect(this.musicBus); if (send > 0) { const sg = ctx.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(this.reverb) } }
    if (vibrato) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.1; lg.gain.value = vibrato
      lfo.connect(lg); lg.connect(o.frequency); if (o2) lg.connect(o2.frequency); lfo.start(t); lfo.stop(t + dur + 0.2)
    }
    o.start(t); o.stop(t + dur + 0.15); if (o2) { o2.start(t); o2.stop(t + dur + 0.15) }
  }

  bell(freq, t, dur, gain, send = 0.7) {
    this.voice(freq, t, dur, { wave: 'sine', gain, attack: 0.005, release: 0.2, cutoff: 5000, send })
    this.voice(freq * 2.76, t, dur * 0.45, { wave: 'sine', gain: gain * 0.32, attack: 0.003, cutoff: 6000, send: send + 0.1 })
    this.voice(freq * 4.07, t, dur * 0.28, { wave: 'sine', gain: gain * 0.14, attack: 0.002, cutoff: 6500, send })
  }

  pluck(freq, t, dur, gain, cutoff, send = 0.4, wave = 'triangle') {
    this.voice(freq, t, dur, { wave, gain, attack: 0.006, release: 0.03, cutoff, send })
    if (wave === 'sawtooth') this.voice(freq * 1.003, t, dur, { wave: 'triangle', gain: gain * 0.5, attack: 0.008, cutoff, send })
  }

  noise(t, dur, { gain = 0.05, type = 'highpass', freq = 4000, q = 0.7, sweepTo = null, bus = this.musicBus, send = 0 } = {}) {
    const ctx = this.ctx
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t + dur)
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.012, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f); f.connect(g); g.connect(bus)
    if (send) { const sg = ctx.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(this.reverb) }
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05)
  }

  kick(t, gain = 0.18) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14)
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
    o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.26)
  }

  // ── music sequencer ────────────────────────────────────────────────────────
  setTrack(name) {
    if (!this.ready) { this.pendingTrack = name; return }
    if (this.trackName === name) return
    this.trackName = name; this.track = TRACKS[name] || TRACKS.crossroads
    this.step = 0
    this.nextTime = this.ctx.currentTime + 0.12
    const bedTarget = name === 'city' ? 0.055 : name === 'forest' ? 0.014 : name === 'abyss' ? 0.03 : 0
    this.bedGain.gain.setTargetAtTime(bedTarget, this.ctx.currentTime, 0.8)
    this.bedFilter.frequency.setTargetAtTime(name === 'abyss' ? 420 : name === 'forest' ? 2600 : 1600, this.ctx.currentTime, 0.5)
  }

  stopMusic() { this.trackName = null; this.track = null; this.bedGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3) }

  schedule() {
    if (!this.ready || !this.track || !this.ctx || this.ctx.state !== 'running') return
    const tr = this.track
    const stepDur = 60 / tr.bpm / 4
    if (this.nextTime < this.ctx.currentTime - 0.5) this.nextTime = this.ctx.currentTime + 0.05
    while (this.nextTime < this.ctx.currentTime + 0.2) {
      this.scheduleStep(tr, this.step, this.nextTime, stepDur)
      this.step++
      this.nextTime += stepDur
    }
  }

  degree(tr, deg) {
    const sc = SCALES[tr.scale]
    const oct = Math.floor(deg / sc.length), idx = ((deg % sc.length) + sc.length) % sc.length
    return midi(tr.root + sc[idx] + 12 * oct)
  }

  scheduleStep(tr, step, t, sd) {
    const s16 = step % 16
    const bar = Math.floor(step / 16)
    const chordLen = (tr.chordBars || 1) * 16
    const chordIdx = Math.floor(step / chordLen) % tr.chords.length
    const chord = tr.chords[chordIdx]
    const inten = this.intensity
    if (s16 === 0 && tr.pad) {
      const p = tr.pad, dur = sd * 16 * (tr.chordBars || 1)
      for (let i = 0; i < chord.length; i++) {
        const f = midi(tr.root + chord[i] + p.octave)
        this.voice(f, t, dur + p.release, { wave: p.wave, gain: p.gain, attack: p.attack, cutoff: p.cutoff, detune: p.detune, send: 0.55, pan: -0.35 + i * 0.35 })
        if (i === 0) this.voice(f * 2, t, dur + p.release, { wave: 'sine', gain: p.gain * 0.35, attack: p.attack * 1.2, cutoff: p.cutoff, send: 0.7, pan: 0.2 })
      }
      if (tr.choir) {
        const c = tr.choir
        for (let i = 0; i < chord.length; i++) {
          const f = midi(tr.root + chord[i] + c.octave)
          this.voice(f, t + 0.15, dur, { wave: 'sine', gain: c.gain, attack: 0.9, cutoff: c.cutoff, detune: 6, vibrato: 3, send: 0.85, pan: -0.4 + i * 0.4 })
        }
      }
    }
    if (tr.bass) {
      const b = tr.bass, pat = b.pattern
      if (pat[(step % pat.length)] > 0) {
        const f = midi(tr.root + chord[0] + b.octave)
        this.voice(f, t, sd * (tr === TRACKS.boss ? 1.6 : 3.4), { wave: b.wave, gain: b.gain * (tr === TRACKS.boss ? 1 : 0.9), attack: 0.012, cutoff: b.cutoff, send: 0.08 })
        if (tr === TRACKS.boss) this.voice(f * 2, t, sd * 1.2, { wave: 'square', gain: b.gain * 0.16, attack: 0.005, cutoff: 700, send: 0 })
      }
    }
    if (tr.arp) {
      const a = tr.arp, idx = step % a.pattern.length, v = a.pattern[idx]
      if (v >= 0) {
        const tone = chord[v % 3] + 12 * Math.floor(v / 3) + a.octave + (v >= 5 ? 12 : 0)
        const f = midi(tr.root + tone)
        if (a.wave === 'triangle' && a.decay > 1.1) this.bell(f, t, sd * 9, a.gain, 0.75)
        else this.pluck(f, t, sd * a.decay * 5.5, a.gain, a.cutoff, 0.42, a.wave)
      }
    }
    if (tr.bell) {
      const b = tr.bell, v = b.pattern[step % b.pattern.length]
      if (v >= 0 && (s16 % 2 === 0)) {
        const tone = chord[v % 3] + 12 * Math.floor(v / 3) + b.octave
        this.bell(midi(tr.root + tone), t, sd * 7, b.gain, 0.8)
      }
    }
    if (tr.lead) {
      const l = tr.lead, v = l.pattern[step % l.pattern.length]
      if (v >= 0 && v !== undefined) {
        const f = this.degree(tr, v + (l.octave - 12) / 12 * 7)
        const dur = sd * (l.dur * 4) * 0.85
        this.voice(f, t, dur, { wave: l.wave, gain: l.gain * (0.85 + 0.15 * inten), attack: l.wave === 'sawtooth' ? 0.02 : 0.09, cutoff: l.cutoff || 2400, vibrato: l.wave === 'sine' ? 3.2 : 2, send: 0.62, pan: 0.15, q: 1.2 })
      }
    }
    if (tr.hat && tr.hat.pattern[s16]) this.noise(t, 0.045, { gain: tr.hat.gain * inten, type: 'highpass', freq: 6500, send: 0.1 })
    if (tr.snare && tr.snare.pattern[s16]) { this.noise(t, 0.14, { gain: tr.snare.gain, type: 'bandpass', freq: 1900, q: 0.8, send: 0.35 }); this.kick(t + 0.002, tr.snare.gain * 0.8) }
    if (tr.kick && tr.kick.pattern[s16]) this.kick(t, tr.kick.gain * (0.8 + 0.2 * inten))
  }

  // ── sound effects ──────────────────────────────────────────────────────────
  sfx(name) {
    if (!this.ready || this.ctx.state !== 'running') return
    const ctx = this.ctx, t = ctx.currentTime + 0.002, bus = this.sfxBus
    const env = (dur, gain, attack = 0.004, release = dur) => {
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + release * 0.5)); return g
    }
    const tone = (f0, f1, dur, wave, gain, attack) => {
      const o = ctx.createOscillator(), g = env(dur, gain, attack); o.type = wave
      o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05)
    }
    const nz = (dur, gain, type, f0, f1, q = 0.8) => {
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.Q.value = q; if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur)
      const g = env(dur, gain, 0.006); src.connect(f); f.connect(g); g.connect(bus); src.start(t, Math.random()); src.stop(t + dur + 0.05)
    }
    switch (name) {
      case 'slash': nz(0.13, 0.2, 'bandpass', 2600, 800, 1.4); tone(720, 260, 0.1, 'triangle', 0.045); break
      case 'slash2': nz(0.15, 0.24, 'bandpass', 2000, 600, 1.2); tone(520, 880, 0.1, 'triangle', 0.05); break
      case 'slash3': nz(0.22, 0.3, 'bandpass', 3200, 520, 1.1); tone(300, 110, 0.18, 'sawtooth', 0.05); break
      case 'hit': tone(180, 70, 0.14, 'square', 0.14); nz(0.1, 0.22, 'bandpass', 1800, 500, 0.9); break
      case 'hitHeavy': tone(120, 45, 0.24, 'square', 0.18); nz(0.2, 0.26, 'lowpass', 1400, 200); break
      case 'jump': tone(260, 470, 0.13, 'sine', 0.11); nz(0.07, 0.05, 'highpass', 2400); break
      case 'djump': tone(420, 820, 0.16, 'triangle', 0.1); tone(630, 1260, 0.16, 'sine', 0.05); nz(0.16, 0.06, 'highpass', 3400); break
      case 'land': nz(0.1, 0.12, 'lowpass', 520, 160); break
      case 'dash': nz(0.22, 0.24, 'bandpass', 420, 2800, 1.6); tone(140, 420, 0.16, 'sawtooth', 0.04); break
      case 'hurt': tone(240, 80, 0.3, 'sawtooth', 0.17); nz(0.24, 0.26, 'lowpass', 1800, 240); break
      case 'death': tone(330, 52, 1.1, 'sawtooth', 0.16); tone(165, 40, 1.3, 'triangle', 0.14); nz(0.8, 0.2, 'lowpass', 900, 100); break
      case 'focusStart': tone(300, 620, 0.3, 'sine', 0.08, 0.08); break
      case 'heal': [523, 659, 784, 1046].forEach((f, i) => this.voice(f, t + i * 0.07, 0.5, { wave: 'sine', gain: 0.1, attack: 0.02, send: 0.8 })); break
      case 'pickup': [660, 990].forEach((f, i) => this.bell(f, t + i * 0.07, 0.4, 0.12)); break
      case 'relic': [523, 784, 1046, 1318].forEach((f, i) => this.bell(f, t + i * 0.08, 0.9, 0.14)); break
      case 'sigil': [392, 523, 659, 784].forEach((f, i) => this.bell(f, t + i * 0.09, 1.0, 0.14)); break
      case 'lever': nz(0.18, 0.2, 'lowpass', 900, 240); tone(110, 62, 0.4, 'sawtooth', 0.11); break
      case 'gate': nz(0.55, 0.2, 'lowpass', 600, 140); tone(90, 48, 0.55, 'sawtooth', 0.13); break
      case 'denied': tone(170, 130, 0.2, 'square', 0.08); break
      case 'break': nz(0.35, 0.3, 'lowpass', 2200, 220); tone(140, 50, 0.3, 'square', 0.14); break
      case 'shoot': tone(700, 320, 0.18, 'sine', 0.08); nz(0.09, 0.08, 'highpass', 1800); break
      case 'charge': tone(140, 520, 0.5, 'triangle', 0.07, 0.08); nz(0.45, 0.06, 'bandpass', 600, 2400, 2.2); break
      case 'beam': nz(0.5, 0.26, 'bandpass', 900, 3200, 2); tone(120, 180, 0.5, 'sawtooth', 0.13); break
      case 'spike': nz(0.25, 0.26, 'bandpass', 600, 2000, 1.2); tone(90, 60, 0.2, 'square', 0.14); break
      case 'explosion': nz(0.55, 0.32, 'lowpass', 1000, 80); tone(100, 38, 0.5, 'sawtooth', 0.18); break
      case 'bossRoar': tone(95, 48, 0.9, 'sawtooth', 0.2, 0.06); tone(142, 60, 0.8, 'square', 0.1, 0.06); nz(0.9, 0.2, 'lowpass', 600, 110); break
      case 'bossHit': tone(150, 55, 0.2, 'sawtooth', 0.18); nz(0.14, 0.25, 'bandpass', 1400, 400, 0.8); break
      case 'bossPhase': tone(70, 180, 0.5, 'sawtooth', 0.16); [392, 523, 659].forEach((f, i) => this.bell(f, t + 0.15 + i * 0.1, 1.2, 0.12)); nz(0.7, 0.24, 'bandpass', 300, 2800, 0.9); break
      case 'bossDie': [80, 60, 50, 40].forEach((f, i) => { tone(f * 1.5, f, 0.7, 'sawtooth', 0.18, 0.01); }); nz(1.4, 0.32, 'lowpass', 1600, 60); [523, 659, 784, 1046, 1318].forEach((f, i) => this.bell(f, t + 0.4 + i * 0.13, 1.6, 0.13)); break
      case 'sigilDrop': break
      case 'uiClick': tone(520, 680, 0.07, 'triangle', 0.07); break
      case 'uiBack': tone(480, 320, 0.09, 'triangle', 0.06); break
      case 'rest': [392, 523, 659].forEach((f, i) => this.bell(f, t + i * 0.12, 1.4, 0.09)); break
      case 'ending': [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.bell(f, t + i * 0.16, 2.4, 0.13)); break
      default: break
    }
  }
}
