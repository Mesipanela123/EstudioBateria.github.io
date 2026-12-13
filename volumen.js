// Los dos canales de un mismo contexto comparten margen para los acentos simultáneos.
const mixes = new WeakMap();
function mixOutput(ctx) {
  if (!mixes.has(ctx)) {
    const limiter = ctx.createWaveShaper();
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => {
      const x = (i / 2048 - 1) * 2;
      if (Math.abs(x) <= .75) return x;
      return Math.sign(x) * (.75 + .24 * Math.tanh((Math.abs(x) - .75) / .24));
    });
    const input = ctx.createGain();
    input.gain.value = .5;
    input.connect(limiter).connect(ctx.destination);
    mixes.set(ctx, input);
  }
  return mixes.get(ctx);
}

function metronomeClick(ctx, time, downbeat, output) {
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.frequency.value = downbeat ? 1840 : 1350;
  const peak = downbeat ? .66 : .51;
  envelope.gain.setValueAtTime(0, time);
  envelope.gain.linearRampToValueAtTime(peak, time + .002);
  envelope.gain.setValueAtTime(peak, time + .009);
  envelope.gain.exponentialRampToValueAtTime(.0002, time + .052);
  oscillator.connect(envelope).connect(output);
  oscillator.start(time);
  oscillator.stop(time + .054);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
}

function volumeChannel(id) {
  return sliderVolumeChannel(document.getElementById(id));
}

function sliderVolumeChannel(slider) {
  const output = slider.parentElement.querySelector('output');
  let channel;
  function level() { return slider.valueAsNumber / 100; }
  function updateVolume() {
    slider.style.setProperty('--nivel', slider.value + '%');
    output.value = slider.value + ' %';
    slider.setAttribute('aria-valuetext', slider.value + ' por ciento');
    if (channel && channel.context.state !== 'closed') {
      channel.gain.value = level();
    }
  }
  output.setAttribute('aria-hidden', 'true');
  updateVolume();
  slider.addEventListener('input', updateVolume);
  return context => {
    if (channel?.context !== context) {
      channel = context.createGain();
      channel.gain.value = level();
      channel.connect(mixOutput(context));
    }
    return channel;
  };
}

function openLinkedMaterial() {
  const material = document.getElementById(location.hash.slice(1))?.closest('details.material');
  if (material) material.open = true;
}
openLinkedMaterial();
window.addEventListener('hashchange', openLinkedMaterial);
