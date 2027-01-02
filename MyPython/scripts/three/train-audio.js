/**
 * Procedural Web Audio API sound engine for the WAP-7 Python 3 Express.
 * Synthesizes authentic Indian Railways dual-tone horn, IGBT traction whine,
 * rail-joint clickety-clack, rolling wind rumble, air-brake hiss & tunnel reverb.
 * Zero external audio files required.
 */
export function createTrainAudio() {
  let ctx = null;
  let masterGain = null;
  let rumbleGain = null;
  let rumbleFilter = null;
  let motorGain = null;
  let motorOscA = null;
  let motorOscB = null;
  let motorFilter = null;
  let tunnelDelay = null;
  let tunnelFeedback = null;
  let tunnelWet = null;
  let noiseBuf = null;

  let enabled = false;
  let initialized = false;
  let jointAccum = 0;
  let lastZone = 'open';
  let wasMoving = false;
  let hornCooldown = 0;

  function ensureInit() {
    if (initialized) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(ctx.destination);

      // Shared white/pink-ish noise buffer (2 seconds)
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.18) * 1.4;
      }

      // Tunnel echo/reverb feedback loop
      tunnelDelay = ctx.createDelay(0.5);
      tunnelDelay.delayTime.value = 0.19;
      tunnelFeedback = ctx.createGain();
      tunnelFeedback.gain.value = 0.42;
      tunnelWet = ctx.createGain();
      tunnelWet.gain.value = 0.0;
      const tunnelLp = ctx.createBiquadFilter();
      tunnelLp.type = 'lowpass';
      tunnelLp.frequency.value = 900;
      tunnelDelay.connect(tunnelLp);
      tunnelLp.connect(tunnelFeedback);
      tunnelFeedback.connect(tunnelDelay);
      tunnelLp.connect(tunnelWet);
      tunnelWet.connect(masterGain);

      // Continuous track rumble bed
      const rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = noiseBuf;
      rumbleSrc.loop = true;
      rumbleFilter = ctx.createBiquadFilter();
      rumbleFilter.type = 'lowpass';
      rumbleFilter.frequency.value = 180;
      rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.0;
      rumbleSrc.connect(rumbleFilter);
      rumbleFilter.connect(rumbleGain);
      rumbleGain.connect(masterGain);
      rumbleGain.connect(tunnelDelay);
      rumbleSrc.start();

      // WAP-7 IGBT harmonic traction inverter hum
      motorOscA = ctx.createOscillator();
      motorOscB = ctx.createOscillator();
      motorOscA.type = 'triangle';
      motorOscB.type = 'sawtooth';
      motorOscA.frequency.value = 88;
      motorOscB.frequency.value = 176;
      motorFilter = ctx.createBiquadFilter();
      motorFilter.type = 'bandpass';
      motorFilter.frequency.value = 340;
      motorFilter.Q.value = 1.6;
      motorGain = ctx.createGain();
      motorGain.gain.value = 0.0;
      motorOscA.connect(motorFilter);
      motorOscB.connect(motorFilter);
      motorFilter.connect(motorGain);
      motorGain.connect(masterGain);
      motorGain.connect(tunnelDelay);
      motorOscA.start();
      motorOscB.start();

      initialized = true;
      return true;
    } catch {
      return false;
    }
  }

  function setEnabled(on) {
    if (on && !ensureInit()) return false;
    enabled = Boolean(on);
    if (ctx && enabled && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(enabled ? 0.52 : 0.0, ctx.currentTime, 0.08);
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  /** Classic Indian Railways WAP-7 dual-tone air horn (F#3 + A#3 brassy chord) */
  function playHorn(duration = 1.35) {
    if (!enabled || !ctx || hornCooldown > 0) return;
    hornCooldown = duration + 0.8;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.09);
    gain.gain.setValueAtTime(0.20, now + duration - 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1150;
    gain.connect(lp);
    lp.connect(masterGain);
    lp.connect(tunnelDelay);

    [277.18, 349.23, 554.37].forEach((freq, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 2 ? 'triangle' : 'sawtooth';
      o.frequency.setValueAtTime(freq * 0.992, now);
      o.frequency.linearRampToValueAtTime(freq, now + 0.07);
      const og = ctx.createGain();
      og.gain.value = idx === 2 ? 0.22 : 0.45;
      o.connect(og);
      og.connect(gain);
      o.start(now);
      o.stop(now + duration + 0.05);
    });
  }

  /** Crisp pneumatic air-brake hiss when halting */
  function playBrakeHiss() {
    if (!enabled || !ctx || !noiseBuf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2400;
    hp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
    src.connect(hp);
    hp.connect(g);
    g.connect(masterGain);
    src.start(now);
    src.stop(now + 1.2);
  }

  /** Metallic clickety-clack double beat as each bogie crosses a 12m rail joint */
  function triggerClack(speedNorm, inTunnel) {
    if (!enabled || !ctx || !noiseBuf) return;
    const now = ctx.currentTime;
    [0, 0.085 / Math.max(0.45, speedNorm)].forEach((offset, pair) => {
      const t = now + offset;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = inTunnel ? 520 : 880;
      bp.Q.value = 2.4;
      const g = ctx.createGain();
      const vol = (0.09 + speedNorm * 0.16) * (pair === 0 ? 1.0 : 0.72);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(masterGain);
      g.connect(tunnelDelay);
      src.start(t);
      src.stop(t + 0.07);

      const thump = ctx.createOscillator();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(inTunnel ? 86 : 112, t);
      thump.frequency.exponentialRampToValueAtTime(38, t + 0.06);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(vol * 0.9, t);
      tg.gain.exponentialRampToValueAtTime(0.0008, t + 0.065);
      thump.connect(tg);
      tg.connect(masterGain);
      thump.start(t);
      thump.stop(t + 0.075);
    });
  }

  function update(dt, { speed = 0, cruiseSpeed = 18.5, departing = false, zone = 'open' } = {}) {
    if (hornCooldown > 0) hornCooldown = Math.max(0, hornCooldown - dt);
    if (!enabled || !ctx) return;
    const now = ctx.currentTime;
    const speedNorm = Math.min(1.2, Math.max(0, speed / cruiseSpeed));
    const inTunnel = zone === 'mountain' || zone === 'underwater';

    // Automatic horn greeting when entering either tunnel
    if (zone !== lastZone) {
      if (zone === 'mountain' || zone === 'underwater') {
        playHorn(1.1);
      }
      lastZone = zone;
    }

    // Air-brake hiss on transition to braking stop
    if (!departing && wasMoving && speed < 0.35) {
      playBrakeHiss();
    }
    wasMoving = speed > 0.6;

    // Continuous track rumble & WAP-7 IGBT motor pitch sweep
    rumbleGain.gain.setTargetAtTime(0.02 + speedNorm * (inTunnel ? 0.38 : 0.24), now, 0.08);
    rumbleFilter.frequency.setTargetAtTime(120 + speedNorm * (inTunnel ? 240 : 420), now, 0.08);
    motorGain.gain.setTargetAtTime(departing || speed > 0.5 ? 0.015 + speedNorm * 0.065 : 0.0, now, 0.1);
    motorOscA.frequency.setTargetAtTime(75 + speedNorm * 145, now, 0.12);
    motorOscB.frequency.setTargetAtTime(150 + speedNorm * 290, now, 0.12);
    motorFilter.frequency.setTargetAtTime(240 + speedNorm * 620, now, 0.12);

    // Tunnel echo acoustics
    tunnelWet.gain.setTargetAtTime(zone === 'mountain' ? 0.55 : zone === 'underwater' ? 0.68 : 0.0, now, 0.18);
    tunnelDelay.delayTime.setTargetAtTime(zone === 'underwater' ? 0.24 : 0.16, now, 0.18);

    // Exact distance-synced clickety-clack rail joints every 12m!
    if (speed > 0.4) {
      jointAccum += speed * dt;
      if (jointAccum >= 12.0) {
        jointAccum -= 12.0;
        triggerClack(speedNorm, inTunnel);
      }
    }
  }

  function dispose() {
    enabled = false;
    if (ctx) {
      try { ctx.close(); } catch {}
      ctx = null;
    }
    initialized = false;
  }

  return { isEnabled: () => enabled, setEnabled, toggle, playHorn, playBrakeHiss, update, dispose };
}
