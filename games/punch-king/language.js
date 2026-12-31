(() => {
  const requested = new URLSearchParams(location.search).get('lang');
  const language = (requested || navigator.language || 'en').toLowerCase().split('-')[0];
  const active = ['ko', 'ja', 'en'].includes(language) ? language : 'en';
  document.documentElement.lang = active;
  document.documentElement.classList.add('localized');
  document.addEventListener('DOMContentLoaded', () => {
    document.title = document.getElementById(active).dataset.title;
  });
})();
