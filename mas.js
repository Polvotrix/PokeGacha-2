// Movimientos, ficha, racha diaria y eventos semanales

// --- EVENTOS SEMANALES ---
function eventoActual() {
    const eventos = [
        { nombre: '✨ Semana Shiny: el triple de probabilidad', shiny: 3, suerte: 1, arena: 1 },
        { nombre: '🌟 Semana de la Suerte: más épicos y legendarios', shiny: 1, suerte: 0.7, arena: 1 },
        { nombre: '⚔️ Semana de la Arena: premios dobles en 1v1', shiny: 1, suerte: 1, arena: 2 }
    ];
    return eventos[Math.floor((Date.now() / 864e5 + 3) / 7) % eventos.length];
}
const quedan = 7 - Math.floor(Date.now() / 864e5 + 3) % 7;
document.getElementById('banner-evento').textContent = `${eventoActual().nombre} · ${quedan === 1 ? 'último día' : `quedan ${quedan} días`}`;

// --- COMBATE CON 4 MOVIMIENTOS ---
[['btn-atacar', 'btn-iniciar-batalla'], ['btn-atacar-torre', 'btn-enfrentar-piso']].forEach(([idAtaque, idInicio]) => {
    const original = document.getElementById(idAtaque);
    const atacar = original.onclick;
    let turno = 0, carga = 1;
    const panel = document.createElement('div');
    panel.className = 'movimientos';
    const aviso = document.createElement('p');
    aviso.setAttribute('role', 'status');
    const movimientos = [
        ['💨 Rápido', 'Siempre acierta', 0.8, 1],
        ['🌀 De tipo', '85% de acierto', 1.3, 0.85],
        ['💥 Fuerte', '55% de acierto', 2.1, 0.55],
        ['🛡️ Defender', 'Bloquea y carga x2', 0, 1]
    ];
    movimientos.forEach(([nombre, ayuda, potencia, punteria]) => {
        const boton = document.createElement('button');
        boton.className = 'btn-movimiento';
        boton.innerHTML = `${nombre}<small>${ayuda}</small>`;
        boton.onclick = () => {
            if (original.disabled) return;
            turno++;
            const acierta = Math.random() < punteria;
            golpe = acierta ? potencia * carga : 0;
            guardia = (potencia ? 1 : 0.3) * (turno % 3 === 0 ? 2 : 1);
            carga = potencia ? 1 : 2;
            atacar.call(original);
            aviso.textContent = (turno % 3 === 2 ? '⚠️ El rival prepara un golpe fuerte: defiéndete. ' : '') + (acierta ? '' : '¡Has fallado!');
        };
        panel.appendChild(boton);
    });
    original.style.display = 'none';
    original.after(panel, aviso);
    const sincronizar = () => panel.querySelectorAll('button').forEach(b => b.disabled = original.disabled);
    new MutationObserver(sincronizar).observe(original, { attributes: true, attributeFilter: ['disabled'] });
    sincronizar();
    document.getElementById(idInicio).addEventListener('click', () => { turno = 0; carga = 1; aviso.textContent = ''; });
});

// --- FICHA DE CADA POKÉMON ---
const modalFicha = document.getElementById('modal-ficha');
modalFicha.onclick = e => { if (e.target === modalFicha || e.target.closest('button')) modalFicha.classList.add('hidden'); };

document.getElementById('grid-inventario').addEventListener('click', async e => {
    const card = e.target.closest('.card-pokemon');
    if (!card || e.target.closest('button')) return;
    const id = Number(card.querySelector('.btn-fav').getAttribute('onclick').match(/\(([\d.]+)\)/)[1]);
    const poke = inventario.find(p => p.instanciaId === id);
    if (!poke) return;
    const evo = MAPA_EVOLUCIONES[poke.id];
    const ficha = document.getElementById('ficha');
    ficha.innerHTML = `<h2>${poke.nombre}</h2><img class="ficha-img" src="${poke.sprite}" alt=""><p>${poke.rareza} · Nv. ${poke.nivel}</p>
        <div class="ficha-datos">Cargando…</div>
        <p>${PIEDRAS_POR_ID[poke.id] ? 'Evoluciona con piedra' : evo ? `Evoluciona al nivel ${evo.nivel}` : 'No tiene más evoluciones disponibles'}</p>`;
    card.querySelectorAll('.btn-card').forEach(b => ficha.appendChild(b.cloneNode(true)));
    ficha.appendChild(botonEquipo(poke));
    ficha.insertAdjacentHTML('beforeend', `<small>Experiencia: ${poke.xp || 0} / ${poke.nivel * 20}</small><button class="btn-secondary">Cerrar</button>`);
    modalFicha.classList.remove('hidden');
    const datos = ficha.querySelector('.ficha-datos');
    try {
        const info = await (await fetch(`https://pokeapi.co/api/v2/pokemon/${poke.id}`)).json();
        const nombres = ['PS', 'Ataque', 'Defensa', 'At. esp.', 'Def. esp.', 'Velocidad'];
        datos.innerHTML = info.types.map(t => `<span class="badge-tipo tipo-${t.type.name}">${t.type.name}</span>`).join(' ')
            + info.stats.map((s, i) => `<label>${nombres[i]} ${s.base_stat}<meter min="0" max="180" value="${s.base_stat}"></meter></label>`).join('');
    } catch (err) { datos.textContent = 'No se pudieron cargar las estadísticas.'; }
});

// --- RACHA DIARIA ---
async function reclamarDiario() {
    const clave = `ultimoReclamoPokeGacha_${idUsuarioActual}`;
    const desde = Date.now() - Number(localStorage.getItem(clave) || 0);
    if (desde < 86400000) return;
    stats.racha = desde < 172800000 ? (stats.racha || 0) + 1 : 1;
    const dia = (stats.racha - 1) % 7 + 1;
    const premio = [500, 650, 800, 1000, 1200, 1500, 2500][dia - 1];
    monedas += premio; stats.ganadosTotales += premio;
    localStorage.setItem(clave, Date.now());
    reproducirSonido('legendario'); actualizarUI();
    alert(`🔥 Racha de ${stats.racha} días: +${premio} 💰`);
    if (dia !== 7) return;
    try {
        const lista = Math.random() < 0.2 ? POOL_LEGENDARIOS : POOL_EPICOS;
        const id = lista[Math.floor(Math.random() * lista.length)];
        const d = await (await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`)).json();
        const rareza = lista === POOL_LEGENDARIOS ? 'Legendario' : 'Epico';
        inventario.push({ id: d.id, nombre: d.name, rareza, sprite: d.sprites.front_default, valorBase: rareza === 'Epico' ? 180 : 500, esShiny: false, instanciaId: Date.now() + Math.random(), nivel: 35, tipo: d.types[0].type.name, tieneEscudo: false });
        if (!pokedexDescubiertos.includes(d.id)) pokedexDescubiertos.push(d.id);
        actualizarUI();
        alert(`🎁 Premio del día 7: ¡${d.name}!`);
    } catch (err) {
        monedas += 1000; actualizarUI();
        alert('No se pudo abrir el premio especial: recibes 1.000 💰 a cambio.');
    }
}
