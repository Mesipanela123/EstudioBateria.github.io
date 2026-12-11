const form = document.querySelector('#metronomo');
const settings = document.querySelector('#configuracion');
const mode = form.elements.namedItem('modo');
const step = document.querySelector('#paso');
const interval = document.querySelector('#intervalo');
const startButton = document.querySelector('#tocar');
const tempoStatus = document.querySelector('#estado-tempo');
let audio;
const stickVolume = volumeChannel('vol-stick');
let metronomeTimer;

function updateMode() {
  for (const field of [step, interval]) {
    field.disabled = mode.value === '0';
    field.closest('.ajuste').hidden = field.disabled;
  }
}
for (const radio of mode) radio.addEventListener('change', updateMode);
for (const button of settings.querySelectorAll('[data-ajuste]')) {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.ajuste);
    if (button.dataset.delta === '1') input.stepUp();
    else input.stepDown();
  });
}
updateMode();

function stopMetronome() {
  clearInterval(metronomeTimer);
  if (audio && audio.state !== 'closed') audio.close().catch(() => {});
  audio = null;
  settings.disabled = false;
  startButton.textContent = 'Iniciar metrónomo';
  tempoStatus.textContent = 'En pausa';
}

function clickAt(context, time, downbeat) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.frequency.value = downbeat ? 1450 : 950;
  envelope.gain.setValueAtTime(0.001, time);
  envelope.gain.exponentialRampToValueAtTime(downbeat ? .36 : .28, time + 0.002);
  envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
  oscillator.connect(envelope);
  envelope.connect(stickVolume(context));
  oscillator.start(time);
  oscillator.stop(time + 0.045);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (audio) {
    stopMetronome();
    return;
  }
  const initial = document.querySelector('#tempo').valueAsNumber;
  const change = Number(mode.value) * (step.valueAsNumber || 0);
  const seconds = interval.valueAsNumber || 60;
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    audio = context;
    settings.disabled = true;
    startButton.textContent = 'Detener metrónomo';
    await context.resume();
    if (audio !== context) return;
    const start = context.currentTime + 0.04;
    let nextBeat = start;
    let beatIndex = 0;
    let displayed;
    function tempoAt(time) {
      const changes = Math.max(0, Math.floor((time - start) / seconds));
      return Math.min(300, Math.max(20, initial + change * changes));
    }
    function schedule() {
      const now = context.currentTime;
      const current = tempoAt(now);
      if (current !== displayed) {
        tempoStatus.textContent = current + ' BPM';
        displayed = current;
      }
      // Tras una suspensión del navegador, evita acumular golpes atrasados.
      nextBeat = Math.max(nextBeat, now);
      while (nextBeat < now + 0.1) {
        clickAt(context, nextBeat, beatIndex % 4 === 0);
        beatIndex++;
        nextBeat += 60 / tempoAt(nextBeat);
      }
    }
    schedule();
    metronomeTimer = setInterval(schedule, 25);
  } catch {
    stopMetronome();
    tempoStatus.textContent = 'No se pudo iniciar el audio. Vuelve a intentarlo.';
  }
});
window.addEventListener('pagehide', stopMetronome);
const stickMaterial = document.querySelector('#stick-control');
const paradiddleMaterial = document.querySelector('#paradiddle');
const pulsePanel = document.querySelector('#practica');
function placeMetronome() {
  const current = pulsePanel.closest('details.material');
  if (current.open) return;
  stopMetronome();
  if (paradiddleMaterial.open) document.querySelector('#pulso-paradiddle').append(pulsePanel);
  else if (stickMaterial.open) document.querySelector('#ejercicios').before(pulsePanel);
}
for (const material of [stickMaterial, paradiddleMaterial]) {
  material.addEventListener('toggle', placeMetronome);
}
placeMetronome();

const paradiddles = [
  'RLRR LRLL RLRR LRLL',
  'RLLR LRRL RLLR LRRL',
  'RRLR LLRL RRLR LLRL',
  'RLRR LLRL RLRR LLRL',
  'RLRR LRRL RLRR LRRL',
  'RLLR LLRL RLLR LLRL',
  'RLLR RLLR RLLR RLLR',
  'RRLR LRLL RRLR LRLL',
  'RRLR RLRR LLRL LRLL',
  'RLLR LLRL LRRL RRLR',
  'RLRR RLRR RLRR RLRR',
  'RRLR RRLR RRLR RRLR'
];
// Reutiliza los dos compases antes de que se añadan los controles de bombo.
const scoreTemplate = stickMaterial.querySelector('.partituras li');
const paradiddleList = document.querySelector('#patrones-paradiddle');
paradiddles.forEach((pattern, index) => {
  const item = scoreTemplate.cloneNode(true);
  item.querySelector('figcaption').textContent = 'Ejercicio ' + (index + 1);
  const hands = pattern.replaceAll(' ', '');
  item.querySelectorAll('tspan').forEach((note, i) => { note.textContent = hands[i]; });
  paradiddleList.append(item);
});

for (const figure of document.querySelectorAll('.partituras figure')) {
  const measures = Array.from(figure.querySelectorAll('.compases svg'));
  const notes = Array.from(figure.querySelectorAll('tspan'));
  const original = notes.map(note => note.textContent);
  // Cada compás necesita sus propias notas para variar un golpe de forma independiente.
  const heads = measures.flatMap(measure => {
    const drawing = document.getElementById('compas').cloneNode(true);
    drawing.removeAttribute('id');
    measure.querySelector('use').replaceWith(drawing);
    return Array.from(drawing.querySelectorAll('ellipse'));
  });
  function positionHead(head, kick) {
    const x = Number(head.getAttribute('cx'));
    // Líneas a 22, 27, 32, 37 y 42. Tercer espacio: caja; primero: bombo.
    const y = kick ? 39.5 : 29.5;
    head.setAttribute('cy', y);
    head.setAttribute('transform', 'rotate(-18 ' + x + ' ' + y + ')');
    head.nextElementSibling.setAttribute('d', 'M' + (x + 4) + ' ' + y + 'V6');
  }
  heads.forEach(head => positionHead(head, false));
  const panel = document.createElement('details');
  panel.className = 'variante';
  const summary = document.createElement('summary');
  panel.append(summary);
  function control(title) {
    const label = document.createElement('label');
    label.textContent = title;
    const select = document.createElement('select');
    label.append(select);
    panel.append(label);
    return select;
  }
  const measureLength = measures[0].querySelectorAll('tspan').length;
  const count = control('Elige una variante');
  ['Solo manos', 'Un bombo', 'Dos bombos'].forEach((name, i) => count.add(new Option(name, i)));
  const positions = [control('Primer golpe'), control('Segundo golpe')];
  function update() {
    const quantity = Number(count.value);
    const cycleLength = quantity === 1 ? 4 : measureLength;
    positions.forEach((select, i) => {
      if (select.length === cycleLength) return;
      const previous = select.selectedIndex;
      select.replaceChildren();
      for (let n = 0; n < cycleLength; n++) select.add(new Option('Posición ' + (n + 1), n));
      select.selectedIndex = previous < 0 ? i : previous % cycleLength;
    });
    const [first, second] = positions;
    if (first.value === second.value) second.selectedIndex = (first.selectedIndex + 1) % cycleLength;
    for (const option of second.options) option.disabled = option.value === first.value;
    positions.forEach((select, i) => { select.parentElement.hidden = i >= quantity; });
    const selected = positions.slice(0, quantity).map(select => Number(select.value));
    summary.textContent = quantity ? 'Bombo en ' + selected.map(n => n + 1).join(' y ') + ' de cada grupo de ' + cycleLength : 'Variantes de bombo · solo manos';
    notes.forEach((note, index) => {
      const kick = selected.includes(index % cycleLength);
      note.textContent = kick ? 'B' : original[index];
      positionHead(heads[index], kick);
      note.classList.toggle('bombo', kick);
    });
    measures.forEach((measure, index) => {
      const letters = Array.from(measure.querySelectorAll('tspan'), note => note.textContent);
      measure.setAttribute('aria-label', 'Compás ' + (index + 1) + ': ' + letters.join(' '));
    });
  }
  panel.addEventListener("change", update);
  update();
  figure.append(panel);
}
