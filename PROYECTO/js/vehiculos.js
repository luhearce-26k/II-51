
import { supabase } from "./supabase.js";

const formVehiculo = document.getElementById("formVehiculo");
const usuario_id = document.getElementById("usuario_id");
const placa = document.getElementById("placa");
const marca = document.getElementById("marca");
const modelo = document.getElementById("modelo");
const color = document.getElementById("color");
const tipo = document.getElementById("tipo");
const txtId = document.getElementById("txtId");

const tbodyVehiculos = document.getElementById("tbodyVehiculos");

const formBusqueda = document.getElementById("formBusqueda");
const criterioBusqueda = document.getElementById("criterioBusqueda");
const valorBusqueda = document.getElementById("valorBusqueda");

const btnMostrarTodos = document.getElementById("btnMostrarTodos");
const btnCancelar = document.getElementById("btnCancelar");
const btnGuardar = document.getElementById("btnGuardar");

const nombreUsuario = document.getElementById("nombreUsuario");
const rolUsuario = document.getElementById("rolUsuario");
const contenedorUsuario = document.getElementById("contenedorUsuario");
const thAcciones = document.getElementById("thAcciones");

let vehiculos = [];
let perfilActual = null;
let esAdministrador = false;

window.addEventListener("load", iniciarModulo);

formVehiculo.addEventListener("submit", async (event) => {
    event.preventDefault();
    await guardarVehiculo();
});

formBusqueda.addEventListener("submit", async (event) => {
    event.preventDefault();

    await consultarVehiculos(
        valorBusqueda.value.trim(),
        criterioBusqueda.value
    );
});

btnMostrarTodos.addEventListener("click", async () => {
    valorBusqueda.value = "";
    await consultarVehiculos();
});

btnCancelar.addEventListener("click", limpiarFormulario);

tbodyVehiculos.addEventListener("click", async (event) => {
    const boton = event.target.closest("button");

    if (!boton || !esAdministrador) {
        return;
    }

    const id = boton.dataset.id;

    if (boton.classList.contains("btnEditar")) {
        modificarVehiculo(id);
    }

    if (boton.classList.contains("btnEliminar")) {
        await eliminarVehiculo(id);
    }
});

async function iniciarModulo() {
    const { data: sesion, error: errorSesion } = await supabase.auth.getSession();

    if (errorSesion || !sesion.session) {
        window.location.href = "login.html";
        return;
    }

    const { data: perfil, error } = await supabase
        .from("usuarios")
        .select("id, nombre, apellido, rol, estado")
        .eq("auth_user_id", sesion.session.user.id)
        .single();

    if (error || !perfil) {
        await supabase.auth.signOut();
        window.location.href = "login.html";
        return;
    }

    if (perfil.estado === "Inactivo") {
        await supabase.auth.signOut();

        await Swal.fire(
            "Acceso denegado",
            "Tu usuario se encuentra inactivo.",
            "warning"
        );

        window.location.href = "login.html";
        return;
    }

    perfilActual = perfil;
    esAdministrador = perfil.rol === "Administrador";

    nombreUsuario.textContent = `${perfil.nombre} ${perfil.apellido}`;
    rolUsuario.textContent = perfil.rol;

    contenedorUsuario.hidden = false;
    usuario_id.required = true;
    thAcciones.hidden = !esAdministrador;

    await cargarUsuarios();
    await consultarVehiculos();
}

async function cargarUsuarios() {
    usuario_id.innerHTML = '<option value="">Cargando usuarios...</option>';
    usuario_id.disabled = true;

    const { data, error } = await supabase
        .from("usuarios")
        .select("id, nombre, apellido")
        .order("nombre", { ascending: true });

    usuario_id.disabled = false;

    if (error) {
        console.error("Error al cargar usuarios:", error);
        usuario_id.innerHTML = '<option value="">No se pudieron cargar los usuarios</option>';

        await Swal.fire(
            "Error",
            "No se pudo cargar la lista de usuarios.",
            "error"
        );

        return;
    }

    usuario_id.innerHTML = '<option value="">Seleccione un usuario</option>';

    if (!data || data.length === 0) {
        usuario_id.innerHTML = '<option value="">No hay usuarios registrados</option>';
        return;
    }

    data.forEach((usuario) => {
        const opcion = document.createElement("option");

        opcion.value = usuario.id;
        opcion.textContent = `${usuario.nombre} ${usuario.apellido}`;

        usuario_id.appendChild(opcion);
    });

    usuario_id.value = String(perfilActual.id);
}

async function consultarVehiculos(valor = "", criterio = "") {
    let consulta = supabase
        .from("vehiculos")
        .select(`
            id,
            usuario_id,
            placa,
            marca,
            modelo,
            color,
            tipo,
            usuarios (
                nombre,
                apellido
            )
        `)
        .order("id", { ascending: true });

    if (!esAdministrador) {
        consulta = consulta.eq("usuario_id", perfilActual.id);
    }

    const { data, error } = await consulta;

    if (error) {
        console.error("Error al consultar vehículos:", error);

        await Swal.fire(
            "Error",
            "No se pudieron consultar los vehículos.",
            "error"
        );

        return;
    }

    vehiculos = data || [];

    let resultado = vehiculos;

    if (valor !== "") {
        const busqueda = valor.toLowerCase();

        resultado = vehiculos.filter((vehiculo) => {
            const nombrePropietario = vehiculo.usuarios
                ? `${vehiculo.usuarios.nombre} ${vehiculo.usuarios.apellido}`.toLowerCase()
                : "";

            if (criterio === "placa") {
                return (vehiculo.placa || "").toLowerCase().includes(busqueda);
            }

            if (criterio === "marca") {
                return (vehiculo.marca || "").toLowerCase().includes(busqueda);
            }

            if (criterio === "usuario") {
                return nombrePropietario.includes(busqueda);
            }

            return false;
        });
    }

    tbodyVehiculos.innerHTML = "";

    resultado.forEach((vehiculo) => {
        const fila = document.createElement("tr");

        const propietario = vehiculo.usuarios
            ? `${vehiculo.usuarios.nombre} ${vehiculo.usuarios.apellido}`
            : "Sin usuario";

        const datos = [
            propietario,
            vehiculo.placa,
            vehiculo.marca,
            vehiculo.modelo || "-",
            vehiculo.color || "-",
            vehiculo.tipo || "Automóvil"
        ];

        datos.forEach((dato) => {
            const celda = document.createElement("td");
            celda.textContent = dato;
            fila.appendChild(celda);
        });

        if (esAdministrador) {
            const celdaAcciones = document.createElement("td");

            const btnEditar = document.createElement("button");
            btnEditar.textContent = "Editar";
            btnEditar.classList.add("btn", "btnEditar");
            btnEditar.dataset.id = vehiculo.id;
            btnEditar.type = "button";

            const btnEliminar = document.createElement("button");
            btnEliminar.textContent = "Eliminar";
            btnEliminar.classList.add("btn", "btnEliminar");
            btnEliminar.dataset.id = vehiculo.id;
            btnEliminar.type = "button";

            celdaAcciones.appendChild(btnEditar);
            celdaAcciones.appendChild(btnEliminar);
            fila.appendChild(celdaAcciones);
        }

        tbodyVehiculos.appendChild(fila);
    });

    if (resultado.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = esAdministrador ? 7 : 6;
        celda.textContent = "No se encontraron vehículos registrados.";

        fila.appendChild(celda);
        tbodyVehiculos.appendChild(fila);
    }
}

async function guardarVehiculo() {
    const propietario = usuario_id.value;

    const vehiculo = {
        usuario_id: propietario,
        placa: placa.value.trim().toUpperCase(),
        marca: marca.value.trim(),
        modelo: modelo.value.trim() || null,
        color: color.value.trim() || null,
        tipo: tipo.value
    };

    if (!vehiculo.usuario_id || !vehiculo.placa || !vehiculo.marca) {
        await Swal.fire(
            "Atención",
            "Seleccione un usuario y complete los campos obligatorios.",
            "warning"
        );

        return;
    }

    if (txtId.value !== "" && !esAdministrador) {
        await Swal.fire(
            "Acceso denegado",
            "No tienes permiso para modificar vehículos.",
            "warning"
        );

        return;
    }

    btnGuardar.disabled = true;

    let error;

    if (txtId.value !== "") {
        const respuesta = await supabase
            .from("vehiculos")
            .update(vehiculo)
            .eq("id", txtId.value);

        error = respuesta.error;
    } else {
        const respuesta = await supabase
            .from("vehiculos")
            .insert([vehiculo]);

        error = respuesta.error;
    }

    btnGuardar.disabled = false;

    if (error) {
        console.error("Error al guardar vehículo:", error);

        if (error.code === "23505") {
            await Swal.fire(
                "Atención",
                "Esta placa ya se encuentra registrada.",
                "warning"
            );
        } else {
            await Swal.fire(
                "Error",
                error.message || "No se pudo guardar el vehículo.",
                "error"
            );
        }

        return;
    }

    await Swal.fire(
        "Correcto",
        txtId.value === ""
            ? "Vehículo registrado correctamente."
            : "Vehículo modificado correctamente.",
        "success"
    );

    limpiarFormulario();
    await consultarVehiculos();
}

function modificarVehiculo(id) {
    if (!esAdministrador) {
        return;
    }

    const vehiculo = vehiculos.find(
        (elemento) => String(elemento.id) === String(id)
    );

    if (!vehiculo) {
        Swal.fire("Error", "No se encontró el vehículo seleccionado.", "error");
        return;
    }

    txtId.value = vehiculo.id;
    usuario_id.value = String(vehiculo.usuario_id);
    placa.value = vehiculo.placa;
    marca.value = vehiculo.marca;
    modelo.value = vehiculo.modelo || "";
    color.value = vehiculo.color || "";
    tipo.value = vehiculo.tipo || "Automóvil";

    btnGuardar.textContent = "Guardar cambios";

    formVehiculo.scrollIntoView({ behavior: "smooth" });
}

async function eliminarVehiculo(id) {
    if (!esAdministrador) {
        return;
    }

    const vehiculo = vehiculos.find(
        (elemento) => String(elemento.id) === String(id)
    );

    if (!vehiculo) {
        return;
    }

    const resultado = await Swal.fire({
        title: "¿Eliminar vehículo?",
        text: `Se eliminará el vehículo con placa ${vehiculo.placa}.`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar"
    });

    if (!resultado.isConfirmed) {
        return;
    }

    const { error } = await supabase
        .from("vehiculos")
        .delete()
        .eq("id", id);

    if (error) {
        console.error("Error al eliminar vehículo:", error);

        await Swal.fire(
            "Error",
            error.message || "No se pudo eliminar el vehículo.",
            "error"
        );

        return;
    }

    await Swal.fire(
        "Correcto",
        "Vehículo eliminado correctamente.",
        "success"
    );

    await consultarVehiculos();
}

function limpiarFormulario() {
    formVehiculo.reset();

    txtId.value = "";
    usuario_id.value = String(perfilActual.id);
    tipo.value = "Automóvil";

    btnGuardar.textContent = "Registrar vehículo";
}
