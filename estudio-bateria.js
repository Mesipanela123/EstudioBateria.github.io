const notify = document.querySelector('#notifyBtn');
notify?.addEventListener('click', () => { notify.textContent = 'Listo, te avisaremos'; notify.disabled = true; });
const theme = document.querySelector('#themeBtn');
const themeKey = 'estudio-bateria-tema';
const localPage = location.protocol === 'file:';
const incomingTheme = localPage && new URLSearchParams(location.search).get('tema');
let savedTheme;
try { savedTheme = localStorage.getItem(themeKey); } catch {}

function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  theme.setAttribute('aria-label', 'Modo oscuro');
  theme.setAttribute('aria-pressed', String(dark));
  theme.title = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  theme.textContent = dark ? '☀' : '☾';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#102228' : '#eef5f5';
  if (localPage) {
    // El almacenamiento de archivos locales puede ser distinto para cada página.
    for (const link of document.querySelectorAll('a[href*=".html"]')) {
      const url = new URL(link.href);
      url.searchParams.set('tema', dark ? 'oscuro' : 'claro');
      link.href = url.href;
    }
  }
}

function rememberTheme(dark) {
  try { localStorage.setItem(themeKey, dark ? 'oscuro' : 'claro'); } catch {}
  applyTheme(dark);
}

if (incomingTheme === 'oscuro' || incomingTheme === 'claro') {
  rememberTheme(incomingTheme === 'oscuro');
  const url = new URL(location.href);
  url.searchParams.delete('tema');
  try { history.replaceState(null, '', url); } catch {}
} else {
  applyTheme(savedTheme === 'oscuro');
}
theme.addEventListener('click', () => rememberTheme(!document.documentElement.classList.contains('dark')));
document.querySelectorAll('.nav a').forEach(link => link.addEventListener('click', () => { document.querySelectorAll('.nav a').forEach(item => item.classList.remove('active')); link.classList.add('active'); }));
