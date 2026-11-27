document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("login-form");
    const feedback = document.getElementById("login-feedback");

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

        const email = document.querySelector(".email").value.trim();
        const password = document.querySelector(".password").value.trim();

        if (email === "" || password === "") {
            showFeedback("Please fill in both email and password.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email)) {
            showFeedback("Please enter a valid email address.");
            return;
        }

        const users = JSON.parse(localStorage.getItem("users")) || [];
        const user = users.find(
            (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
        );

        if (!user) {
            showFeedback("Invalid email or password. Please try again.");
            return;
        }

        localStorage.setItem("loggedInUser", JSON.stringify(user));

        // Preserve guest cart & wishlist items by merging into user's storage
        if (window.OSZA && window.OSZA.syncUserStorageOnLogin) {
            window.OSZA.syncUserStorageOnLogin(user);
        }

        showFeedback("Login successful! Redirecting...", false);
        setTimeout(() => {
            window.location.href = "index.html";
        }, 650);
    });
});
