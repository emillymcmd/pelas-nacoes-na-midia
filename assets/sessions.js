// Acrescente sessões publicadas nesta lista, mantendo os endereços HTTPS.
const sessions = [];
const list = document.getElementById('session-list');
if (list && sessions.length) {
  list.textContent = '';
  for (const session of sessions) {
    const url = new URL(session.url);
    if (url.protocol !== 'https:') continue;
    const row = document.createElement('div'); row.className = 'module-item';
    const title = document.createElement('strong'); title.textContent = session.title;
    const link = document.createElement('a'); link.className = 'module-link'; link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Acessar';
    row.append(title, link); list.append(row);
  }
}
