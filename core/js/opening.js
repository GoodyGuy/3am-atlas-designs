// Someone followed a link straight to a city: say so at once, before the map's own code has arrived (home.js takes over).
if (location.hash.length > 2) { const o = document.querySelector('.opening'); o.textContent = 'Opening the map…'; o.classList.add('on'); }
