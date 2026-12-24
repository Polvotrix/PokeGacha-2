// Cuentas, guardado en la nube
let db = null, uid = null, miNombre = '', temporizador = null;

const claveDiario = () => `ultimoReclamoPokeGacha_${idUsuarioActual}`;
const pendiente = () => `pokePendiente_${uid}`;

async function subirPartida() {
    clearTimeout(temporizador);
    if (!uid) return;
    try {
        await db.collection('usuarios').doc(uid).set({
            partida: localStorage.getItem(`pokeGachaDatos_${idUsuarioActual}`),
            diario: localStorage.getItem(claveDiario())
        }, { merge: true });
        localStorage.removeItem(pendiente());
    } catch (e) { console.error(e); alert('No se pudo guardar en la nube. Se reintentará.'); }
}

function mostrarError(texto) { document.getElementById('login-error').textContent = texto; }

async function entrar(esNueva) {
    const nombre = document.getElementById('login-usuario').value.trim().toLowerCase();
    const clave = document.getElementById('login-clave').value;
    if (!/^[a-z0-9_]{3,16}$/.test(nombre)) return mostrarError('Usuario: 3 a 16 letras, números o _.');
    if (clave.length < 6) return mostrarError('La contraseña necesita al menos 6 caracteres.');
    mostrarError('Conectando…');
    const correo = `${nombre}@pokegacha.example`;
    try {
        if (esNueva) await firebase.auth().createUserWithEmailAndPassword(correo, clave);
        else await firebase.auth().signInWithEmailAndPassword(correo, clave);
    } catch (e) {
        mostrarError(e.code === 'auth/email-already-in-use' ? 'Ese usuario ya existe.'
            : e.code === 'auth/network-request-failed' ? 'Sin conexión.'
            : esNueva ? 'No se pudo crear la cuenta. Revisa la configuración de Firebase.' : 'Usuario o contraseña incorrectos.');
    }
}

async function cargarCuenta(usuario) {
    uid = usuario.uid;
    miNombre = usuario.email.split('@')[0];
    const ref = db.collection('usuarios').doc(uid);
    const datos = (await ref.get()).data() || {};
    let id = datos.idJugador;
    const idLocal = localStorage.getItem('pokeGachaIdUsuario');
    if (!id) {
        id = generarIdNumerico();
        const previa = localStorage.getItem(`pokeGachaDatos_${idLocal}`);
        if (previa && confirm('¿Usar en esta cuenta la partida guardada en este navegador?')) localStorage.setItem(`pokeGachaDatos_${id}`, previa);
        await ref.set({ idJugador: id }, { merge: true });
    }
    const importada = localStorage.getItem('pokeImportada');
    if (importada) {
        const copia = localStorage.getItem(`pokeGachaDatos_${idLocal}`);
        if (copia) localStorage.setItem(`pokeGachaDatos_${id}`, copia);
        localStorage.removeItem('pokeImportada');
    } else if (datos.partida && !localStorage.getItem(pendiente())) {
        localStorage.setItem(`pokeGachaDatos_${id}`, datos.partida);
    }
    idUsuarioActual = id;
    localStorage.setItem('pokeGachaIdUsuario', id);
    if (datos.diario) localStorage.setItem(claveDiario(), datos.diario);

    document.addEventListener('guardada', () => {
        localStorage.setItem(pendiente(), '1');
        clearTimeout(temporizador);
        temporizador = setTimeout(subirPartida, 2000);
    });
    inicializarJugadorOnline();
    document.getElementById('nombre-usuario-display').innerText = usuarioActual = miNombre;
    document.getElementById('login').classList.add('hidden');
    latido();
    setInterval(latido, 60000);
}

function latido() {
    db.collection('perfiles').doc(miNombre).set({ uid, idJugador: idUsuarioActual, visto: Date.now() }).catch(console.error);
}

async function cerrarSesion() {
    if (!uid) return;
    await subirPartida();
    await firebase.auth().signOut();
    location.reload();
}

if (!firebaseConfig.apiKey) {
    inicializarJugadorOnline();
    alert('Modo sin cuentas: falta rellenar firebase-config.js');
} else {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    document.getElementById('login').classList.remove('hidden');
    firebase.auth().onAuthStateChanged(u => {
        if (u) cargarCuenta(u).catch(e => { console.error(e); mostrarError('No se pudo cargar tu cuenta. Revisa las reglas de Firestore y recarga.'); });
    });
}
