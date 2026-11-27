document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("signup-form");
    const feedback = document.getElementById("signup-feedback");

    document.querySelectorAll(".toggle-password").forEach((btn) => {
        btn.addEventListener("click", () => {
            const targetId = btn.dataset.target;
            const input = document.getElementById(targetId);
            const icon = btn.querySelector("i");
            if (!input) return;
            if (input.type === "password") {
                input.type = "text";
                icon.classList.replace("fa-eye", "fa-eye-slash");
            } else {
                input.type = "password";
                icon.classList.replace("fa-eye-slash", "fa-eye");
            }
        });
    });

    function showFeedback(message, isError = true) {
        if (!feedback) return;
        feedback.textContent = message;
        feedback.className = isError
            ? "mb-4 rounded-xl px-4 py-3 text-sm font-medium bg-red-50 text-red-700 border border-red-200"
            : "mb-4 rounded-xl px-4 py-3 text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-200";
        feedback.classList.remove("hidden");
    }

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.querySelector(".name").value.trim();
        const email = document.querySelector(".email").value.trim();
        const password = document.querySelector(".password").value.trim();
        const confirmPassword = document.querySelector(".confirm-password").value.trim();

        if (name === "" || email === "" || password === "" || confirmPassword === "") {
            showFeedback("Please fill in all fields.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email)) {
            showFeedback("Please enter a valid email address.");
            return;
        }

        if (password.length < 6) {
            showFeedback("Password must be at least 6 characters.");
            return;
        }

        if (password !== confirmPassword) {
            showFeedback("Passwords do not match.");
            return;
        }

        const users = JSON.parse(localStorage.getItem("users")) || [];
        const exists = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

        if (exists) {
            showFeedback("An account with this email is already registered.");
            return;
        }

        users.push({ name, email, password });
        localStorage.setItem("users", JSON.stringify(users));

        showFeedback("Account created successfully! Redirecting to login...", false);
        setTimeout(() => {
            window.location.href = "login.html";
        }, 850);
    });
});
