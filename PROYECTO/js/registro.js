
import { supabase } from "./supabase.js";

const formulario = document.getElementById("formRegistro");

formulario.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const apellido = document.getElementById("apellido").value.trim();
    const carrera = document.getElementById("carrera").value.trim();
    const correo = document.getElementById("correo").value.trim();
    const contrasena = document.getElementById("contrasena").value;
    const confirmarContrasena = document.getElementById("confirmarContrasena").value;
    const boton = document.getElementById("btnRegistro");

    if (contrasena !== confirmarContrasena) {
        Swal.fire("Error", "Las contraseñas no coinciden.", "error");
        return;
    }

    boton.disabled = true;
    boton.textContent = "Creando cuenta...";

    const { data, error } = await supabase.auth.signUp({
        email: correo,
        password: contrasena,
        options: {
            data: {
                nombre: nombre,
                apellido: apellido,
                carrera: carrera
            }
        }
    });

    boton.disabled = false;
    boton.textContent = "Crear cuenta";

    if (error) {
        Swal.fire("Error", error.message, "error");
        return;
    }

    formulario.reset();

    if (data.session) {
        await Swal.fire(
            "Cuenta creada",
            "Tu cuenta fue creada correctamente. Ya puedes iniciar sesión.",
            "success"
        );
    } else {
        await Swal.fire(
            "Registro completado",
            "Revisa tu correo electrónico para confirmar tu cuenta y completar el registro.",
            "success"
        );
    }

    window.location.href = "login.html";
});
