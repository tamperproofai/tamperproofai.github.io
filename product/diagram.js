// Only the linework changes. Keep the reference row, disk states and labels visible.
(() => {
  const figure = document.querySelector('#model-states');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!figure || !window.IntersectionObserver) return;

  const replay = figure.querySelector('.replay');
  const memory = figure.querySelector('.memory-view');
  const readable = memory.firstElementChild;
  const clone = id => {
    const copy = figure.querySelector(id).cloneNode(true);
    copy.removeAttribute('id');
    return copy;
  };
  const animation = document.createElementNS(memory.namespaceURI, 'animate');
  if (!animation.beginElementAt) return;
  animation.setAttribute('attributeName', 'd');
  animation.setAttribute('calcMode', 'spline');
  animation.setAttribute('keySplines', '0.42 0 0.32 1');
  animation.setAttribute('begin', 'indefinite');
  animation.setAttribute('dur', '1.24s');
  animation.setAttribute('fill', 'freeze');

  const lock = clone('#padlock');
  lock.classList.add('opening-lock');

  const waves = figure.querySelectorAll('#weight-lines path');

  function finish() {
    replay.removeAttribute('aria-disabled');
    figure.classList.remove('is-playing');
    memory.replaceChildren(readable);
  }

  function play() {
    if (motion.matches || figure.classList.contains('is-playing')) return;
    observer.disconnect();
    replay.setAttribute('aria-disabled', 'true');
    // Start each replay with fresh SVG timing so it never inherits a frozen frame.
    const braid = clone('#weave');
    const curves = Array.from(braid.children, (line, index) => {
      const curve = animation.cloneNode();
      curve.setAttribute('from', line.getAttribute('d'));
      curve.setAttribute('to', waves[index].getAttribute('d'));
      line.append(curve);
      return curve;
    });
    curves[0].addEventListener('endEvent', () => {
      if (braid.parentNode === memory) finish();
    }, { once: true });
    memory.replaceChildren(braid, lock);
    figure.classList.add('is-playing');
    curves.forEach(curve => curve.beginElementAt(1.56));
  }

  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.intersectionRatio >= 0.65)) play();
  }, { threshold: 0.65 });

  function configure() {
    observer.disconnect();
    finish();
    replay.hidden = motion.matches;
    if (!motion.matches) observer.observe(figure.querySelector('.sealed'));
  }

  replay.addEventListener('click', play);
  motion.addEventListener('change', configure);
  configure();
})();
