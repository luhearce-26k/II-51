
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

let usuarioActual = null;
let perfilActual = null;

async function inicializar() {
    const { data: { session }, error: errorSesion } = await supabase.auth.getSession();

    if (errorSesion || !session) {
        window.location.href = "login.html";
        return;
    }

    usuarioActual = session.user;

    const { data: perfil, error } = await supabase
        .from("usuarios")
        .select("id,nombre,apellido,correo,rol,estado,auth_user_id")
        .eq("auth_user_id", usuarioActual.id)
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

    if (perfilActual.rol !== "Administrador") {
        await Swal.fire("Acceso restringido", "Solo los administradores pueden gestionar los usuarios.", "warning");
        window.location.href = "index.html";
        return;
    }

    await consultarUsuarios();
}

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

    if (perfilActual?.rol !== "Administrador") return;

    await guardarCambios();
});

btnCancelar.addEventListener("click", cancelarEdicion);

tbody.addEventListener("click", async (event) => {
    const boton = event.target.closest("button");

    if (!boton || perfilActual?.rol !== "Administrador") return;

    const id = boton.dataset.id;

    if (boton.classList.contains("btnEditar")) {
        await modificarUsuario(id);
    }

    if (boton.classList.contains("btnEliminar")) {
        await eliminarUsuario(id);
    }
});

async function consultarUsuarios(valor = "", criterio = "") {
    const { data, error } = await supabase
        .from("usuarios")
        .select("id,nombre,apellido,correo,carrera,fecha_nacimiento,rol,estado")
        .order("id", { ascending: true });

    if (error) {
        console.error(error);
        Swal.fire("Error cargando usuarios", error.message, "error");
        return;
    }

    let usuarios = data || [];

    if (valor.length > 0) {
        const busqueda = valor.toLowerCase();

        if (criterio === "nombre") {
            usuarios = usuarios.filter((usuario) => {
                const nombreCompleto = `${usuario.nombre} ${usuario.apellido}`.toLowerCase();
                return nombreCompleto.includes(busqueda);
            });
        }

        if (criterio === "correo") {
            usuarios = usuarios.filter((usuario) =>
                (usuario.correo || "").toLowerCase().includes(busqueda)
            );
        }
    }

    tbody.innerHTML = "";

    usuarios.forEach((usuario) => {
        const fila = document.createElement("tr");

        const valores = [
            `${usuario.nombre || ""} ${usuario.apellido || ""}`,
            usuario.correo,
            usuario.rol,
            usuario.estado
        ];

        valores.forEach((valorCelda) => {
            const celda = document.createElement("td");
            celda.textContent = valorCelda ?? "";
            fila.appendChild(celda);
        });

        const celdaAcciones = document.createElement("td");

        const btnEditar = document.createElement("button");
        btnEditar.textContent = "Modificar";
        btnEditar.classList.add("btn", "btnEditar");
        btnEditar.dataset.id = usuario.id;
        btnEditar.type = "button";

        const btnEliminar = document.createElement("button");
        btnEliminar.textContent = "Eliminar";
        btnEliminar.classList.add("btn", "btnEliminar");
        btnEliminar.dataset.id = usuario.id;
        btnEliminar.type = "button";

        celdaAcciones.appendChild(btnEditar);
        celdaAcciones.appendChild(btnEliminar);

        fila.appendChild(celdaAcciones);
        tbody.appendChild(fila);
    });

    if (usuarios.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 5;
        celda.textContent = "No se encontraron usuarios.";

        fila.appendChild(celda);
        tbody.appendChild(fila);
    }

    if (valor.length > 0) {
        Swal.fire(
            usuarios.length > 0 ? "Búsqueda completada" : "Sin resultados",
            usuarios.length > 0
                ? `Se encontraron ${usuarios.length} usuario(s).`
                : "No se encontraron usuarios.",
            usuarios.length > 0 ? "success" : "info"
        );
    }
}

async function modificarUsuario(id) {
    const { data, error } = await supabase
        .from("usuarios")
        .select("id,nombre,apellido,correo,carrera,fecha_nacimiento,rol,estado")
        .eq("id", id)
        .single();

    if (error || !data) {
        console.error(error);
        Swal.fire("Error", "No se pudo cargar la información del usuario.", "error");
        return;
    }

    txtId.value = data.id;
    nombreEditar.value = data.nombre || "";
    apellidoEditar.value = data.apellido || "";
    correoEditar.value = data.correo || "";
    carreraEditar.value = data.carrera || "";
    fechaEditar.value = data.fecha_nacimiento || "";
    rolEditar.value = data.rol || "Estudiante";
    estadoEditar.value = data.estado || "Activo";

    seccionEdicion.hidden = false;

    seccionEdicion.scrollIntoView({
        behavior: "smooth"
    });
}

async function guardarCambios() {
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
        Swal.fire("Campos incompletos", "Complete el nombre, apellido y correo electrónico.", "warning");
        return;
    }

    if (!["Estudiante", "Administrador"].includes(usuario.rol)) {
        Swal.fire("Rol inválido", "Seleccione un rol permitido.", "warning");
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

    await Swal.fire("¡Actualizado!", "La información del usuario se actualizó correctamente.", "success");

    cancelarEdicion();
    await consultarUsuarios();
}

function cancelarEdicion() {
    txtId.value = "";
    formularioEdicion.reset();
    seccionEdicion.hidden = true;
}

async function eliminarUsuario(id) {
    if (perfilActual?.rol !== "Administrador") return;

    const { data, error: errorConsulta } = await supabase
        .from("usuarios")
        .select("nombre,apellido,auth_user_id")
        .eq("id", id)
        .single();

    if (errorConsulta || !data) {
        console.error(errorConsulta);
        Swal.fire("Error", "No se pudo consultar el usuario.", "error");
        return;
    }

    if (data.auth_user_id === usuarioActual.id) {
        Swal.fire("Acción no permitida", "No puede eliminar su propia cuenta de administrador.", "warning");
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

    await Swal.fire("¡Eliminado!", "El usuario se eliminó correctamente.", "success");

    await consultarUsuarios();
}

inicializar();

// CRUD meaning: Create, Read, Update, Delete 