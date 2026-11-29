
import { supabase } from "./supabase.js";

const formRegistro = document.getElementById("formRegistro");
const txtId = document.getElementById("txtId");

const vehiculo_id = document.getElementById("vehiculo_id");
const espacio = document.getElementById("espacio");
const fecha_entrada = document.getElementById("fecha_entrada");
const fecha_salida = document.getElementById("fecha_salida");
const observaciones = document.getElementById("observaciones");

const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");

const formBusqueda = document.getElementById("formBusqueda");
const criterioBusqueda = document.getElementById("criterioBusqueda");
const valorBusqueda = document.getElementById("valorBusqueda");
const fechaBusqueda = document.getElementById("fechaBusqueda");
const estadoBusqueda = document.getElementById("estadoBusqueda");
const btnMostrarTodos = document.getElementById("btnMostrarTodos");

const tbodyRegistros = document.getElementById("tbodyRegistros");

// Variable para almacenar los registros consultados
let registros = [];

async function inicializar() {

    // Colocar la fecha y hora actual como valor inicial
    fecha_entrada.value = obtenerFechaActual();

    // Cargar los vehículos disponibles
    await cargarVehiculos();

    // Consultar el historial de registros
    await consultarRegistros();
}

// ==========================================
// EVENTOS
// ==========================================

// Registrar un ingreso o guardar modificaciones
formRegistro.addEventListener("submit", function(event) {
    event.preventDefault();
    guardarRegistro();
});

// Buscar registros
formBusqueda.addEventListener("submit", function(event) {
    event.preventDefault();
    consultarRegistros();
});

// Mostrar todos los registros
btnMostrarTodos.addEventListener("click", function() {

    formBusqueda.reset();

    consultarRegistros();
});

// Cancelar el formulario
btnCancelar.addEventListener("click", function() {
    limpiarFormulario();
});

// Detectar los botones de editar y eliminar
tbodyRegistros.addEventListener("click", function(event) {

    const boton = event.target.closest("button");

    if (!boton) {
        return;
    }

    const id = Number(boton.dataset.id);

    if (boton.dataset.accion === "editar") {
        modificarRegistro(id);
    }

    if (boton.dataset.accion === "eliminar") {
        eliminarRegistro(id);
    }
});

// ==========================================
// FUNCIONES
// ==========================================

// Obtener la fecha y hora actual en formato datetime-local
function obtenerFechaActual() {

    const fecha = new Date();

    fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());

    return fecha.toISOString().slice(0, 16);
}


// Convertir una fecha de Supabase a formato datetime-local
function convertirFechaLocal(fecha) {

    if (!fecha) {
        return "";
    }

    const fechaLocal = new Date(fecha);

    fechaLocal.setMinutes(
        fechaLocal.getMinutes() - fechaLocal.getTimezoneOffset()
    );

    return fechaLocal.toISOString().slice(0, 16);
}


// Mostrar una fecha con formato legible
function mostrarFecha(fecha) {

    if (!fecha) {
        return "-";
    }

    return new Date(fecha).toLocaleString("es-CR", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

async function cargarVehiculos(idSeleccionado = "") {

    const { data, error } = await supabase
        .from("vehiculos")
        .select(`
            id,
            placa,
            marca,
            modelo,
            usuarios (
                nombre,
                apellido
            )
        `)
        .order("placa", { ascending: true });

    if (error) {

        console.error("Error al cargar vehículos:", error);

        Swal.fire(
            "Error",
            "No se pudieron cargar los vehículos.",
            "error"
        );

        return;
    }

    // Limpiar las opciones anteriores
    vehiculo_id.innerHTML = `
        <option value="">Seleccione un vehículo</option>
    `;

    // Agregar los vehículos al selector
    data.forEach(function(vehiculo) {

        const usuario = vehiculo.usuarios;

        const nombreUsuario = usuario
            ? `${usuario.nombre} ${usuario.apellido}`
            : "Usuario no disponible";

        const opcion = document.createElement("option");

        opcion.value = vehiculo.id;

        opcion.textContent =
            `${vehiculo.placa} - ${vehiculo.marca} (${nombreUsuario})`;

        vehiculo_id.appendChild(opcion);
    });

    // Seleccionar el vehículo cuando se está editando
    if (idSeleccionado) {
        vehiculo_id.value = idSeleccionado;
    }
}

async function consultarRegistros() {

    const { data, error } = await supabase
        .from("registros")
        .select(`
            id,
            vehiculo_id,
            espacio,
            fecha_entrada,
            fecha_salida,
            observaciones,
            vehiculos (
                placa,
                marca,
                usuarios (
                    nombre,
                    apellido
                )
            )
        `)
        .order("fecha_entrada", { ascending: false });

    if (error) {

        console.error("Error al consultar registros:", error);

        Swal.fire(
            "Error",
            "No se pudo consultar el historial de registros.",
            "error"
        );

        return;
    }

    // Guardar los registros obtenidos
    registros = data || [];

    // Obtener los filtros de búsqueda
    const criterio = criterioBusqueda.value;
    const valor = valorBusqueda.value.trim().toLowerCase();
    const fecha = fechaBusqueda.value;
    const estado = estadoBusqueda.value;

    // Aplicar los filtros
    const registrosFiltrados = registros.filter(function(registro) {

        const vehiculo = registro.vehiculos;
        const usuario = vehiculo?.usuarios;

        const nombreUsuario = usuario
            ? `${usuario.nombre} ${usuario.apellido}`.toLowerCase()
            : "";

        const placa = vehiculo?.placa?.toLowerCase() || "";

        const espacioRegistro = registro.espacio.toLowerCase();

        // Determinar el estado según la fecha de salida
        const estadoRegistro = registro.fecha_salida
            ? "Salida registrada"
            : "Sin registro de salida";

        let coincideBusqueda = true;

        if (valor !== "") {

            if (criterio === "usuario") {
                coincideBusqueda = nombreUsuario.includes(valor);
            }

            if (criterio === "placa") {
                coincideBusqueda = placa.includes(valor);
            }

            if (criterio === "espacio") {
                coincideBusqueda = espacioRegistro.includes(valor);
            }
        }

        // Comparar la fecha de entrada
        let coincideFecha = true;

        if (fecha !== "") {

            const fechaRegistro = convertirFechaLocal(
                registro.fecha_entrada
            ).substring(0, 10);

            coincideFecha = fechaRegistro === fecha;
        }

        // Comparar el estado
        let coincideEstado = true;

        if (estado !== "") {
            coincideEstado = estadoRegistro === estado;
        }

        return coincideBusqueda && coincideFecha && coincideEstado;
    });


    // Limpiar la tabla
    tbodyRegistros.innerHTML = "";


    // Mostrar los registros encontrados
    registrosFiltrados.forEach(function(registro) {

        const vehiculo = registro.vehiculos;
        const usuario = vehiculo?.usuarios;

        const nombreUsuario = usuario
            ? `${usuario.nombre} ${usuario.apellido}`
            : "Usuario no disponible";

        const placa = vehiculo?.placa || "-";
        const marca = vehiculo?.marca || "-";

        const estadoRegistro = registro.fecha_salida
            ? "Salida registrada"
            : "Sin registro de salida";

        const fila = document.createElement("tr");

        const datos = [
            nombreUsuario,
            registro.espacio,
            placa,
            marca,
            mostrarFecha(registro.fecha_entrada),
            mostrarFecha(registro.fecha_salida),
            estadoRegistro
        ];

        datos.forEach(function(dato) {

            const celda = document.createElement("td");

            celda.textContent = dato;

            fila.appendChild(celda);
        });

        const tdAcciones = document.createElement("td");

        // Botón Modificar
        const btnEditar = document.createElement("button");
        btnEditar.textContent = "Modificar";
        btnEditar.classList.add("btn", "btnEditar");
        btnEditar.setAttribute("data-id", registro.id);
        btnEditar.setAttribute("data-accion", "editar");
        btnEditar.type = "button";

        // Botón Eliminar
        const btnEliminar = document.createElement("button");
        btnEliminar.textContent = "Eliminar";
        btnEliminar.classList.add("btn", "btnEliminar");
        btnEliminar.setAttribute("data-id", registro.id);
        btnEliminar.setAttribute("data-accion", "eliminar");
        btnEliminar.type = "button";

        // Agregar los botones a la celda
        tdAcciones.appendChild(btnEditar);
        tdAcciones.appendChild(btnEliminar);

        fila.appendChild(tdAcciones);

        tbodyRegistros.appendChild(fila);
    });


    // Mostrar un mensaje si no hay resultados
    if (registrosFiltrados.length === 0) {

        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 8;
        celda.textContent = "No se encontraron registros.";

        fila.appendChild(celda);
        tbodyRegistros.appendChild(fila);
    }
}

async function guardarRegistro() {

    // Obtener los valores del formulario
    const idVehiculo = Number(vehiculo_id.value);

    const datosRegistro = {

        vehiculo_id: idVehiculo,

        espacio: espacio.value.trim().toUpperCase(),

        fecha_entrada: fecha_entrada.value
            ? new Date(fecha_entrada.value).toISOString()
            : null,

        fecha_salida: fecha_salida.value
            ? new Date(fecha_salida.value).toISOString()
            : null,

        observaciones: observaciones.value.trim() || null
    };


    // Validar los campos obligatorios
    if (
        !idVehiculo ||
        !datosRegistro.espacio ||
        !datosRegistro.fecha_entrada
    ) {

        Swal.fire(
            "Atención",
            "Complete el vehículo, el espacio y la fecha de entrada.",
            "warning"
        );

        return;
    }


    // Validar que la salida sea posterior a la entrada
    if (
        datosRegistro.fecha_salida &&
        new Date(datosRegistro.fecha_salida) <=
        new Date(datosRegistro.fecha_entrada)
    ) {

        Swal.fire(
            "Atención",
            "La fecha de salida debe ser posterior a la fecha de entrada.",
            "warning"
        );

        return;
    }


    let resultado;

    // Si existe un ID, se actualiza el registro
    if (txtId.value !== "") {

        resultado = await supabase
            .from("registros")
            .update(datosRegistro)
            .eq("id", Number(txtId.value));

    } else {

        // Si no existe un ID, se registra un nuevo ingreso
        resultado = await supabase
            .from("registros")
            .insert([datosRegistro]);
    }


    if (resultado.error) {

        console.error("Error al guardar registro:", resultado.error);

        Swal.fire(
            "Error",
            "No se pudo guardar el registro.",
            "error"
        );

        return;
    }


    Swal.fire(
        "Correcto",
        txtId.value !== ""
            ? "El registro fue actualizado."
            : "El ingreso fue registrado correctamente.",
        "success"
    );


    // Limpiar el formulario y actualizar la tabla
    limpiarFormulario();

    await consultarRegistros();
}

async function modificarRegistro(id) {

    // Buscar el registro seleccionado
    const registro = registros.find(function(item) {
        return item.id === id;
    });

    if (!registro) {
        return;
    }

    // Cargar los vehículos y seleccionar el correspondiente
    await cargarVehiculos(registro.vehiculo_id);

    // Colocar los datos en el formulario
    txtId.value = registro.id;

    vehiculo_id.value = registro.vehiculo_id;

    espacio.value = registro.espacio;

    fecha_entrada.value = convertirFechaLocal(
        registro.fecha_entrada
    );

    fecha_salida.value = convertirFechaLocal(
        registro.fecha_salida
    );

    observaciones.value = registro.observaciones || "";

    btnGuardar.textContent = "Guardar cambios";

    // Desplazarse hasta el formulario
    formRegistro.scrollIntoView({
        behavior: "smooth"
    });
}

async function eliminarRegistro(id) {

    const confirmacion = await Swal.fire({

        title: "¿Eliminar registro?",

        text: "Esta acción eliminará el registro seleccionado.",

        icon: "warning",

        showCancelButton: true,

        confirmButtonText: "Sí, eliminar",

        cancelButtonText: "Cancelar"
    });


    if (!confirmacion.isConfirmed) {
        return;
    }


    const { error } = await supabase
        .from("registros")
        .delete()
        .eq("id", id);


    if (error) {

        console.error("Error al eliminar registro:", error);

        Swal.fire(
            "Error",
            "No se pudo eliminar el registro.",
            "error"
        );

        return;
    }


    Swal.fire(
        "Eliminado",
        "El registro fue eliminado correctamente.",
        "success"
    );


    // Si se eliminó el registro que se estaba editando, limpiar formulario
    if (Number(txtId.value) === id) {
        limpiarFormulario();
    }

    await consultarRegistros();
}

function limpiarFormulario() {

    formRegistro.reset();

    txtId.value = "";

    fecha_entrada.value = obtenerFechaActual();

    btnGuardar.textContent = "Registrar ingreso";

    vehiculo_id.value = "";
}
inicializar();
