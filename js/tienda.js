import { crearCarrito } from "./carrito.js";

const rejilla = document.querySelector("#rejilla-productos");
const filtros = document.querySelector("#filtro-categorias");
const buscador = document.querySelector("#campo-busqueda");
const estadoCatalogo = document.querySelector("#estado-catalogo");
const indicadorCarga = document.querySelector("#carga-catalogo");
const mensajeError = document.querySelector("#error-catalogo");
const botonReintentar = document.querySelector("#reintentar-carga");
const mensajeSinResultados = document.querySelector("#sin-resultados");
const botonReiniciarFiltros = document.querySelector("#reiniciar-filtros");
const contadorCarrito = document.querySelector("#cuenta-carrito");

let productos = [];
let categoriaElegida = "todos";
let textoBusqueda = "";
let carrito;

const formatearPrecio = (precio) => new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0
}).format(precio || 0);

const mostrarAviso = (mensaje) => {
  if (window.Toastify) {
    window.Toastify({ text: mensaje, duration: 2500, gravity: "bottom", position: "right" }).showToast();
  } else {
    estadoCatalogo.textContent = mensaje;
  }
};

const crearTarjeta = ({ id, nombre, bodega, cepa, categoria, descripcion, precio, imagen, etiqueta }) => `
  <article class="tarjeta-producto">
    <div class="imagen-producto">
      <span class="etiqueta-producto">${etiqueta}</span>
      <img class="botella-producto" src="${imagen}" alt="Botella de ${nombre}">
    </div>
    <div class="datos-producto">
      <p class="bodega-producto">${bodega} · ${categoria === "naranjo" ? "Naranjo" : categoria === "blanco" ? "Blanco" : "Tinto"}</p>
      <div class="fila-nombre-producto">
        <h3 class="nombre-producto">${nombre}</h3>
        <span class="precio-producto">${formatearPrecio(precio)}</span>
      </div>
      <p class="cepa-producto">${cepa}</p>
      <p class="descripcion-producto">${descripcion}</p>
      <button class="boton-agregar" type="button" data-id-producto="${id}">Sumar al carrito +</button>
    </div>
  </article>
`;

const mostrarCatalogo = () => {
  const texto = textoBusqueda.toLowerCase();
  const productosFiltrados = productos.filter(({ nombre, bodega, cepa, categoria }) => {
    const coincideCategoria = categoriaElegida === "todos" || categoria === categoriaElegida;
    const informacion = `${nombre} ${bodega} ${cepa} ${categoria}`.toLowerCase();
    return coincideCategoria && informacion.includes(texto);
  });

  rejilla.innerHTML = productosFiltrados.map(crearTarjeta).join("");
  mensajeSinResultados.hidden = productosFiltrados.length > 0;
  estadoCatalogo.textContent = `${productosFiltrados.length} vinos para descubrir`;
};

const cargarCatalogo = async () => {
  rejilla.hidden = true;
  indicadorCarga.hidden = false;
  mensajeError.hidden = true;

  try {
    const respuesta = await fetch("assets/data/catalogo.json");
    if (!respuesta.ok) throw new Error("No se pudo cargar el catálogo.");

    productos = await respuesta.json();
    carrito = crearCarrito(productos, (cantidad) => {
      contadorCarrito.textContent = cantidad;
    }, mostrarAviso);
    rejilla.hidden = false;
    mostrarCatalogo();
  } catch {
    mensajeError.hidden = false;
    estadoCatalogo.textContent = "No pudimos cargar los vinos. Volvé a intentarlo.";
  } finally {
    indicadorCarga.hidden = true;
  }
};

filtros.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-categoria]");
  if (!boton) return;

  categoriaElegida = boton.dataset.categoria || "todos";
  filtros.querySelectorAll("[data-categoria]").forEach((filtro) => {
    filtro.classList.toggle("seleccionado", filtro === boton);
  });
  mostrarCatalogo();
});

buscador.addEventListener("input", () => {
  textoBusqueda = buscador.value || "";
  mostrarCatalogo();
});

rejilla.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-id-producto]");
  if (!boton) return;

  const productoElegido = productos.find(({ id }) => id === boton.dataset.idProducto);
  carrito.agregarProducto(productoElegido.id);
  mostrarAviso(`${productoElegido.nombre} se sumó al carrito.`);
});

botonReiniciarFiltros.addEventListener("click", () => {
  categoriaElegida = "todos";
  textoBusqueda = "";
  buscador.value = "";
  filtros.querySelectorAll("[data-categoria]").forEach((filtro) => {
    filtro.classList.toggle("seleccionado", filtro.dataset.categoria === "todos");
  });
  mostrarCatalogo();
});

botonReintentar.addEventListener("click", cargarCatalogo);
cargarCatalogo();
