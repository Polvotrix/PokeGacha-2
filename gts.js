// GTS global de regalos (Firestore)
let ofertas = [], escuchandoGTS = false, gtsOcupado = false;

function escucharGTS() {
    if (escuchandoGTS || !uid) return;
    escuchandoGTS = true;
    // Devuelve los Pokémon que quedaron en la GTS antigua
    const mios = gtsGlobalListado.filter(p => p.duenio === usuarioActual);
    gtsGlobalListado = [];
    if (mios.length) { inventario.push(...mios); actualizarUI(); renderizarColeccionGTS(); }
    db.collection('gts').orderBy('creado', 'desc').limit(100).onSnapshot(foto => {
        ofertas = foto.docs.map(d => ({ ref: d.ref, ...d.data() }));
        renderizarTablonGTS();
    }, e => {
        console.error(e);
        escuchandoGTS = false;
        alert('No se pudo abrir la GTS. Revisa las reglas de Firestore.');
    });
}

renderizarTablonGTS = function () {
    escucharGTS();
    const grid = document.getElementById('grid-gts-tablon');
    grid.innerHTML = '';
    if (!uid) { grid.textContent = 'Inicia sesión para usar la GTS.'; return; }
    ofertas.forEach(oferta => {
        const poke = sanearPokemon(oferta.poke);
        if (!poke) return;
        const card = document.createElement('div');
        card.className = `card-pokemon ${poke.rareza} ${poke.esShiny ? 'is-shiny' : ''}`;
        card.innerHTML = `<img src="${poke.sprite}" alt="${poke.nombre}"><strong>${poke.nombre}</strong><small>Nv. ${poke.nivel} · de ${limpiarTexto(oferta.duenio)}</small>`;
        const boton = document.createElement('button');
        boton.className = 'btn-card btn-subir';
        boton.textContent = oferta.uid === uid ? 'Retirar' : 'Adquirir 📥';
        boton.onclick = () => recogerDeGTS(oferta.ref);
        card.appendChild(boton);
        grid.appendChild(card);
    });
    if (!grid.children.length) grid.textContent = 'No hay Pokémon en el GTS.';
};

publicarEnGTS = async function (instanciaId) {
    if (!uid) return alert('Inicia sesión para usar la GTS.');
    const poke = inventario.find(p => p.instanciaId === instanciaId);
    if (!poke || gtsOcupado) return;
    if (poke.favorito) return alert('★ Quita el favorito primero.');
    if (!confirm(`¿Regalar a ${poke.nombre} en la GTS?`)) return;
    gtsOcupado = true;
    inventario = inventario.filter(p => p !== poke);
    try {
        const ref = db.collection('gts').doc();
        await db.runTransaction(async t => t.set(ref, { uid, duenio: miNombre, poke: { ...poke }, creado: Date.now() }));
        actualizarUI(); await subirPartida();
        alert(`🌐 ${poke.nombre} publicado.`);
    } catch (e) {
        console.error(e);
        inventario.push(poke);
        alert('❌ No se pudo publicar. Conservas tu Pokémon.');
    } finally { gtsOcupado = false; renderizarColeccionGTS(); }
};

async function recogerDeGTS(ref) {
    if (gtsOcupado) return;
    gtsOcupado = true;
    try {
        const datos = await db.runTransaction(async t => {
            const doc = await t.get(ref);
            if (!doc.exists) throw new Error('ocupado');
            t.delete(ref);
            return doc.data();
        });
        const poke = sanearPokemon(datos.poke);
        if (!poke) return;
        delete poke.duenio;
        poke.instanciaId = Date.now() + Math.random();
        inventario.push(poke);
        if (!pokedexDescubiertos.includes(poke.id)) pokedexDescubiertos.push(poke.id);
        reproducirSonido('legendario'); actualizarUI(); await subirPartida();
        alert(`🎁 ¡${poke.nombre} ya está en tu colección!`);
    } catch (e) {
        alert(e.message === 'ocupado' ? 'Otra persona se lo ha llevado antes.' : '❌ No se pudo recoger. Inténtalo de nuevo.');
    } finally { gtsOcupado = false; renderizarColeccionGTS(); }
}
