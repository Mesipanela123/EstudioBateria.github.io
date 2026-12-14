const stickMaterial = document.querySelector('#stick-control');
const paradiddleMaterial = document.querySelector('#paradiddle');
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
const stickPatterns = Array.from(stickMaterial.querySelectorAll('.partituras figure'), figure =>
  Array.from(figure.querySelectorAll('tspan'), note => note.textContent).slice(0, 8)
);
const paradiddleList = document.querySelector('#patrones-paradiddle');
function addParadiddle(pattern, index) {
  const item = scoreTemplate.cloneNode(true);
  item.querySelectorAll('.compases svg')[1].remove();
  item.querySelector('figcaption').textContent = 'Ejercicio ' + (index + 1);
  const hands = pattern.replaceAll(' ', '');
  item.querySelectorAll('tspan').forEach((note, i) => { note.textContent = hands[i]; });
  paradiddleList.append(item);
}

function prepareScore(figure, addPractice) {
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
  figure.append(panel);
  addPractice(figure, notes, notes.map((label, i) => [heads[i], label]), 2);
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

function prepareHandExercises(addPractice) {
  onFirstOpen(stickMaterial, () => {
    stickMaterial.querySelectorAll('.partituras figure').forEach(figure => {
      figure.querySelectorAll('.compases svg')[1].remove();
      prepareScore(figure, addPractice);
    });
    prepareCombination(document.querySelector('#combinar-stick'), stickPatterns, addPractice);
  });
  onFirstOpen(paradiddleMaterial, () => {
    paradiddles.forEach(addParadiddle);
    paradiddleList.querySelectorAll('figure').forEach(figure => prepareScore(figure, addPractice));
    const patterns = paradiddles.map(pattern => Array.from(pattern.replaceAll(' ', '').slice(0, 8)));
    prepareCombination(document.querySelector('#combinar-paradiddle'), patterns, addPractice);
  });
}

function prepareCombination(root, patterns, addPractice) {
  const controls = root.querySelectorAll('fieldset');
  const preview = root.querySelector('.combinacion-resultado');
  controls.forEach((group, index) => {
    const picker = group.querySelector('select');
    patterns.forEach((_, i) => picker.add(new Option('Ejercicio ' + (i + 1), i)));
    picker.value = String(index);
  });
  function updateCombination() {
    preview.querySelector('figure')?.dispatchEvent(new Event('exercisechange'));
    const selections = Array.from(controls, group => ({
      exercise: Number(group.querySelector('select').value),
      quarter: Number(group.querySelector('input:checked').value)
    }));
    const pattern = selections.flatMap(({ exercise, quarter }) =>
      patterns[exercise].slice(quarter * 4, quarter * 4 + 4)
    );
    const item = scoreTemplate.cloneNode(true);
    item.querySelectorAll('.compases svg')[1].remove();
    const figure = item.querySelector('figure');
    figure.querySelector('figcaption').textContent = selections.map(({ exercise, quarter }) =>
      'Ej. ' + (exercise + 1) + ' · cuatrina ' + (quarter + 1)
    ).join(' + ');
    figure.querySelectorAll('tspan').forEach((note, i) => { note.textContent = pattern[i]; });
    preview.replaceChildren(figure);
    prepareScore(figure, addPractice);
  }
  root.querySelector('form').addEventListener('change', updateCombination);
  updateCombination();
}
