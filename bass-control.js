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
    active.ctx.close().catch(() => {});
    active.button.textContent = 'Reproducir';
    active = null;
  }
  async function start(bar, card, button, bpm, click) {
    stop();
    if (!bpm.reportValidity()) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const session = { ctx, card, button };
    active = session;
    button.textContent = 'Detener';
    try {
      await ctx.resume();
      if (active !== session) return;
      const bank = snareBank(ctx), kick = kickBuffer(ctx);
      let index = 0, time = ctx.currentTime + .07;
      function schedule() {
        time = Math.max(time, ctx.currentTime);
        while (time < ctx.currentTime + .12) {
          if (click.checked && index % 4 === 0) metronomeClick(ctx,time,index === 0,stickVolume(ctx));
          const note = bar[index];
          if (note !== '-') {
            const source = ctx.createBufferSource();
            const layer = bank[1];
            source.buffer = note === 'B' ? kick : layer.takes[layer.next++ % layer.takes.length];
            const gain = ctx.createGain();
            gain.gain.value = note === 'B' ? .74 : .55;
            source.connect(gain).connect(mixOutput(ctx));
            source.start(time);
          }
          index = (index + 1) % 16;
          time += 15 / (bpm.validity.valid ? bpm.valueAsNumber : 80);
        }
      }
      schedule();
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
      const begin = () => start(bar,card,button,bpm,click);
      card.addEventListener('toggle', () => {
        if (card.open && material.open) begin();
        else if (active?.card === card) stop();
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
      stop();
      material.querySelectorAll('details[open]').forEach(card => { card.open = false; });
    }
  });
  window.addEventListener('pagehide', stop);
})();