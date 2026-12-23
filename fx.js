// Casino y animaciones de apertura
let apuesta = 1;
const dormir = ms => new Promise(r => setTimeout(r, ms));
const $ = id => document.getElementById(id);

// --- CASINO ---
$('vista-minijuego').querySelector('.casino-grid').insertAdjacentHTML('beforebegin',
    '<div class="apuestas">Apuesta en ruleta y tragaperras: ' + [1, 2, 5].map(n => `<button class="${n === 1 ? 'activa' : ''}" data-x="${n}">x${n}</button>`).join('') + '</div>');
const botonRuleta = document.querySelector('[onclick="girarRuleta()"]');
document.querySelector('.apuestas').onclick = e => {
    const x = Number(e.target.dataset.x);
    if (!x) return;
    apuesta = x;
    document.querySelectorAll('.apuestas button').forEach(b => b.classList.toggle('activa', b === e.target));
    botonRuleta.textContent = `Girar ruleta (${200 * x} 💰)`;
    $('btn-palanca-slots').textContent = `Tirar palanca (${100 * x} 💰)`;
};
$('ruleta-display').insertAdjacentHTML('beforebegin', '<div class="rueda-marco"><div class="rueda" id="rueda"></div></div><p class="tabla-premios">🟡 2.000 (3%) · 🟣 600 (12%) · 🔵 250 (25%) · ⚫ nada (60%)</p>');
$('texto-resultado-slots').insertAdjacentHTML('afterend', '<p class="tabla-premios">Tres 💎 o 7️⃣: 3.000 · otro trío: 1.000 · pareja: 120</p>');

function cobrar(costo) {
    if (monedas < costo) { alert(`❌ Necesitas ${costo} Pokedólares.`); return false; }
    monedas -= costo; stats.gastadosTotales += costo; stats.casinoHoy++;
    actualizarUI(); reproducirSonido('tirar');
    return true;
}
function pagar(premio) {
    monedas += premio; stats.ganadosTotales += premio;
    reproducirSonido(premio ? 'victoria' : 'golpe');
    actualizarUI();
}

let vueltas = 0;
girarRuleta = async function () {
    const x = apuesta;
    if (botonRuleta.disabled || !cobrar(200 * x)) return;
    botonRuleta.disabled = true;
    const p = Math.random() * 100;
    const premio = (p < 3 ? 2000 : p < 15 ? 600 : p < 40 ? 250 : 0) * x;
    vueltas += 5;
    $('rueda').style.transform = `rotate(${vueltas * 360 - p * 3.6}deg)`;
    $('ruleta-display').textContent = 'Girando…';
    await dormir(3200);
    pagar(premio);
    $('ruleta-display').textContent = premio ? `🎉 +${premio} 💰` : 'Sin premio';
    botonRuleta.disabled = false;
};

jugarTragaperras = async function () {
    const x = apuesta, boton = $('btn-palanca-slots');
    if (boton.disabled || !cobrar(100 * x)) return;
    boton.disabled = true;
    const simbolos = ['🔴', '⚡', '💎', '7️⃣', '⭐', '🍇'];
    const azar = () => simbolos[Math.floor(Math.random() * simbolos.length)];
    const rodillos = [1, 2, 3].map(n => $('reel-' + n));
    const final = [azar(), azar(), azar()];
    $('texto-resultado-slots').textContent = 'Girando…';
    await Promise.all(rodillos.map(async (r, i) => {
        r.classList.remove('gana');
        r.classList.add('gira');
        const giro = setInterval(() => r.textContent = azar(), 70);
        await dormir(900 + i * 600);
        clearInterval(giro);
        r.textContent = final[i];
        r.classList.remove('gira');
    }));
    const [a, b, c] = final;
    const premio = (a === b && b === c ? (a === '💎' || a === '7️⃣' ? 3000 : 1000) : a === b || b === c || a === c ? 120 : 0) * x;
    if (premio) rodillos.forEach(r => { if (final.filter(s => s === r.textContent).length > 1) r.classList.add('gana'); });
    pagar(premio);
    $('texto-resultado-slots').textContent = premio ? `✨ +${premio} 💰` : 'Inténtalo de nuevo';
    boton.disabled = false;
};

// --- APERTURA DE CÁPSULAS ---
document.body.insertAdjacentHTML('beforeend', '<div id="apertura" class="apertura" hidden><div class="rayos"></div><div id="apertura-centro"></div></div>');
const capa = $('apertura');
const cerrarApertura = () => { capa.hidden = true; };
capa.onclick = () => { if (capa.classList.contains('revelado')) cerrarApertura(); };

const tirarOriginal = tirarGacha;
tirarGacha = async function (cantidad) {
    if (tirandoGacha || monedas < costoActual * (cantidad === 10 ? 9 : 1)) return tirarOriginal(cantidad);
    capa.className = `apertura ${maquinaActual}`;
    $('apertura-centro').innerHTML = `<div class="capsula ${maquinaActual}"></div><p>Abriendo…</p>`;
    capa.hidden = false;
    document.querySelector('.glass-dome').classList.add('agitar');
    await tirarOriginal(cantidad);
    if (!tirandoGacha) { cerrarApertura(); alert('❌ No se pudo abrir. No se ha cobrado nada.'); }
};

new MutationObserver(() => {
    const pantalla = $('pantalla-gacha');
    if (pantalla.querySelector('.pokeball-grande')) return;
    document.querySelector('.glass-dome').classList.remove('agitar');
    if (!pantalla.querySelector('img')) return cerrarApertura(); // x10 usa su propia ventana
    const poke = inventario[inventario.length - 1];
    const chispas = Array.from({ length: 24 }, (_, i) => `<i style="--a:${i * 15}deg;--d:${110 + Math.random() * 130}px"></i>`).join('');
    capa.className = `apertura revelado r-${poke.rareza} ${poke.esShiny ? 'shiny' : ''}`;
    $('apertura-centro').innerHTML = `<div class="chispas">${chispas}</div><img src="${poke.sprite}" alt=""><h2>${poke.nombre}</h2><p>${poke.rareza} · Nv. ${poke.nivel}${poke.esShiny ? ' · ✨ Shiny' : ''}</p><small>Toca para continuar</small>`;
}).observe($('pantalla-gacha'), { childList: true });
