const storyLang = new URLSearchParams(location.search).get('lang');
if (storyLang === 'zh' || (!storyLang && navigator.language.toLowerCase().startsWith('zh'))) {
  document.documentElement.lang = 'zh-Hans';
}
