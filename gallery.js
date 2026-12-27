'use strict';

const gallery = document.querySelector('.gallery');
const controls = document.querySelector('.gallery-tools');
const photos = [...gallery.querySelectorAll('figure')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

controls.hidden = false;
controls.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-step]');
  if (!button) return;
  const current = photos.reduce((nearest, photo, index) => {
    const origin = photos[0].offsetLeft + gallery.scrollLeft;
    return Math.abs(photo.offsetLeft - origin) <
      Math.abs(photos[nearest].offsetLeft - origin) ? index : nearest;
  }, 0);
  const next = (current + Number(button.dataset.step) + photos.length) % photos.length;
  gallery.scrollTo({
    left: photos[next].offsetLeft - photos[0].offsetLeft,
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
  });
});
