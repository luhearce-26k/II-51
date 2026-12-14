
import { supabase } from "./supabase.js";

const formulario = document.getElementById("formRecuperar");
const boton = document.getElementById("btnGuardar");

const { data, error } = await supabase.auth.getSession();

if (error || !data.session) {
    formulario.hidden = true;

    Swal.fire(
        "Enlace no válido",
        "Solicita nuevamente la recuperación de contraseña.",
        "error"
    );
}

formulario.addEventListener("submit", async (e) => {
    e.preventDefault();

    const contrasena = document.getElementById("contrasena").value;
    const confirmarContrasena = document.getElementById("confirmarContrasena").value;

    if (contrasena !== confirmarContrasena) {
        Swal.fire("Error", "Las contraseñas no coinciden.", "error");
        return;
    }

    boton.disabled = true;
    boton.textContent = "Guardando...";

    const { error } = await supabase.auth.updateUser({
        password: contrasena
    });

    if (error) {
        Swal.fire("Error", error.message, "error");

        boton.disabled = false;
        boton.textContent = "Guardar contraseña";
        return;
    }

    await supabase.auth.signOut();

    await Swal.fire(
        "Contraseña actualizada",
        "Tu contraseña fue modificada correctamente. Ya puedes iniciar sesión.",
        "success"
    );

    window.location.href = "login.html";
});
