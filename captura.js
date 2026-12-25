// Captura Salvaje
// Cada zona: 15 Pokémon (número,nombre,tipo), del más común al más raro
const ZONAS = [
    ['Pradera', 0, '16,pidgey,normal 19,rattata,normal 10,caterpie,bug 13,weedle,bug 161,sentret,normal 21,spearow,normal 263,zigzagoon,normal 29,nidoran-f,poison 43,oddish,grass 187,hoppip,grass 396,starly,normal 25,pikachu,electric 133,eevee,normal 1,bulbasaur,grass 152,chikorita,grass'],
    ['Cueva', 10, '41,zubat,poison 74,geodude,rock 50,diglett,ground 46,paras,bug 293,whismur,normal 66,machop,fighting 27,sandshrew,ground 304,aron,steel 35,clefairy,fairy 95,onix,rock 104,cubone,ground 524,roggenrola,rock 529,drilbur,ground 147,dratini,dragon 443,gible,dragon'],
    ['Costa', 25, '72,tentacool,water 129,magikarp,water 98,krabby,water 118,goldeen,water 278,wingull,water 54,psyduck,water 90,shellder,water 120,staryu,water 116,horsea,water 7,squirtle,water 158,totodile,water 258,mudkip,water 393,piplup,water 131,lapras,water 134,vaporeon,water'],
    ['Volcán', 50, '58,growlithe,fire 77,ponyta,fire 37,vulpix,fire 218,slugma,fire 322,numel,fire 240,magby,fire 324,torkoal,fire 554,darumaka,fire 4,charmander,fire 155,cyndaquil,fire 126,magmar,fire 636,larvesta,bug 59,arcanine,fire 136,flareon,fire 146,moltres,fire'],
    ['Cumbre', 80, '220,swinub,ice 361,snorunt,ice 459,snover,grass 215,sneasel,dark 363,spheal,ice 227,skarmory,steel 613,cubchoo,ice 246,larvitar,rock 371,bagon,dragon 374,beldum,steel 633,deino,dark 143,snorlax,normal 149,dragonite,dragon 144,articuno,ice 150,mewtwo,psychic']
].map(([nombre, req, lista]) => ({ nombre, req, pokes: lista.split(' ').map(t => { const [id, n, tipo] = t.split(','); return { id: Number(id), nombre: n, tipo }; }) }));
const PROB = [14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2];
const CAPTURA = [82, 78, 74, 70, 65, 60, 54, 48, 42, 36, 32, 28, 22, 18, 12];
const BOLAS = { pokeball: ['Poké Ball', 50, 1, ''], superball: ['Super Ball', 120, 1.5, 'super'], ultraball: ['Ultra Ball', 300, 2.2, 'ultra'] };
const spriteDe = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

// De noche (20:00 a 7:00) cambian tres Pokémon de cada zona
const NOCHE = ['163,hoothoot,normal 92,gastly,ghost 198,murkrow,dark', '353,shuppet,ghost 302,sableye,dark 200,misdreavus,ghost', '170,chinchou,water 320,wailmer,water 370,luvdisc,water', '228,houndour,dark 255,torchic,fire 390,chimchar,fire', '359,absol,dark 355,duskull,ghost 442,spiritomb,ghost']
    .map(l => l.split(' ').map(t => { const [id, nombre, tipo] = t.split(','); return { id: Number(id), nombre, tipo }; }));
const JEFES = [[128, 'tauros', 'normal'], [248, 'tyranitar', 'rock'], [130, 'gyarados', 'water'], [244, 'entei', 'fire'], [249, 'lugia', 'psychic']];
const BAYAS = { bayaCalma: ['🍓 Baya Calma', 60, 'calma', 'No huirá'], bayaDulce: ['🍯 Baya Dulce', 90, 'dulce', 'Captura x1,5'] };
const esNoche = () => new Date().getHours() >= 20 || new Date().getHours() < 7;
const fauna = () => ZONAS[zonaActual].pokes.map((p, i) => esNoche() && [1, 4, 7].includes(i) ? NOCHE[zonaActual][[1, 4, 7].indexOf(i)] : p);
const capturadosEn = z => (stats.zonas || {})[z] || [];
let zonaActual = 0, salvaje = null, lanzando = false, turnoPesca = 0, pesca = null, rival = null;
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
    porId('tienda-bolas').replaceChildren(...Object.entries({ ...BOLAS, ...BAYAS }).map(([clave, [nombre, precio]]) => {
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
        const b = botonDe(cerrada ? `🔒 ${z.nombre} (${capturas}/${z.req})` : z.nombre, () => { zonaActual = i; salvaje = null; rival = null; cancelarPesca(); porId('mensaje-captura').textContent = ''; pintarCaptura(); }, cerrada || lanzando);
        b.className = i === zonaActual ? 'activa' : '';
        return b;
    }));
    porId('campo').className = `zona-${zonaActual}`;

    const caja = porId('encuentro');
    if (salvaje) {
        const img = document.createElement('img');
        img.src = spriteDe(salvaje.id);
        img.alt = salvaje.nombre;
        img.className = salvaje.gigante || salvaje.jefe ? 'gigante' : '';
        const etiqueta = `${salvaje.jefe ? '👑 Jefe ' : salvaje.gigante ? 'Gigante ' : ''}${salvaje.shiny ? '✨ ' : ''}${salvaje.nombre} · Nv. ${salvaje.nivel}`;
        const bayas = Object.entries(BAYAS).map(([clave, [nombre, , efecto, ayuda]]) =>
            botonDe(salvaje[efecto] ? `${nombre} ✔` : `${nombre} x${bolsaObjetos[clave] || 0} (${ayuda})`, () => usarBaya(clave), lanzando || salvaje[efecto] || !bolsaObjetos[clave]));
        const vida = nodo('div', '', 'vida-salvaje');
        const relleno = nodo('div');
        relleno.style.width = `${salvaje.hp}%`;
        vida.append(relleno);
        const lider = equipo()[0];
        const atacar = botonDe(lider ? `⚔️ Atacar con ${lider.nombre}` : '⚔️ Añade un Pokémon a tu equipo', atacarSalvaje, !lider || lanzando);
        caja.replaceChildren(img, nodo('strong', etiqueta), vida, atacar, ...bayas, botonDe('🏃 Huir', () => { salvaje = null; porId('mensaje-captura').textContent = 'Has huido.'; pintarCaptura(); }, lanzando));
    } else if (rival) {
        caja.replaceChildren(nodo('strong', `🧢 Un entrenador te reta (Nv. ${rival.nivel})`), botonDe('⚔️ Aceptar', luchar), botonDe('Ignorar', () => { rival = null; pintarCaptura(); }));
    } else if (pesca) {
        caja.replaceChildren(pesca === 'pica' ? botonDe('❗ ¡TIRA!', tirarCana) : botonDe('🎣 Esperando… (no tires aún)', tirarCana));
    } else {
        const botones = [botonDe('🔍 Buscar en la hierba', buscarSalvaje)];
        if (zonaActual === 2) botones.push(botonDe('🎣 Pescar', pescar));
        const vistos = capturadosEn(zonaActual).length;
        botones.push(botonDe(vistos >= 10 ? `👑 Desafiar al jefe` : `👑 Jefe: captura ${vistos}/10 especies`, retarJefe, vistos < 10));
        caja.replaceChildren(nodo('small', esNoche() ? '🌙 Es de noche' : '☀️ Es de día'), ...botones);
    }
    porId('bolas').replaceChildren(...Object.entries(BOLAS).map(([clave, [nombre, , mult]]) => {
        const posibilidad = salvaje ? ` · ${Math.round(probabilidad(mult))}%` : '';
        return botonDe(`${nombre} x${bolsaObjetos[clave] || 0}${posibilidad}`, () => lanzar(clave), !salvaje || lanzando || !bolsaObjetos[clave]);
    }));
    porId('fauna').replaceChildren(...fauna().map((p, i) => {
        const tengo = pokedexDescubiertos.includes(p.id);
        const ficha = nodo('div', '', tengo ? 'fauna-ficha visto' : 'fauna-ficha');
        const img = document.createElement('img');
        img.src = spriteDe(p.id);
        img.alt = p.nombre;
        ficha.append(img, nodo('small', p.nombre), nodo('small', `${PROB[i]}%${tengo ? ' ✔' : ''}`));
        return ficha;
    }));
}

const probabilidad = mult => Math.min(95, CAPTURA[salvaje.puesto] * (1 - zonaActual * 0.08) * mult * (salvaje.dulce ? 1.5 : 1) * (salvaje.gigante ? 0.6 : 1) * (1 + (100 - salvaje.hp) / 60));
const sortear = () => {
    let tirada = Math.random() * 100, puesto = 0;
    while (puesto < PROB.length - 1 && tirada >= PROB[puesto]) tirada -= PROB[puesto++];
    return puesto;
};
const decir = texto => porId('mensaje-captura').textContent = texto;

function aparecer(datos, mensaje) {
    salvaje = { hp: 100, nivel: 3 + zonaActual * 8 + Math.floor(Math.random() * 6), shiny: Math.random() < 0.02 * eventoActual().shiny, ...datos };
    decir(mensaje || `¡Un ${salvaje.nombre} salvaje apareció!`);
    reproducirSonido(salvaje.shiny ? 'shiny' : 'normal');
    pintarCaptura();
}

function buscarSalvaje() {
    const suerte = Math.random();
    if (suerte < 0.04) {
        const dinero = 100 + Math.floor(Math.random() * 301);
        const baya = Math.random() < 0.5 ? 'bayaCalma' : 'bayaDulce';
        monedas += dinero; stats.ganadosTotales += dinero;
        bolsaObjetos[baya] = (bolsaObjetos[baya] || 0) + 1;
        decir(`🎁 ¡Un tesoro! ${dinero} 💰 y una ${BAYAS[baya][0]}.`);
        reproducirSonido('victoria'); actualizarUI(); return pintarCaptura();
    }
    if (suerte < 0.08 && inventario.length) {
        rival = { nivel: 5 + zonaActual * 10 + Math.floor(Math.random() * 10) };
        decir(''); return pintarCaptura();
    }
    const puesto = sortear(), datos = { ...fauna()[puesto], puesto };
    if (suerte > 0.95) return aparecer({ ...datos, gigante: true, nivel: 18 + zonaActual * 8 }, '😲 ¡Ha aparecido un Pokémon gigante!');
    aparecer(datos);
}

function luchar() {
    const mejor = Math.max(...inventario.map(p => p.nivel));
    const gana = Math.random() < Math.min(0.9, Math.max(0.15, 0.5 + (mejor - rival.nivel) / 40));
    const premio = gana ? 100 + rival.nivel * 8 : 0;
    rival = null;
    monedas += premio; stats.ganadosTotales += premio;
    decir(gana ? `🏆 ¡Has ganado al entrenador! +${premio} 💰` : 'El entrenador te ha ganado. No pierdes nada.');
    reproducirSonido(gana ? 'victoria' : 'golpe'); actualizarUI(); pintarCaptura();
}

function retarJefe() {
    const [id, nombre, tipo] = JEFES[zonaActual];
    aparecer({ id, nombre, tipo, puesto: 14, jefe: true, nivel: 25 + zonaActual * 10 }, `👑 ¡El jefe ${nombre} te planta cara!`);
}

function atacarSalvaje() {
    const lider = equipo()[0];
    if (!salvaje || !lider || lanzando) return;
    const tipo = Math.max(0.6, TABLA_TIPOS[lider.tipo]?.[salvaje.tipo] ?? 1);
    const danio = Math.round(Math.min(60, Math.max(8, 25 + (lider.nivel - salvaje.nivel) * 1.5)) * tipo * (0.8 + Math.random() * 0.4));
    salvaje.hp = Math.max(0, salvaje.hp - danio);
    reproducirSonido('golpe');
    if (!salvaje.hp) {
        decir(`${salvaje.nombre} se ha debilitado. Ya no puedes capturarlo.`);
        darXP(lider, 20 + salvaje.nivel * 3);
        salvaje = null; actualizarUI();
    } else if (!salvaje.calma && Math.random() < 0.08) {
        decir(`💨 ${salvaje.nombre} ha huido.`);
        salvaje = null;
    } else decir(`${lider.nombre} quita un ${Math.min(danio, 100)}% de vida.`);
    pintarCaptura();
}

function usarBaya(clave) {
    const efecto = BAYAS[clave][2];
    if (!salvaje || salvaje[efecto] || !bolsaObjetos[clave]) return;
    bolsaObjetos[clave]--; salvaje[efecto] = true;
    guardarPartida(); pintarCaptura();
}

function cancelarPesca() { turnoPesca++; pesca = null; }
async function pescar() {
    const turno = ++turnoPesca;
    pesca = 'espera'; decir('Lanzas la caña…'); pintarCaptura();
    await dormir(1500 + Math.random() * 2500);
    if (turno !== turnoPesca) return;
    pesca = 'pica'; decir('¡Ha picado!'); reproducirSonido('normal'); pintarCaptura();
    await dormir(900);
    if (turno !== turnoPesca) return;
    cancelarPesca(); decir('Se ha escapado, has tardado demasiado.'); pintarCaptura();
}
function tirarCana() {
    const picado = pesca === 'pica';
    cancelarPesca();
    if (!picado) { decir('Has tirado demasiado pronto.'); return pintarCaptura(); }
    // Pescando hay más suerte: se queda con el más raro de dos sorteos
    const puesto = Math.max(sortear(), sortear());
    aparecer({ ...fauna()[puesto], puesto }, '🎣 ¡Has pescado algo!');
}

async function lanzar(clave) {
    if (!salvaje || lanzando || !bolsaObjetos[clave]) return;
    lanzando = true;
    const [, , mult, estilo] = BOLAS[clave];
    const exito = Math.random() * 100 < probabilidad(mult);
    bolsaObjetos[clave]--;
    guardarPartida();
    pintarCaptura();
    const bola = nodo('div', '', `pokeball-grande bola-lanzada ${estilo}`);
    porId('encuentro').append(bola);
    porId('mensaje-captura').textContent = '…';
    reproducirSonido('tirar');
    await dormir(ajustes.rapido ? 200 : 1600);
    bola.remove();

    if (exito) {
        capturar();
    } else if (!salvaje.calma && Math.random() < 0.25) {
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
    const rareza = salvaje.jefe ? 'Legendario' : i < 6 ? 'Comun' : i < 11 ? 'Raro' : i < 13 ? 'Epico' : 'Legendario';
    const base = { Comun: 20, Raro: 60, Epico: 180, Legendario: 500 }[rareza];
    inventario.push({
        id: salvaje.id, nombre: salvaje.shiny ? `✨ ${salvaje.nombre}` : salvaje.nombre, rareza, tipo: salvaje.tipo,
        sprite: spriteDe(salvaje.id), valorBase: base * (salvaje.shiny ? 3 : 1) * (salvaje.gigante ? 2 : 1), esShiny: salvaje.shiny,
        instanciaId: Date.now() + Math.random(), nivel: salvaje.nivel, tieneEscudo: false
    });
    if (!pokedexDescubiertos.includes(salvaje.id)) pokedexDescubiertos.push(salvaje.id);
    stats.capturas = (stats.capturas || 0) + 1;
    if (salvaje.shiny) stats.shiniesTotales++;
    porId('mensaje-captura').textContent = `🎉 ¡Has capturado a ${salvaje.nombre}!`;
    stats.zonas = { ...stats.zonas, [zonaActual]: [...new Set([...capturadosEn(zonaActual), salvaje.id])] };
    if (salvaje.jefe && !(stats.jefes || []).includes(zonaActual)) {
        const premio = 1000 * (zonaActual + 1);
        stats.jefes = [...(stats.jefes || []), zonaActual];
        monedas += premio; stats.ganadosTotales += premio;
        alert(`🎁 ¡Jefe de ${ZONAS[zonaActual].nombre} capturado! +${premio} 💰`);
    }
    if (equipo()[0]) darXP(equipo()[0], 15 + salvaje.nivel * 2);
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
