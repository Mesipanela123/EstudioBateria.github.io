// Duraciones en pulsos de negra. f = flam, d = drag, z = rebote múltiple.
function phrase(text, division, alternate = false) {
  const events = text.split(' ').map(token => {
    const [, accent, ornament, hand, length] = token.match(/^(!?)([fdz]?)([RL])([\d.]*)$/);
    return { hand, accent: Boolean(accent), ornament, beats: length ? Number(length) : 1 / division };
  });
  if (!alternate) return events;
  return events.concat(events.map(event => ({ ...event, hand: event.hand === 'R' ? 'L' : 'R' })));
}

function openRoll(doubles, endings = 1) {
  const strokes = [];
  for (let i = 0; i < doubles; i++) strokes.push(...Array(2).fill(i % 2 ? 'L' : 'R'));
  let hand = doubles % 2 ? 'L' : 'R';
  for (let i = 0; i < endings; i++) {
    strokes.push('!' + hand + (i + 1 === endings ? (1 - (doubles / 4 + i / 4) % 1 || 1) : .25));
    hand = hand === 'R' ? 'L' : 'R';
  }
  return phrase(strokes.join(' '), 8, true);
}

const patterns = [
  ['Single Stroke Roll', phrase('R L R L', 4)],
  ['Single Stroke Four', phrase('R L R L0.5', 6, true)],
  ['Single Stroke Seven', phrase('R L R L R L R1', 6, true)],
  ['Multiple Bounce Roll', phrase('zR zL zR zL', 4)],
  ['Triple Stroke Roll', phrase('R R R L L L', 6)],
  ['Double Stroke Open Roll', phrase('R R L L R R L L', 8)],
  ['Five Stroke Roll', openRoll(2)],
  ['Six Stroke Roll', phrase('!R L L R R !L', 6)],
  ['Seven Stroke Roll', openRoll(3)],
  ['Nine Stroke Roll', openRoll(4)],
  ['Ten Stroke Roll', openRoll(4, 2)],
  ['Eleven Stroke Roll', openRoll(5)],
  ['Thirteen Stroke Roll', openRoll(6)],
  ['Fifteen Stroke Roll', openRoll(7)],
  ['Seventeen Stroke Roll', openRoll(8)],
  ['Single Paradiddle', phrase('!R L R R', 4, true)],
  ['Double Paradiddle', phrase('!R L R L R R', 4, true)],
  ['Triple Paradiddle', phrase('!R L R L R L R R', 4, true)],
  ['Single Paradiddle-Diddle', phrase('!R L R R L L', 4)],
  ['Flam', phrase('fR fL', 1)],
  ['Flam Accent', phrase('!fR L R', 3, true)],
  ['Flam Tap', phrase('!fR R', 2, true)],
  ['Flamacue', phrase('fR !L R L fR1', 4, true)],
  ['Flam Paradiddle', phrase('!fR L R R', 4, true)],
  ['Single Flammed Mill', phrase('!fR R L R', 4, true)],
  ['Flam Paradiddle-Diddle', phrase('!fR L R R L L', 4, true)],
  ['Pataflafla', phrase('!fR L R !fL', 4)],
  ['Swiss Army Triplet', phrase('!fR R L', 3)],
  ['Inverted Flam Tap', phrase('!fR L', 2, true)],
  ['Flam Drag', phrase('!fR L0.25 L0.25 R', 2, true)],
  ['Drag', phrase('dR dL', 1)],
  ['Single Drag Tap', phrase('dR !L', 2, true)],
  ['Double Drag Tap', phrase('dR dR !L1', 2, true)],
  ['Lesson 25', phrase('dR L !R0.5', 4, true)],
  ['Single Dragadiddle', phrase('R0.125 R0.125 L R R', 4, true)],
  ['Drag Paradiddle Nº 1', phrase('!R0.5 dR L R R', 4, true)],
  ['Drag Paradiddle Nº 2', phrase('!R0.5 dR0.5 dR0.25 L0.25 R0.25 R0.25', 4, true)],
  ['Single Ratamacue', phrase('dR L R !L0.5', 6, true)],
  ['Double Ratamacue', phrase('dR0.5 dR L R !L1', 6, true)],
  ['Triple Ratamacue', phrase('dR0.5 dR0.5 dR L R !L0.5', 6, true)]
];

const player = document.querySelector('.reproductor');
let activeCard;
let activeIndex = 0;
const bpm = document.querySelector('#bpm');
const play = document.querySelector('#play');
const statusText = document.querySelector('#estado');
const families = ['Redobles', 'Paradiddles', 'Flams', 'Drags'];
const groups = families.map(name => {
  const section = document.createElement('section');
  const title = document.createElement('h2');
  title.textContent = name;
  const grid = document.createElement('div');
  grid.className = 'rudiment-grid';
  section.append(title, grid);
  document.querySelector('#catalogo').append(section);
  return grid;
});

function graceCount(event) { return { f: 1, d: 2 }[event.ornament] || 0; }
function opposite(hand) { return hand === 'R' ? 'L' : 'R'; }
function notation(events) {
  let cursor = 6;
  let notation = '';
  for (const event of events) {
    const grace = graceCount(event);
    const x = cursor + grace * 12 + 4;
    const dotted = event.beats === .75;
    const beamCount = Math.max(0, Math.floor(-Math.log2(dotted ? .5 : event.beats) + 0.00001));
    const flags = Array.from({length: beamCount}, (_, i) =>
      '<path d="M' + (x+4) + ' ' + (28+i*4) + 'q10 3 9 13" fill="none" stroke="currentColor"/>').join('');
    notation += '<g class="nota">';
    for (let g = 0; g < grace; g++) {
      const gx = cursor + g*12;
      notation += '<ellipse cx="'+gx+'" cy="49" rx="3" ry="2"/><path d="M'+(gx+2)+' 49v-13l5 4m-9 4l8-5" fill="none" stroke="currentColor"/><text x="'+gx+'" y="80" font-size="10">'+opposite(event.hand)+'</text>';
    }
    notation += '<ellipse cx="'+x+'" cy="49" rx="5" ry="3.4"/><path d="M'+(x+4)+' 49V28" stroke="currentColor"/>'+flags+
      '<text x="'+x+'" y="80">'+event.hand+'</text>';
    if (event.accent) notation += '<text x="'+x+'" y="16">&gt;</text>';
    if (dotted) notation += '<circle cx="'+(x+9)+'" cy="49" r="1.5"/>';
    if (event.ornament === 'z') notation += '<text x="'+(x+5)+'" y="42">z</text>';
    if (Math.abs(event.beats*3-1)<1e-6 || Math.abs(event.beats*6-1)<1e-6) notation += '<text x="'+(x+13)+'" y="24" font-size="10">3</text>';
    notation += '</g>';
    cursor = x + 16 + 16*event.beats;
  }
  const lines = [40,46,52,58,64].map(y=>'<path d="M0 '+y+'H'+cursor+'" stroke="currentColor" opacity=".45"/>').join('');
  return '<svg width="'+cursor+'" height="92" viewBox="0 0 '+cursor+' 92" aria-hidden="true" fill="currentColor" text-anchor="middle">'+lines+notation+'</svg>';
}
function wrappedNotation(events) {
  // Cada fragmento conserva las apoyaturas de su golpe. Flex distribuye los
  // fragmentos entre renglones sin reemplazar las notas durante la reproducción.
  const fragments = [];
  let group = [];
  let elapsed = 0;
  for (const event of events) {
    group.push(event);
    elapsed += event.beats;
    if (Math.abs(elapsed - Math.round(elapsed)) < 1e-6 || group.length === 4) {
      fragments.push(notation(group));
      group = [];
    }
  }
  if (group.length) fragments.push(notation(group));
  return fragments.join('');
}
function addRudiment([name, events], i) {
  const card = document.createElement('article');
  card.className = 'rudiment-card';
  const title = document.createElement('h3');
  title.textContent = (i + 1) + '. ' + name;
  const score = document.createElement('div');
  score.className = 'rudiment-score';
  score.setAttribute('role', 'img');
  score.setAttribute('aria-label', events.map(e => opposite(e.hand).toLowerCase().repeat(graceCount(e)) + e.hand).join(' '));
  score.innerHTML = wrappedNotation(events);
  const listen = document.createElement('button');
  listen.className = 'secondary';
  listen.textContent = 'Escuchar';
  listen.setAttribute('aria-label', 'Escuchar ' + name);
  listen.addEventListener('click', () => {
    stop();
    if (activeCard) activeCard.querySelector('button').hidden = false;
    activeCard = card;
    activeIndex = i;
    card.append(player);
    player.hidden = false;
    listen.hidden = true;
    play.focus();
    play.click();
  });
  card.append(title, score, listen);
  groups[i < 15 ? 0 : i < 19 ? 1 : i < 30 ? 2 : 3].append(card);
}

const rudimentMaterial = document.querySelector('#rudimentos');
const audioMode = document.querySelector('#audio-rudimentos');
onFirstOpen(rudimentMaterial, () => patterns.forEach(addRudiment));

let context, timer, frame;
const clickVolume = volumeChannel('vol-clic');
const snareVolume = volumeChannel('vol-caja');
function stop() {
  clearInterval(timer);
  cancelAnimationFrame(frame);
  if (context) context.close().catch(() => {});
  context = null;
  bpm.disabled = false;
  play.textContent = 'Reproducir';
  statusText.textContent = '';
  document.querySelector('.nota.activa')?.classList.remove('activa');
}
// El parche y la bordonera responden de forma distinta según la fuerza del golpe.
function snareStroke(ctx, strength) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(rate * .19), rate);
  const samples = buffer.getChannelData(0);
  const tuning = .977 + Math.random() * .046;
  const cutoff = 2100 + strength * 3300;
  const wireFilter = 1 - Math.exp(-2 * Math.PI * cutoff / rate);
  const lowFilter = 1 - Math.exp(-2 * Math.PI * 780 / rate);
  let wire = 0, low = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    wire += wireFilter * (2 * Math.random() - 1 - wire);
    low += lowFilter * (wire - low);
    // La tensión inicial del parche cede durante los primeros milisegundos.
    const phase = 2 * Math.PI * tuning * (t + .0018 * (1 - Math.exp(-110 * t)));
    const head = .48 * Math.sin(195 * phase) * Math.exp(-42 * t)
      + .23 * Math.sin(315 * phase) * Math.exp(-66 * t)
      + .13 * Math.sin(466 * phase) * Math.exp(-92 * t);
    const stick = (.11 + .12 * strength) * Math.sin(1080 * phase) * Math.exp(-310 * t);
    const wires = (.56 + .38 * strength) * (wire - low)
      * (1 - Math.exp(-680 * t)) * Math.exp(-t / (.018 + .011 * strength));
    samples[i] = .83 * (head + stick + wires) * (1 - Math.exp(-3200 * t))
      * Math.min(1, (samples.length - 1 - i) / (.008 * rate));
  }
  return buffer;
}

let cachedBank;
function snareBank(ctx) {
  if (cachedBank?.sampleRate === ctx.sampleRate) return cachedBank.layers;
  const layers = [.22, .62, 1].map(strength => ({
    takes: Array.from({length: 4}, () => snareStroke(ctx, strength)),
    next: 0
  }));
  cachedBank = { sampleRate: ctx.sampleRate, layers };
  return layers;
}

function percussion(ctx, bank, time, volume) {
  const source = ctx.createBufferSource();
  const layer = bank[volume < .32 ? 0 : volume < .7 ? 1 : 2];
  source.buffer = layer.takes[layer.next];
  layer.next = (layer.next + 1) % layer.takes.length;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, time);
  source.connect(gain).connect(snareVolume(ctx));
  source.start(time);
  source.onended = () => { source.disconnect(); gain.disconnect(); };
}
play.addEventListener('click', async () => {
  if (context) { stop(); return; }
  if (!bpm.reportValidity()) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    context = ctx;
    bpm.disabled = true;
    play.textContent = 'Detener';
    await ctx.resume();
    if (ctx !== context) return;
    const bank = snareBank(ctx);
    const events = patterns[activeIndex][1];
    const notes = activeCard.querySelectorAll('.nota');
    const beat = 60 / bpm.valueAsNumber;
    let time = ctx.currentTime + .12, clickTime = time, index = 0;
    let beatIndex = 0;
    const highlights = [];
    function schedule() {
      const until = ctx.currentTime+.13;
      while (clickTime < until) {
        if (clickTime >= ctx.currentTime && audioMode.value !== 'exercise') {
          const downbeat = beatIndex % 4 === 0;
          metronomeClick(ctx, clickTime, downbeat, clickVolume(ctx));
        }
        beatIndex++;
        clickTime += beat;
      }
      while (time < until) {
        const event = events[index];
        const duration = event.beats*beat;
        if (time >= ctx.currentTime) {
          if (audioMode.value !== 'metronome') {
            const gap = Math.min(.022, beat/16);
            for (let n=graceCount(event); n>0; n--) percussion(ctx, bank, Math.max(ctx.currentTime,time-gap*n), .15);
            percussion(ctx, bank, time, event.accent ? .86 : .5);
            if (event.ornament === 'z') {
              for(let n=1;n<=4;n++) percussion(ctx,bank,time+n*duration/5,.35/(1+n*.25));
            }
          }
          highlights.push({time,index});
        }
        time += duration;
        index = (index+1)%events.length;
      }
    }
    let highlightedNote;
    function highlight() {
      while (highlights.length && highlights[0].time<=ctx.currentTime) {
        highlightedNote?.classList.remove('activa');
        highlightedNote = notes[highlights.shift().index];
        highlightedNote.classList.add('activa');
      }
      frame=requestAnimationFrame(highlight);
    }
    schedule();
    timer=setInterval(schedule,25);
    highlight();
  } catch {
    stop();
    statusText.textContent='No se pudo iniciar el audio.';
  }
});
window.addEventListener('pagehide', stop);
rudimentMaterial.addEventListener('toggle', event => {
  if (!event.currentTarget.open) stop();
});
