const IDIOMAS = ['es', 'pt', 'en'];
const WHATSAPP = 'https://wa.me/5541991522263';
const params = new URLSearchParams(location.search);

let textos = {};
let idioma = idiomaInicial();
let proyectos = null; // null: todavía cargando; []: no se pudieron cargar
let filtro = '';

// Orden: ?lang= del enlace, última elección, idioma del navegador, español.
function idiomaInicial() {
  const candidatos = [params.get('lang'), leerPreferencia(), ...(navigator.languages || [])];
  for (const c of candidatos) {
    const corto = (c || '').slice(0, 2).toLowerCase();
    if (IDIOMAS.includes(corto)) return corto;
  }
  return 'es';
}

function leerPreferencia() {
  try { return localStorage.getItem('idioma'); } catch { return null; }
}

async function leerJSON(ruta) {
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
}

function crear(etiqueta, props = {}, ...hijos) {
  const el = Object.assign(document.createElement(etiqueta), props);
  el.append(...hijos.filter(Boolean));
  return el;
}

async function cambiarIdioma(nuevo) {
  const cargados = await leerJSON(`lang/${nuevo}.json`);
  textos = cargados;
  idioma = nuevo;
  document.documentElement.lang = nuevo === 'pt' ? 'pt-BR' : nuevo;
  document.getElementById('idioma').value = nuevo;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = textos[el.dataset.i18n]; });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', textos[el.dataset.i18nAria]); });
  document.querySelectorAll('.js-whatsapp').forEach(a => { a.href = `${WHATSAPP}?text=${encodeURIComponent(textos.wa_texto)}`; });
  document.querySelector('meta[name="description"]').content = textos.descripcion;
  document.title = textos.titulo_web;
  pintar();
}

async function cargarProyecto(id) {
  if (!/^[a-z0-9-]+$/i.test(id || '')) throw new Error('Identificador no válido');
  return { id, ...(await leerJSON(`proyectos/${id}/project.json`)) };
}

function enlace(texto, href, clase, externo = true) {
  const a = crear('a', { href, className: clase, textContent: texto });
  if (externo) { a.target = '_blank'; a.rel = 'noopener'; }
  return a;
}

function vistaProyecto(p, completa) {
  const t = p.textos[idioma] || p.textos.es;
  const ficha = `proyecto.html?id=${encodeURIComponent(p.id)}&lang=${idioma}`;
  const img = crear('img', { src: `proyectos/${p.id}/${p.imagen}`, alt: `${textos.captura_de} ${t.titulo}`, loading: completa ? 'eager' : 'lazy' });
  const tipo = p.tipo && textos[`tipo_${p.tipo}`];
  return crear('div', { className: 'proyecto' },
    crear('div', { className: 'proyecto-imagen' }, img),
    crear('div', { className: 'proyecto-texto' },
      crear(completa ? 'h1' : 'h3', { textContent: t.titulo }),
      tipo && crear('p', { className: 'tipo', textContent: tipo }),
      crear('h4', { textContent: textos.problema }),
      crear('p', { textContent: t.problema }),
      crear('h4', { textContent: textos.solucion }),
      crear('p', { textContent: t.solucion }),
      crear('p', { className: 'tecnologias', textContent: p.tecnologias.join(', ') }),
      crear('div', { className: 'acciones' },
        p.demo && enlace(textos.ver_demo, p.demo, 'boton'),
        p.codigo && enlace(textos.ver_codigo, p.codigo, 'enlace'),
        !completa && enlace(textos.ver_ficha, ficha, 'enlace', false))));
}

function pintar() {
  if (proyectos === null) return;
  const lista = document.getElementById('lista-proyectos');
  const ficha = document.getElementById('ficha');
  if (ficha) {
    const p = proyectos[0];
    ficha.replaceChildren(p ? vistaProyecto(p, true) : crear('h1', { textContent: textos.ficha_nf }));
    if (p) document.title = `${(p.textos[idioma] || p.textos.es).titulo} | Cristian Gallardo`;
  }
  if (lista) {
    const visibles = proyectos.filter(p => !filtro || p.servicio === filtro);
    const aviso = proyectos.length ? textos.proy_vacio : textos.proy_error;
    lista.replaceChildren(...(visibles.length
      ? visibles.map(p => vistaProyecto(p, false))
      : [crear('p', { className: 'aviso', textContent: aviso })]));
  }
}

async function cargarProyectos() {
  try {
    const ids = document.getElementById('ficha') ? [params.get('id')] : await leerJSON('projects-list.json');
    const resultados = await Promise.allSettled(ids.map(cargarProyecto));
    resultados.filter(r => r.status === 'rejected').forEach(r => console.error(r.reason));
    // allSettled conserva el orden de projects-list.json
    proyectos = resultados.filter(r => r.status === 'fulfilled').map(r => r.value);
  } catch (error) {
    console.error(error);
    proyectos = [];
  }
}

document.querySelectorAll('[data-filtro]').forEach(boton => {
  boton.addEventListener('click', () => {
    filtro = boton.dataset.filtro;
    document.querySelectorAll('[data-filtro]').forEach(b => b.setAttribute('aria-pressed', String(b === boton)));
    pintar();
  });
});

document.getElementById('idioma').addEventListener('change', async e => {
  const nuevo = e.target.value;
  try {
    await cambiarIdioma(nuevo);
    try { localStorage.setItem('idioma', nuevo); } catch { /* sin almacenamiento */ }
  } catch (error) {
    console.error(error);
    e.target.value = idioma;
  }
});

const formulario = document.getElementById('formulario');
if (formulario) {
  formulario.addEventListener('submit', async e => {
    e.preventDefault();
    const boton = formulario.querySelector('button');
    const estado = document.getElementById('estado');
    boton.disabled = true;
    estado.textContent = textos.enviando;
    try {
      const r = await fetch(formulario.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(formulario) });
      if (!r.ok) throw new Error(`Formspree: ${r.status}`);
      formulario.reset();
      estado.textContent = textos.enviado;
    } catch (error) {
      console.error(error);
      estado.textContent = textos.envio_error;
    } finally {
      boton.disabled = false;
    }
  });
}

(async () => {
  await cargarProyectos();
  try { await cambiarIdioma(idioma); } catch (error) { console.error(error); }
})();
