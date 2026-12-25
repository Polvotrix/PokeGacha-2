// Equipo de 6 y experiencia
function darXP(poke, cantidad) {
    if (!poke || poke.nivel >= 100) return;
    poke.xp = (poke.xp || 0) + Math.round(cantidad);
    let subidas = 0;
    while (poke.nivel < 100 && poke.xp >= poke.nivel * 20) {
        poke.xp -= poke.nivel * 20;
        poke.nivel++;
        subidas++;
    }
    if (subidas) alert(`⬆️ ${poke.nombre} sube al nivel ${poke.nivel}`);
    guardarPartida();
}

const equipo = () => (stats.equipo || []).map(id => inventario.find(p => p.instanciaId === id)).filter(Boolean);

function alternarEquipo(poke) {
    const ids = equipo().map(p => p.instanciaId);
    if (ids.includes(poke.instanciaId)) stats.equipo = ids.filter(id => id !== poke.instanciaId);
    else if (ids.length >= 6) return alert('Tu equipo ya tiene 6 Pokémon.');
    else stats.equipo = [...ids, poke.instanciaId];
    actualizarUI();
}
function botonEquipo(poke) {
    const b = document.createElement('button');
    b.className = 'btn-primary';
    b.textContent = equipo().includes(poke) ? 'Quitar del equipo' : '➕ Añadir al equipo';
    b.onclick = () => alternarEquipo(poke);
    return b;
}

const panelEquipo = document.createElement('div');
panelEquipo.id = 'panel-equipo';
document.getElementById('grid-inventario').before(panelEquipo);

function pintarEquipo() {
    const miembros = equipo();
    panelEquipo.replaceChildren(...Array.from({ length: 6 }, (_, i) => {
        const poke = miembros[i];
        const hueco = document.createElement('button');
        hueco.className = 'hueco-equipo';
        if (!poke) { hueco.textContent = '+'; hueco.onclick = () => alert('Toca un Pokémon de tu colección y pulsa «Añadir al equipo».'); return hueco; }
        const img = document.createElement('img');
        img.src = poke.sprite;
        img.alt = poke.nombre;
        const texto = document.createElement('small');
        texto.textContent = `${i === 0 ? '⭐ ' : ''}Nv. ${poke.nivel}`;
        hueco.append(img, texto);
        hueco.title = `${poke.nombre}: toca para ponerlo primero`;
        hueco.onclick = () => {
            stats.equipo = [poke.instanciaId, ...miembros.filter(p => p !== poke).map(p => p.instanciaId)];
            actualizarUI();
        };
        return hueco;
    }));
}

// El primero del equipo entra solo en la Arena y en la Torre
let vistaActiva = '', eligiendo = false;
async function ponerLider() {
    const lider = equipo()[0];
    if (!lider || eligiendo) return;
    eligiendo = true;
    try {
        if (vistaActiva === 'batalla' && !pokemonLuchador) await seleccionarLuchador(lider.instanciaId);
        if (vistaActiva === 'torre' && !pokemonLuchadorTorre) await seleccionarLuchadorTorre(lider.instanciaId);
    } catch (e) { console.error(e); }
    eligiendo = false;
}
document.addEventListener('pestana', e => { vistaActiva = e.detail; ponerLider(); });
document.addEventListener('ui', () => { pintarEquipo(); setTimeout(ponerLider); });
pintarEquipo();
