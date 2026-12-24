// Juegos extra del casino: dados y rasca y gana
document.querySelector('#vista-minijuego .casino-grid').insertAdjacentHTML('beforeend', `
<div class="casino-card"><h2>🎲 Dados</h2><p class="tabla-premios">Apuesta 100 💰. Menos o más de 7 paga 220; el 7 exacto paga 500.</p>
<div id="dados">⚀ ⚀</div><div class="orden-ranking centro" id="apuesta-dados"><button data-a="menos">Menos de 7</button><button data-a="siete">7</button><button data-a="mas">Más de 7</button></div><p id="texto-dados"></p></div>
<div class="casino-card"><h2>🎟️ Rasca y gana</h2><p class="tabla-premios">150 💰 el boleto. Tres iguales: 👑 2.500 · 💎 600 · 🍀 250</p>
<div id="rasca"></div><button class="btn-primary" id="comprar-rasca">Comprar boleto</button><p id="texto-rasca"></p></div>`);

$('apuesta-dados').onclick = async e => {
    const eleccion = e.target.dataset.a, botones = [...$('apuesta-dados').children];
    if (!eleccion || e.target.disabled || !cobrar(100)) return;
    botones.forEach(b => b.disabled = true);
    const caras = '⚀⚁⚂⚃⚄⚅', tirar = () => Math.floor(Math.random() * 6);
    let a, b;
    for (let i = 0; i < 12; i++) {
        a = tirar(); b = tirar();
        $('dados').textContent = `${caras[a]} ${caras[b]}`;
        await dormir(80);
    }
    const suma = a + b + 2;
    const resultado = suma < 7 ? 'menos' : suma > 7 ? 'mas' : 'siete';
    const premio = resultado === eleccion ? (eleccion === 'siete' ? 500 : 220) : 0;
    pagar(premio);
    $('texto-dados').textContent = `Ha salido ${suma}. ${premio ? `+${premio} 💰` : 'Sin premio'}`;
    botones.forEach(x => x.disabled = false);
};

$('comprar-rasca').onclick = () => {
    const boton = $('comprar-rasca');
    if (!cobrar(150)) return;
    boton.disabled = true;
    const azar = Math.random() * 100;
    const [ganador, premio] = azar < 1 ? ['👑', 2500] : azar < 6 ? ['💎', 600] : azar < 26 ? ['🍀', 250] : ['', 0];
    const relleno = ['👑', '💎', '🍀', '🍒', '🔔'].filter(s => s !== ganador).flatMap(s => [s, s]).sort(() => Math.random() - 0.5);
    const casillas = [...Array(ganador ? 3 : 0).fill(ganador), ...relleno].slice(0, 9).sort(() => Math.random() - 0.5);
    let quedan = 9;
    monedas += premio; stats.ganadosTotales += premio; guardarPartida();
    $('texto-rasca').textContent = 'Toca las casillas para rascar.';
    $('rasca').replaceChildren(...casillas.map(simbolo => {
        const c = document.createElement('button');
        c.textContent = '?';
        c.onclick = () => {
            c.textContent = simbolo;
            c.disabled = true;
            if (--quedan) return;
            actualizarUI();
            reproducirSonido(premio ? 'victoria' : 'golpe');
            $('texto-rasca').textContent = premio ? `🎉 +${premio} 💰` : 'Boleto sin premio';
            boton.disabled = false;
        };
        return c;
    }));
};
