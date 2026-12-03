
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


let registros = [];

async function inicializar() {

    fecha_entrada.value = obtenerFechaActual();

    await cargarVehiculos();

    await consultarRegistros();
}

// EVENTOS

// Registros
formRegistro.addEventListener("submit", function(event) {
    event.preventDefault();
    guardarRegistro();
});

formBusqueda.addEventListener("submit", function(event) {
    event.preventDefault();
    consultarRegistros();
});

btnMostrarTodos.addEventListener("click", function() {

    formBusqueda.reset();

    consultarRegistros();
});

btnCancelar.addEventListener("click", function() {
    limpiarFormulario();
});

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

// FUNCIONES


function obtenerFechaActual() {

    const fecha = new Date();

    fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());

    return fecha.toISOString().slice(0, 16);
}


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

    vehiculo_id.innerHTML = `
        <option value="">Seleccione un vehículo</option>
    `;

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

    registros = data || [];

    const criterio = criterioBusqueda.value;
    const valor = valorBusqueda.value.trim().toLowerCase();
    const fecha = fechaBusqueda.value;
    const estado = estadoBusqueda.value;

    const registrosFiltrados = registros.filter(function(registro) {

        const vehiculo = registro.vehiculos;
        const usuario = vehiculo?.usuarios;

        const nombreUsuario = usuario
            ? `${usuario.nombre} ${usuario.apellido}`.toLowerCase()
            : "";

        const placa = vehiculo?.placa?.toLowerCase() || "";

        const espacioRegistro = registro.espacio.toLowerCase();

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

        let coincideFecha = true;

        if (fecha !== "") {

            const fechaRegistro = convertirFechaLocal(
                registro.fecha_entrada
            ).substring(0, 10);

            coincideFecha = fechaRegistro === fecha;
        }

        let coincideEstado = true;

        if (estado !== "") {
            coincideEstado = estadoRegistro === estado;
        }

        return coincideBusqueda && coincideFecha && coincideEstado;
    });


    tbodyRegistros.innerHTML = "";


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

        const btnEditar = document.createElement("button");
        btnEditar.textContent = "Modificar";
        btnEditar.classList.add("btn", "btnEditar");
        btnEditar.setAttribute("data-id", registro.id);
        btnEditar.setAttribute("data-accion", "editar");
        btnEditar.type = "button";

        const btnEliminar = document.createElement("button");
        btnEliminar.textContent = "Eliminar";
        btnEliminar.classList.add("btn", "btnEliminar");
        btnEliminar.setAttribute("data-id", registro.id);
        btnEliminar.setAttribute("data-accion", "eliminar");
        btnEliminar.type = "button";

        tdAcciones.appendChild(btnEditar);
        tdAcciones.appendChild(btnEliminar);

        fila.appendChild(tdAcciones);

        tbodyRegistros.appendChild(fila);
    });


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

    if (txtId.value !== "") {

        resultado = await supabase
            .from("registros")
            .update(datosRegistro)
            .eq("id", Number(txtId.value));

    } else {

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


    limpiarFormulario();

    await consultarRegistros();
}

async function modificarRegistro(id) {

    const registro = registros.find(function(item) {
        return item.id === id;
    });

    if (!registro) {
        return;
    }

    await cargarVehiculos(registro.vehiculo_id);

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
