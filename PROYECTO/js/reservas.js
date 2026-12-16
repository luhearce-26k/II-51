
import { supabase } from "./supabase.js";

const formReserva = document.getElementById("formReserva");
const usuario_id = document.getElementById("usuario_id");
const vehiculo_id = document.getElementById("vehiculo_id");
const planta = document.getElementById("planta");
const espacio_id = document.getElementById("espacio_id");
const contenedorEspacios = document.getElementById("contenedorEspacios");
const botonesPlanta = document.querySelectorAll(".btnPlanta");
const fecha_reserva = document.getElementById("fecha_reserva");
const hora_inicio = document.getElementById("hora_inicio");
const hora_fin = document.getElementById("hora_fin");
const estado = document.getElementById("estado");
const txtId = document.getElementById("txtId");

const tbodyReservas = document.getElementById("tbodyReservas");
const formBusqueda = document.getElementById("formBusqueda");
const criterioBusqueda = document.getElementById("criterioBusqueda");
const valorBusqueda = document.getElementById("valorBusqueda");

const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const btnMostrarTodos = document.getElementById("btnMostrarTodos");
const contenedorEstado = document.getElementById("contenedorEstado");

let perfilActual = null;
let esAdministrador = false;
let reservas = [];
let espacios = [];

inicializar();

async function inicializar() {
    const { data: sesion } = await supabase.auth.getSession();

    if (!sesion.session) {
        window.location.href = "login.html";
        return;
    }

    const { data: perfil, error } = await supabase
        .from("usuarios")
        .select("id, nombre, apellido, rol, estado")
        .eq("auth_user_id", sesion.session.user.id)
        .single();

    if (error || !perfil || perfil.estado === "Inactivo") {
        await supabase.auth.signOut();
        window.location.href = "login.html";
        return;
    }

    perfilActual = perfil;
    esAdministrador = perfil.rol === "Administrador";

    if (!esAdministrador) {
        usuario_id.disabled = true;
        contenedorEstado.hidden = true;
    } else {
        contenedorEstado.hidden = false;
    }

    fecha_reserva.min = new Date().toISOString().slice(0, 10);

    await cargarUsuarios();
    await cargarEspacios();
    await consultarReservas();
}

usuario_id.addEventListener("change", async () => {
    await cargarVehiculos(usuario_id.value);
});

botonesPlanta.forEach((boton) => {
    boton.addEventListener("click", async () => {
        planta.value = boton.dataset.planta;

        botonesPlanta.forEach((elemento) => {
            elemento.classList.remove("activa");
        });

        boton.classList.add("activa");
        espacio_id.value = "";

        await cargarEspaciosDisponibles();
    });
});

contenedorEspacios.addEventListener("click", (event) => {
    const boton = event.target.closest(".espacio-parqueo");

    if (!boton) return;

    contenedorEspacios.querySelectorAll(".espacio-parqueo").forEach((espacio) => {
        espacio.classList.remove("seleccionado");
    });

    boton.classList.add("seleccionado");
    espacio_id.value = boton.dataset.id;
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

btnCancelar.addEventListener("click", limpiarFormulario);

tbodyReservas.addEventListener("click", async (event) => {
    const boton = event.target.closest("button");

    if (!boton) return;

    const id = Number(boton.dataset.id);

    if (boton.dataset.accion === "editar") {
        await modificarReserva(id);
    }

    if (boton.dataset.accion === "cancelar") {
        await cancelarReserva(id);
    }
});

async function cargarUsuarios() {
    const { data, error } = await supabase
        .from("usuarios")
        .select("id, nombre, apellido")
        .order("nombre");

    if (error) {
        console.error(error);
        Swal.fire("Error", "No se pudieron cargar los usuarios.", "error");
        return;
    }

    usuario_id.innerHTML = '<option value="">Seleccione un usuario</option>';

    (data || []).forEach((usuario) => {
        const opcion = document.createElement("option");
        opcion.value = usuario.id;
        opcion.textContent = `${usuario.nombre} ${usuario.apellido}`;
        usuario_id.appendChild(opcion);
    });

    if (!esAdministrador) {
        usuario_id.value = String(perfilActual.id);
        await cargarVehiculos(perfilActual.id);
    }
}

async function cargarVehiculos(idUsuario, idSeleccionado = "") {
    vehiculo_id.innerHTML = '<option value="">Seleccione un vehículo</option>';

    if (!idUsuario) {
        vehiculo_id.innerHTML =
            '<option value="">Seleccione primero un usuario</option>';
        return;
    }

    const { data, error } = await supabase
        .from("vehiculos")
        .select("id, placa, marca, modelo")
        .eq("usuario_id", idUsuario)
        .order("placa");

    if (error) {
        console.error(error);
        Swal.fire("Error", "No se pudieron cargar los vehículos.", "error");
        return;
    }

    (data || []).forEach((vehiculo) => {
        const opcion = document.createElement("option");
        opcion.value = vehiculo.id;
        opcion.textContent = `${vehiculo.placa} - ${vehiculo.marca}`;
        vehiculo_id.appendChild(opcion);
    });

    if (idSeleccionado) {
        vehiculo_id.value = String(idSeleccionado);
    }

    if (!data || data.length === 0) {
        vehiculo_id.innerHTML =
            '<option value="">Este usuario no tiene vehículos</option>';
    }
}

async function cargarEspacios() {
    const { data, error } = await supabase
        .from("espacios")
        .select("id, codigo, planta, numero, estado")
        .order("planta")
        .order("numero");

    if (error) {
        console.error(error);
        Swal.fire("Error", "No se pudieron cargar los espacios.", "error");
        return;
    }

    espacios = data || [];

    await cargarEspaciosDisponibles();
}

async function cargarEspaciosDisponibles() {
    const espacioAnterior = espacio_id.value;

    espacio_id.innerHTML = '<option value="">Seleccione un espacio</option>';
    contenedorEspacios.innerHTML = "";

    if (!planta.value) {
        contenedorEspacios.innerHTML =
            '<p class="mensaje-espacios">Primero seleccione una planta.</p>';
        return;
    }

    const espaciosPlanta = espacios.filter((espacio) =>
        String(espacio.planta).trim().toUpperCase() ===
        String(planta.value).trim().toUpperCase()
    );

    if (espaciosPlanta.length === 0) {
        contenedorEspacios.innerHTML =
            '<p class="mensaje-espacios">No hay espacios registrados en esta planta.</p>';
        return;
    }

    espaciosPlanta.forEach((espacio) => {
        const opcion = document.createElement("option");
        opcion.value = espacio.id;
        opcion.textContent = espacio.codigo;
        espacio_id.appendChild(opcion);

        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "espacio-parqueo";
        boton.dataset.id = espacio.id;

        boton.innerHTML = `
            <span class="icono-espacio">🏎️</span>
            <span class="codigo-espacio">${espacio.codigo}</span>
        `;

        if (String(espacio.id) === String(espacioAnterior)) {
            boton.classList.add("seleccionado");
            espacio_id.value = String(espacio.id);
        }

        contenedorEspacios.appendChild(boton);
    });
}

async function consultarReservas(valor = "", criterio = "") {
    let consulta = supabase
        .from("reservas")
        .select(`
            id,
            usuario_id,
            vehiculo_id,
            espacio_id,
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
            ),
            espacios (
                codigo,
                planta
            )
        `)
        .order("fecha_reserva", { ascending: false });

    if (!esAdministrador && perfilActual) {
        consulta = consulta.eq("usuario_id", perfilActual.id);
    }

    const { data, error } = await consulta;

    if (error) {
        console.error(error);
        Swal.fire("Error", "No se pudieron consultar las reservas.", "error");
        return;
    }

    reservas = data || [];
    let resultado = reservas;

    if (valor !== "") {
        const busqueda = valor.toLowerCase();

        resultado = reservas.filter((reserva) => {
            const nombre = reserva.usuarios
                ? `${reserva.usuarios.nombre} ${reserva.usuarios.apellido}`.toLowerCase()
                : "";

            const placa = reserva.vehiculos?.placa?.toLowerCase() || "";
            const codigo = reserva.espacios?.codigo?.toLowerCase() || "";
            const estadoReserva = reserva.estado?.toLowerCase() || "";

            if (criterio === "usuario") return nombre.includes(busqueda);
            if (criterio === "placa") return placa.includes(busqueda);
            if (criterio === "espacio") return codigo.includes(busqueda);
            if (criterio === "estado") return estadoReserva.includes(busqueda);

            return false;
        });
    }

    tbodyReservas.innerHTML = "";

    resultado.forEach((reserva) => {
        const fila = document.createElement("tr");

        const nombre = reserva.usuarios
            ? `${reserva.usuarios.nombre} ${reserva.usuarios.apellido}`
            : "Sin usuario";

        const datos = [
            nombre,
            reserva.vehiculos?.placa || "Sin vehículo",
            reserva.espacios?.planta || "-",
            reserva.espacios?.codigo || "-",
            reserva.fecha_reserva,
            reserva.hora_inicio.substring(0, 5),
            reserva.hora_fin.substring(0, 5),
            reserva.estado || "Activa"
        ];

        datos.forEach((dato) => {
            const celda = document.createElement("td");
            celda.textContent = dato;
            fila.appendChild(celda);
        });

        const acciones = document.createElement("td");

        if (esAdministrador && reserva.estado !== "Cancelada") {
            const editar = document.createElement("button");
            editar.textContent = "Editar";
            editar.className = "btn";
            editar.dataset.accion = "editar";
            editar.dataset.id = reserva.id;
            editar.type = "button";
            acciones.appendChild(editar);

            const cancelar = document.createElement("button");
            cancelar.textContent = "Cancelar";
            cancelar.className = "btn";
            cancelar.dataset.accion = "cancelar";
            cancelar.dataset.id = reserva.id;
            cancelar.type = "button";
            acciones.appendChild(cancelar);
        } else if (!esAdministrador) {
            acciones.textContent = "Solo consulta";
        } else {
            acciones.textContent = "Sin acciones";
        }

        fila.appendChild(acciones);
        tbodyReservas.appendChild(fila);
    });

    if (resultado.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 9;
        celda.textContent = "No se encontraron reservas.";
        fila.appendChild(celda);
        tbodyReservas.appendChild(fila);
    }
}

async function verificarDisponibilidad(idEspacio, fecha, inicio, fin, idActual = "") {
    const { data, error } = await supabase
        .from("reservas")
        .select("id, hora_inicio, hora_fin, estado")
        .eq("espacio_id", idEspacio)
        .eq("fecha_reserva", fecha);

    if (error) {
        console.error(error);
        Swal.fire("Error", "No se pudo comprobar la disponibilidad.", "error");
        return false;
    }

    const conflicto = (data || []).some((reserva) => {
        if (String(reserva.id) === String(idActual)) return false;

        if (["Cancelada", "Finalizada"].includes(reserva.estado)) {
            return false;
        }

        return inicio < reserva.hora_fin && fin > reserva.hora_inicio;
    });

    if (conflicto) {
        Swal.fire(
            "Espacio ocupado",
            "Ya existe una reserva para ese espacio durante el horario seleccionado.",
            "warning"
        );

        return false;
    }

    return true;
}

async function guardarReserva() {
    const idUsuario = esAdministrador
        ? usuario_id.value
        : String(perfilActual.id);

    const reserva = {
        usuario_id: Number(idUsuario),
        vehiculo_id: Number(vehiculo_id.value),
        espacio_id: Number(espacio_id.value),
        espacio: null,
        fecha_reserva: fecha_reserva.value,
        hora_inicio: hora_inicio.value,
        hora_fin: hora_fin.value,
        estado: esAdministrador ? estado.value : "Activa"
    };

    if (
        !reserva.usuario_id ||
        !reserva.vehiculo_id ||
        !reserva.espacio_id ||
        !reserva.fecha_reserva ||
        !reserva.hora_inicio ||
        !reserva.hora_fin
    ) {
        Swal.fire(
            "Atención",
            "Complete todos los campos obligatorios y seleccione un espacio.",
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

    if (reserva.fecha_reserva < new Date().toISOString().slice(0, 10)) {
        Swal.fire(
            "Atención",
            "No puede reservar una fecha anterior a hoy.",
            "warning"
        );

        return;
    }

    const { data: vehiculo, error: errorVehiculo } = await supabase
        .from("vehiculos")
        .select("id")
        .eq("id", reserva.vehiculo_id)
        .eq("usuario_id", reserva.usuario_id)
        .maybeSingle();

    if (errorVehiculo || !vehiculo) {
        console.error(errorVehiculo);

        Swal.fire(
            "Atención",
            "El vehículo no pertenece al usuario seleccionado.",
            "warning"
        );

        return;
    }

    const disponible = await verificarDisponibilidad(
        reserva.espacio_id,
        reserva.fecha_reserva,
        reserva.hora_inicio,
        reserva.hora_fin,
        txtId.value
    );

    if (!disponible) return;

    let respuesta;

    if (txtId.value) {
        respuesta = await supabase
            .from("reservas")
            .update(reserva)
            .eq("id", Number(txtId.value));
    } else {
        respuesta = await supabase
            .from("reservas")
            .insert([reserva]);
    }

    if (respuesta.error) {
        console.error(respuesta.error);
        Swal.fire("Error", respuesta.error.message, "error");
        return;
    }

    Swal.fire(
        "Correcto",
        txtId.value
            ? "Reserva modificada correctamente."
            : "Reserva registrada correctamente.",
        "success"
    );

    limpiarFormulario();
    await consultarReservas();
}

async function modificarReserva(id) {
    const reserva = reservas.find((elemento) => elemento.id === id);

    if (!reserva) return;

    txtId.value = reserva.id;
    usuario_id.value = String(reserva.usuario_id);

    await cargarVehiculos(reserva.usuario_id, reserva.vehiculo_id);

    planta.value = reserva.espacios?.planta
        ? String(reserva.espacios.planta).trim().toUpperCase()
        : "";

    botonesPlanta.forEach((boton) => {
        boton.classList.toggle(
            "activa",
            boton.dataset.planta === planta.value
        );
    });

    await cargarEspaciosDisponibles();

    espacio_id.value = String(reserva.espacio_id);

    const espacioSeleccionado = contenedorEspacios.querySelector(
        `[data-id="${reserva.espacio_id}"]`
    );

    if (espacioSeleccionado) {
        espacioSeleccionado.classList.add("seleccionado");
    }

    fecha_reserva.value = reserva.fecha_reserva;
    hora_inicio.value = reserva.hora_inicio.substring(0, 5);
    hora_fin.value = reserva.hora_fin.substring(0, 5);
    estado.value = reserva.estado || "Activa";

    btnGuardar.textContent = "Guardar cambios";

    formReserva.scrollIntoView({ behavior: "smooth" });
}

async function cancelarReserva(id) {
    const confirmacion = await Swal.fire({
        title: "¿Cancelar reserva?",
        text: "La reserva cambiará al estado Cancelada.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, cancelar",
        cancelButtonText: "Volver"
    });

    if (!confirmacion.isConfirmed) return;

    const { error } = await supabase
        .from("reservas")
        .update({ estado: "Cancelada" })
        .eq("id", id);

    if (error) {
        console.error(error);
        Swal.fire("Error", error.message, "error");
        return;
    }

    Swal.fire("Correcto", "La reserva fue cancelada.", "success");

    await consultarReservas();
}

function limpiarFormulario() {
    formReserva.reset();
    txtId.value = "";

    if (!esAdministrador) {
        usuario_id.value = String(perfilActual.id);
        cargarVehiculos(perfilActual.id);
    } else {
        vehiculo_id.innerHTML =
            '<option value="">Seleccione primero un usuario</option>';
    }

    planta.value = "";

    espacio_id.innerHTML =
        '<option value="">Seleccione un espacio</option>';

    contenedorEspacios.innerHTML =
        '<p class="mensaje-espacios">Primero seleccione una planta.</p>';

    botonesPlanta.forEach((boton) => {
        boton.classList.remove("activa");
    });

    estado.value = "Activa";
    btnGuardar.textContent = "Registrar reserva";
}
