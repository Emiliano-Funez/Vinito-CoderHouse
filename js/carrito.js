const claveCarrito = "carritoVinito";
const claveUltimoPedido = "ultimoPedidoVinito";
const costoEnvio = 2000;

const formatearPrecio = (precio) => new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0
}).format(precio || 0);

export const crearCarrito = (productos, actualizarContador, mostrarAviso) => {
  const panel = document.querySelector("#panel-carrito");
  const fondo = document.querySelector("#fondo-carrito");
  const lista = document.querySelector("#productos-carrito");
  const carritoVacio = document.querySelector("#carrito-vacio");
  const resumen = document.querySelector("#resumen-carrito");
  const formulario = document.querySelector("#formulario-compra");
  const carrito = {};
  const metodoEntrega = document.querySelector("#metodo-entrega");

  try {
    const carritoGuardado = JSON.parse(localStorage.getItem(claveCarrito) || "{}");
    Object.assign(carrito, carritoGuardado);
  } catch {
    localStorage.removeItem(claveCarrito);
  }

  const calcularSubtotal = () => productos
    .filter(({ id }) => carrito[id])
    .reduce((subtotal, { id, precio }) => subtotal + precio * carrito[id], 0);

  const calcularCantidad = () => Object.values(carrito).reduce((total, cantidad) => total + cantidad, 0);

  const actualizarCarrito = () => {
    let contenido = "";

    Object.entries(carrito).forEach(([idProducto, cantidad]) => {
      const producto = productos.find(({ id }) => id === idProducto);
      if (!producto) return;

      contenido += `
        <article class="articulo-carrito">
          <div class="imagen-articulo-carrito"><img src="${producto.imagen}" alt=""></div>
          <div class="datos-articulo-carrito">
            <p class="bodega-articulo-carrito">${producto.bodega}</p>
            <h3 class="nombre-articulo-carrito">${producto.nombre}</h3>
            <span class="precio-articulo-carrito">${formatearPrecio(producto.precio)} cada botella</span>
            <div class="cantidad-articulo-carrito">
              <button class="boton-cantidad" type="button" data-accion="restar" data-id-producto="${idProducto}">−</button>
              <span>${cantidad}</span>
              <button class="boton-cantidad" type="button" data-accion="sumar" data-id-producto="${idProducto}">+</button>
              <button class="quitar-articulo" type="button" data-accion="quitar" data-id-producto="${idProducto}">Quitar</button>
            </div>
          </div>
          <strong class="total-articulo-carrito">${formatearPrecio(producto.precio * cantidad)}</strong>
        </article>
      `;
    });

    const subtotal = calcularSubtotal();
    const envio = metodoEntrega.value === "envio" ? costoEnvio : 0;

    lista.innerHTML = contenido;
    carritoVacio.hidden = calcularCantidad() > 0;
    resumen.hidden = calcularCantidad() === 0;
    document.querySelector("#subtotal-carrito").textContent = formatearPrecio(subtotal);
    document.querySelector("#costo-envio").textContent = envio === 0 ? "Sin cargo" : formatearPrecio(envio);
    document.querySelector("#total-carrito").textContent = formatearPrecio(subtotal + envio);
    document.querySelector("#total-compra").textContent = formatearPrecio(subtotal + envio);
    actualizarContador(calcularCantidad());
  };

  const guardarCarrito = () => {
    if (Object.keys(carrito).length === 0) {
      localStorage.removeItem(claveCarrito);
    } else {
      localStorage.setItem(claveCarrito, JSON.stringify(carrito));
    }
    actualizarCarrito();
  };

  const mostrarVista = (vista) => {
    document.querySelector("#vista-carrito").hidden = vista !== "carrito";
    formulario.hidden = vista !== "compra";
    document.querySelector("#confirmacion-compra").hidden = vista !== "confirmacion";
  };

  const abrirCarrito = () => {
    panel.hidden = false;
    fondo.hidden = false;
    panel.classList.add("abierto");
    mostrarVista("carrito");
  };

  const cerrarCarrito = () => {
    panel.classList.remove("abierto");
    panel.hidden = true;
    fondo.hidden = true;
  };

  const vaciarCarrito = () => {
    Object.keys(carrito).forEach((idProducto) => delete carrito[idProducto]);
    localStorage.removeItem(claveCarrito);
    actualizarCarrito();
  };

  document.querySelector("#abrir-carrito").addEventListener("click", abrirCarrito);
  document.querySelector("#cerrar-carrito").addEventListener("click", cerrarCarrito);
  fondo.addEventListener("click", cerrarCarrito);
  document.querySelector("#volver-seleccion").addEventListener("click", () => {
    cerrarCarrito();
    document.querySelector("#seleccion").scrollIntoView();
  });
  document.querySelector("#seguir-comprando").addEventListener("click", () => {
    cerrarCarrito();
    document.querySelector("#seleccion").scrollIntoView();
  });
  document.querySelector("#iniciar-compra").addEventListener("click", () => mostrarVista("compra"));
  document.querySelector("#volver-carrito").addEventListener("click", () => mostrarVista("carrito"));
  document.querySelector("#vaciar-carrito").addEventListener("click", () => {
    vaciarCarrito();
    mostrarAviso("Vaciamos tu carrito.");
  });

  lista.addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-accion]");
    if (!boton) return;

    const idProducto = boton.dataset.idProducto;
    const accion = boton.dataset.accion;
    if (accion === "sumar") carrito[idProducto] += 1;
    if (accion === "restar" && carrito[idProducto] > 1) carrito[idProducto] -= 1;
    if (accion === "quitar" || (accion === "restar" && carrito[idProducto] === 1)) delete carrito[idProducto];
    guardarCarrito();
  });

  metodoEntrega.addEventListener("change", actualizarCarrito);

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(formulario).entries());
    const subtotal = calcularSubtotal();
    const envio = datos.metodoEntrega === "envio" ? costoEnvio : 0;
    const pedido = {
      nombre: datos.nombreCliente,
      correo: datos.correoCliente,
      telefono: datos.telefonoCliente,
      direccion: datos.direccionCliente,
      entrega: datos.metodoEntrega,
      pago: datos.metodoPago,
      productos: { ...carrito },
      total: subtotal + envio
    };

    localStorage.setItem(claveUltimoPedido, JSON.stringify(pedido));
    document.querySelector("#texto-confirmacion").textContent = `¡Gracias, ${pedido.nombre}! Vamos a escribirte a ${pedido.correo} para coordinar la compra.`;
    document.querySelector("#resumen-confirmacion").textContent = `Compraste ${calcularCantidad()} botellas. Total: ${formatearPrecio(pedido.total)}.`;
    vaciarCarrito();
    formulario.reset();
    mostrarVista("confirmacion");
    mostrarAviso("Tu compra quedó confirmada.");
  });

  actualizarCarrito();

  return {
    agregarProducto: (idProducto) => {
      carrito[idProducto] = (carrito[idProducto] || 0) + 1;
      guardarCarrito();
    }
  };
};
