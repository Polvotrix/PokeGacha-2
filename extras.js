// Reinicio, perfil de entrenador, expediciones y detalles visuales
async function reiniciarProgreso() {
    const texto = prompt('Se borrarán tus Pokémon, dinero, medallas y estadísticas. No se puede deshacer.\nEscribe REINICIAR para confirmar:');
    if (!texto || texto.trim().toUpperCase() !== 'REINICIAR') return;
    monedas = 500; inventario = []; pokedexDescubiertos = []; logrosReclamados = [];
    misionesReclamadas = []; generacionesReclamadas = []; insigniasObtenidas = []; gtsGlobalListado = [];
    equipoTorneo = []; seleccionadosFusion = []; pisoTorreActual = 1; rivalTorneoIndex = 0;
    Object.keys(bolsaObjetos).forEach(k => bolsaObjetos[k] = 0);
    stats = { tiradasTotales: 0, shiniesTotales: 0, gastadosTotales: 0, ganadosTotales: 0, victoriasTotales: 0, fusionesTotales: 0, tiradasHoy: 0, casinoHoy: 0, victoriasHoy: 0, torreHoy: 0, fusionesHoy: 0 };
    actualizarUI();
    if (typeof subirPartida === 'function') await subirPartida();
    location.reload();
}

function abrirResumen() {
    pintarResumen();
    document.getElementById('modal-resumen').classList.remove('hidden');
}

function pintarResumen() {
    const xp = (stats.tiradasTotales || 0) * 5 + (stats.victoriasTotales || 0) * 20 + (stats.fusionesTotales || 0) * 30;
    const nivel = Math.floor(Math.sqrt(xp / 50)) + 1;
    const base = 50 * (nivel - 1) ** 2, siguiente = 50 * nivel ** 2;
    document.getElementById('resumen-nivel').innerHTML = `<strong>Nivel ${nivel}</strong><div class="hp-bar-bg"><div class="barra-xp" style="width:${(xp - base) / (siguiente - base) * 100}%"></div></div><small>${xp} / ${siguiente} XP</small>`;

    const datos = [
        ['Aperturas', stats.tiradasTotales], ['Victorias', stats.victoriasTotales],
        ['Shinies', stats.shiniesTotales], ['Fusiones', stats.fusionesTotales],
        ['Pokédex', `${pokedexDescubiertos.length}/${POKEDEX_TOTAL.length}`], ['Medallas', `${insigniasObtenidas.length}/8`]
    ];
    document.getElementById('resumen-datos').innerHTML = datos.map(([n, v]) => `<div><strong>${v || 0}</strong><small>${n}</small></div>`).join('');
    pintarExpedicion();
}

function pintarExpedicion() {
    const caja = document.getElementById('resumen-expedicion');
    const viaje = stats.expedicion;
    const poke = viaje && inventario.find(p => p.instanciaId === viaje.id);
    caja.innerHTML = '';
    if (poke) {
        const falta = Math.max(0, viaje.fin - Date.now());
        const boton = document.createElement('button');
        boton.className = 'btn-primary';
        boton.disabled = falta > 0;
        boton.textContent = falta > 0 ? `${poke.nombre} vuelve en ${Math.ceil(falta / 60000)} min` : `Recibir a ${poke.nombre}`;
        boton.onclick = cobrarExpedicion;
        caja.appendChild(boton);
        return;
    }
    if (!inventario.length) { caja.textContent = 'Primero consigue un Pokémon en la máquina.'; return; }
    const lista = document.createElement('select');
    [...inventario].sort((a, b) => b.nivel - a.nivel).forEach(p => lista.add(new Option(`${p.nombre} (Nv. ${p.nivel})`, p.instanciaId)));
    const boton = document.createElement('button');
    boton.className = 'btn-primary';
    boton.textContent = 'Enviar';
    boton.onclick = () => {
        stats.expedicion = { id: Number(lista.value), fin: Date.now() + 600000 };
        guardarPartida(); pintarExpedicion();
    };
    caja.append(lista, boton);
}

function cobrarExpedicion() {
    const viaje = stats.expedicion;
    const poke = viaje && inventario.find(p => p.instanciaId === viaje.id);
    if (!poke || Date.now() < viaje.fin) return;
    const premio = 150 + poke.nivel * 10;
    delete stats.expedicion;
    monedas += premio; stats.ganadosTotales += premio;
    reproducirSonido('victoria'); actualizarUI(); pintarResumen();
    alert(`🎒 ${poke.nombre} ha vuelto con ${premio} 💰`);
}

// Las barras de vida cambian de color según la vida restante
const observador = new MutationObserver(cambios => cambios.forEach(({ target }) => {
    const vida = parseFloat(target.style.width);
    target.style.background = vida > 50 ? '#22c55e' : vida > 20 ? '#f59e0b' : '#ef4444';
}));
document.querySelectorAll('.battle-arena .hp-bar-fill').forEach(b => observador.observe(b, { attributes: true, attributeFilter: ['style'] }));
