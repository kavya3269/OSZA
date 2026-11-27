let allProducts = [];

document.addEventListener("DOMContentLoaded", async () => {
    const wishlistProducts = document.querySelector(".wishlist-products");
    const shoppingBtn = document.querySelector(".Continue-shopping");

    if (shoppingBtn) {
        shoppingBtn.addEventListener("click", () => {
            window.location.href = "products.html";
        });
    }

    async function refreshWishlist() {
        if (!allProducts.length) {
            allProducts = await window.OSZA.getProducts();
        }
        const wishlist = window.OSZA.getWishlist();
        const selectedProducts = [];

        wishlist.forEach((item) => {
            const product = allProducts.find((p) => String(p.id) === String(item.id));
            if (product) selectedProducts.push(product);
        });

        renderWishlist(selectedProducts);
    }

    function renderWishlist(products) {
        if (products.length === 0) {
            wishlistProducts.innerHTML = `
                <div class="col-span-full bg-white rounded-2xl border border-purple-100 p-12 text-center">
                    <i class="fa-regular fa-heart text-4xl text-purple-300 mb-3"></i>
                    <h2 class="text-xl font-bold text-gray-900">Your wishlist is empty</h2>
                    <p class="text-sm text-gray-500 mt-1 mb-5">Tap the heart icon on any product to save it here.</p>
                    <a href="products.html" class="inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition">
                        Explore Products
                    </a>
                </div>
            `;
            return;
        }

        wishlistProducts.innerHTML = products
            .map(
                (product) => `
            <div class="osza-card bg-white rounded-2xl border border-purple-100/80 shadow-sm overflow-hidden flex flex-col justify-between">
                <div>
                    <div class="relative bg-[#FAF7FF] h-48 flex items-center justify-center p-4 overflow-hidden">
                        <a href="product.html?id=${encodeURIComponent(product.id)}" class="w-full h-full flex items-center justify-center">
                            <img src="${window.OSZA.escapeHtml(product.image)}" alt="${window.OSZA.escapeHtml(product.name)}" class="osza-card-img max-w-full max-h-full object-contain">
                        </a>
                        <button type="button" aria-label="Remove from wishlist"
                            class="remove-wishlist absolute top-3 right-3 w-9 h-9 rounded-full bg-white shadow-sm border border-purple-100 text-red-500 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                            data-id="${window.OSZA.escapeHtml(product.id)}">
                            <i class="fa-solid fa-heart"></i>
                        </button>
                    </div>
                    <div class="px-4 pt-4 pb-2">
                        <p class="text-[11px] uppercase tracking-wider text-purple-600 font-semibold mb-1 truncate">${window.OSZA.escapeHtml(product.category || "")}</p>
                        <a href="product.html?id=${encodeURIComponent(product.id)}" class="text-sm font-semibold text-gray-900 hover:text-purple-700 line-clamp-2 min-h-[2.5rem] block">
                            ${window.OSZA.escapeHtml(product.name)}
                        </a>
                        <p class="text-lg font-bold text-gray-900 mt-2">
                            ${window.OSZA.formatPrice(product.priceCents)}
                        </p>
                    </div>
                </div>
                <div class="px-4 pb-4 pt-2">
                    <button type="button" class="add-cart-from-wish w-full py-2.5 bg-[#F5EDFF] hover:bg-[#EADCFF] text-purple-900 font-semibold text-sm rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                        data-id="${window.OSZA.escapeHtml(product.id)}">
                        <i class="fa-solid fa-bag-shopping text-xs"></i>
                        Add to Cart
                    </button>
                </div>
            </div>`
            )
            .join("");

        wishlistProducts.querySelectorAll(".remove-wishlist").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = String(e.currentTarget.dataset.id);
                const updated = window.OSZA.getWishlist().filter((w) => String(w.id) !== id);
                window.OSZA.saveWishlist(updated);
                window.OSZA.showToast("Removed from wishlist");
                refreshWishlist();
            });
        });

        wishlistProducts.querySelectorAll(".add-cart-from-wish").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = String(e.currentTarget.dataset.id);
                window.OSZA.addToCart(id, 1);
            });
        });
    }

    try {
        await refreshWishlist();
    } catch (err) {
        console.error("Failed to load wishlist:", err);
        wishlistProducts.innerHTML = `<p class="col-span-full text-center text-gray-500 py-10">Unable to load wishlist right now.</p>`;
    }
});
