
import { supabase } from "./supabase.js";

const formulario = document.getElementById("formLogin");
const btnRecuperar = document.getElementById("btnRecuperar");

formulario.addEventListener("submit", async (e) => {
    e.preventDefault();

    const correo = document.getElementById("correo").value.trim();
    const contrasena = document.getElementById("contrasena").value;
    const boton = document.getElementById("btnLogin");

    boton.disabled = true;
    boton.textContent = "Ingresando...";

    const { data, error } = await supabase.auth.signInWithPassword({
        email: correo,
        password: contrasena
    });

    if (error) {
        await Swal.fire("Error", "Correo o contraseña incorrectos.", "error");

        boton.disabled = false;
        boton.textContent = "Ingresar";
        return;
    }

    const { data: perfil, error: errorPerfil } = await supabase
        .from("usuarios")
        .select("id,nombre,apellido,rol,estado")
        .eq("auth_user_id", data.user.id)
        .single();

    if (errorPerfil || !perfil) {
        await supabase.auth.signOut();

        await Swal.fire("Error", "No se encontró el perfil del usuario.", "error");

        boton.disabled = false;
        boton.textContent = "Ingresar";
        return;
    }

    if (perfil.estado === "Inactivo") {
        await supabase.auth.signOut();

        await Swal.fire("Acceso denegado", "Tu usuario se encuentra inactivo.", "warning");

        boton.disabled = false;
        boton.textContent = "Ingresar";
        return;
    }

    await Swal.fire({
        title: "Bienvenido",
        text: perfil.nombre + " " + perfil.apellido,
        icon: "success",
        timer: 1400,
        showConfirmButton: false
    });

    window.location.href = "index.html";
});

btnRecuperar.addEventListener("click", async () => {

    const { value: correo } = await Swal.fire({
        title: "Recuperar contraseña",
        text: "Ingresa el correo electrónico asociado a tu cuenta.",
        input: "email",
        inputPlaceholder: "correo@ejemplo.com",
        showCancelButton: true,
        confirmButtonText: "Enviar enlace",
        cancelButtonText: "Cancelar",
        inputValidator: (value) => {
            if (!value) {
                return "Debes ingresar tu correo electrónico.";
            }
        }
    });

    if (!correo) return;

    const { error } = await supabase.auth.resetPasswordForEmail(
        correo.trim(),
        {
            redirectTo: new URL("recuperar.html", window.location.href).href
        }
    );

    if (error) {
        Swal.fire("Error", error.message, "error");
        return;
    }

    Swal.fire(
        "Correo enviado",
        "Si el correo está asociado a una cuenta, recibirás instrucciones para restablecer tu contraseña.",
        "success"
    );
});
