// Menús de la cabecera: se cierran con Escape, al pulsar fuera y al salir con el tabulador.
(() => { const M = [...document.querySelectorAll("details.men")], cierra = m => { m.open = false; };
  document.addEventListener("click", e => M.forEach(m => { if (m.open && (!m.contains(e.target) || e.target.closest(".pan a"))) cierra(m); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") M.forEach(m => { if (m.open) { cierra(m); m.querySelector("summary").focus(); } }); });
  M.forEach(m => m.addEventListener("focusout", e => { if (e.relatedTarget && !m.contains(e.relatedTarget)) cierra(m); }));
})();
