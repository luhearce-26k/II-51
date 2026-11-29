
import { supabase } from "./supabase.js";

// Referencias a los elementos HTML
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

// Variable para almacenar los vehículos consultados
let vehiculos = [];

// Eventos
window.addEventListener("load", async () => {
    await cargarUsuarios();
    await consultarVehiculos();
});

// Evento para registrar o modificar un vehículo
formVehiculo.addEventListener("submit", async (event) => {
    event.preventDefault();
    await guardarVehiculo();
});

// Evento para buscar vehículos
formBusqueda.addEventListener("submit", async (event) => {
    event.preventDefault();

    await consultarVehiculos(
        valorBusqueda.value.trim(),
        criterioBusqueda.value
    );
});

// Evento para mostrar todos los vehículos
btnMostrarTodos.addEventListener("click", async () => {
    valorBusqueda.value = "";
    await consultarVehiculos();
});

// Evento para cancelar la edición
btnCancelar.addEventListener("click", () => {
    limpiarFormulario();
});

// Eventos para editar y eliminar vehículos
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


// Función para cargar los usuarios en el selector
async function cargarUsuarios() {

    const { data, error } = await supabase
        .from("usuarios")
        .select("id, nombre, apellido")
        .order("nombre", { ascending: true });

    if (error) {
        Swal.fire("Error", "No se pudieron cargar los usuarios.", "error");
        return;
    }

    // Limpiar las opciones anteriores
    usuario_id.innerHTML = '<option value="">Seleccione un usuario</option>';

    // Agregar cada usuario al selector
    data.forEach((usuario) => {

        const opcion = document.createElement("option");

        opcion.value = usuario.id;
        opcion.textContent = `${usuario.nombre} ${usuario.apellido}`;

        usuario_id.appendChild(opcion);
    });
}


// Función para consultar los vehículos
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

    // Guardar los vehículos consultados
    vehiculos = data || [];

    // Aplicar el filtro de búsqueda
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

    // Limpiar la tabla antes de mostrar los resultados
    tbodyVehiculos.innerHTML = "";

    // Recorrer los vehículos y crear las filas
    resultado.forEach((vehiculo) => {

        const fila = document.createElement("tr");

        const nombreUsuario = vehiculo.usuarios
            ? `${vehiculo.usuarios.nombre} ${vehiculo.usuarios.apellido}`
            : "Sin usuario";

        // Crear las celdas de información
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

        // Crear la celda de acciones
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

    // Informar si no existen resultados
    if (resultado.length === 0) {

        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 7;
        celda.textContent = "No se encontraron vehículos registrados.";

        fila.appendChild(celda);
        tbodyVehiculos.appendChild(fila);
    }
}


// Función para registrar o modificar un vehículo
async function guardarVehiculo() {

    // Obtener los datos del formulario
    const vehiculo = {
        usuario_id: Number(usuario_id.value),
        placa: placa.value.trim().toUpperCase(),
        marca: marca.value.trim(),
        modelo: modelo.value.trim() || null,
        color: color.value.trim() || null,
        tipo: tipo.value
    };

    // Validar los campos obligatorios
    if (!vehiculo.usuario_id || !vehiculo.placa || !vehiculo.marca) {

        Swal.fire("Atención", "Complete los campos obligatorios.", "warning");
        return;
    }

    let error;

    // Si existe un ID, se modifica el vehículo
    if (txtId.value !== "") {

        const respuesta = await supabase
            .from("vehiculos")
            .update(vehiculo)
            .eq("id", txtId.value);

        error = respuesta.error;

    } else {

        // Si no existe un ID, se registra un vehículo nuevo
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

    // Limpiar el formulario y actualizar la tabla
    limpiarFormulario();
    await consultarVehiculos();
}


// Función para cargar los datos de un vehículo en el formulario
async function modificarVehiculo(id) {

    const vehiculo = vehiculos.find((elemento) => elemento.id === Number(id));

    if (!vehiculo) {
        Swal.fire("Error", "No se encontró el vehículo seleccionado.", "error");
        return;
    }

    // Colocar los datos del vehículo en los campos
    txtId.value = vehiculo.id;
    usuario_id.value = vehiculo.usuario_id;
    placa.value = vehiculo.placa;
    marca.value = vehiculo.marca;
    modelo.value = vehiculo.modelo || "";
    color.value = vehiculo.color || "";
    tipo.value = vehiculo.tipo || "Automóvil";

    // Cambiar el texto del botón
    btnGuardar.textContent = "Guardar cambios";

    // Desplazarse hacia el formulario
    formVehiculo.scrollIntoView({ behavior: "smooth" });
}


// Función para eliminar un vehículo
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


// Función para limpiar el formulario
function limpiarFormulario() {

    formVehiculo.reset();

    txtId.value = "";

    tipo.value = "Automóvil";

    btnGuardar.textContent = "Registrar vehículo";
}
