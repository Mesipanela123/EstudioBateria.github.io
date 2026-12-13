const adminSupabase = window.supabase.createClient('https://xpkztrgixrcggzuyldlg.supabase.co', 'sb_publishable_mQXSnCs9-HXhtoUIfEhanQ_AlFaOoj4');
const login = document.querySelector('#admin-login');
const panel = document.querySelector('#admin-panel');
const status = document.querySelector('#admin-estado');
const list = document.querySelector('#lista-sugerencias');
function suggestionCard(item) {
  const card = document.createElement('article');
  card.className = 'pdf-ficha sugerencia-admin';
  card.innerHTML = '<div><h2></h2><p></p><p></p></div><div class="delete-actions"><button class="secondary" type="button">Eliminar</button><div hidden><p>¿Estás seguro de eliminar esta sugerencia?</p><button class="secondary" type="button">Cancelar</button><button class="primary" type="button">Sí, eliminar</button></div><output role="status"></output></div>';
  card.querySelector('h2').textContent = item.nombre || 'Anónimo';
  const [meta, message] = card.querySelectorAll('p');
  meta.textContent = [item.correo, new Date(item.creada_en).toLocaleString('es-CO')].filter(Boolean).join(' · ');
  message.textContent = item.mensaje;
  const [remove, cancel, confirm] = card.querySelectorAll('button');
  const prompt = cancel.parentElement;
  remove.onclick = () => { remove.hidden = true; prompt.hidden = false; cancel.focus(); };
  cancel.onclick = () => { prompt.hidden = true; remove.hidden = false; remove.focus(); };
  confirm.onclick = async () => {
    confirm.disabled = cancel.disabled = true;
    try {
      const { data, error } = await adminSupabase.from('sugerencias').delete().eq('id', item.id).select('id').single();
      if (error || !data) throw new Error();
      card.remove();
      if (!list.children.length) list.textContent = 'No hay sugerencias pendientes.';
    } catch {
      card.querySelector('output').textContent = 'No se pudo eliminar. Comprueba los permisos y vuelve a intentarlo.';
    } finally {
      confirm.disabled = cancel.disabled = false;
    }
  };
  return card;
}
async function loadSuggestions() {
  const { data, error } = await adminSupabase.from('sugerencias').select('*').order('creada_en', { ascending: false });
  if (panel.hidden) return;
  if (error) { list.textContent = 'No se pudieron cargar las sugerencias.'; return; }
  list.replaceChildren(...data.map(suggestionCard));
  if (!data.length) list.textContent = 'No hay sugerencias pendientes.';
}
const loginView = document.querySelector('#login-view');
adminSupabase.auth.onAuthStateChange((event, session) => {
  loginView.hidden = Boolean(session);
  const entering = panel.hidden && session;
  panel.hidden = !session;
  if (entering) {
    login.reset();
    status.textContent = '';
    setTimeout(loadSuggestions, 0);
  }
  if (!session) list.replaceChildren();
});
login.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(login);
  const { error } = await adminSupabase.auth.signInWithPassword({
    email: data.get('correo'), password: data.get('clave')
  });
  if (error) status.textContent = 'No se pudo iniciar sesión. Revisa tus datos.';
});
document.querySelector('#admin-salir').onclick = async () => {
  const { error } = await adminSupabase.auth.signOut();
  if (error) window.alert('No se pudo cerrar sesión. Vuelve a intentarlo.');
};