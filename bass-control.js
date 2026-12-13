(() => {
  // Una fila por renglón de las láminas. El segundo compás repite el primero.
  const single = [
    'RLRB RLRB RLRB RLRB', 'RLBL RLBL RLBL RLBL',
    'RBRL RBRL RBRL RBRL', 'BLRL BLRL BLRL BLRL',
    'RLRB RLRB BLRL BLRL', 'RBRL RBRL RLBL RLBL',
    'RBRB RBRB LBLB LBLB', 'BRLB RLBR LBRL BRLB',
    'RLRB RBRL RBRB RLRB', 'BRBR BRBR BRLB RLRB',
    'RBRL RBRB RBRL RBRB', 'BLBL RLRB RLBL RLBL',
    'RLRB RBRL RLBL BLRL', 'RBRL RBRL RBRB LBLB',
    'BRLB RLRB RBRB RLRB', 'RBRL RLRB RBRL RLRB',
    'RBRB RBRL BLBL RLBL', 'BLBL BLRL RBRB RLRB',
    'BLRL RLRB RBRL RBRB', 'BRLB RBRL RLBL BRLB'
  ];
  const double = ['RLBB RLBB RLBB RLBB', 'RBBL RBBL RBBL RBBL', 'BBRL BBRL BBRL BBRL'];
  // Parche grave, resonancia corta del casco y ataque amortiguado de la maza.
  function kickBuffer(ctx) {
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.ceil(rate * .32), rate);
    const samples = buffer.getChannelData(0);
    let tap = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const phase = 2 * Math.PI * (54 * t + 1.1 * (1 - Math.exp(-65 * t)));
      tap += .24 * (Math.random() * 2 - 1 - tap);
      samples[i] = (1 - Math.exp(-1200 * t)) * (
        .72 * Math.sin(phase) * Math.exp(-21 * t) +
        .20 * Math.sin(phase * 1.73) * Math.exp(-35 * t) +
        .32 * tap * Math.exp(-135 * t));
    }
    return buffer;
  }

  double.push('RBBL BBRB BLBB RBRB','RLRL RBRB RLBB RLBB','RBRL RBRL RLBB RBRL','RLRB RLRB RBBL RBBL','BRBB RBRL BRBR BRBB');
  // Cada posición equivale a una semicorchea. El guion prolonga la nota anterior.
  const mixed = [
    'R--- R--- RLRL RBBL','R--- R--- RBBL RBBL','R--- RLRB RLRB RLBB',
    'R--- BBRL RLBB RBRB','R-R- RLBB RLBB RBRL','R-L- R-L- RBRB RBBL',
    'RBBL RBBL R--- RBBL','RBRB RBBL RBRB RBBL','R--- BBRL BBRL RLBB',
    'R-BB R-BB RLBB RLBB','R-RL B-BL R-RL B-BL','R-RL B-BL RBRB RBRB',
    'R-BB R-BB R-BB R-BB','BBR- BBR- RBRB RBRL','R-RL BBL- RLRB RLBB',
    'RLRL RLBB RBRB RLBB','RBRB BLBB R-BB RBRB','RBBL RBBL BBRL RBBL',
    'R-BB R-BB RBBL RBBL','R-R- B-B- RLBB RLBB'
  ];
  let active;
  function stop() {
    if (!active) return;
    clearInterval(active.timer);
    cancelAnimationFrame(active.frame);
    active.lit?.forEach(node => node.classList.remove("golpe-activo"));
    active.ctx.close().catch(() => {});
    active.button.textContent = 'Reproducir';
    if (active.counter) active.counter.textContent = '';
    active = null;
  }
  async function start(sequence, card, button, bpm, click, marks, divisions, mode = 0, step = 0, seconds = 60) {
    stop();
    if (!bpm.reportValidity()) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const session = { ctx, card, button, counter: card.querySelector('.bass-countdown') };
    active = session;
    button.textContent = 'Detener';
    try {
      await ctx.resume();
      if (active !== session) return;
      const bank = snareBank(ctx), kick = kickBuffer(ctx);
      const pending = [];
      function highlight() {
        while (pending.length && pending[0].time <= ctx.currentTime) {
          active.lit?.forEach(node => node.classList.remove("golpe-activo"));
          active.lit = marks[pending.shift().index];
          active.lit.forEach(node => node.classList.add("golpe-activo"));
        }
        session.frame = requestAnimationFrame(highlight);
      }
      let index = 0, time = ctx.currentTime + .07;
      const startTime = time;
      function tempoAt(t) {
        const changes = Math.floor(Math.max(0, t - startTime) / seconds);
        const base = bpm.validity.valid ? bpm.valueAsNumber : 80;
        return Math.max(20, Math.min(300, base + changes * step * mode));
      }
      function schedule() {
        if (session.counter) {
          const elapsed = Math.max(0, ctx.currentTime - startTime);
          const tempo = tempoAt(ctx.currentTime);
          const more = mode > 0 ? tempo < 300 : mode < 0 && tempo > 20;
          const label = tempo + ' BPM' + (more ? ' · Próximo cambio en ' + Math.ceil(seconds - elapsed % seconds) + ' s' : '');
          if (session.counter.textContent !== label) session.counter.textContent = label;
        }
        time = Math.max(time, ctx.currentTime);
        while (time < ctx.currentTime + .12) {
          if (click.checked && index % divisions === 0) metronomeClick(ctx,time,index % (divisions * 4) === 0,stickVolume(ctx));
          const entry = sequence[index];
          const note = typeof entry === "string" ? entry : entry.textContent;
          if (note !== '-') {
            const source = ctx.createBufferSource();
            const layer = bank[1];
            source.buffer = note === 'B' ? kick : layer.takes[layer.next++ % layer.takes.length];
            const gain = ctx.createGain();
            gain.gain.value = note === 'B' ? .74 : .55;
            source.connect(gain).connect(mixOutput(ctx));
            source.start(time);
            pending.push({time,index});
          }
          index = (index + 1) % sequence.length;
          time += (60 / divisions) / tempoAt(time);
        }
      }
      schedule();
      highlight();
      session.timer = setInterval(schedule, 25);
    } catch {
      if (active === session) { stop(); button.textContent = 'Reintentar audio'; }
    }
  }
  function staff(bar, half) {
    const notes = bar.slice(half * 8, half * 8 + 8);
    let marks = '';
    for (let i = 0; i < 8; i++) {
      if (notes[i] === '-') continue;
      const x = 14 + i * 25, y = notes[i] === 'B' ? 40 : 30;
      const length = 1 + (notes.slice(i+1).match(/^-*/)[0].length);
      marks += '<ellipse cx="'+x+'" cy="'+y+'" rx="4.6" ry="3" transform="rotate(-18 '+x+' '+y+')"/><path d="M'+(x+4)+' '+y+'V6" stroke="currentColor"/><text x="'+x+'" y="61" text-anchor="middle">'+notes[i]+'</text>';
      if (length < 4) {
        const groupEnd = (i | 3);
        const next = i + length;
        if (next <= groupEnd) marks += '<path d="M'+(x+4)+' 6h'+(25*length)+'" stroke="currentColor" stroke-width="3"/>';
        if (length === 1 && next <= groupEnd && notes[next+1] !== '-') marks += '<path d="M'+(x+4)+' 10h25" stroke="currentColor" stroke-width="3"/>';
      }
    }
    return '<svg viewBox="0 0 204 66" role="img" aria-label="'+notes.split('').join(' ')+'" fill="currentColor"><path d="M1 22h202m-202 5h202m-202 5h202m-202 5h202m-202 5h202" stroke="currentColor" stroke-width=".7"/>'+marks+(half ? '<path d="M202 22v20" stroke="currentColor"/>' : '')+'</svg>';
  }
  function render(root, patterns) {
    patterns.forEach((row,index) => {
      const bar = row.replaceAll(' ','');
      const item = document.createElement('li');
      item.innerHTML = '<figure><figcaption>Ejercicio '+(index+1)+'</figcaption><div class="compases">'+(staff(bar,0)+staff(bar,1)).repeat(2)+'</div><details class="variante" name="bass-player"><summary>Practicar con metrónomo</summary><div class="panel-tempo"><label>Tempo (BPM) <input type="number" min="20" max="300" value="80" required></label><label><input type="checkbox" checked> Metrónomo</label><button class="primary" type="button">Reproducir</button></div></details></figure>';
      const card = item.querySelector('details'), button = item.querySelector('button');
      const [bpm,click] = item.querySelectorAll('input');
      const sequence = bar.repeat(2);
      const heads = [...item.querySelectorAll('ellipse')];
      const labels = [...item.querySelectorAll('svg text')];
      let n = 0;
      const marks = [...sequence].map(note => note === '-' ? [] : [heads[n],labels[n++]]);
      button.insertAdjacentHTML('beforebegin', `
        <label>Modo de práctica<select><option value="0">Fijo</option><option value="1">Subir</option><option value="-1">Bajar</option></select></label>
        <label hidden>Cambio (BPM)<input type="number" min="1" max="280" value="2" required></label>
        <label hidden>Intervalo (segundos)<input type="number" min="1" max="86400" value="60" required></label>
        <output class="bass-countdown"></output>`);
      const mode = card.querySelector('select');
      const [,step,interval] = card.querySelectorAll('input[type=number]');
      mode.onchange = () => {
        if (active?.card === card) stop();
        for (const field of [step,interval]) field.parentElement.hidden = mode.value === '0';
      };
      for (const field of [step,interval]) field.onchange = () => { if (active?.card === card) stop(); };
      const begin = () => {
        if (+mode.value && (!step.reportValidity() || !interval.reportValidity())) return;
        start(sequence, card, button, bpm, click, marks, 4, +mode.value,
          +mode.value ? step.valueAsNumber : 0, +mode.value ? interval.valueAsNumber : 60);
      };
      card.addEventListener('toggle', () => {
        if (!card.open && active?.card === card) stop();
      });
      button.onclick = () => active?.card === card ? stop() : begin();
      root.append(item);
    });
  }
  const material = document.querySelector('#bass-control');
  onFirstOpen(material, () => {
    render(document.querySelector('#single-bass-grid'), single);
    render(document.querySelector('#double-bass-grid'), double);
    render(document.querySelector('#mixed-bass-grid'), mixed);
  });
  material.addEventListener('toggle', () => {
    if (!material.open) {
      if (material.contains(active?.card ?? null)) stop();
      material.querySelectorAll('details[open]').forEach(card => { card.open = false; });
    }
  });
  document.addEventListener('play-hand-exercise', ({ detail }) => {
    const {figure, button, notes, heads} = detail;
    if (active?.card === figure) { stop(); return; }
    const bpm = document.querySelector('#tempo');
    if (!bpm.reportValidity()) return;
    stopMetronome();
    start(notes, figure, button, bpm, {checked: true}, notes.map((label,i) => [heads[i],label]), 2);
  });
  for (const section of [stickMaterial, paradiddleMaterial]) {
    section.addEventListener('toggle', () => {
      if (!section.open && section.contains(active?.card ?? null)) stop();
    });
  }
  form.addEventListener('submit', () => { if (active) stop(); });  window.addEventListener('pagehide', stop);
})();
