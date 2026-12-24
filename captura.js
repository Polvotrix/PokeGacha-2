// Captura Salvaje
// Cada zona: 10 Pokémon (número,nombre,tipo), del más común al más raro
const ZONAS = [
    ['Pradera', 0, '16,pidgey,normal 19,rattata,normal 10,caterpie,bug 13,weedle,bug 21,spearow,normal 29,nidoran-f,poison 43,oddish,grass 25,pikachu,electric 133,eevee,normal 1,bulbasaur,grass'],
    ['Cueva', 10, '41,zubat,poison 74,geodude,rock 50,diglett,ground 46,paras,bug 66,machop,fighting 27,sandshrew,ground 35,clefairy,fairy 95,onix,rock 104,cubone,ground 147,dratini,dragon'],
    ['Costa', 25, '72,tentacool,water 129,magikarp,water 98,krabby,water 118,goldeen,water 54,psyduck,water 90,shellder,water 120,staryu,water 7,squirtle,water 131,lapras,water 134,vaporeon,water'],
    ['Volcán', 50, '58,growlithe,fire 77,ponyta,fire 37,vulpix,fire 218,slugma,fire 322,numel,fire 240,magby,fire 4,charmander,fire 126,magmar,fire 59,arcanine,fire 146,moltres,fire'],
    ['Cumbre', 80, '220,swinub,ice 361,snorunt,ice 215,sneasel,dark 227,skarmory,steel 246,larvitar,rock 371,bagon,dragon 374,beldum,steel 143,snorlax,normal 149,dragonite,dragon 150,mewtwo,psychic']
].map(([nombre, req, lista]) => ({ nombre, req, pokes: lista.split(' ').map(t => { const [id, n, tipo] = t.split(','); return { id: Number(id), nombre: n, tipo }; }) }));
const PROB = [22, 18, 15, 12, 10, 8, 6, 4, 3, 2];
const CAPTURA = [80, 75, 68, 60, 52, 45, 38, 28, 20, 12];
const BOLAS = { pokeball: ['Poké Ball', 50, 1, ''], superball: ['Super Ball', 120, 1.5, 'super'], ultraball: ['Ultra Ball', 300, 2.2, 'ultra'] };
const spriteDe = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

let zonaActual = 0, salvaje = null, lanzando = false;
const porId = id => document.getElementById(id);

document.querySelector('nav.tabs').insertAdjacentHTML('afterbegin', '<button class="btn-tab" onclick="cambiarPestana(\'captura\')">🌿 Captura Salvaje</button>');
porId('vista-juego').insertAdjacentHTML('afterend', `<main id="vista-captura" class="vista-seccion vista-unica hidden"><section class="pokedex-container-full">
<h2>Captura Salvaje</h2>
<div id="zonas" class="orden-ranking centro"></div>
<div id="campo"><div id="encuentro"></div><p id="mensaje-captura" role="status"></p></div>
<div id="bolas" class="orden-ranking centro"></div>
<h3>Pokémon de esta zona</h3><div id="fauna"></div>
</section></main>`);
porId('vista-tienda').insertAdjacentHTML('beforeend', '<section class="pokedex-container-full tienda-bolas"><h2>Poké Balls</h2><div id="tienda-bolas" class="orden-ranking centro"></div></section>');

function nodo(tipo, texto, clase) {
    const e = document.createElement(tipo);
    e.textContent = texto || '';
    if (clase) e.className = clase;
    return e;
}
function botonDe(texto, accion, desactivado) {
    const b = nodo('button', texto);
    b.onclick = accion;
    b.disabled = !!desactivado;
    return b;
}

function pintarTienda() {
    porId('tienda-bolas').replaceChildren(...Object.entries(BOLAS).map(([clave, [nombre, precio]]) => {
        const caja = nodo('div', '', 'oferta-bola');
        caja.append(nodo('strong', nombre), nodo('small', `Tienes ${bolsaObjetos[clave] || 0}`));
        [1, 10].forEach(n => caja.append(botonDe(`x${n} · ${precio * n} 💰`, () => {
            if (monedas < precio * n) return alert('❌ No tienes suficientes Pokedólares.');
            monedas -= precio * n; stats.gastadosTotales += precio * n;
            bolsaObjetos[clave] = (bolsaObjetos[clave] || 0) + n;
            reproducirSonido('normal'); actualizarUI(); pintarTienda();
        })));
        return caja;
    }));
}

function pintarCaptura() {
    const capturas = stats.capturas || 0;
    porId('zonas').replaceChildren(...ZONAS.map((z, i) => {
        const cerrada = capturas < z.req;
        const b = botonDe(cerrada ? `🔒 ${z.nombre} (${capturas}/${z.req})` : z.nombre, () => { zonaActual = i; salvaje = null; porId('mensaje-captura').textContent = ''; pintarCaptura(); }, cerrada || lanzando);
        b.className = i === zonaActual ? 'activa' : '';
        return b;
    }));
    porId('campo').className = `zona-${zonaActual}`;

    const caja = porId('encuentro');
    if (!salvaje) {
        caja.replaceChildren(botonDe('🔍 Buscar en la hierba', buscarSalvaje));
    } else {
        const img = document.createElement('img');
        img.src = spriteDe(salvaje.id);
        img.alt = salvaje.nombre;
        caja.replaceChildren(img, nodo('strong', `${salvaje.shiny ? '✨ ' : ''}${salvaje.nombre} · Nv. ${salvaje.nivel}`), botonDe('🏃 Huir', () => { salvaje = null; porId('mensaje-captura').textContent = 'Has huido.'; pintarCaptura(); }, lanzando));
    }
    porId('bolas').replaceChildren(...Object.entries(BOLAS).map(([clave, [nombre, , mult]]) => {
        const posibilidad = salvaje ? ` · ${Math.round(probabilidad(mult))}%` : '';
        return botonDe(`${nombre} x${bolsaObjetos[clave] || 0}${posibilidad}`, () => lanzar(clave), !salvaje || lanzando || !bolsaObjetos[clave]);
    }));
    porId('fauna').replaceChildren(...ZONAS[zonaActual].pokes.map((p, i) => {
        const tengo = pokedexDescubiertos.includes(p.id);
        const ficha = nodo('div', '', tengo ? 'fauna-ficha visto' : 'fauna-ficha');
        const img = document.createElement('img');
        img.src = spriteDe(p.id);
        img.alt = p.nombre;
        ficha.append(img, nodo('small', p.nombre), nodo('small', `${PROB[i]}%${tengo ? ' ✔' : ''}`));
        return ficha;
    }));
}

const probabilidad = mult => Math.min(95, CAPTURA[salvaje.puesto] * (1 - zonaActual * 0.08) * mult);

function buscarSalvaje() {
    let tirada = Math.random() * 100, puesto = 0;
    while (puesto < 9 && tirada >= PROB[puesto]) tirada -= PROB[puesto++];
    salvaje = { ...ZONAS[zonaActual].pokes[puesto], puesto, nivel: 3 + zonaActual * 8 + Math.floor(Math.random() * 6), shiny: Math.random() < 0.02 * eventoActual().shiny };
    porId('mensaje-captura').textContent = `¡Un ${salvaje.nombre} salvaje apareció!`;
    reproducirSonido(salvaje.shiny ? 'shiny' : 'normal');
    pintarCaptura();
}

async function lanzar(clave) {
    if (!salvaje || lanzando || !bolsaObjetos[clave]) return;
    lanzando = true;
    const [, , mult, estilo] = BOLAS[clave];
    const exito = Math.random() * 100 < probabilidad(mult);
    bolsaObjetos[clave]--;
    guardarPartida();
    pintarCaptura();
    const bola = nodo('div', '', `capsula bola-lanzada ${estilo}`);
    porId('encuentro').append(bola);
    porId('mensaje-captura').textContent = '…';
    reproducirSonido('tirar');
    await dormir(ajustes.rapido ? 200 : 1600);
    bola.remove();

    if (exito) {
        capturar();
    } else if (Math.random() < 0.25) {
        porId('mensaje-captura').textContent = `💨 ${salvaje.nombre} se ha escapado.`;
        salvaje = null;
    } else {
        porId('mensaje-captura').textContent = `¡Casi! ${salvaje.nombre} se ha soltado.`;
    }
    lanzando = false;
    pintarCaptura();
}

function capturar() {
    const i = salvaje.puesto;
    const rareza = i < 4 ? 'Comun' : i < 7 ? 'Raro' : i < 9 ? 'Epico' : 'Legendario';
    const base = { Comun: 20, Raro: 60, Epico: 180, Legendario: 500 }[rareza];
    inventario.push({
        id: salvaje.id, nombre: salvaje.shiny ? `✨ ${salvaje.nombre}` : salvaje.nombre, rareza, tipo: salvaje.tipo,
        sprite: spriteDe(salvaje.id), valorBase: salvaje.shiny ? base * 3 : base, esShiny: salvaje.shiny,
        instanciaId: Date.now() + Math.random(), nivel: salvaje.nivel, tieneEscudo: false
    });
    if (!pokedexDescubiertos.includes(salvaje.id)) pokedexDescubiertos.push(salvaje.id);
    stats.capturas = (stats.capturas || 0) + 1;
    if (salvaje.shiny) stats.shiniesTotales++;
    porId('mensaje-captura').textContent = `🎉 ¡Has capturado a ${salvaje.nombre}!`;
    salvaje = null;
    reproducirSonido('victoria');
    actualizarUI();
}

// Regalo de bienvenida: 5 Poké Balls
function regaloInicial() {
    if (stats.regaloBolas) return;
    stats.regaloBolas = true;
    bolsaObjetos.pokeball = (bolsaObjetos.pokeball || 0) + 5;
    guardarPartida();
}
document.addEventListener('pestana', e => {
    if (e.detail === 'captura') { regaloInicial(); pintarCaptura(); }
    if (e.detail === 'tienda') pintarTienda();
});
