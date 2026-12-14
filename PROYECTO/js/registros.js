
import { supabase } from "./supabase.js";

const formRegistro = document.getElementById("formRegistro");
const seccionFormulario = document.getElementById("seccionFormulario");
const txtId = document.getElementById("txtId");

const vehiculo_id = document.getElementById("vehiculo_id");
const espacio = document.getElementById("espacio");
const fecha_entrada = document.getElementById("fecha_entrada");
const fecha_salida = document.getElementById("fecha_salida");
const observaciones = document.getElementById("observaciones");

const btnRegistrar = document.getElementById("btnRegistrar");
const btnCancelar = document.getElementById("btnCancelar");

const formBusqueda = document.getElementById("formBusqueda");
const criterioBusqueda = document.getElementById("criterioBusqueda");
const valorBusqueda = document.getElementById("valorBusqueda");
const fechaBusqueda = document.getElementById("fechaBusqueda");
const estadoBusqueda = document.getElementById("estadoBusqueda");
const btnMostrarTodos = document.getElementById("btnMostrarTodos");

const tbodyRegistros = document.getElementById("tbodyRegistros");

let registros = [];
let perfilActual = null;
let esAdministrador = false;

async function inicializar() {
    const { data: { session }, error: errorSesion } = await supabase.auth.getSession();

    if (errorSesion || !session) {
        window.location.href = "login.html";
        return;
    }

    const { data: perfil, error } = await supabase
        .from("usuarios")
        .select("id,nombre,apellido,rol,estado,auth_user_id")
        .eq("auth_user_id", session.user.id)
        .single();

    if (error || !perfil) {
        await Swal.fire("Error", "No se pudo verificar el perfil del usuario.", "error");
        window.location.href = "index.html";
        return;
    }

    perfilActual = perfil;

    if (perfilActual.estado === "Inactivo") {
        await supabase.auth.signOut();
        await Swal.fire("Cuenta inactiva", "Su cuenta no tiene permiso para ingresar al sistema.", "warning");
        window.location.href = "login.html";
        return;
    }

    esAdministrador = perfilActual.rol === "Administrador";

    if (esAdministrador) {
        seccionFormulario.hidden = false;
        fecha_entrada.value = obtenerFechaActual();

        const vehiculosCargados = await cargarVehiculos();

        if (!vehiculosCargados) return;
    } else {
        seccionFormulario.hidden = true;
    }

    await consultarRegistros();
}

formRegistro.addEventListener("submit", function(event) {
    event.preventDefault();

    if (!esAdministrador) return;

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

    if (!boton || !esAdministrador) return;

    const id = Number(boton.dataset.id);

    if (boton.dataset.accion === "editar") {
        modificarRegistro(id);
    }

    if (boton.dataset.accion === "eliminar") {
        eliminarRegistro(id);
    }
});

function obtenerFechaActual() {
    const fecha = new Date();

    fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());

    return fecha.toISOString().slice(0, 16);
}

function convertirFechaLocal(fecha) {
    if (!fecha) return "";

    const fechaLocal = new Date(fecha);

    fechaLocal.setMinutes(
        fechaLocal.getMinutes() - fechaLocal.getTimezoneOffset()
    );

    return fechaLocal.toISOString().slice(0, 16);
}

function mostrarFecha(fecha) {
    if (!fecha) return "-";

    return new Date(fecha).toLocaleString("es-CR", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

async function cargarVehiculos(idSeleccionado = "") {
    if (!esAdministrador) return false;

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
        console.error(error);

        Swal.fire(
            "Error",
            "No se pudieron cargar los vehículos.",
            "error"
        );

        return false;
    }

    vehiculo_id.innerHTML = `
        <option value="">Seleccione un vehículo</option>
    `;

    (data || []).forEach(function(vehiculo) {
        const usuario = vehiculo.usuarios;

        const nombreUsuario = usuario
            ? `${usuario.nombre} ${usuario.apellido}`
            : "Usuario no disponible";

        const opcion = document.createElement("option");

        opcion.value = vehiculo.id;
        opcion.textContent = `${vehiculo.placa} - ${vehiculo.marca} (${nombreUsuario})`;

        vehiculo_id.appendChild(opcion);
    });

    if (idSeleccionado !== "") {
        vehiculo_id.value = String(idSeleccionado);
    }

    return true;
}

async function consultarRegistros() {
    let consulta = supabase
        .from("registros")
        .select(`
            id,
            vehiculo_id,
            espacio,
            fecha_entrada,
            fecha_salida,
            observaciones,
            vehiculos!inner (
                placa,
                marca,
                usuario_id,
                usuarios (
                    nombre,
                    apellido
                )
            )
        `);

    if (!esAdministrador) {
        consulta = consulta.eq(
            "vehiculos.usuario_id",
            perfilActual.id
        );
    }

    const { data, error } = await consulta.order("fecha_entrada", {
        ascending: false
    });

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
        const espacioRegistro = (registro.espacio || "").toLowerCase();

        const estadoRegistro = registro.fecha_salida
            ? "Salida registrada"
            : "Dentro del parqueo";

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

    mostrarRegistros(registrosFiltrados);
}

function mostrarRegistros(registrosMostrar) {
    tbodyRegistros.innerHTML = "";

    registrosMostrar.forEach(function(registro) {
        const vehiculo = registro.vehiculos;
        const usuario = vehiculo?.usuarios;

        const nombreUsuario = usuario
            ? `${usuario.nombre} ${usuario.apellido}`
            : "Usuario no disponible";

        const placa = vehiculo?.placa || "-";
        const marca = vehiculo?.marca || "-";

        const estadoRegistro = registro.fecha_salida
            ? "Salida registrada"
            : "Dentro del parqueo";

        const fila = document.createElement("tr");

        const datos = [
            nombreUsuario,
            registro.espacio || "-",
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

        const celdaAcciones = document.createElement("td");

        if (esAdministrador) {
            const btnEditar = document.createElement("button");
            btnEditar.textContent = "Modificar";
            btnEditar.classList.add("btn", "btnEditar");
            btnEditar.dataset.id = registro.id;
            btnEditar.dataset.accion = "editar";
            btnEditar.type = "button";

            const btnEliminar = document.createElement("button");
            btnEliminar.textContent = "Eliminar";
            btnEliminar.classList.add("btn", "btnEliminar");
            btnEliminar.dataset.id = registro.id;
            btnEliminar.dataset.accion = "eliminar";
            btnEliminar.type = "button";

            celdaAcciones.appendChild(btnEditar);
            celdaAcciones.appendChild(btnEliminar);
        }

        fila.appendChild(celdaAcciones);
        tbodyRegistros.appendChild(fila);
    });

    if (registrosMostrar.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 8;
        celda.textContent = "No se encontraron registros.";

        fila.appendChild(celda);
        tbodyRegistros.appendChild(fila);
    }
}

async function guardarRegistro() {
    if (!esAdministrador) return;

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

    if (txtId.value.trim() !== "") {
        resultado = await supabase
            .from("registros")
            .update(datosRegistro)
            .eq("id", Number(txtId.value))
            .select();
    } else {
        resultado = await supabase
            .from("registros")
            .insert([datosRegistro])
            .select();
    }

    if (resultado.error) {
        console.error(resultado.error);

        Swal.fire("Error", resultado.error.message, "error");
        return;
    }

    if (!resultado.data || resultado.data.length === 0) {
        Swal.fire(
            "Error",
            "No se pudo guardar el registro. Verifique los permisos de Supabase.",
            "error"
        );

        return;
    }

    await Swal.fire(
        "Correcto",
        txtId.value !== ""
            ? "El registro fue actualizado correctamente."
            : "El ingreso fue registrado correctamente.",
        "success"
    );

    limpiarFormulario();
    await consultarRegistros();
}

async function modificarRegistro(id) {
    if (!esAdministrador) return;

    const { data: registro, error } = await supabase
        .from("registros")
        .select("*")
        .eq("id", id)
        .single();

    if (error || !registro) {
        console.error(error);

        Swal.fire(
            "Error",
            "No se pudo obtener la información del registro.",
            "error"
        );

        return;
    }

    const vehiculosCargados = await cargarVehiculos(registro.vehiculo_id);

    if (!vehiculosCargados) return;

    txtId.value = registro.id;
    vehiculo_id.value = String(registro.vehiculo_id);
    espacio.value = registro.espacio || "";
    fecha_entrada.value = convertirFechaLocal(registro.fecha_entrada);
    fecha_salida.value = convertirFechaLocal(registro.fecha_salida);
    observaciones.value = registro.observaciones || "";

    btnRegistrar.textContent = "Guardar cambios";

    formRegistro.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

async function eliminarRegistro(id) {
    if (!esAdministrador) return;

    const confirmacion = await Swal.fire({
        title: "¿Eliminar registro?",
        text: "Esta acción eliminará el registro seleccionado.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar"
    });

    if (!confirmacion.isConfirmed) return;

    const { error } = await supabase
        .from("registros")
        .delete()
        .eq("id", id);

    if (error) {
        console.error(error);

        Swal.fire(
            "Error",
            "No se pudo eliminar el registro.",
            "error"
        );

        return;
    }

    await Swal.fire(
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
    if (!esAdministrador) return;

    formRegistro.reset();

    txtId.value = "";
    fecha_entrada.value = obtenerFechaActual();

    btnRegistrar.textContent = "Registrar ingreso";
    vehiculo_id.value = "";
}

inicializar();
