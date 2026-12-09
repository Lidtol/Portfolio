// Detecta los repositorios públicos de GitHub y completa el tablón de notas.
// Las notas escritas en index.html mandan: aquí solo se añaden las que faltan
// y se quitan las de repositorios que ya no son públicos.
// Si GitHub no responde, se quedan las notas de index.html.
(() => {
  const USUARIO = "Lidtol";
  // Nombres de repositorios que no quieres mostrar.
  const EXCLUIDOS = [USUARIO];

  const tablon = document.querySelector(".notas");

  function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto) elemento.textContent = texto;
    return elemento;
  }

  // "mi-proyecto_nuevo" pasa a "Mi proyecto nuevo".
  function titular(nombre) {
    const texto = nombre.replace(/[-_]+/g, " ").trim() || nombre;
    return texto[0].toUpperCase() + texto.slice(1);
  }

  function crearNota(repo) {
    const titulo = titular(repo.name);
    const nota = crear("li", "nota nota-nueva");

    const enlace = crear("a", "", titulo);
    enlace.href = repo.html_url;
    const encabezado = crear("h3");
    encabezado.append(enlace);
    nota.append(encabezado);

    if (repo.description) nota.append(crear("p", "", repo.description));
    if (repo.language) {
      nota.append(crear("p", "nota-tecnologias", repo.language));
    }

    const pie = crear("p", "nota-pie");
    const verMas = crear("span", "", "Ver en GitHub ↗");
    verMas.setAttribute("aria-hidden", "true");
    pie.append(verMas);

    const paginas = `https://${USUARIO.toLowerCase()}.github.io/${repo.name}/`;
    const demo = repo.homepage || (repo.has_pages ? paginas : "");
    if (/^https?:\/\//.test(demo)) {
      const probar = crear("a", "nota-demo", "Probar ↗");
      probar.href = demo;
      probar.setAttribute("aria-label", `Probar ${titulo}`);
      pie.append(probar);
    }
    nota.append(pie);
    return nota;
  }

  async function pedirRepos() {
    const repos = [];
    for (let pagina = 1; ; pagina++) {
      const respuesta = await fetch(
        `https://api.github.com/users/${USUARIO}/repos?sort=pushed&per_page=100&page=${pagina}`,
        // No reutilizar la copia del navegador: puede llevar repos ya privados.
        { cache: "no-cache" },
      );
      if (!respuesta.ok) throw new Error(`GitHub: ${respuesta.status}`);
      const lote = await respuesta.json();
      repos.push(...lote);
      if (lote.length < 100) return repos;
    }
  }

  async function actualizar() {
    let repos;
    try {
      repos = await pedirRepos();
    } catch {
      return; // sin conexión o límite de GitHub: se quedan las notas fijas
    }
    if (repos.length === 0) return;

    const clave = (url) => url.toLowerCase();
    const publicos = new Set(repos.map((repo) => clave(repo.html_url)));
    const yaPuestos = new Set();
    for (const enlace of tablon.querySelectorAll("h3 a")) {
      const url = clave(enlace.href);
      if (publicos.has(url)) yaPuestos.add(url);
      else enlace.closest(".nota").remove();
    }

    const excluidos = EXCLUIDOS.map((nombre) => nombre.toLowerCase());
    const nuevos = repos.filter(
      (repo) =>
        !repo.fork &&
        !repo.archived &&
        !excluidos.includes(repo.name.toLowerCase()) &&
        !yaPuestos.has(clave(repo.html_url)),
    );
    tablon.append(...nuevos.map(crearNota));
  }

  // Solo se consulta GitHub cuando alguien llega a ver el tablón.
  const vigia = new IntersectionObserver((entradas) => {
    if (!entradas.some((entrada) => entrada.isIntersecting)) return;
    vigia.disconnect();
    actualizar();
  });
  vigia.observe(tablon);
})();
