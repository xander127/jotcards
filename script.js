    let mazo = [];
    let cartasPendientes = [];
    let participantes = [];
    let indiceTurno = -1;
    let solicitudMazo = 0;

    const modoEl = document.getElementById("modo");
    const botonIniciarEl = document.getElementById("btnIniciar");
    const avisoParticipantesEl = document.getElementById("avisoParticipantes");
    const turnoActualEl = document.getElementById("turnoActual");
    const menuPrincipalEl = document.getElementById("menuPrincipal");
    const pantallaJuegoEl = document.getElementById("pantallaJuego");
    const estadoMazoEl = document.getElementById("estadoMazo");

    async function cargarMazo() {
      const solicitudActual = ++solicitudMazo;
      const archivo = modoEl.value === "fuerte" ? "cartas-api-2.txt" : "cartas-api.txt";

      botonIniciarEl.disabled = true;
      estadoMazoEl.textContent = `Cargando mazo ${modoEl.value}...`;

      try {
        const respuesta = await fetch(`./data/${archivo}`);
        if (!respuesta.ok) {
          throw new Error(`No se pudo cargar ${archivo} (HTTP ${respuesta.status})`);
        }

        const data = await respuesta.json();
        if (!Array.isArray(data.cartas) || !data.cartas.length) {
          throw new Error(`${archivo} no contiene cartas válidas`);
        }

        if (solicitudActual !== solicitudMazo) return;

        mazo = data.cartas.map(([id, tipo, color, nivel, texto]) => ({
          id,
          tipo,
          color,
          nivel,
          texto
        }));
        cartasPendientes = [...mazo];
        botonIniciarEl.disabled = participantes.length === 0;
        estadoMazoEl.textContent = `${mazo.length} cartas listas`;
      } catch (error) {
        if (solicitudActual !== solicitudMazo) return;
        estadoMazoEl.textContent = "No se pudo cargar el mazo. Comprueba los archivos e inténtalo de nuevo.";
        botonIniciarEl.disabled = true;
        console.error(error);
      }
    }

    function actualizarParticipantes() {
      const listaEl = document.getElementById("listaParticipantes");
      listaEl.replaceChildren();

      participantes.forEach((participante, indice) => {
        const elemento = document.createElement("li");
        const nombre = document.createElement("span");
        nombre.textContent = participante;

        const quitar = document.createElement("button");
        quitar.type = "button";
        quitar.className = "quitar-participante";
        quitar.textContent = "×";
        quitar.setAttribute("aria-label", `Quitar a ${participante}`);
        quitar.addEventListener("click", () => {
          if (indice < indiceTurno) {
            indiceTurno -= 1;
          } else if (indice === indiceTurno) {
            indiceTurno -= 1;
          }
          participantes.splice(indice, 1);
          if (!participantes.length) indiceTurno = -1;
          actualizarParticipantes();
        });

        elemento.append(nombre, quitar);
        listaEl.append(elemento);
      });

      avisoParticipantesEl.textContent = participantes.length
        ? `${participantes.length} participante${participantes.length === 1 ? "" : "s"}`
        : "Añade al menos un participante para empezar.";
      botonIniciarEl.disabled = !mazo.length || participantes.length === 0;
    }

    function mostrarCartaAleatoria() {
      if (!mazo.length || !participantes.length) return;

      if (!cartasPendientes.length) {
        cartasPendientes = [...mazo];
      }

      indiceTurno = (indiceTurno + 1) % participantes.length;
      const indice = Math.floor(Math.random() * cartasPendientes.length);
      const carta = cartasPendientes.splice(indice, 1)[0];

      const tarjetaEl = document.getElementById("carta");
      const tipoEl = document.getElementById("tipo");
      const textoEl = document.getElementById("texto");
      const metaEl = document.getElementById("meta");

      tarjetaEl.style.setProperty("--accent", carta.color);
      tipoEl.style.backgroundColor = carta.color;
      tipoEl.textContent = carta.tipo;
      textoEl.textContent = carta.texto;
      metaEl.textContent = `${carta.id} · Nivel: ${carta.nivel}`;
      turnoActualEl.textContent = `Turno de ${participantes[indiceTurno]}`;
      tarjetaEl.setAttribute("aria-label", `${carta.tipo}: ${carta.texto}. Toca la carta para continuar.`);

      tarjetaEl.classList.remove("es-cambiando");
      void tarjetaEl.offsetWidth;
      tarjetaEl.classList.add("es-cambiando");
    }

    function iniciarPartida() {
      if (!mazo.length || !participantes.length) return;
      menuPrincipalEl.hidden = true;
      pantallaJuegoEl.hidden = false;
      mostrarCartaAleatoria();
      document.getElementById("carta").focus();
    }

    function volverAlMenu() {
      pantallaJuegoEl.hidden = true;
      menuPrincipalEl.hidden = false;
      botonIniciarEl.focus();
    }

    document.getElementById("formParticipante").addEventListener("submit", (evento) => {
      evento.preventDefault();
      const entradaEl = document.getElementById("nombreParticipante");
      const nombre = entradaEl.value.trim();

      if (!nombre) {
        entradaEl.focus();
        return;
      }
      if (participantes.some((participante) => participante.toLocaleLowerCase() === nombre.toLocaleLowerCase())) {
        avisoParticipantesEl.textContent = "Ese nombre ya está en la partida.";
        entradaEl.focus();
        return;
      }

      participantes.push(nombre);
      entradaEl.value = "";
      actualizarParticipantes();
      entradaEl.focus();
    });

    modoEl.addEventListener("change", cargarMazo);
    botonIniciarEl.addEventListener("click", iniciarPartida);
    document.getElementById("carta").addEventListener("click", mostrarCartaAleatoria);
    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && !pantallaJuegoEl.hidden) {
        volverAlMenu();
      }
    });
    actualizarParticipantes();
    cargarMazo();