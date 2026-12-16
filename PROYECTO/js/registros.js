
import { supabase } from "./supabase.js";

const tbodyRegistros = document.getElementById("tbodyRegistros");
const criterioBusqueda = document.getElementById("criterioBusqueda");
const valorBusqueda = document.getElementById("valorBusqueda");
const fechaBusqueda = document.getElementById("fechaBusqueda");
const estadoBusqueda = document.getElementById("estadoBusqueda");
const btnMostrarTodos = document.getElementById("btnMostrarTodos");

let reservasCargadas = [];

async function verificarAdministrador() {
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error || !session) {
        window.location.href = "login.html";
        return false;
    }

    const { data: usuario, error: errorUsuario } = await supabase
        .from("usuarios")
        .select("id, nombre, apellido, rol, estado")
        .eq("auth_user_id", session.user.id)
        .single();

    if (errorUsuario || !usuario || usuario.estado === "Inactivo") {
        await supabase.auth.signOut();
        window.location.href = "login.html";
        return false;
    }

    if (usuario.rol !== "Administrador") {
        await Swal.fire({
            icon: "warning",
            title: "Acceso restringido",
            text: "Este módulo está disponible únicamente para administradores."
        });

        window.location.href = "index.html";
        return false;
    }

    return true;
}

async function cargarReservas() {
    const { data, error } = await supabase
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

    if (error) {
        console.error("Error al cargar las reservas:", error);

        await Swal.fire({
            icon: "error",
            title: "Error",
            text: "No fue posible cargar las reservas."
        });

        return;
    }

    reservasCargadas = data || [];
    mostrarReservas(reservasCargadas);
}

function mostrarReservas(reservas) {
    tbodyRegistros.innerHTML = "";

    if (!reservas.length) {
        tbodyRegistros.innerHTML = `
            <tr>
                <td colspan="8">No hay reservas disponibles.</td>
            </tr>
        `;
        return;
    }

    reservas.forEach(reserva => {
        const usuario = reserva.usuarios
            ? `${reserva.usuarios.nombre} ${reserva.usuarios.apellido}`
            : "Sin usuario";

        const placa = reserva.vehiculos?.placa || "Sin placa";
        const marca = reserva.vehiculos?.marca || "Sin marca";
        const espacio = reserva.espacios?.codigo || "Sin espacio";
        const planta = reserva.espacios?.planta || "Sin planta";
        const fecha = reserva.fecha_reserva || "";
        const horaInicio = reserva.hora_inicio || "";
        const horaFin = reserva.hora_fin || "";
        const estado = reserva.estado || "Sin estado";

        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>${usuario}</td>
            <td>${espacio}</td>
            <td>${placa}</td>
            <td>${marca}</td>
            <td>${planta}</td>
            <td>${fecha}</td>
            
            <td>
                <span>${estado}</span>
                <br>
                ${
                   estado === "Activa"
                   ? `<button type="button" class="btnCancelarReserva" data-id="${reserva.id}">Cancelar</button>`
                   : estado === "Cancelada"
                   ? `<button type="button" class="btnActivarReserva" data-id="${reserva.id}">Activar</button>`
                   : "Sin acciones"
}
            </td>
        `;

        tbodyRegistros.appendChild(fila);
    });

    document.querySelectorAll(".btnCancelarReserva").forEach(boton => {
        boton.addEventListener("click", () => {
            cambiarEstado(boton.dataset.id, "Cancelada");
        });
    });

    document.querySelectorAll(".btnActivarReserva").forEach(boton => {
        boton.addEventListener("click", () => {
            cambiarEstado(boton.dataset.id, "Activa");
        });
    });
}

async function cambiarEstado(id, nuevoEstado) {
    const confirmacion = await Swal.fire({
        icon: "question",
        title: "¿Cambiar estado de la reserva?",
        text: `La reserva pasará a estado ${nuevoEstado}.`,
        showCancelButton: true,
        confirmButtonText: "Confirmar",
        cancelButtonText: "Volver"
    });

    if (!confirmacion.isConfirmed) return;

    const { error } = await supabase
        .from("reservas")
        .update({ estado: nuevoEstado })
        .eq("id", id);

    if (error) {
        console.error("Error al actualizar la reserva:", error);

        await Swal.fire({
            icon: "error",
            title: "Error",
            text: "No fue posible actualizar el estado de la reserva."
        });

        return;
    }

    await Swal.fire({
        icon: "success",
        title: "Estado actualizado",
        text: `La reserva ahora está ${nuevoEstado}.`
    });

    await cargarReservas();
}

function buscarReservas() {
    const criterio = criterioBusqueda.value;
    const valor = valorBusqueda.value.trim().toLowerCase();
    const fecha = fechaBusqueda.value;
    const estado = estadoBusqueda.value;

    const filtradas = reservasCargadas.filter(reserva => {
        const usuario = reserva.usuarios
            ? `${reserva.usuarios.nombre} ${reserva.usuarios.apellido}`.toLowerCase()
            : "";

        const placa = reserva.vehiculos?.placa?.toLowerCase() || "";
        const espacio = reserva.espacios?.codigo?.toLowerCase() || "";

        let coincideCriterio = true;

        if (valor) {
            if (criterio === "usuario") {
                coincideCriterio = usuario.includes(valor);
            } else if (criterio === "placa") {
                coincideCriterio = placa.includes(valor);
            } else if (criterio === "espacio") {
                coincideCriterio = espacio.includes(valor);
            }
        }

        const coincideFecha = !fecha || reserva.fecha_reserva === fecha;
        const coincideEstado = !estado || reserva.estado === estado;

        return coincideCriterio && coincideFecha && coincideEstado;
    });

    mostrarReservas(filtradas);
}

criterioBusqueda?.addEventListener("change", buscarReservas);
valorBusqueda?.addEventListener("input", buscarReservas);
fechaBusqueda?.addEventListener("change", buscarReservas);
estadoBusqueda?.addEventListener("change", buscarReservas);

btnMostrarTodos?.addEventListener("click", () => {
    valorBusqueda.value = "";
    fechaBusqueda.value = "";
    estadoBusqueda.value = "";
    mostrarReservas(reservasCargadas);
});

async function iniciarModulo() {
    const autorizado = await verificarAdministrador();

    if (!autorizado) return;

    await cargarReservas();
}

iniciarModulo();
