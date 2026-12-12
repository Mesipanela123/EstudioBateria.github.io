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
        metronomeClick(context, nextBeat, beatIndex % 4 === 0, stickVolume(context));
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
const scoreTemplate = stickMaterial.querySelector('.partituras li').cloneNode(true);
const paradiddleList = document.querySelector('#patrones-paradiddle');
function addParadiddle(pattern, index) {
  const item = scoreTemplate.cloneNode(true);
  item.querySelector('figcaption').textContent = 'Ejercicio ' + (index + 1);
  const hands = pattern.replaceAll(' ', '');
  item.querySelectorAll('tspan').forEach((note, i) => { note.textContent = hands[i]; });
  paradiddleList.append(item);
}

function prepareScore(figure) {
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
  const panel = document.createElement('details');
  panel.className = 'variante';
  const summary = document.createElement('summary');
  panel.append(summary);
  const cycleLength = 4;
  let quantity = 0;
  const positions = [0, 1];

  function buttonGroup(title, names, choose) {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = title;
    group.append(legend);
    const buttons = names.map((name, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.addEventListener('click', () => {
        choose(index);
        update();
      });
      group.append(button);
      return button;
    });
    panel.append(group);
    return { group, buttons };
  }

  const modes = buttonGroup('Elige una variante', ['Solo manos', 'Un bombo', 'Dos bombos'], index => {
    quantity = index;
  });
  const rows = ['Primer bombo', 'Segundo bombo'].map((title, row) =>
    buttonGroup(title, ['1', '2', '3', '4'], index => {
      if (positions[1 - row] === index) positions[1 - row] = positions[row];
      positions[row] = index;
    })
  );

  function update() {
    modes.buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === quantity));
    rows.forEach(({ group, buttons }, row) => {
      group.hidden = row >= quantity;
      buttons.forEach((button, i) => {
        button.disabled = quantity === 2 && positions[1 - row] === i;
        button.setAttribute('aria-pressed', positions[row] === i);
      });
    });
    const selected = positions.slice(0, quantity).sort((a, b) => a - b);
    summary.textContent = quantity ? 'Bombo en ' + selected.map(n => n + 1).join(' y ') + ' de cada 4' : 'Variantes de bombo · Solo manos';
    notes.forEach((note, index) => {
      const kick = selected.includes(index % cycleLength);
      note.textContent = kick ? 'B' : original[index];
      positionHead(heads[index], kick);
      note.classList.toggle('bombo', kick);
    });
    measures.forEach((measure, index) => {
      const letters = notes.slice(index * 8, (index + 1) * 8).map(note => note.textContent);
      measure.setAttribute('aria-label', 'Compás ' + (index + 1) + ': ' + letters.join(' '));
    });
  }
  update();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.textContent = 'Reproducir';
  button.addEventListener('click', () => document.dispatchEvent(new CustomEvent('play-hand-exercise', {
    detail: { figure, button, notes, heads }
  })));
  figure.append(panel, button);
}

function onFirstOpen(material, prepare) {
  function initialize() {
    if (!material.open) return;
    material.removeEventListener('toggle', initialize);
    prepare();
  }
  material.addEventListener('toggle', initialize);
  initialize();
}

onFirstOpen(stickMaterial, () => {
  stickMaterial.querySelectorAll('.partituras figure').forEach(prepareScore);
});
onFirstOpen(paradiddleMaterial, () => {
  paradiddles.forEach(addParadiddle);
  paradiddleList.querySelectorAll('figure').forEach(prepareScore);
});
