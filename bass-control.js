(() => {
  const single = [
    'F R L R R L R L R L R L R L R L', 'R F L R R L R L R L R L R L R L',
    'R L F R R L R L R L R L R L R L', 'R L R F R L R L R L R L R L R L',
    'R L R L F L R L R L R L R L R L', 'R L R L R F R L R L R L R L R L',
    'R L R L R L F L R L R L R L R L', 'R L R L R L R F R L R L R L R L'
  ];
  const doubles = [
    'F F R L R L R L R L R L R L R L', 'R L F F R L R L R L R L R L R L',
    'R L R L F F R L R L R L R L R L', 'R L R L R L F F R L R L R L R L',
    'F R F L R L R L R L R L R L R L', 'R F L F R L R L R L R L R L R L',
    'R L F R F L R L R L R L R L R L', 'R L R F L F R L R L R L R L R L'
  ];
  const context = { value: null };
  function play(pattern, button) {
    if (context.value) { context.value.close(); context.value = null; button.textContent = 'Escuchar'; return; }
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); context.value = ctx;
    const now = ctx.currentTime + .04; const step = 60 / 80 / 4;
    pattern.forEach((note, i) => {
      if (note === '-') return;
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = note === 'F' ? 'sine' : 'triangle'; osc.frequency.value = note === 'F' ? 90 : 180;
      gain.gain.setValueAtTime(.0001, now + i * step); gain.gain.exponentialRampToValueAtTime(.22, now + i * step + .008); gain.gain.exponentialRampToValueAtTime(.0001, now + i * step + .11);
      osc.connect(gain).connect(ctx.destination); osc.start(now + i * step); osc.stop(now + i * step + .13);
    });
    button.textContent = 'Detener'; setTimeout(() => { if (context.value === ctx) { context.value = null; button.textContent = 'Escuchar'; ctx.close(); } }, pattern.length * step * 1000 + 180);
  }
  function render(target, patterns, title) {
    const root = document.querySelector(target); if (!root) return;
    patterns.forEach((text, index) => { const pattern = text.split(' '); const card = document.createElement('article'); card.className = 'bass-card';
      const heading = document.createElement('h4'); heading.textContent = title + ' ' + (index + 1); card.append(heading);
      const row = document.createElement('div'); row.className = 'bass-pattern'; pattern.forEach(note => { const cell = document.createElement('span'); cell.className = 'bass-cell' + (note === 'F' ? ' foot' : ''); cell.textContent = note; row.append(cell); }); card.append(row);
      const button = document.createElement('button'); button.className = 'secondary'; button.type = 'button'; button.textContent = 'Escuchar'; button.addEventListener('click', () => play(pattern, button)); card.append(button); root.append(card);
    });
  }
  render('#single-bass-grid', single, 'Ejercicio'); render('#double-bass-grid', doubles, 'Ejercicio');
})();
