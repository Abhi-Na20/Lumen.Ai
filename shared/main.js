const spotlightInner = document.getElementById('spotlight-inner');
if (spotlightInner) {
  document.addEventListener('mousemove', e => {
    spotlightInner.style.left = e.clientX + 'px';
    spotlightInner.style.top  = e.clientY + 'px';
  });
}

const hero = document.getElementById('hero');
if (hero && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      hero.style.transform = `translateY(-${Math.min(y * 0.2, 120)}px) scale(${Math.max(1 - y * 0.0001, 0.94)})`;
      hero.style.opacity   = Math.max(1 - y / 480, 0.25);
      ticking = false;
    });
  }, { passive: true });
}

const observer = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

document.querySelectorAll('textarea').forEach(ta => {
  ta.addEventListener('input', () => {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 192) + 'px';
  });
});
