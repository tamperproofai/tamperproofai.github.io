(() => {
  const header = document.querySelector('.site-header');
  const toggle = header.querySelector('.menu-toggle');
  const mobile = matchMedia('(max-width: 1120px)');
  const setOpen = open => toggle.setAttribute('aria-expanded', String(open));
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  mobile.addEventListener('change', () => setOpen(false));
  header.classList.add('menu-ready');
  document.querySelector('.announce-close')?.addEventListener('click', event => {
    event.currentTarget.closest('.announce-bar').remove();
    header.querySelector('.brand').focus({ preventScroll: true });
  });
})();
