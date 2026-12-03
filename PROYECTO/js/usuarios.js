
import { supabase } from "./supabase.js";



const criterioBusqueda = document.getElementById("criterioBusqueda");
const valorBusqueda = document.getElementById("valorBusqueda");
const formBusqueda = document.getElementById("formBusqueda");
const btnMostrarTodos = document.getElementById("btnMostrarTodos");


const txtId = document.getElementById("txtId");
const nombreEditar = document.getElementById("nombreEditar");
const apellidoEditar = document.getElementById("apellidoEditar");
const correoEditar = document.getElementById("correoEditar");
const carreraEditar = document.getElementById("carreraEditar");
const fechaEditar = document.getElementById("fechaEditar");
const rolEditar = document.getElementById("rolEditar");
const estadoEditar = document.getElementById("estadoEditar");

const formularioEdicion = document.getElementById("formularioEdicion");
const seccionEdicion = document.getElementById("seccionEdicion");
const btnCancelar = document.getElementById("btnCancelar");


const tbody = document.getElementById("tbodyUsuarios");



window.onload = () => {
    consultarUsuarios();
};

// Eventos


formBusqueda.addEventListener("submit", async (event) => {
    event.preventDefault();

    const criterio = criterioBusqueda.value;
    const valor = valorBusqueda.value.trim();

    if (!criterio || !valor) {
        Swal.fire("Búsqueda incompleta", "Seleccione un criterio e ingrese un dato.", "warning");
        return;
    }

    await consultarUsuarios(valor, criterio);
});

btnMostrarTodos.addEventListener("click", async () => {
    criterioBusqueda.value = "";
    valorBusqueda.value = "";

    await consultarUsuarios();
});

formularioEdicion.addEventListener("submit", async (event) => {
    event.preventDefault();

    await guardarCambios();
});

btnCancelar.addEventListener("click", () => {
    cancelarEdicion();
});

tbody.addEventListener("click", async (event) => {

    const target = event.target;

    if (target.classList.contains("btnEditar")) {
        const id = target.getAttribute("data-id");

        await modificarUsuario(id);
    }

    if (target.classList.contains("btnEliminar")) {
        const id = target.getAttribute("data-id");

        await eliminarUsuario(id);
    }
});

// Funciones

const consultarUsuarios = async (valor = "", criterio = "") => {

    // Consultamos los usuarios de Supabase
    const { data, error } = await supabase
        .from("usuarios")
        .select("id,nombre,apellido,correo,carrera,fecha_nacimiento,rol,estado")
        .order("id", { ascending: true });

    if (error) {
        console.error(error);
        Swal.fire("Error cargando usuarios", error.message, "error");
        return;
    }

    let usuarios = data;

    if (valor.length > 0) {

        const busqueda = valor.toLowerCase();

        if (criterio === "nombre") {

            usuarios = data.filter((u) => {
                const nombreCompleto = `${u.nombre} ${u.apellido}`.toLowerCase();

                return nombreCompleto.includes(busqueda);
            });

        } else if (criterio === "correo") {

            usuarios = data.filter((u) =>
                u.correo.toLowerCase().includes(busqueda)
            );
        }
    }

    tbody.innerHTML = "";

    usuarios.forEach((u) => {

        const tr = document.createElement("tr");

        tr.setAttribute("data-id", u.id);

        const nombreCompleto = `${u.nombre} ${u.apellido}`;

        const valores = [
            nombreCompleto,
            u.correo,
            u.rol,
            u.estado
        ];

        valores.forEach((valor) => {
            const td = document.createElement("td");
            td.textContent = valor ?? "";
            tr.appendChild(td);
        });

        const tdAcciones = document.createElement("td");

        const btnEditar = document.createElement("button");
        btnEditar.textContent = "Modificar";
        btnEditar.classList.add("btn", "btnEditar");
        btnEditar.setAttribute("data-id", u.id);
        btnEditar.type = "button";

        const btnEliminar = document.createElement("button");
        btnEliminar.textContent = "Eliminar";
        btnEliminar.classList.add("btn", "btnEliminar");
        btnEliminar.setAttribute("data-id", u.id);
        btnEliminar.type = "button";

        tdAcciones.appendChild(btnEditar);
        tdAcciones.appendChild(btnEliminar);

        tr.appendChild(tdAcciones);

        tbody.appendChild(tr);
    });

    console.log("Usuarios recibidos de Supabase:", usuarios);

    if (valor.length > 0) {

        if (usuarios.length > 0) {
            Swal.fire(
                "Búsqueda completada",
                `Se encontraron ${usuarios.length} usuario(s).`,
                "success"
            );
        } else {
            Swal.fire(
                "Sin resultados",
                "No se encontraron usuarios.",
                "info"
            );
        }
    }
};


const modificarUsuario = async (id) => {

    const { data, error } = await supabase
        .from("usuarios")
        .select("id,nombre,apellido,correo,carrera,fecha_nacimiento,rol,estado")
        .eq("id", id)
        .single();

    if (error) {
        console.error(error);
        Swal.fire("Error", "No se pudo cargar la información del usuario.", "error");
        return;
    }

    txtId.value = data.id;
    nombreEditar.value = data.nombre;
    apellidoEditar.value = data.apellido;
    correoEditar.value = data.correo;
    carreraEditar.value = data.carrera ?? "";
    fechaEditar.value = data.fecha_nacimiento ?? "";
    rolEditar.value = data.rol;
    estadoEditar.value = data.estado;

    seccionEdicion.hidden = false;

    seccionEdicion.scrollIntoView({
        behavior: "smooth"
    });
};


const guardarCambios = async () => {

    const usuario = {
        nombre: nombreEditar.value.trim(),
        apellido: apellidoEditar.value.trim(),
        correo: correoEditar.value.trim(),
        carrera: carreraEditar.value.trim() || null,
        fecha_nacimiento: fechaEditar.value || null,
        rol: rolEditar.value,
        estado: estadoEditar.value
    };

    if (!usuario.nombre || !usuario.apellido || !usuario.correo) {
        Swal.fire(
            "Campos incompletos",
            "Complete el nombre, apellido y correo electrónico.",
            "warning"
        );
        return;
    }

    const { error } = await supabase
        .from("usuarios")
        .update(usuario)
        .eq("id", txtId.value);

    if (error) {
        console.error(error);
        Swal.fire("Error actualizando usuario", error.message, "error");
        return;
    }

    await Swal.fire(
        "¡Actualizado!",
        "La información del usuario se actualizó correctamente.",
        "success"
    );

    cancelarEdicion();

    await consultarUsuarios();
};


const cancelarEdicion = () => {

    txtId.value = "";

    formularioEdicion.reset();

    seccionEdicion.hidden = true;
};


const eliminarUsuario = async (id) => {

    const { data, error: errorConsulta } = await supabase
        .from("usuarios")
        .select("nombre,apellido")
        .eq("id", id)
        .single();

    if (errorConsulta) {
        console.error(errorConsulta);
        Swal.fire("Error", "No se pudo consultar el usuario.", "error");
        return;
    }

    const nombreCompleto = `${data.nombre} ${data.apellido}`;

    const resultado = await Swal.fire({
        title: "¿Está seguro?",
        text: `¿Desea eliminar a ${nombreCompleto}?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar"
    });

    if (!resultado.isConfirmed) return;

    const { error } = await supabase
        .from("usuarios")
        .delete()
        .eq("id", id);

    if (error) {
        console.error(error);
        Swal.fire("Error al eliminar", error.message, "error");
        return;
    }

    await Swal.fire(
        "¡Eliminado!",
        "El usuario se eliminó correctamente.",
        "success"
    );

    await consultarUsuarios();
};

// CRUD meaning: Create, Read, Update, Delete 