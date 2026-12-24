// Historial de actividad y ajustes
function registrar(texto, marca = '') {
    const historial = stats.historial || [];
    const clave = texto + marca;
    if (historial.some(h => h.clave === clave && (marca || Date.now() - h.fecha < 86400000))) return;
    stats.historial = [{ texto, clave, fecha: Date.now() }, ...historial].slice(0, 50);
    guardarPartida();
}
// Guarda los avisos sobre regalos, dinero, intercambios, combates y premios
document.addEventListener('aviso', e => {
    if (/^(💰|💸|✅|🔄|📨|⚔️|🎁|🌐|🎒|🔥)/u.test(e.detail) && !/Es tu turno|te reta/.test(e.detail)) registrar(e.detail, Date.now());
    if (/te reta/.test(e.detail)) registrar(e.detail);
});

function abrirHistorial() {
    const lista = document.getElementById('lista-historial');
    lista.replaceChildren(...(stats.historial || []).map(h => {
        const fila = document.createElement('li');
        const fecha = document.createElement('small');
        fecha.textContent = new Date(h.fecha).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        fila.append(h.texto, fecha);
        return fila;
    }));
    if (!lista.children.length) lista.textContent = 'Todavía no hay actividad.';
    document.getElementById('modal-historial').classList.remove('hidden');
}

function aplicarAjustes() {
    document.body.classList.toggle('sin-animaciones', !ajustes.animaciones);
    try { localStorage.setItem('pokeAjustes', JSON.stringify(ajustes)); } catch (e) { console.error(e); }
}
function abrirAjustes() {
    document.getElementById('aj-volumen').value = ajustes.volumen;
    document.getElementById('aj-animaciones').checked = ajustes.animaciones;
    document.getElementById('aj-rapido').checked = ajustes.rapido;
    document.getElementById('modal-ajustes').classList.remove('hidden');
}
document.getElementById('modal-ajustes').oninput = () => {
    ajustes.volumen = Number(document.getElementById('aj-volumen').value);
    ajustes.animaciones = document.getElementById('aj-animaciones').checked;
    ajustes.rapido = document.getElementById('aj-rapido').checked;
    aplicarAjustes();
};
aplicarAjustes();
