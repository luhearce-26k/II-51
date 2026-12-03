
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

let vehiculos = [];

// Eventos
window.addEventListener("load", async () => {
    await cargarUsuarios();
    await consultarVehiculos();
});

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

btnCancelar.addEventListener("click", () => {
    limpiarFormulario();
});

tbodyVehiculos.addEventListener("click", async (event) => {

    const boton = event.target.closest("button");

    if (!boton) {
        return;
    }

    const id = boton.dataset.id;

    if (boton.classList.contains("btnEditar")) {
        await modificarVehiculo(id);
    }

    if (boton.classList.contains("btnEliminar")) {
        await eliminarVehiculo(id);
    }
});


async function cargarUsuarios() {

    const { data, error } = await supabase
        .from("usuarios")
        .select("id, nombre, apellido")
        .order("nombre", { ascending: true });

    if (error) {
        Swal.fire("Error", "No se pudieron cargar los usuarios.", "error");
        return;
    }

    usuario_id.innerHTML = '<option value="">Seleccione un usuario</option>';

    data.forEach((usuario) => {

        const opcion = document.createElement("option");

        opcion.value = usuario.id;
        opcion.textContent = `${usuario.nombre} ${usuario.apellido}`;

        usuario_id.appendChild(opcion);
    });
}


async function consultarVehiculos(valor = "", criterio = "") {

    const { data, error } = await supabase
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

    if (error) {
        console.error(error);

        Swal.fire("Error", "No se pudieron consultar los vehículos.", "error");
        return;
    }

    vehiculos = data || [];

    let resultado = vehiculos;

    if (valor !== "") {

        const busqueda = valor.toLowerCase();

        resultado = vehiculos.filter((vehiculo) => {

            const nombreUsuario = vehiculo.usuarios
                ? `${vehiculo.usuarios.nombre} ${vehiculo.usuarios.apellido}`.toLowerCase()
                : "";

            if (criterio === "placa") {
                return vehiculo.placa.toLowerCase().includes(busqueda);
            }

            if (criterio === "marca") {
                return vehiculo.marca.toLowerCase().includes(busqueda);
            }

            if (criterio === "usuario") {
                return nombreUsuario.includes(busqueda);
            }

            return false;
        });
    }

    tbodyVehiculos.innerHTML = "";

    resultado.forEach((vehiculo) => {

        const fila = document.createElement("tr");

        const nombreUsuario = vehiculo.usuarios
            ? `${vehiculo.usuarios.nombre} ${vehiculo.usuarios.apellido}`
            : "Sin usuario";

        const datos = [
            nombreUsuario,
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

        tbodyVehiculos.appendChild(fila);
    });

    if (resultado.length === 0) {

        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 7;
        celda.textContent = "No se encontraron vehículos registrados.";

        fila.appendChild(celda);
        tbodyVehiculos.appendChild(fila);
    }
}


async function guardarVehiculo() {

    const vehiculo = {
        usuario_id: Number(usuario_id.value),
        placa: placa.value.trim().toUpperCase(),
        marca: marca.value.trim(),
        modelo: modelo.value.trim() || null,
        color: color.value.trim() || null,
        tipo: tipo.value
    };

    if (!vehiculo.usuario_id || !vehiculo.placa || !vehiculo.marca) {

        Swal.fire("Atención", "Complete los campos obligatorios.", "warning");
        return;
    }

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

    if (error) {

        console.error(error);

        if (error.code === "23505") {
            Swal.fire("Atención", "Esta placa ya se encuentra registrada.", "warning");
        } else {
            Swal.fire("Error", "No se pudo guardar el vehículo.", "error");
        }

        return;
    }

    Swal.fire(
        "Correcto",
        txtId.value === ""
            ? "Vehículo registrado correctamente."
            : "Vehículo modificado correctamente.",
        "success"
    );

    limpiarFormulario();
    await consultarVehiculos();
}


async function modificarVehiculo(id) {

    const vehiculo = vehiculos.find((elemento) => elemento.id === Number(id));

    if (!vehiculo) {
        Swal.fire("Error", "No se encontró el vehículo seleccionado.", "error");
        return;
    }

    txtId.value = vehiculo.id;
    usuario_id.value = vehiculo.usuario_id;
    placa.value = vehiculo.placa;
    marca.value = vehiculo.marca;
    modelo.value = vehiculo.modelo || "";
    color.value = vehiculo.color || "";
    tipo.value = vehiculo.tipo || "Automóvil";

    btnGuardar.textContent = "Guardar cambios";

    formVehiculo.scrollIntoView({ behavior: "smooth" });
}


async function eliminarVehiculo(id) {

    const vehiculo = vehiculos.find((elemento) => elemento.id === Number(id));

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

        console.error(error);

        Swal.fire("Error", "No se pudo eliminar el vehículo.", "error");
        return;
    }

    Swal.fire("Correcto", "Vehículo eliminado correctamente.", "success");

    await consultarVehiculos();
}


function limpiarFormulario() {

    formVehiculo.reset();

    txtId.value = "";

    tipo.value = "Automóvil";

    btnGuardar.textContent = "Registrar vehículo";
}
