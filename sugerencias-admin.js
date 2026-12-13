const adminSupabase = window.supabase.createClient('https://xpkztrgixrcggzuyldlg.supabase.co', 'sb_publishable_mQXSnCs9-HXhtoUIfEhanQ_AlFaOoj4');
const login = document.querySelector('#admin-login');
const panel = document.querySelector('#admin-panel');
const status = document.querySelector('#admin-estado');
const list = document.querySelector('#lista-sugerencias');
async function loadSuggestions() { const { data, error } = await adminSupabase.from('sugerencias').select('*').order('creada_en', { ascending: false }); if (error) { list.textContent = 'No se pudieron cargar las sugerencias.'; return; } list.innerHTML = data.map(item => `<article class="pdf-ficha"><h2>${item.nombre || 'Anónimo'}</h2><p>${item.correo || 'Sin correo'} · ${new Date(item.creada_en).toLocaleString('es-CO')}</p><p>${item.mensaje.replaceAll('<','&lt;').replaceAll('>','&gt;')}</p></article>`).join(''); }
login.addEventListener('submit', async event => { event.preventDefault(); const data = new FormData(login); const { error } = await adminSupabase.auth.signInWithPassword({ email: data.get('correo'), password: data.get('clave') }); if (error) { status.textContent = 'Correo o contraseña incorrectos.'; return; } login.hidden = true; panel.hidden = false; loadSuggestions(); });
document.querySelector('#admin-salir').addEventListener('click', async () => { await adminSupabase.auth.signOut(); login.hidden = false; panel.hidden = true; });
