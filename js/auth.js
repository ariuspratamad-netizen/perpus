
// =====================================
// AUTHENTICATION - PERPUSTAKAAN DIGITAL
// =====================================

// Fungsi notifikasi
function showToast(message, type = "info") {
    console.log(`[${type.toUpperCase()}] ${message}`);

    let toast = document.getElementById("auth-toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "auth-toast";

        Object.assign(toast.style, {
            position: "fixed",
            top: "20px",
            right: "20px",
            padding: "14px 20px",
            borderRadius: "8px",
            color: "white",
            zIndex: "99999",
            maxWidth: "350px",
            fontSize: "14px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
        });

        document.body.appendChild(toast);
    }

    toast.style.background =
        type === "error" ? "#dc2626" :
        type === "success" ? "#16a34a" : "#2563eb";

    toast.textContent = message;
    toast.style.display = "block";

    clearTimeout(window.authToastTimer);

    window.authToastTimer = setTimeout(() => {
        toast.style.display = "none";
    }, 4000);
}

// Fungsi tombol loading
function setBusy(button, busy) {
    if (!button) return;

    if (!button.dataset.original) {
        button.dataset.original = button.textContent;
    }

    button.disabled = busy;
    button.textContent = busy
        ? "Memproses..."
        : button.dataset.original;
}

// =====================================
// LOGIN DAN REGISTER
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("login-form");
    const regForm = document.getElementById("register-form");

    // Periksa konfigurasi Supabase
    if (
        typeof isSupabaseConfigured !== "function" ||
        !isSupabaseConfigured() ||
        typeof supabaseClient === "undefined"
    ) {
        showToast(
            "Konfigurasi Supabase belum benar. Periksa js/supabase-config.js",
            "error"
        );

        [loginForm, regForm].forEach(form => {
            const button = form?.querySelector('button[type="submit"], button');
            if (button) button.disabled = true;
        });

        return;
    }

    // =====================================
    // LOGIN
    // =====================================

    loginForm?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const button = event.submitter ||
            loginForm.querySelector('button[type="submit"]');

        setBusy(button, true);

        try {
            const email = document.getElementById("email")?.value.trim();
            const password = document.getElementById("password")?.value;

            if (!email || !password) {
                showToast("Email dan password wajib diisi.", "error");
                return;
            }

            const { data, error } =
                await supabaseClient.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) {
                showToast(error.message, "error");
                return;
            }

            if (!data.user) {
                showToast("Data pengguna tidak ditemukan.", "error");
                return;
            }

            // Ambil role pengguna
            const { data: profile, error: profileError } =
                await supabaseClient
                    .from("profiles")
                    .select("role")
                    .eq("id", data.user.id)
                    .single();

            if (profileError || !profile) {
                showToast(
                    "Login berhasil, tetapi profil tidak ditemukan. Periksa tabel profiles di Supabase.",
                    "error"
                );

                await supabaseClient.auth.signOut();
                return;
            }

            showToast("Login berhasil!", "success");

            // Arahkan sesuai role
            if (profile.role === "admin") {
                window.location.href = "dashboard-admin.html";
            } else {
                window.location.href = "dashboard-user.html";
            }

        } catch (error) {
            console.error("Login error:", error);
            showToast("Terjadi kesalahan: " + error.message, "error");

        } finally {
            setBusy(button, false);
        }
    });

    // =====================================
    // REGISTER
    // =====================================

    regForm?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const button = event.submitter ||
            regForm.querySelector('button[type="submit"]');

        setBusy(button, true);

        try {
            const fullName =
                document.getElementById("full-name")?.value.trim();

            const email =
                document.getElementById("email")?.value.trim();

            const password =
                document.getElementById("password")?.value;

            if (!fullName || !email || !password) {
                showToast("Semua kolom wajib diisi.", "error");
                return;
            }

            if (password.length < 6) {
                showToast(
                    "Password minimal 6 karakter.",
                    "error"
                );
                return;
            }

            const { data, error } =
                await supabaseClient.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName
                        }
                    }
                });

            if (error) {
                showToast(error.message, "error");
                return;
            }

            if (data.session) {
                showToast(
                    "Pendaftaran berhasil!",
                    "success"
                );

                setTimeout(() => {
                    window.location.href = "dashboard-user.html";
                }, 1200);

            } else {
                showToast(
                    "Pendaftaran berhasil. Periksa email untuk konfirmasi, lalu login.",
                    "success"
                );
            }

        } catch (error) {
            console.error("Register error:", error);
            showToast("Terjadi kesalahan: " + error.message, "error");

        } finally {
            setBusy(button, false);
        }
    });

});
