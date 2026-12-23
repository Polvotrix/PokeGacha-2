// Tutorial y clasificación global
const PASOS = [
    ['juego', 'Abre tu primera cápsula', 'En la máquina gacha, pulsa «Abrir x1». Empiezas con 500 Pokedólares.'],
    ['juego', 'Tu colección', 'Toca una carta para ver su ficha, subirla de nivel o marcarla como favorita.'],
    ['batalla', 'A combatir', 'Elige un luchador, busca un rival y usa los 4 movimientos. Cuidado: si pierde, lo pierdes.'],
    ['juego', 'Vuelve cada día', 'Reclama el premio diario para mantener tu racha y conseguir un Pokémon especial el día 7.']
];
let paso = 0;
const modalTutorial = document.getElementById('modal-tutorial');
function pintarPaso() {
    const [pestana, titulo, texto] = PASOS[paso];
    cambiarPestana(pestana);
    document.getElementById('tutorial-titulo').textContent = titulo;
    document.getElementById('tutorial-texto').textContent = `${texto} (${paso + 1}/${PASOS.length})`;
    document.getElementById('tutorial-seguir').textContent = paso === PASOS.length - 1 ? 'Empezar' : 'Siguiente';
}
function abrirTutorial() { paso = 0; pintarPaso(); modalTutorial.classList.remove('hidden'); }
function terminarTutorial() {
    modalTutorial.classList.add('hidden');
    stats.tutorial = true; guardarPartida();
}
document.getElementById('tutorial-saltar').onclick = terminarTutorial;
document.getElementById('tutorial-seguir').onclick = () => {
    if (paso === PASOS.length - 1) return terminarTutorial();
    paso++; pintarPaso();
};

let campoRanking = 'pokedex', ultimoEnviado = '', esperaRanking = null;
function enviarRanking() {
    if (!uid) return;
    const datos = { pokedex: pokedexDescubiertos.length, victorias: stats.victoriasTotales || 0, racha: stats.racha || 0 };
    const firma = JSON.stringify(datos);
    if (firma === ultimoEnviado) return;
    clearTimeout(esperaRanking);
    esperaRanking = setTimeout(() => db.collection('ranking').doc(miNombre).set({ uid, ...datos })
        .then(() => ultimoEnviado = firma).catch(console.error), 2000);
}

async function pintarRanking() {
    const lista = document.getElementById('lista-ranking');
    document.querySelectorAll('.orden-ranking button').forEach(b => b.classList.toggle('activa', b.dataset.campo === campoRanking));
    if (!uid) { lista.textContent = 'Inicia sesión para ver la clasificación.'; return; }
    lista.textContent = 'Cargando…';
    const campo = campoRanking;
    try {
        const res = await db.collection('ranking').orderBy(campo, 'desc').limit(20).get();
        if (campo !== campoRanking) return;
        lista.textContent = res.empty ? 'Todavía no hay jugadores.' : '';
        res.forEach(doc => {
            const fila = document.createElement('li');
            fila.className = doc.id === miNombre ? 'yo' : '';
            const nombre = document.createElement('span'), valor = document.createElement('strong');
            nombre.textContent = doc.id;
            valor.textContent = Number(doc.data()[campo]) || 0;
            fila.append(nombre, valor);
            lista.appendChild(fila);
        });
    } catch (e) {
        console.error(e);
        lista.textContent = 'No se pudo cargar. Revisa las reglas de Firestore.';
    }
}
document.querySelector('.orden-ranking').onclick = e => {
    if (e.target.dataset.campo) { campoRanking = e.target.dataset.campo; pintarRanking(); }
};

const cambiarOriginal = cambiarPestana;
cambiarPestana = function (pestana) {
    cambiarOriginal(pestana);
    if (pestana !== 'ranking') return;
    document.querySelector('button[onclick="cambiarPestana(\'ranking\')"]').classList.add('active');
    document.getElementById('vista-ranking').classList.remove('hidden');
    pintarRanking();
};

let tutorialRevisado = false;
function revisarTutorial() {
    if (tutorialRevisado || !idUsuarioActual || (typeof db !== 'undefined' && db && !uid)) return;
    tutorialRevisado = true;
    if (!stats.tutorial && !stats.tiradasTotales) abrirTutorial();
}
const actualizarOriginal = actualizarUI;
actualizarUI = function () {
    actualizarOriginal();
    enviarRanking();
    setTimeout(revisarTutorial);
};
revisarTutorial();
