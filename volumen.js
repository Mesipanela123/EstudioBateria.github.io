function volumeChannel(id) {
  const slider = document.getElementById(id);
  const output = slider.parentElement.querySelector('output');
  let channel;
  function level() { return slider.valueAsNumber / 100; }
  slider.addEventListener('input', () => {
    output.value = slider.value + ' %';
    if (channel && channel.context.state !== 'closed') {
      channel.gain.value = level();
    }
  });
  return context => {
    if (channel?.context !== context) {
      channel = context.createGain();
      channel.gain.value = level();
      channel.connect(context.destination);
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
