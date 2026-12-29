'use strict';

const language = document.querySelector('.language');
const languages = language.querySelectorAll('button');
const words = document.querySelectorAll('[data-en]');
const install = document.querySelector('.install');
const sample = document.querySelector('.sample');
const dialog = document.querySelector('dialog');
const closeButton = dialog.querySelector('.close');
const choices = dialog.querySelector('.choices');
const ending = dialog.querySelector('.ending');
const answer = dialog.querySelector('.answer');
const again = dialog.querySelector('.again');
const koTitle = document.title;

const responses = {
  ko: [
    '여우비가 찻잔을 살짝 밀어 놓는다. “좋아. 첫 번째는 간단해. 소원을 입 밖에 내기 전에, 그게 정말 네 것인지 생각할 것.”',
    '여우비의 시선이 찻잔에서 차표로 옮겨간다. “그게 나도 궁금해. 이 표가 손님을 먼저 알아본 건 오랜만이거든.”'
  ],
  en: [
    'Yeoubi nudges the cup toward you. “The first one is simple. Before you say your wish out loud, ask yourself if it’s really yours.”',
    'Yeoubi glances down at the ticket. “I was wondering the same thing. It’s been a long time since that ticket recognized a guest before I did.”'
  ]
};

words.forEach(element => { element.dataset.ko = element.textContent; });
function setLanguage(lang) {
  document.documentElement.lang = lang;
  document.title = lang === 'en' ? 'CrevaLab — Storymate' : koTitle;
  words.forEach(element => { element.textContent = element.dataset[lang]; });
  languages.forEach(button => button.setAttribute('aria-pressed', String(button.lang === lang)));
  closeButton.setAttribute('aria-label', lang === 'en' ? 'Close' : '닫기');
  const url = new URL(install.href);
  url.searchParams.set('hl', lang);
  install.href = url.href;
}
languages.forEach(button => button.addEventListener('click', () => setLanguage(button.lang)));
language.hidden = false;

function resetScene() {
  choices.hidden = false;
  ending.hidden = true;
  answer.textContent = '';
}
sample.addEventListener('click', () => {
  resetScene();
  dialog.showModal();
  dialog.scrollTop = 0;
});
closeButton.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
choices.querySelectorAll('button').forEach((button, index) => {
  button.addEventListener('click', () => {
    answer.textContent = responses[document.documentElement.lang][index];
    choices.hidden = true;
    ending.hidden = false;
    answer.focus();
  });
});
again.addEventListener('click', () => {
  resetScene();
  choices.querySelector('button').focus();
});
if (typeof dialog.showModal === 'function') sample.hidden = false;
