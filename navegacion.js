// Navegación por vistas: cada sección se muestra sola, como una pantalla.
// Sin JavaScript la web sigue siendo una página larga con todo el contenido.
(() => {
  const vistas = [...document.querySelectorAll(".vista")];
  const enlacesMenu = document.querySelectorAll(".menu a");
  const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const tituloBase = document.title;
  let activa = null;

  const buscarVista = (hash) =>
    hash === "" || hash === "#"
      ? vistas[0]
      : vistas.find((vista) => `#${vista.id}` === hash);

  function subir() {
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function mostrar(vista) {
    activa = vista;
    vistas.forEach((v) => v.classList.toggle("activa", v === vista));

    let seccion = "";
    enlacesMenu.forEach((enlace) => {
      if (enlace.hash === `#${vista.id}`) {
        enlace.setAttribute("aria-current", "page");
        seccion = enlace.textContent;
      } else {
        enlace.removeAttribute("aria-current");
      }
    });
    document.title = seccion ? `${seccion} · ${tituloBase}` : tituloBase;
    subir();
  }

  function cambiarA(vista) {
    if (vista === activa) {
      subir();
      return;
    }

    const actualizar = () => {
      mostrar(vista);
      // Lleva el foco al título para teclado y lectores de pantalla.
      const titulo = vista.querySelector("h1, h2");
      titulo.tabIndex = -1;
      titulo.focus({ preventScroll: true });
    };

    if (!document.startViewTransition || menosMovimiento.matches) {
      actualizar();
      return;
    }
    // Si se pulsa otra sección a mitad de la animación, esta se cancela.
    document.startViewTransition(actualizar).ready.catch(() => {});
  }

  document.addEventListener("click", (evento) => {
    const enlace = evento.target.closest('a[href^="#"]');
    const teclaExtra =
      evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey;
    if (!enlace || teclaExtra) return;

    const vista = buscarVista(enlace.hash);
    if (!vista) return; // p. ej. «Saltar al contenido»

    evento.preventDefault();
    if (vista !== activa) history.pushState(null, "", enlace.hash);
    cambiarA(vista);
  });

  // Botones atrás y adelante, y cambios a mano en la dirección.
  window.addEventListener("popstate", () => {
    const vista = buscarVista(location.hash);
    if (vista && vista !== activa) cambiarA(vista);
  });

  history.scrollRestoration = "manual";
  document.documentElement.classList.add("con-vistas");
  mostrar(buscarVista(location.hash) ?? vistas[0]);
  // El navegador puede saltar al ancla al terminar de cargar.
  window.addEventListener("load", subir);
})();
