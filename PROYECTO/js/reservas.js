
import { supabase } from "./supabase.js";

const formReserva = document.getElementById("formReserva");

const usuario_id = document.getElementById("usuario_id");
const vehiculo_id = document.getElementById("vehiculo_id");
const espacio = document.getElementById("espacio");
const fecha_reserva = document.getElementById("fecha_reserva");
const hora_inicio = document.getElementById("hora_inicio");
const hora_fin = document.getElementById("hora_fin");
const estado = document.getElementById("estado");
const txtId = document.getElementById("txtId");

const tbodyReservas = document.getElementById("tbodyReservas");

const formBusqueda = document.getElementById("formBusqueda");
const criterioBusqueda = document.getElementById("criterioBusqueda");
const valorBusqueda = document.getElementById("valorBusqueda");

const btnMostrarTodos = document.getElementById("btnMostrarTodos");
const btnCancelar = document.getElementById("btnCancelar");
const btnGuardar = document.getElementById("btnGuardar");

let reservas = [];


inicializar();

async function inicializar() {

    console.log("Iniciando módulo de reservas...");

    await cargarUsuarios();

    await consultarReservas();

    console.log("Módulo de reservas iniciado correctamente");
}

// EVENTOS

usuario_id.addEventListener("change", async () => {

    console.log("Usuario seleccionado:", usuario_id.value);

    await cargarVehiculos(usuario_id.value);
});

formReserva.addEventListener("submit", async (event) => {

    event.preventDefault();

    await guardarReserva();
});

formBusqueda.addEventListener("submit", async (event) => {

    event.preventDefault();

    await consultarReservas(
        valorBusqueda.value.trim(),
        criterioBusqueda.value
    );
});

btnMostrarTodos.addEventListener("click", async () => {

    valorBusqueda.value = "";

    await consultarReservas();
});

btnCancelar.addEventListener("click", () => {

    limpiarFormulario();
});

tbodyReservas.addEventListener("click", async (event) => {

    const boton = event.target.closest("button");

    if (!boton) {
        return;
    }

    const id = boton.dataset.id;

    if (boton.classList.contains("btnEditar")) {

        await modificarReserva(id);
    }

    if (boton.classList.contains("btnEliminar")) {

        await eliminarReserva(id);
    }
});

// FUNCIONES


async function cargarUsuarios() {

    console.log("Consultando usuarios...");

    const { data, error } = await supabase
        .from("usuarios")
        .select("id, nombre, apellido")
        .order("nombre", { ascending: true });

    if (error) {

        console.error("Error al cargar usuarios:", error);

        Swal.fire(
            "Error",
            "No se pudieron cargar los usuarios.",
            "error"
        );

        return;
    }

    console.log("Usuarios encontrados:", data);

    usuario_id.innerHTML = '<option value="">Seleccione un usuario</option>';

    data.forEach((usuario) => {

        const opcion = document.createElement("option");

        opcion.value = usuario.id;
        opcion.textContent = `${usuario.nombre} ${usuario.apellido}`;

        usuario_id.appendChild(opcion);
    });

    if (data.length === 0) {

        usuario_id.innerHTML = '<option value="">No hay usuarios registrados</option>';
    }
}


async function cargarVehiculos(idUsuario, idVehiculo = "") {

    console.log("Consultando vehículos del usuario:", idUsuario);

    vehiculo_id.innerHTML = '<option value="">Seleccione un vehículo</option>';

    if (idUsuario === "") {

        vehiculo_id.innerHTML = '<option value="">Seleccione primero un usuario</option>';

        return;
    }

    const { data, error } = await supabase
        .from("vehiculos")
        .select("id, placa, marca, modelo")
        .eq("usuario_id", idUsuario)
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

    console.log("Vehículos encontrados:", data);

    data.forEach((vehiculo) => {

        const opcion = document.createElement("option");

        opcion.value = vehiculo.id;
        opcion.textContent = `${vehiculo.placa} - ${vehiculo.marca}`;

        vehiculo_id.appendChild(opcion);
    });

    if (idVehiculo !== "") {

        vehiculo_id.value = idVehiculo;
    }

    if (data.length === 0) {

        vehiculo_id.innerHTML = '<option value="">Este usuario no tiene vehículos registrados</option>';
    }
}


async function consultarReservas(valor = "", criterio = "") {

    console.log("Consultando reservas...");

    const { data, error } = await supabase
        .from("reservas")
        .select(`
            id,
            usuario_id,
            vehiculo_id,
            espacio,
            fecha_reserva,
            hora_inicio,
            hora_fin,
            estado,
            usuarios (
                nombre,
                apellido
            ),
            vehiculos (
                placa,
                marca
            )
        `)
        .order("id", { ascending: true });

    if (error) {

        console.error("Error al consultar reservas:", error);

        Swal.fire(
            "Error",
            "No se pudieron consultar las reservas.",
            "error"
        );

        return;
    }

    reservas = data || [];

    console.log("Reservas encontradas:", reservas);

    let resultado = reservas;

    if (valor !== "") {

        const busqueda = valor.toLowerCase();

        resultado = reservas.filter((reserva) => {

            const nombreUsuario = reserva.usuarios
                ? `${reserva.usuarios.nombre} ${reserva.usuarios.apellido}`.toLowerCase()
                : "";

            const placaVehiculo = reserva.vehiculos
                ? reserva.vehiculos.placa.toLowerCase()
                : "";

            if (criterio === "usuario") {

                return nombreUsuario.includes(busqueda);
            }

            if (criterio === "placa") {

                return placaVehiculo.includes(busqueda);
            }

            if (criterio === "espacio") {

                return reserva.espacio.toLowerCase().includes(busqueda);
            }

            if (criterio === "estado") {

                return reserva.estado.toLowerCase().includes(busqueda);
            }

            return false;
        });
    }

    tbodyReservas.innerHTML = "";

    resultado.forEach((reserva) => {

        const fila = document.createElement("tr");

        const nombreUsuario = reserva.usuarios
            ? `${reserva.usuarios.nombre} ${reserva.usuarios.apellido}`
            : "Sin usuario";

        const placaVehiculo = reserva.vehiculos
            ? reserva.vehiculos.placa
            : "Sin vehículo";

        const inicio = reserva.hora_inicio.substring(0, 5);
        const fin = reserva.hora_fin.substring(0, 5);

        const datos = [
            nombreUsuario,
            placaVehiculo,
            reserva.espacio,
            reserva.fecha_reserva,
            inicio,
            fin,
            reserva.estado
        ];

        datos.forEach((dato) => {

            const celda = document.createElement("td");

            celda.textContent = dato;

            fila.appendChild(celda);
        });

        const celdaAcciones = document.createElement("td");

        const btnEditar = document.createElement("button");

        btnEditar.textContent = "Editar";
        btnEditar.classList.add("btn", "btnEditar");
        btnEditar.dataset.id = reserva.id;
        btnEditar.type = "button";

        const btnEliminar = document.createElement("button");

        btnEliminar.textContent = "Eliminar";
        btnEliminar.classList.add("btn", "btnEliminar");
        btnEliminar.dataset.id = reserva.id;
        btnEliminar.type = "button";

        celdaAcciones.appendChild(btnEditar);
        celdaAcciones.appendChild(btnEliminar);

        fila.appendChild(celdaAcciones);

        tbodyReservas.appendChild(fila);
    });

    if (resultado.length === 0) {

        const fila = document.createElement("tr");

        const celda = document.createElement("td");

        celda.colSpan = 8;

        celda.textContent = "No se encontraron reservas registradas.";

        fila.appendChild(celda);

        tbodyReservas.appendChild(fila);
    }
}


async function guardarReserva() {

    const reserva = {

        usuario_id: Number(usuario_id.value),

        vehiculo_id: Number(vehiculo_id.value),

        espacio: espacio.value.trim().toUpperCase(),

        fecha_reserva: fecha_reserva.value,

        hora_inicio: hora_inicio.value,

        hora_fin: hora_fin.value,

        estado: estado.value
    };

    if (
        !reserva.usuario_id ||
        !reserva.vehiculo_id ||
        !reserva.espacio ||
        !reserva.fecha_reserva ||
        !reserva.hora_inicio ||
        !reserva.hora_fin
    ) {

        Swal.fire(
            "Atención",
            "Complete todos los campos obligatorios.",
            "warning"
        );

        return;
    }

    if (reserva.hora_fin <= reserva.hora_inicio) {

        Swal.fire(
            "Atención",
            "La hora de finalización debe ser posterior a la hora de inicio.",
            "warning"
        );

        return;
    }

    const { data: vehiculoSeleccionado, error: errorVehiculo } = await supabase
        .from("vehiculos")
        .select("id")
        .eq("id", reserva.vehiculo_id)
        .eq("usuario_id", reserva.usuario_id)
        .maybeSingle();

    if (errorVehiculo || !vehiculoSeleccionado) {

        console.error("Error al validar vehículo:", errorVehiculo);

        Swal.fire(
            "Atención",
            "El vehículo seleccionado no pertenece al usuario indicado.",
            "warning"
        );

        return;
    }

    let error;

    if (txtId.value !== "") {

        const respuesta = await supabase
            .from("reservas")
            .update(reserva)
            .eq("id", txtId.value);

        error = respuesta.error;

    } else {

        const respuesta = await supabase
            .from("reservas")
            .insert([reserva]);

        error = respuesta.error;
    }

    if (error) {

        console.error("Error al guardar reserva:", error);

        Swal.fire(
            "Error",
            "No se pudo guardar la reserva.",
            "error"
        );

        return;
    }

    Swal.fire(
        "Correcto",
        txtId.value === ""
            ? "Reserva registrada correctamente."
            : "Reserva modificada correctamente.",
        "success"
    );

    limpiarFormulario();

    await consultarReservas();
}


async function modificarReserva(id) {

    const reserva = reservas.find((elemento) => elemento.id === Number(id));

    if (!reserva) {

        Swal.fire(
            "Error",
            "No se encontró la reserva seleccionada.",
            "error"
        );

        return;
    }

    txtId.value = reserva.id;

    usuario_id.value = reserva.usuario_id;

    await cargarVehiculos(
        reserva.usuario_id,
        String(reserva.vehiculo_id)
    );

    espacio.value = reserva.espacio;

    fecha_reserva.value = reserva.fecha_reserva;

    hora_inicio.value = reserva.hora_inicio.substring(0, 5);

    hora_fin.value = reserva.hora_fin.substring(0, 5);

    estado.value = reserva.estado;

    btnGuardar.textContent = "Guardar cambios";

    formReserva.scrollIntoView({ behavior: "smooth" });
}


async function eliminarReserva(id) {

    const reserva = reservas.find((elemento) => elemento.id === Number(id));

    if (!reserva) {
        return;
    }

    const resultado = await Swal.fire({

        title: "¿Eliminar reserva?",

        text: `Se eliminará la reserva del espacio ${reserva.espacio}.`,

        icon: "warning",

        showCancelButton: true,

        confirmButtonText: "Sí, eliminar",

        cancelButtonText: "Cancelar"
    });

    if (!resultado.isConfirmed) {
        return;
    }

    const { error } = await supabase
        .from("reservas")
        .delete()
        .eq("id", id);

    if (error) {

        console.error("Error al eliminar reserva:", error);

        Swal.fire(
            "Error",
            "No se pudo eliminar la reserva.",
            "error"
        );

        return;
    }

    Swal.fire(
        "Correcto",
        "Reserva eliminada correctamente.",
        "success"
    );

    await consultarReservas();
}


function limpiarFormulario() {

    formReserva.reset();

    txtId.value = "";

    vehiculo_id.innerHTML = '<option value="">Seleccione primero un usuario</option>';

    estado.value = "Activa";

    btnGuardar.textContent = "Registrar reserva";
}
