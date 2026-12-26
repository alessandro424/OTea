// Menús de la cabecera: se cierran con Escape, al pulsar fuera y al salir con el tabulador.
(() => { const M = [...document.querySelectorAll("details.men")], cierra = m => { m.open = false; };
  document.addEventListener("click", e => M.forEach(m => { if (m.open && (!m.contains(e.target) || e.target.closest(".pan a"))) cierra(m); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") M.forEach(m => { if (m.open) { cierra(m); m.querySelector("summary").focus(); } }); });
  M.forEach(m => m.addEventListener("focusout", e => { if (e.relatedTarget && !m.contains(e.relatedTarget)) cierra(m); }));
})();
// Barra fija del móvil: aparece cuando no hay ningún botón de la beta a la vista y se quita al llegar al pie.
(() => { const b = document.getElementById("fij"); if (!b || !window.IntersectionObserver) return;
  const V = new Set(), O = [...document.querySelectorAll('main a.b.p[href="/acceso/#registro"],#ini .b.p,header a.b.p,footer')]; let ya = false;
  const o = new IntersectionObserver(L => { for (const e of L) V[e.isIntersecting ? "add" : "delete"](e.target); b.hidden = !ya || V.size > 0; }); O.forEach(x => o.observe(x));
  addEventListener("scroll", () => { if (!ya && scrollY > 300) { ya = true; b.hidden = V.size > 0; } }, { passive: true });
})();
// Pie en el móvil: cada grupo de enlaces se abre y se cierra. Sin este programa salen todos abiertos.
if (matchMedia("(max-width:560px)").matches) document.querySelectorAll(".pco>div").forEach((g, i) => { const h = g.querySelector("h3"), u = g.querySelector("ul"), b = document.createElement("button");
  u.id = "pie" + i; u.hidden = true; b.type = "button"; b.textContent = h.textContent; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", u.id); h.replaceChildren(b);
  b.onclick = () => { u.hidden = !u.hidden; b.setAttribute("aria-expanded", String(!u.hidden)); }; });
