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
  let playing;
  function stop() {
    if (!playing) return;
    playing.button.textContent = 'Escuchar';
    playing.ctx.close();
    playing = null;
  }
  async function listen(notes, button) {
    const same = playing?.button === button;
    stop();
    if (same) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    playing = { ctx, button };
    button.textContent = 'Detener';
    await ctx.resume();
    if (playing?.ctx !== ctx) return;
    const start = ctx.currentTime + .04;
    notes.forEach((note, i) => {
      const kick = note === 'B';
      const time = start + i * 60 / 80 / 4;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kick ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(kick ? 145 : 250, time);
      osc.frequency.exponentialRampToValueAtTime(kick ? 45 : 135, time + .09);
      gain.gain.setValueAtTime(.24, time);
      gain.gain.exponentialRampToValueAtTime(.001, time + .12);
      osc.connect(gain).connect(ctx.destination);
      if (i === notes.length - 1) osc.onended = () => { if (playing?.ctx === ctx) stop(); };
      osc.start(time);
      osc.stop(time + .13);
    });
  }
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
