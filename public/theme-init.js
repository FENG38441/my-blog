// 默认浅色；仅当用户手动切换过暗色时才启用。
// 由 app/layout.tsx 以外链方式加载（CSP nonce 策略下不能用内联脚本）。
(function () {
  if (localStorage.getItem('theme') === 'dark') {
    document.documentElement.classList.add('dark');
  }
})();
