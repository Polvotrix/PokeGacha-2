// Solicitudes de amistad
let escuchandoSolicitudes = false;
const refSolicitud = (de, para) => db.collection('solicitudes').doc(`${de}~${para}`);

agregarAmigo = async function () {
    if (!uid) return alert('Inicia sesión primero.');
    const entrada = document.getElementById('input-amigo-nombre');
    const nombre = entrada.value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,16}$/.test(nombre) || nombre === miNombre) return alert('Escribe otro nombre de usuario.');
    try {
        if (!(await db.collection('perfiles').doc(nombre).get()).exists) return alert('Ese usuario no existe.');
        await refSolicitud(miNombre, nombre).set({ de: miNombre, para: nombre, creado: Date.now() });
        await guardarAmigo(nombre);
        entrada.value = '';
        alert(`📨 Solicitud enviada a ${nombre}.`);
    } catch (e) {
        console.error(e);
        alert('❌ No se pudo enviar. Revisa las reglas de Firestore.');
    }
};

async function guardarAmigo(nombre) {
    if (!amigos.includes(nombre)) amigos.push(nombre);
    await db.collection('usuarios').doc(uid).set({ amigos }, { merge: true });
    await pintarAmigos();
}

function pintarSolicitudes(nombres) {
    let caja = document.getElementById('lista-solicitudes');
    if (!caja) {
        caja = document.createElement('div');
        caja.id = 'lista-solicitudes';
        caja.className = 'lista-amigos-container';
        document.getElementById('lista-amigos').before(caja);
    }
    caja.innerHTML = '';
    nombres.forEach(de => {
        const fila = document.createElement('div');
        fila.className = 'card-amigo';
        const texto = document.createElement('span');
        texto.textContent = `📨 ${de}`;
        fila.appendChild(texto);
        [['Aceptar', true], ['Rechazar', false]].forEach(([etiqueta, acepta]) => {
            const boton = document.createElement('button');
            boton.className = 'btn-action-top';
            boton.textContent = etiqueta;
            boton.onclick = async () => {
                try {
                    if (acepta) await guardarAmigo(de);
                    await refSolicitud(de, miNombre).delete();
                } catch (e) { alert('❌ Inténtalo de nuevo.'); }
            };
            fila.appendChild(boton);
        });
        caja.appendChild(fila);
    });
    const pestana = document.querySelector('button[onclick="cambiarPestana(\'amigos\')"]');
    pestana.textContent = '👥 Amigos & PvP' + (nombres.length ? ` (${nombres.length})` : '');
}

function escucharSolicitudes() {
    if (escuchandoSolicitudes || !uid) return;
    escuchandoSolicitudes = true;
    db.collection('solicitudes').where('para', '==', miNombre).onSnapshot(foto => {
        foto.docChanges().filter(c => c.type === 'added').forEach(c => alert(`📨 ${c.doc.data().de} quiere ser tu amigo.`));
        pintarSolicitudes(foto.docs.map(d => d.data().de));
    }, e => { console.error(e); escuchandoSolicitudes = false; });
}

const pintarListaAmigos = pintarAmigos;
pintarAmigos = async function () {
    escucharSolicitudes();
    await pintarListaAmigos();
};
