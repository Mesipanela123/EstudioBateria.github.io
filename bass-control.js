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

  let playing;
  function stop() {
    if (!playing) return;
    const { button, ctx, shared, output, onBeat, timer } = playing;
    playing = null;
    clearTimeout(timer);
    form.removeEventListener('practicebeat', onBeat);
    output.disconnect();
    if (!shared) ctx.close().catch(() => {});
    button.textContent = 'Escuchar';
  }
  async function listen(notes, button) {
    const same = playing?.button === button;
    stop();
    if (same) return;
    const tempo = document.querySelector('#tempo');
    if (!tempo.reportValidity()) return;
    const shared = Boolean(audio);
    const ctx = audio || new (window.AudioContext || window.webkitAudioContext)();
    const output = ctx.createGain();
    output.connect(mixOutput(ctx));
    const session = { ctx, button, shared, output };
    playing = session;
    button.textContent = 'Detener';
    try {
      await ctx.resume();
      if (playing !== session) return;
      const bank = snareBank(ctx);
      const kick = kickBuffer(ctx);
      let index = 0;
      function beat(time, duration) {
        for (let i = 0; i < 4 && index < notes.length; i++, index++) {
          const foot = notes[index] === 'B';
          const source = ctx.createBufferSource();
          const layer = bank[1];
          source.buffer = foot ? kick : layer.takes[layer.next++ % layer.takes.length];
          const gain = ctx.createGain();
          gain.gain.value = foot ? .74 : .55;
          source.connect(gain).connect(output);
          source.start(time + i * duration / 4);
        }
        if (index === notes.length) {
          form.removeEventListener('practicebeat', session.onBeat);
          session.timer = setTimeout(stop, (time + .75 * duration + .32 - ctx.currentTime) * 1000);
        }
      }
      session.onBeat = ({ detail }) => {
        if (detail.context === ctx && (index || detail.beatIndex % 4 === 0)) beat(detail.time, detail.duration);
      };
      if (shared) form.addEventListener('practicebeat', session.onBeat);
      else {
        const duration = 60 / tempo.valueAsNumber;
        const start = ctx.currentTime + .04;
        for (let i = 0; i < notes.length / 4; i++) beat(start + i * duration, duration);
      }
    } catch {
      stop();
      button.textContent = 'Reintentar audio';
    }
  }
  form.addEventListener('submit', stop);
  function render(root, patterns) {
    patterns.forEach((row, index) => {
      const bar = row.replaceAll(' ', '');
      const item = scoreTemplate.cloneNode(true);
      item.querySelector('figcaption').textContent = 'Ejercicio ' + (index + 1);
      const score = item.querySelector('.compases');
      const halves = [...score.children];
      score.append(...halves.map(svg => svg.cloneNode(true)));
      [...score.children].forEach((svg, part) => {
        const notes = bar.slice(part % 2 * 8, part % 2 * 8 + 8);
        const drawing = document.getElementById('compas').cloneNode(true);
        drawing.removeAttribute('id');
        svg.querySelector('use').replaceWith(drawing);
        // Cada fragmento muestra dos pulsos. Las barras interiores solo cierran compases.
        svg.querySelector(':scope > path').setAttribute('d', part === 0 ? 'M3 22v20' : part === 3 ? 'M211 22v20m3-20v20' : part === 1 ? 'M212 22v20' : '');
        svg.querySelector(':scope > g:not(:first-child)')?.querySelectorAll('circle').forEach(dot => dot.remove());
        drawing.children[1].insertAdjacentHTML('afterend','<path d="M26 10h72m32 0h72" stroke="currentColor" stroke-width="3"/>');
        drawing.querySelectorAll('ellipse').forEach((head,i) => {
          const x = Number(head.getAttribute('cx'));
          const y = notes[i] === 'B' ? 39.5 : 29.5;
          head.setAttribute('cy', y);
          head.setAttribute('transform', 'rotate(-18 '+x+' '+y+')');
          head.nextElementSibling.setAttribute('d','M'+(x+4)+' '+y+'V6');
        });
        svg.querySelectorAll('tspan').forEach((label,i) => { label.textContent = notes[i]; });
        svg.setAttribute('aria-label','Compás '+(1+Math.floor(part/2))+', pulsos '+(part%2 ? '3 y 4' : '1 y 2')+': '+notes.split('').join(' '));
      });
      const button = document.createElement('button');
      button.className = 'secondary';
      button.textContent = 'Escuchar';
      button.onclick = () => listen([...bar, ...bar], button);
      item.querySelector('figure').append(button);
      root.append(item);
    });
  }
  const material = document.querySelector('#bass-control');
  onFirstOpen(material, () => {
    render(document.querySelector('#single-bass-grid'), single);
    render(document.querySelector('#double-bass-grid'), double);
  });
  material.addEventListener('toggle', () => { if (!material.open) stop(); });
  window.addEventListener('pagehide', stop);
})();
