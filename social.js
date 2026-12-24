// Amigos: solicitudes, intercambios y envío de dinero
document.querySelector('nav.tabs').insertAdjacentHTML('beforeend', '<button class="btn-tab" id="tab-social" onclick="cambiarPestana(\'social\')">👥 Amigos</button>');
document.getElementById('vista-ranking').insertAdjacentHTML('afterend', `<main id="vista-social" class="vista-seccion vista-unica hidden"><section class="pokedex-container-full">
<h2>Amigos</h2>
<div class="fila-social"><input id="social-nombre" placeholder="Nombre de usuario" maxlength="16"><button class="btn-primary" id="social-enviar">Enviar solicitud</button></div>
<h3>Solicitudes</h3><div id="social-solicitudes"></div>
<h3>Intercambios</h3><div id="social-cambios"></div>
<h3>Tus amigos</h3><div id="social-lista"></div>
</section></main>`);

let solicitudes = [], listaAmigos = [], recibidos = [], enviados = [], socialActivo = false, socialOcupado = false;
const col = n => db.collection(n);
const idAmistad = otro => [miNombre, otro].sort().join('~');

function elemento(tipo, texto, clase) {
    const e = document.createElement(tipo);
    e.textContent = texto || '';
    if (clase) e.className = clase;
    return e;
}
function boton(texto, accion) {
    const b = elemento('button', texto, 'btn-action-top');
    b.onclick = async () => {
        if (socialOcupado) return;
        socialOcupado = true;
        try { await accion(); }
        catch (e) { console.error(e); alert('❌ No se pudo completar. Inténtalo de nuevo.'); }
        finally { socialOcupado = false; pintarSocial(); }
    };
    return b;
}
function selectorPokemon() {
    const s = document.createElement('select');
    inventario.filter(p => !p.favorito).forEach(p => s.add(new Option(`${p.nombre} (Nv. ${p.nivel})`, p.instanciaId)));
    return s;
}
function tarjeta(datos, etiqueta) {
    const caja = elemento('div', '', 'mini-carta');
    const poke = sanearPokemon(datos);
    if (!poke) { caja.textContent = 'Sin Pokémon'; return caja; }
    caja.classList.add(poke.rareza);
    const img = document.createElement('img');
    img.src = poke.sprite;
    img.alt = poke.nombre;
    caja.append(elemento('small', etiqueta), img, elemento('strong', poke.nombre),
        elemento('small', `${poke.rareza} · Nv. ${poke.nivel}`), elemento('small', `${poke.tipo}${poke.esShiny ? ' · ✨ Shiny' : ''}`));
    return caja;
}
// Carta que cambia según lo elegido en el selector
function vistaPrevia(selector, etiqueta) {
    const hueco = elemento('div');
    const pintar = () => hueco.replaceChildren(tarjeta(inventario.find(p => p.instanciaId === Number(selector.value)), etiqueta));
    selector.addEventListener('change', pintar);
    pintar();
    return hueco;
}
function recibirPokemon(datos) {
    const poke = sanearPokemon(datos);
    if (!poke) return;
    delete poke.duenio;
    poke.instanciaId = Date.now() + Math.random();
    inventario.push(poke);
    if (!pokedexDescubiertos.includes(poke.id)) pokedexDescubiertos.push(poke.id);
}
async function guardarYa() { actualizarUI(); await subirPartida(); }

document.getElementById('social-enviar').onclick = boton('', async () => {
    if (!uid) return alert('Inicia sesión primero.');
    const entrada = document.getElementById('social-nombre');
    const nombre = entrada.value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,16}$/.test(nombre) || nombre === miNombre || listaAmigos.includes(nombre)) return alert('Escribe otro nombre de usuario.');
    if (!(await col('perfiles').doc(nombre).get()).exists) return alert('Ese usuario no existe.');
    await col('solicitudes').doc(`${miNombre}~${nombre}`).set({ de: miNombre, para: nombre, creado: Date.now() });
    entrada.value = '';
    alert(`📨 Solicitud enviada a ${nombre}.`);
}).onclick;

async function ofrecer(amigo, instanciaId) {
    const poke = inventario.find(p => p.instanciaId === instanciaId);
    if (!poke) return alert('Elige un Pokémon (los favoritos no se pueden intercambiar).');
    if (!confirm(`¿Ofrecer a ${poke.nombre} a ${amigo}?`)) return;
    const ref = col('intercambios').doc();
    inventario = inventario.filter(p => p !== poke);
    try {
        await db.runTransaction(async t => t.set(ref, { de: miNombre, para: amigo, oferta: { ...poke }, respuesta: null, estado: 'pendiente', creado: Date.now() }));
    } catch (e) { inventario.push(poke); throw e; }
    await guardarYa();
    alert('🔄 Oferta enviada.');
}

async function responder(cambio, instanciaId) {
    const poke = instanciaId && inventario.find(p => p.instanciaId === instanciaId);
    if (instanciaId !== null && !poke) return alert('Elige un Pokémon para dar a cambio.');
    if (poke && !confirm(`¿Dar a ${poke.nombre} a cambio de ${cambio.oferta.nombre}?`)) return;
    await db.runTransaction(async t => {
        const doc = await t.get(cambio.ref);
        if (!doc.exists || doc.data().estado !== 'pendiente') throw new Error('cerrado');
        t.update(cambio.ref, { estado: poke ? 'aceptado' : 'rechazado', respuesta: poke ? { ...poke } : null });
    });
    if (!poke) return;
    inventario = inventario.filter(p => p !== poke);
    recibirPokemon(cambio.oferta);
    await guardarYa();
    alert('✅ ¡Intercambio completado!');
}

// Cierra un intercambio propio: cancela o recoge el resultado
const cerrando = new Set();
async function cerrarCambio(ref) {
    if (cerrando.has(ref.id)) return;
    cerrando.add(ref.id);
    try {
        const d = await db.runTransaction(async t => {
            const doc = await t.get(ref);
            if (!doc.exists) return null;
            t.delete(ref);
            return doc.data();
        });
        if (!d) return;
        recibirPokemon(d.estado === 'aceptado' ? d.respuesta : d.oferta);
        await guardarYa();
        alert(d.estado === 'aceptado' ? `✅ ${d.para} aceptó tu intercambio.` : '🔄 Intercambio cerrado: tu Pokémon ha vuelto.');
    } finally { cerrando.delete(ref.id); }
}

async function mandarDinero(amigo, cantidad) {
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10000) return alert('Escribe una cantidad entre 1 y 10.000.');
    if (cantidad > monedas) return alert('❌ No tienes tanto dinero.');
    if (!confirm(`¿Mandar ${cantidad} 💰 a ${amigo}?`)) return;
    const ref = col('envios').doc();
    monedas -= cantidad;
    try {
        await db.runTransaction(async t => t.set(ref, { de: miNombre, para: amigo, cantidad }));
    } catch (e) { monedas += cantidad; throw e; }
    await guardarYa();
    alert(`💸 Enviados ${cantidad} 💰 a ${amigo}.`);
}

const cobrando = new Set();
async function cobrarEnvio(ref) {
    if (cobrando.has(ref.id)) return;
    cobrando.add(ref.id);
    const d = await db.runTransaction(async t => {
        const doc = await t.get(ref);
        if (!doc.exists) return null;
        t.delete(ref);
        return doc.data();
    });
    if (!d) return;
    monedas += d.cantidad; stats.ganadosTotales += d.cantidad;
    await guardarYa();
    alert(`💰 ${d.de} te ha mandado ${d.cantidad}.`);
}

function rellenar(id, filas, vacio) {
    const caja = document.getElementById(id);
    caja.replaceChildren(...filas.map(partes => {
        const fila = elemento('div', '', 'fila-social');
        fila.append(...partes);
        return fila;
    }));
    if (!filas.length) caja.textContent = uid ? vacio : 'Inicia sesión.';
}

function pintarSocial() {
    rellenar('social-solicitudes', solicitudes.map(s => [
        elemento('strong', `📨 ${s.de}`),
        boton('Aceptar', async () => {
            await col('amistades').doc(idAmistad(s.de)).set({ miembros: [miNombre, s.de].sort() });
            await s.ref.delete();
        }),
        boton('Rechazar', () => s.ref.delete())
    ]), 'No tienes solicitudes.');

    const entrantes = recibidos.filter(c => c.estado === 'pendiente').map(c => {
        const s = selectorPokemon();
        return [elemento('span', `${c.de} te propone un intercambio`), tarjeta(c.oferta, 'Recibes'), vistaPrevia(s, 'Entregas'), s,
            boton('Cambiar', () => responder(c, Number(s.value))), boton('Rechazar', () => responder(c, null))];
    });
    const salientes = enviados.filter(c => c.estado === 'pendiente').map(c =>
        [elemento('span', `Esperando respuesta de ${c.para}`), tarjeta(c.oferta, 'Ofreces'), boton('Cancelar', () => cerrarCambio(c.ref))]);
    rellenar('social-cambios', [...entrantes, ...salientes], 'No hay intercambios pendientes.');

    rellenar('social-lista', listaAmigos.map(amigo => {
        const s = selectorPokemon(), dinero = document.createElement('input');
        dinero.type = 'number'; dinero.min = 1; dinero.max = 10000; dinero.placeholder = '💰';
        return [elemento('strong', amigo), vistaPrevia(s, 'Ofrecerías'), s, boton('Ofrecer', () => ofrecer(amigo, Number(s.value))),
            dinero, boton('Mandar', () => mandarDinero(amigo, Number(dinero.value)))];
    }), 'Todavía no tienes amigos.');

    const avisos = solicitudes.length + entrantes.length;
    document.getElementById('tab-social').textContent = '👥 Amigos' + (avisos ? ` (${avisos})` : '');
}

function iniciarSocial() {
    if (socialActivo || typeof uid === 'undefined' || !uid) return;
    socialActivo = true;
    const fallo = e => { console.error(e); alert('No se pudo cargar Amigos. Revisa las reglas de Firestore.'); };
    const escuchar = (consulta, al) => consulta.onSnapshot(f => { al(f.docs.map(d => ({ ...d.data(), ref: d.ref }))); pintarSocial(); }, fallo);
    escuchar(col('solicitudes').where('para', '==', miNombre), d => { solicitudes = d; d.forEach(s => registrar(`📨 ${s.de} te envió una solicitud.`)); });
    escuchar(col('amistades').where('miembros', 'array-contains', miNombre), d => listaAmigos = d.map(a => a.miembros.find(n => n !== miNombre)));
    escuchar(col('intercambios').where('para', '==', miNombre), d => { recibidos = d; d.filter(c => c.estado === 'pendiente').forEach(c => registrar(`🔄 ${c.de} te ofreció ${c.oferta.nombre}.`, c.creado)); });
    escuchar(col('intercambios').where('de', '==', miNombre), d => {
        enviados = d;
        d.filter(c => c.estado !== 'pendiente').forEach(c => cerrarCambio(c.ref).catch(console.error));
    });
    escuchar(col('envios').where('para', '==', miNombre), d => d.forEach(e => cobrarEnvio(e.ref).catch(console.error)));
}

document.addEventListener('pestana', e => { if (e.detail === 'social') { iniciarSocial(); pintarSocial(); } });
document.addEventListener('ui', () => setTimeout(iniciarSocial));
iniciarSocial();
