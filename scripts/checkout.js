document.addEventListener("DOMContentLoaded", async () => {
    const loggedUser = window.OSZA.getLoggedUser();
    if (!loggedUser) {
        window.OSZA.showToast("Please login to access checkout.", "error");
        setTimeout(() => {
            window.location.href = "login.html";
        }, 650);
        return;
    }

    const orderSummary = document.querySelector(".order-summary");

    // Pre-fill logged-in user details if available
    if (loggedUser) {
        const nameInput = document.querySelector(".name");
        const emailInput = document.querySelector(".email");
        if (nameInput && !nameInput.value) nameInput.value = loggedUser.name || "";
        if (emailInput && !emailInput.value) emailInput.value = loggedUser.email || "";
    }

    try {
        const products = await window.OSZA.getProducts();
        const cart = window.OSZA.getCart();
        const checkoutProducts = [];

        cart.forEach((item) => {
            const product = products.find((p) => String(p.id) === String(item.id));
            if (product) {
                checkoutProducts.push({
                    ...product,
                    quantity: Number(item.quantity || 1)
                });
            }
        });

        renderCheckout(checkoutProducts);
    } catch (err) {
        console.error("Failed to load checkout summary:", err);
        if (orderSummary) {
            orderSummary.innerHTML = `<p class="text-sm text-red-600">Unable to load order summary.</p>`;
        }
    }

    function renderCheckout(products) {
        let html = `<h2 class="text-xl font-bold text-gray-900 mb-5">Order Summary</h2>`;
        let subtotal = 0;

        products.forEach((product) => {
            subtotal += (product.priceCents / 10) * product.quantity;
            html += `
            <div class="flex justify-between gap-3 mb-3 text-sm">
                <div class="min-w-0">
                    <p class="font-semibold text-gray-900 truncate">${window.OSZA.escapeHtml(product.name)}</p>
                    <p class="text-xs text-gray-500">Qty: ${product.quantity}</p>
                </div>
                <span class="font-semibold shrink-0">
                    Rs.${((product.priceCents / 10) * product.quantity).toFixed(2)}
                </span>
            </div>`;
        });

        const shipping = products.length > 0 ? 50 : 0;
        const tax = subtotal * 0.05;
        const total = subtotal + shipping + tax;

        html += `
        <hr class="my-4 border-purple-200">
        <div class="space-y-2 text-sm">
            <div class="flex justify-between text-gray-700">
                <span>Subtotal</span>
                <span>Rs.${subtotal.toFixed(2)}</span>
            </div>
            <div class="flex justify-between text-gray-700">
                <span>Shipping</span>
                <span>Rs.${shipping.toFixed(2)}</span>
            </div>
            <div class="flex justify-between text-gray-700">
                <span>Tax (5%)</span>
                <span>Rs.${tax.toFixed(2)}</span>
            </div>
        </div>
        <hr class="my-4 border-purple-200">
        <div class="flex justify-between text-lg font-bold text-gray-900">
            <span>Total</span>
            <span>Rs.${total.toFixed(2)}</span>
        </div>
        <button type="button" class="place-order w-full mt-6 bg-purple-600 text-white font-semibold py-3 rounded-xl hover:bg-purple-700 shadow-xs transition cursor-pointer">
            Place Order
        </button>`;

        orderSummary.innerHTML = html;
        document.querySelector(".place-order").addEventListener("click", validateForm);
    }

    function validateForm() {
        const name = document.querySelector(".name").value.trim();
        const email = document.querySelector(".email").value.trim();
        const phone = document.querySelector(".Phone").value.trim();
        const address = document.querySelector(".address").value.trim();
        const city = document.querySelector(".city").value.trim();
        const state = document.querySelector(".state").value.trim();
        const pincode = document.querySelector(".pincode").value.trim();
        const payment = document.querySelector('input[name="payment"]:checked');

        if (!name || !email || !phone || !address || !city || !state || !pincode || !payment) {
            window.OSZA.showToast("Please fill in all fields and select a payment method.", "error");
            return;
        }

        if (!/^[A-Za-z ]+$/.test(name)) {
            window.OSZA.showToast("Please enter a valid name.", "error");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            window.OSZA.showToast("Please enter a valid email address.", "error");
            return;
        }

        if (!/^[0-9]{10}$/.test(phone)) {
            window.OSZA.showToast("Phone number must contain exactly 10 digits.", "error");
            return;
        }

        if (!/^[0-9]{6}$/.test(pincode)) {
            window.OSZA.showToast("Pincode must contain exactly 6 digits.", "error");
            return;
        }

        const orderId = "OSZA-" + Date.now() + Math.floor(Math.random() * 1000);
        localStorage.setItem("orderId", orderId);
        window.OSZA.saveCart([]);
        window.location.href = "success.html";
    }
});
