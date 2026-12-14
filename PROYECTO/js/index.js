
import { supabase } from "./supabase.js";

const nombreUsuario = document.getElementById("nombreUsuario");
const rolUsuario = document.getElementById("rolUsuario");
const btnCerrarSesion = document.getElementById("btnCerrarSesion");

async function cargarUsuario() {

    const { data: sesion, error: errorSesion } = await supabase.auth.getSession();

    if (errorSesion || !sesion.session) {
        window.location.href = "login.html";
        return;
    }

    const { data: perfil, error } = await supabase
        .from("usuarios")
        .select("nombre, apellido, rol, estado")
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

    nombreUsuario.textContent = perfil.nombre + " " + perfil.apellido;
    rolUsuario.textContent = perfil.rol;
}

btnCerrarSesion.addEventListener("click", async () => {

    const resultado = await Swal.fire({
        title: "¿Cerrar sesión?",
        text: "¿Deseas salir de U Parking?",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, cerrar sesión",
        cancelButtonText: "Cancelar"
    });

    if (!resultado.isConfirmed) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
        Swal.fire("Error", error.message, "error");
        return;
    }

    window.location.href = "login.html";
});

cargarUsuario();
