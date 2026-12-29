/* global localStorage, document */
// Aplica o tema salvo antes da primeira pintura, para não piscar branco.
try {
  var t = localStorage.getItem('ritmo:theme');
  var dark = t ? t === 'dark' : true;
  document.documentElement.classList.toggle('dark', dark);
} catch {
  // Sem acesso ao armazenamento: o app aplica o tema depois de carregar.
}
