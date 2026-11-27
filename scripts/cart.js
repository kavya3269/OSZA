let allProducts = [];

document.addEventListener("DOMContentLoaded", async () => {
    const cartProducts = document.querySelector(".cart-products");
    const subtotalEl = document.querySelector(".subtotal");
    const shippingEl = document.querySelector(".shipping");
    const taxEl = document.querySelector(".tax");
    const totalEl = document.querySelector(".total");
    const checkoutButton = document.querySelector(".checkout-btn");

    if (checkoutButton) {
        checkoutButton.addEventListener("click", () => {
            if (!window.OSZA.getLoggedUser()) {
                window.OSZA.showToast("Please login to proceed to checkout.", "error");
                setTimeout(() => {
                    window.location.href = "login.html";
                }, 750);
                return;
            }
            const cart = window.OSZA.getCart();
            if (cart.length === 0) {
                window.OSZA.showToast("Your cart is empty.", "error");
                return;
            }
            window.location.href = "checkoutpage.html";
        });
    }

    async function refreshCart() {
        if (!allProducts.length) {
            allProducts = await window.OSZA.getProducts();
        }
        const cart = window.OSZA.getCart();
        const selectedProducts = [];

        cart.forEach((item) => {
            const product = allProducts.find((p) => String(p.id) === String(item.id));
            if (product) {
                selectedProducts.push({
                    ...product,
                    quantity: Number(item.quantity || 1)
                });
            }
        });

        renderCart(selectedProducts);
        renderCartRecommendations(selectedProducts);
    }

    function renderCart(products) {
        if (products.length === 0) {
            cartProducts.innerHTML = `
                <div class="bg-white rounded-2xl border border-purple-100 p-10 text-center">
                    <i class="fa-solid fa-bag-shopping text-4xl text-purple-300 mb-3"></i>
                    <h2 class="text-xl font-bold text-gray-900">Your cart is empty</h2>
                    <p class="text-sm text-gray-500 mt-1 mb-5">Looks like you haven't added any items yet.</p>
                    <a href="products.html" class="inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition">
                        Continue Shopping
                    </a>
                </div>
            `;
            subtotalEl.textContent = "Rs.0.00";
            shippingEl.textContent = "Rs.0.00";
            taxEl.textContent = "Rs.0.00";
            totalEl.textContent = "Rs.0.00";
            return;
        }

        cartProducts.innerHTML = products
            .map(
                (product) => `
            <div class="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 bg-white p-4 sm:p-5 rounded-2xl border border-purple-100 shadow-xs">
                <a href="product.html?id=${encodeURIComponent(product.id)}" class="w-24 h-24 bg-[#FAF7FF] rounded-xl p-2 flex items-center justify-center shrink-0">
                    <img src="${window.OSZA.escapeHtml(product.image)}" alt="${window.OSZA.escapeHtml(product.name)}" class="max-w-full max-h-full object-contain">
                </a>

                <div class="flex-1 min-w-0">
                    <p class="text-xs text-purple-700 font-semibold uppercase tracking-wider">${window.OSZA.escapeHtml(product.category || "")}</p>
                    <a href="product.html?id=${encodeURIComponent(product.id)}" class="text-base sm:text-lg font-semibold text-gray-900 hover:text-purple-700 line-clamp-2 mt-0.5 block">
                        ${window.OSZA.escapeHtml(product.name)}
                    </a>
                    <p class="text-lg font-bold text-gray-900 mt-1.5">
                        ${window.OSZA.formatPrice(product.priceCents)}
                    </p>
                </div>

                <div class="flex items-center justify-between sm:justify-end gap-4">
                    <div class="flex items-center border border-purple-200 rounded-xl">
                        <button type="button" class="minus px-3.5 py-1.5 hover:bg-[#F5EDFF] rounded-l-xl cursor-pointer" data-id="${window.OSZA.escapeHtml(product.id)}">-</button>
                        <span class="px-3.5 text-sm font-semibold">${product.quantity}</span>
                        <button type="button" class="plus px-3.5 py-1.5 hover:bg-[#F5EDFF] rounded-r-xl cursor-pointer" data-id="${window.OSZA.escapeHtml(product.id)}">+</button>
                    </div>

                    <button type="button" aria-label="Remove item" class="remove text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition cursor-pointer" data-id="${window.OSZA.escapeHtml(product.id)}">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>`
            )
            .join("");

        let subTotalPrice = 0;
        products.forEach((product) => {
            subTotalPrice += (product.priceCents / 10) * product.quantity;
        });

        const shippingCharge = products.length > 0 ? 50 : 0;
        const taxAmount = subTotalPrice * 0.05;
        const totalPrice = subTotalPrice + shippingCharge + taxAmount;

        subtotalEl.textContent = `Rs.${subTotalPrice.toFixed(2)}`;
        shippingEl.textContent = `Rs.${shippingCharge.toFixed(2)}`;
        taxEl.textContent = `Rs.${taxAmount.toFixed(2)}`;
        totalEl.textContent = `Rs.${totalPrice.toFixed(2)}`;

        cartProducts.querySelectorAll(".plus").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = String(e.currentTarget.dataset.id);
                const cart = window.OSZA.getCart();
                const item = cart.find((c) => String(c.id) === id);
                if (item) item.quantity++;
                window.OSZA.saveCart(cart);
                refreshCart();
            });
        });

        cartProducts.querySelectorAll(".minus").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = String(e.currentTarget.dataset.id);
                const cart = window.OSZA.getCart();
                const item = cart.find((c) => String(c.id) === id);
                if (item && item.quantity > 1) {
                    item.quantity--;
                    window.OSZA.saveCart(cart);
                    refreshCart();
                }
            });
        });

        cartProducts.querySelectorAll(".remove").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = String(e.currentTarget.dataset.id);
                const cart = window.OSZA.getCart().filter((c) => String(c.id) !== id);
                window.OSZA.saveCart(cart);
                window.OSZA.showToast("Removed from cart");
                refreshCart();
            });
        });
    }

    function renderCartRecommendations(cartItems) {
        const recSection = document.getElementById("cart-recommended-section");
        const recGrid = document.getElementById("cart-recommended-grid");
        if (!recSection || !recGrid || !allProducts.length) return;

        const recs = window.OSZA.getYouMayAlsoLike(allProducts, cartItems, 4);
        if (recs.length > 0) {
            recGrid.innerHTML = recs.map((p) => window.OSZA.renderProductCard(p)).join("");
            window.OSZA.bindProductCardEvents(recGrid);
            recSection.classList.remove("hidden");
        }
    }

    try {
        await refreshCart();
    } catch (err) {
        console.error("Failed to load cart:", err);
        cartProducts.innerHTML = `<p class="text-center text-gray-500 py-10">Unable to load cart items right now.</p>`;
    }
});
