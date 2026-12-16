
"use strict";

// CLASE 8 - CONTROL DE GASTOS 4.0

const categorias = {
  alimentacion: "Alimentación",
  transporte: "Transporte",
  vivienda: "Vivienda",
  entretenimiento: "Entretenimiento",
  salud: "Salud",
  otros: "Otros"
};

const $ = id => document.getElementById(id);

// Elementos HTML
const formulario = $("formulario");
const descripcion = $("descripcion");
const cantidad = $("cantidad");
const fecha = $("fecha");
const tipo = $("tipo");
const categoria = $("categoria");

const mesConsulta = $("mes-consulta");
const busqueda = $("busqueda");
const filtroTipo = $("filtro-tipo");
const filtroCategoria = $("filtro-categoria");

const lista = $("lista-movimientos");
const contador = $("contador");
const estadisticas = $("estadisticas");

const saldoElemento = $("saldo");
const ingresosElemento = $("ingresos");
const gastosElemento = $("gastos");

const tituloFormulario = $("titulo-formulario");
const botonGuardar = $("boton-guardar");
const botonCancelar = $("boton-cancelar");

const formularioPresupuesto = $("formulario-presupuesto");
const presupuestoInput = $("presupuesto");
const textoPresupuesto = $("texto-presupuesto");
const barraPresupuesto = $("barra-presupuesto");
const botonExportar = $("exportar-csv");

// Obtener fecha local en formato AAAA-MM-DD
function fechaHoy() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
}

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }

  const [a, m, d] = valor.split("-").map(Number);
  const fechaUTC = new Date(Date.UTC(a, m - 1, d));

  return (
    fechaUTC.getUTCFullYear() === a &&
    fechaUTC.getUTCMonth() + 1 === m &&
    fechaUTC.getUTCDate() === d
  );
}

function formatoDinero(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 2
  }).format(valor);
}

// Recuperar los movimientos de clases anteriores
function cargarMovimientos() {
  try {
    const guardados = localStorage.getItem("movimientos");

    if (guardados === null) return [];

    const datos = JSON.parse(guardados);
    if (!Array.isArray(datos)) return [];

    return datos.filter(m =>
      m !== null &&
      typeof m === "object" &&
      Number.isSafeInteger(m.id) &&
      m.id > 0 &&
      typeof m.descripcion === "string" &&
      Number.isFinite(m.cantidad) &&
      m.cantidad > 0 &&
      ["ingreso", "gasto"].includes(m.tipo)
    ).map(m => ({
      id: m.id,
      descripcion: m.descripcion,
      cantidad: m.cantidad,
      tipo: m.tipo,
      categoria: Object.hasOwn(categorias, m.categoria)
        ? m.categoria
        : "otros",
      fecha: fechaValida(m.fecha)
        ? m.fecha
        : fechaHoy()
    }));

  } catch (error) {
    console.error("Error recuperando datos:", error);
    alert("No fue posible recuperar los movimientos.");
    return [];
  }
}

let movimientos = cargarMovimientos();
let idEnEdicion = null;

// Guardar datos y detectar errores
function guardar(clave, datos) {
  try {
    localStorage.setItem(clave, JSON.stringify(datos));
    return true;
  } catch (error) {
    console.error("Error de almacenamiento:", error);
    alert("No fue posible guardar la información.");
    return false;
  }
}

// Cargar presupuestos de cada mes
function cargarPresupuestos() {
  try {
    const datos = JSON.parse(
      localStorage.getItem("presupuestos") || "{}"
    );

    if (!datos || typeof datos !== "object" ||
        Array.isArray(datos)) return {};

    return datos;
  } catch (error) {
    console.error(error);
    return {};
  }
}

let presupuestos = cargarPresupuestos();

// Establecer mes y fecha iniciales
mesConsulta.value = fechaHoy().slice(0, 7);
fecha.value = fechaHoy();

// Movimientos correspondientes al mes
function movimientosDelMes() {
  return movimientos.filter(m =>
    m.fecha.startsWith(mesConsulta.value)
  );
}

// Movimientos del mes que cumplen los filtros
function obtenerFiltrados() {
  const texto = busqueda.value.trim().toLocaleLowerCase("es");
  const seleccionTipo = filtroTipo.value;
  const seleccionCategoria = filtroCategoria.value;

  return movimientosDelMes().filter(m => {
    const coincideTexto = m.descripcion
      .toLocaleLowerCase("es")
      .includes(texto);

    const coincideTipo =
      seleccionTipo === "todos" ||
      m.tipo === seleccionTipo;

    const coincideCategoria =
      seleccionCategoria === "todas" ||
      m.categoria === seleccionCategoria;

    return coincideTexto &&
      coincideTipo &&
      coincideCategoria;
  }).sort((a, b) =>
    b.fecha.localeCompare(a.fecha) || b.id - a.id
  );
}

// 1. Actualizar resumen mensual
function actualizarResumen() {
  const datos = movimientosDelMes();

  const ingresos = datos
    .filter(m => m.tipo === "ingreso")
    .reduce((suma, m) => suma + m.cantidad, 0);

  const gastos = datos
    .filter(m => m.tipo === "gasto")
    .reduce((suma, m) => suma + m.cantidad, 0);

  saldoElemento.textContent =
    formatoDinero(ingresos - gastos);

  ingresosElemento.textContent =
    formatoDinero(ingresos);

  gastosElemento.textContent =
    formatoDinero(gastos);

  return gastos;
}

// 2. Actualizar presupuesto
function actualizarPresupuesto(gastos) {
  const mes = mesConsulta.value;
  const limite = Number(presupuestos[mes]) || 0;

  presupuestoInput.value = limite > 0 ? limite : "";

  if (limite <= 0) {
    textoPresupuesto.textContent =
      "Todavía no has definido un presupuesto para este mes.";

    barraPresupuesto.style.width = "0%";
    return;
  }

  const porcentaje = (gastos / limite) * 100;
  const restante = limite - gastos;

  textoPresupuesto.textContent =
    `Gastado: ${formatoDinero(gastos)} de ` +
    `${formatoDinero(limite)} ` +
    `(${porcentaje.toFixed(1)}%). ` +
    (restante >= 0
      ? `Disponible: ${formatoDinero(restante)}.`
      : `Excedido: ${formatoDinero(-restante)}.`);

  barraPresupuesto.style.width =
    Math.min(porcentaje, 100) + "%";

  barraPresupuesto.style.backgroundColor =
    porcentaje >= 100 ? "#dc2626" : "#168b73";
}

// 3. Estadísticas por categoría
function actualizarEstadisticas() {
  estadisticas.replaceChildren();

  const totales = {};

  Object.keys(categorias).forEach(clave => {
    totales[clave] = 0;
  });

  movimientosDelMes().forEach(m => {
    if (m.tipo === "gasto") {
      totales[m.categoria] += m.cantidad;
    }
  });

  const maximo = Math.max(
    0, ...Object.values(totales)
  );

  if (maximo === 0) {
    estadisticas.textContent =
      "No hay gastos para este período.";
    return;
  }

  Object.keys(categorias).forEach(clave => {
    const total = totales[clave];
    if (total <= 0) return;

    const fila = document.createElement("div");
    fila.className = "fila-estadistica";

    const encabezado = document.createElement("div");
    encabezado.className = "encabezado-estadistica";

    const nombre = document.createElement("span");
    nombre.textContent = categorias[clave];

    const valor = document.createElement("strong");
    valor.textContent = formatoDinero(total);

    encabezado.append(nombre, valor);

    const fondo = document.createElement("div");
    fondo.className = "barra-fondo";

    const barra = document.createElement("div");
    barra.className = "barra-progreso";
    barra.style.width = (total / maximo * 100) + "%";

    fondo.appendChild(barra);
    fila.append(encabezado, fondo);

    estadisticas.appendChild(fila);
  });
}

// 4. Mostrar historial
function mostrarMovimientos() {
  lista.replaceChildren();

  const filtrados = obtenerFiltrados();

  contador.textContent =
    `Mostrando ${filtrados.length} de ` +
    `${movimientosDelMes().length} movimientos del mes`;

  if (filtrados.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No hay movimientos para mostrar.";
    lista.appendChild(li);
    return;
  }

  filtrados.forEach(m => {
    const li = document.createElement("li");

    const detalle = document.createElement("div");
    detalle.className = "detalle-movimiento";

    const titulo = document.createElement("strong");
    titulo.textContent = m.descripcion;

    const subtitulo = document.createElement("small");
    subtitulo.textContent =
      `${m.fecha} · ${categorias[m.categoria]}`;

    detalle.append(titulo, subtitulo);

    const valor = document.createElement("strong");
    valor.className = m.tipo === "ingreso"
      ? "valor-ingreso"
      : "valor-gasto";

    valor.textContent =
      (m.tipo === "ingreso" ? "+" : "-") +
      formatoDinero(m.cantidad);

    const acciones = document.createElement("div");
    acciones.className = "acciones";

    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "boton-editar";
    editar.textContent = "Editar";
    editar.onclick = () => editarMovimiento(m.id);

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "boton-eliminar";
    eliminar.textContent = "Eliminar";
    eliminar.onclick = () => eliminarMovimiento(m.id);

    acciones.append(editar, eliminar);
    li.append(detalle, valor, acciones);
    lista.appendChild(li);
  });
}

// 5. Refrescar todas las secciones
function actualizarPantalla() {
  const gastos = actualizarResumen();
  actualizarPresupuesto(gastos);
  actualizarEstadisticas();
  mostrarMovimientos();
}

// 1. Cancelar edición
function cancelarEdicion() {
  idEnEdicion = null;
  formulario.reset();

  fecha.value = fechaHoy();
  tituloFormulario.textContent = "Registrar movimiento";
  botonGuardar.textContent = "Agregar movimiento";
  botonCancelar.hidden = true;
}

// 2. Editar un movimiento
function editarMovimiento(id) {
  const m = movimientos.find(item => item.id === id);
  if (!m) return;

  idEnEdicion = id;

  descripcion.value = m.descripcion;
  cantidad.value = m.cantidad;
  fecha.value = m.fecha;
  tipo.value = m.tipo;
  categoria.value = m.categoria;

  tituloFormulario.textContent = "Editar movimiento";
  botonGuardar.textContent = "Guardar cambios";
  botonCancelar.hidden = false;

  formulario.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  descripcion.focus();
}

// 3. Eliminar un movimiento
function eliminarMovimiento(id) {
  if (!confirm("¿Eliminar este movimiento?")) return;

  const nuevos = movimientos.filter(m => m.id !== id);

  if (!guardar("movimientos", nuevos)) return;

  movimientos = nuevos;

  if (idEnEdicion === id) {
    cancelarEdicion();
  }

  actualizarPantalla();
}

// 4. Registrar o editar
formulario.addEventListener("submit", evento => {
  evento.preventDefault();

  const texto = descripcion.value.trim();
  const valor = Number(cantidad.value);
  const fechaNueva = fecha.value;
  const tipoNuevo = tipo.value;
  const categoriaNueva = categoria.value;

  if (
    !texto ||
    texto.length > 100 ||
    cantidad.value.trim() === "" ||
    !Number.isFinite(valor) ||
    valor <= 0 ||
    !fechaValida(fechaNueva) ||
    !["ingreso", "gasto"].includes(tipoNuevo) ||
    !Object.hasOwn(categorias, categoriaNueva)
  ) {
    alert("Por favor, revisa los datos.");
    return;
  }

  let nuevos;

  if (idEnEdicion === null) {
    const siguienteId = movimientos.reduce(
      (max, m) => Math.max(max, m.id), 0
    ) + 1;

    nuevos = [...movimientos, {
      id: siguienteId,
      descripcion: texto,
      cantidad: valor,
      fecha: fechaNueva,
      tipo: tipoNuevo,
      categoria: categoriaNueva
    }];
  } else {
    nuevos = movimientos.map(m =>
      m.id === idEnEdicion
        ? {
            ...m,
            descripcion: texto,
            cantidad: valor,
            fecha: fechaNueva,
            tipo: tipoNuevo,
            categoria: categoriaNueva
          }
        : m
    );
  }

  if (!guardar("movimientos", nuevos)) return;

  movimientos = nuevos;
  mesConsulta.value = fechaNueva.slice(0, 7);

  cancelarEdicion();
  actualizarPantalla();
});

// 5. Guardar presupuesto mensual
formularioPresupuesto.addEventListener("submit", evento => {
  evento.preventDefault();

  const limite = Number(presupuestoInput.value);

  if (!Number.isFinite(limite) || limite <= 0) {
    alert("El presupuesto debe ser mayor que cero.");
    return;
  }

  const nuevos = {
    ...presupuestos,
    [mesConsulta.value]: limite
  };

  if (!guardar("presupuestos", nuevos)) return;

  presupuestos = nuevos;
  actualizarPantalla();
});

// 6. Filtros
mesConsulta.addEventListener("change", actualizarPantalla);
busqueda.addEventListener("input", mostrarMovimientos);
filtroTipo.addEventListener("change", mostrarMovimientos);
filtroCategoria.addEventListener("change", mostrarMovimientos);
botonCancelar.addEventListener("click", cancelarEdicion);

// 7. Preparar celdas CSV
function celdaCSV(valor) {
  let texto = String(valor);

  // Evitar que una descripción sea interpretada
  // como fórmula al abrir el CSV en una hoja de cálculo.
  if (/^[\s]*[=+\-@]/.test(texto)) {
    texto = "'" + texto;
  }

  return '"' + texto.replace(/"/g, '""') + '"';
}

// 8. Exportar movimientos filtrados
botonExportar.addEventListener("click", () => {
  const datos = obtenerFiltrados();

  if (datos.length === 0) {
    alert("No hay movimientos para exportar.");
    return;
  }

  const filas = [
    ["Fecha", "Descripción", "Tipo", "Categoría", "Cantidad"]
  ];

  datos.forEach(m => {
    filas.push([
      m.fecha,
      m.descripcion,
      m.tipo,
      categorias[m.categoria],
      m.cantidad.toFixed(2).replace(".", ",")
    ]);
  });

  const csv = "sep=;\r\n" + filas.map(fila =>
    fila.map(celdaCSV).join(";")
  ).join("\r\n");

  const archivo = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");

  enlace.href = url;
  enlace.download =
    `movimientos_${mesConsulta.value}.csv`;

  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// 9. Inicializar la aplicación
actualizarPantalla();
