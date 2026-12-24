// Combates PvP por turnos entre amigos + instalación como app
document.querySelector('#vista-social h2').insertAdjacentHTML('afterend', `<h3>⚔️ Combates</h3>
<div class="fila-social"><select id="pvp-amigo"></select><select id="pvp-poke"></select><button class="btn-primary" id="pvp-retar">Retar</button></div>
<div id="pvp-lista"></div>`);
const MOVS = [['💨 Rápido', 0.8, 1], ['🌀 De tipo', 1.3, 0.85], ['💥 Fuerte', 2.1, 0.55], ['🛡️ Defender', 0, 1]];
let combates = [], pvpActivo = false;

const luchador = datos => {
    const poke = sanearPokemon(datos);
    const max = 100 + poke.nivel * 20;
    return { poke: { ...poke }, hp: max, max, carga: 1, defiende: false };
};
const miPoke = () => inventario.find(p => p.instanciaId === Number(document.getElementById('pvp-poke').value));

function rellenarSelectores() {
    [['pvp-amigo', listaAmigos.map(a => [a, a])], ['pvp-poke', [...inventario].sort((a, b) => b.nivel - a.nivel).map(p => [`${p.nombre} (Nv. ${p.nivel})`, p.instanciaId])]].forEach(([id, opciones]) => {
        const s = document.getElementById(id), antes = s.value;
        s.replaceChildren(...opciones.map(([texto, valor]) => new Option(texto, valor)));
        if (opciones.some(o => String(o[1]) === antes)) s.value = antes;
    });
}

document.getElementById('pvp-retar').onclick = async () => {
    const amigo = document.getElementById('pvp-amigo').value, poke = miPoke();
    if (!uid || !amigo || !poke) return alert('Necesitas iniciar sesión, un amigo y un Pokémon.');
    if (combates.some(c => c.jugadores.includes(amigo) && c.estado !== 'fin')) return alert('Ya tienes un combate abierto con esa persona.');
    try {
        await db.collection('combates').add({ de: miNombre, para: amigo, jugadores: [miNombre, amigo], estado: 'reto', p: { [miNombre]: luchador(poke) }, turno: amigo, ganador: '', registro: '' });
        alert(`⚔️ Reto enviado a ${amigo}.`);
    } catch (e) { console.error(e); alert('❌ No se pudo retar. Revisa las reglas de Firestore.'); }
};

async function aceptar(c) {
    const poke = miPoke();
    if (!poke) return alert('Elige tu Pokémon en el selector de Combates.');
    await c.ref.update({ estado: 'jugando', [`p.${miNombre}`]: luchador(poke), registro: `${miNombre} acepta el reto y empieza.` });
}

async function mover(c, indice) {
    const [nombre, potencia, punteria] = MOVS[indice];
    await db.runTransaction(async t => {
        const d = (await t.get(c.ref)).data();
        if (!d || d.estado !== 'jugando' || d.turno !== miNombre) return;
        const rival = d.jugadores.find(n => n !== miNombre);
        const yo = d.p[miNombre], otro = d.p[rival];
        yo.defiende = !potencia;
        let texto = `${miNombre} usa ${nombre}`;
        if (potencia) {
            let danio = 0;
            if (Math.random() < punteria) {
                const tipo = TABLA_TIPOS[yo.poke.tipo]?.[otro.poke.tipo] ?? 1;
                danio = Math.max(5, Math.round((18 + yo.poke.nivel * 5) * potencia * tipo * yo.carga * (otro.defiende ? 0.3 : 1)));
            }
            otro.hp = Math.max(0, otro.hp - danio);
            yo.carga = 1;
            texto += danio ? ` y hace ${danio} de daño.` : ' y falla.';
        } else { yo.carga = 2; texto += ' y carga su próximo golpe.'; }
        const fin = otro.hp <= 0;
        t.update(c.ref, { p: d.p, turno: rival, registro: texto, estado: fin ? 'fin' : 'jugando', ganador: fin ? miNombre : '' });
    });
}

function accion(texto, fn) {
    const b = elemento('button', texto, 'btn-action-top');
    b.onclick = async () => {
        b.disabled = true;
        try { await fn(); } catch (e) { console.error(e); alert('❌ No se pudo completar.'); b.disabled = false; }
    };
    return b;
}

function pintarCombates() {
    const caja = document.getElementById('pvp-lista');
    caja.replaceChildren(...combates.map(c => {
        const rival = c.jugadores.find(n => n !== miNombre);
        const fila = elemento('div', '', 'fila-social');
        if (c.estado === 'reto') {
            fila.append(elemento('span', c.para === miNombre ? `${rival} te reta. Elige tu Pokémon arriba.` : `Esperando a ${rival}…`), tarjeta(c.p[c.de].poke, `De ${c.de}`));
            if (c.para === miNombre) fila.append(accion('Aceptar', () => aceptar(c)));
            fila.append(accion(c.para === miNombre ? 'Rechazar' : 'Cancelar', () => c.ref.delete()));
            return fila;
        }
        [miNombre, rival].forEach(n => {
            const carta = tarjeta(c.p[n].poke, n === miNombre ? 'Tú' : n);
            carta.append(elemento('small', `❤️ ${Number(c.p[n].hp)} / ${Number(c.p[n].max)}`));
            fila.append(carta);
        });
        fila.append(elemento('span', c.estado === 'fin' ? (c.ganador === miNombre ? '🏆 ¡Has ganado!' : `Ha ganado ${rival}.`) : (c.turno === miNombre ? '👉 Tu turno. ' : `Turno de ${rival}. `) + c.registro));
        if (c.estado === 'jugando' && c.turno === miNombre) MOVS.forEach((m, i) => fila.append(accion(m[0], () => mover(c, i))));
        fila.append(accion(c.estado === 'fin' ? 'Cerrar' : 'Abandonar', () => c.ref.delete()));
        return fila;
    }));
    if (!combates.length) caja.textContent = 'No hay combates abiertos.';
}

function iniciarPvp() {
    if (pvpActivo || !uid) return;
    pvpActivo = true;
    db.collection('combates').where('jugadores', 'array-contains', miNombre).onSnapshot(foto => {
        foto.docChanges().forEach(cambio => {
            const d = cambio.doc.data();
            if (cambio.type === 'added' && d.estado === 'reto' && d.para === miNombre) alert(`⚔️ ${d.de} te reta a un combate.`);
            if (cambio.type === 'modified' && d.estado === 'fin') alert(d.ganador === miNombre ? `⚔️ Ganaste a ${d.jugadores.find(n => n !== miNombre)}.` : `⚔️ ${d.ganador} te ha ganado.`);
            if (cambio.type === 'modified' && d.estado === 'jugando' && d.turno === miNombre) alert('⚔️ Es tu turno.');
        });
        combates = foto.docs.map(d => ({ ...d.data(), ref: d.ref }));
        rellenarSelectores();
        pintarCombates();
    }, e => { console.error(e); pvpActivo = false; });
}
document.addEventListener('pestana', e => { if (e.detail === 'social') { iniciarPvp(); rellenarSelectores(); pintarCombates(); } });
document.addEventListener('ui', () => setTimeout(iniciarPvp));
iniciarPvp();

// --- INSTALAR COMO APP ---
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
let peticionInstalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); peticionInstalar = e; });
function instalarApp() {
    if (peticionInstalar) { peticionInstalar.prompt(); peticionInstalar = null; return; }
    alert(/iphone|ipad/i.test(navigator.userAgent)
        ? 'En Safari: botón Compartir → Añadir a pantalla de inicio.'
        : 'Abre el menú del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».');
}
