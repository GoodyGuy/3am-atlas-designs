// Small helpers the designs share.
window.KIT = {
  phone: () => innerWidth < 1000, calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  flat: () => innerWidth < 1000 && innerHeight < 520 && innerWidth > innerHeight,
  // Links such as #/lisbon fly there from anywhere on the page.
  links(home) { document.addEventListener('click', e => { const a = e.target.closest('.below a[href^="#/"], .fly-to'); if (!a) return; e.preventDefault(); scrollTo({ top: 0 }); const [id, place] = a.getAttribute('href').slice(2).split('/'); if (place) { history.replaceState(null, '', '#/' + id + '/' + place); location.reload(); } else home.flyToCity(id); }); },
};
