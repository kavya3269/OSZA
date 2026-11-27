document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("product-detail-container");
    const breadcrumbName = document.getElementById("breadcrumb-name");
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("id");

    if (!productId) {
        container.innerHTML = `
            <div class="py-12 text-center">
                <h2 class="text-xl font-bold text-gray-900">Product not specified</h2>
                <a href="products.html" class="inline-block mt-4 bg-purple-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-700">Browse Products</a>
            </div>
        `;
        return;
    }

    try {
        const products = await window.OSZA.getProducts();
        const product = products.find((p) => String(p.id) === String(productId));

        if (!product) {
            container.innerHTML = `
                <div class="py-12 text-center">
                    <h2 class="text-xl font-bold text-gray-900">Product not found</h2>
                    <a href="products.html" class="inline-block mt-4 bg-purple-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-700">Back to Products</a>
                </div>
            `;
            return;
        }

        document.title = `${product.name} — OS ZA`;
        if (breadcrumbName) breadcrumbName.textContent = product.name;

        // Track recently viewed
        window.OSZA.trackProductView(product.id);

        const inWish = window.OSZA.isInWishlist(product.id);
        const stars = product.rating?.stars ?? 4.5;
        const count = product.rating?.count ?? 0;
        const keywords = Array.isArray(product.keywords) ? product.keywords : [];

        container.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
                <!-- Product Image -->
                <div class="bg-[#FAF7FF] rounded-2xl border border-purple-100 p-8 flex items-center justify-center h-[340px] sm:h-[440px]">
                    <img src="${window.OSZA.escapeHtml(product.image)}"
                         alt="${window.OSZA.escapeHtml(product.name)}"
                         class="max-w-full max-h-full object-contain">
                </div>

                <!-- Product Info -->
                <div class="flex flex-col">
                    <div class="flex items-center justify-between gap-3 flex-wrap">
                        <a href="products.html?category=${encodeURIComponent(product.category || "")}"
                           class="text-xs font-semibold uppercase tracking-wider text-purple-700 bg-[#F5EDFF] px-3 py-1 rounded-full hover:bg-[#EADCFF] transition">
                            ${window.OSZA.escapeHtml(product.category || "Collection")}
                        </a>
                        <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                            <span class="w-2 h-2 rounded-full bg-emerald-500"></span> In Stock
                        </span>
                    </div>

                    <h1 class="text-2xl sm:text-3xl font-bold text-gray-900 mt-4 leading-snug">
                        ${window.OSZA.escapeHtml(product.name)}
                    </h1>

                    <div class="flex items-center gap-3 mt-3">
                        <div class="flex items-center gap-1 text-amber-400 text-sm">
                            <i class="fa-solid fa-star"></i>
                            <span class="font-semibold text-gray-900 ml-1">${window.OSZA.escapeHtml(stars)}</span>
                        </div>
                        <span class="text-sm text-gray-500">(${window.OSZA.escapeHtml(count)} reviews)</span>
                    </div>

                    <div class="mt-6 pb-6 border-b border-purple-100">
                        <p class="text-3xl font-bold text-gray-900">
                            ${window.OSZA.formatPrice(product.priceCents)}
                        </p>
                        <p class="text-xs text-gray-500 mt-1">Inclusive of all taxes. Free delivery on eligible orders.</p>
                    </div>

                    <div class="mt-6">
                        <h3 class="text-sm font-bold text-gray-900 mb-2">Product Highlights</h3>
                        <p class="text-sm text-gray-600 leading-relaxed">
                            ${window.OSZA.escapeHtml(
                                product.description ||
                                    `${product.name} from our ${product.category} collection. Carefully selected for everyday quality and value.`
                            )}
                        </p>
                        ${
                            keywords.length > 0
                                ? `<div class="flex flex-wrap gap-2 mt-4">
                                    ${keywords
                                        .slice(0, 6)
                                        .map(
                                            (k) =>
                                                `<span class="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-lg">${window.OSZA.escapeHtml(k)}</span>`
                                        )
                                        .join("")}
                                   </div>`
                                : ""
                        }
                    </div>

                    <!-- Quantity & Actions -->
                    <div class="mt-8 flex flex-wrap items-center gap-4">
                        <div class="flex items-center border border-purple-200 rounded-xl bg-white">
                            <button type="button" id="qty-minus" class="px-4 py-3 text-gray-700 hover:bg-[#F5EDFF] rounded-l-xl cursor-pointer">-</button>
                            <span id="qty-value" class="px-4 py-3 font-semibold text-sm min-w-[40px] text-center">1</span>
                            <button type="button" id="qty-plus" class="px-4 py-3 text-gray-700 hover:bg-[#F5EDFF] rounded-r-xl cursor-pointer">+</button>
                        </div>

                        <button type="button" id="detail-add-cart"
                            class="flex-1 min-w-[180px] bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3.5 px-6 rounded-xl shadow-sm transition cursor-pointer flex items-center justify-center gap-2">
                            <i class="fa-solid fa-bag-shopping"></i>
                            Add to Cart
                        </button>

                        <button type="button" id="detail-wishlist"
                            class="px-4 py-3.5 rounded-xl border border-purple-200 hover:bg-[#F5EDFF] transition cursor-pointer flex items-center gap-2 text-sm font-semibold ${inWish ? "text-red-500 bg-red-50/40" : "text-gray-700"}">
                            <i class="${inWish ? "fa-solid" : "fa-regular"} fa-heart text-lg"></i>
                            <span class="hidden sm:inline">${inWish ? "Saved" : "Wishlist"}</span>
                        </button>
                    </div>

                    <button type="button" id="ask-ai-product"
                        class="mt-4 w-full sm:w-fit inline-flex items-center justify-center gap-2 text-xs font-semibold text-purple-700 bg-[#F5EDFF] hover:bg-[#EADCFF] px-4 py-2.5 rounded-xl transition cursor-pointer">
                        <i class="fa-solid fa-wand-magic-sparkles"></i>
                        Ask AI Assistant about this product
                    </button>
                </div>
            </div>
        `;

        let qty = 1;
        const qtyVal = document.getElementById("qty-value");
        document.getElementById("qty-minus").addEventListener("click", () => {
            if (qty > 1) {
                qty--;
                qtyVal.textContent = qty;
            }
        });
        document.getElementById("qty-plus").addEventListener("click", () => {
            qty++;
            qtyVal.textContent = qty;
        });

        document.getElementById("detail-add-cart").addEventListener("click", () => {
            window.OSZA.addToCart(product.id, qty);
        });

        document.getElementById("detail-wishlist").addEventListener("click", (e) => {
            const btn = e.currentTarget;
            const added = window.OSZA.toggleWishlist(product.id);
            const icon = btn.querySelector("i");
            const label = btn.querySelector("span");
            if (added) {
                btn.classList.add("text-red-500", "bg-red-50/40");
                btn.classList.remove("text-gray-700");
                icon.classList.replace("fa-regular", "fa-solid");
                if (label) label.textContent = "Saved";
            } else {
                btn.classList.remove("text-red-500", "bg-red-50/40");
                btn.classList.add("text-gray-700");
                icon.classList.replace("fa-solid", "fa-regular");
                if (label) label.textContent = "Wishlist";
            }
        });

        document.getElementById("ask-ai-product").addEventListener("click", () => {
            if (window.OSZA.openAIAssistant) {
                window.OSZA.openAIAssistant(`Suggest products similar to "${product.name}"`);
            }
        });

        // You May Also Like
        const likeSection = document.getElementById("you-may-like-section");
        const likeGrid = document.getElementById("you-may-like-grid");
        const related = window.OSZA.getYouMayAlsoLike(products, product, 4);
        if (related.length > 0 && likeSection && likeGrid) {
            likeGrid.innerHTML = related.map((p) => window.OSZA.renderProductCard(p)).join("");
            window.OSZA.bindProductCardEvents(likeGrid);
            likeSection.classList.remove("hidden");
        }

        // Recently Viewed (excluding current product)
        const recentSection = document.getElementById("detail-recent-section");
        const recentGrid = document.getElementById("detail-recent-grid");
        const recent = window.OSZA.getRecentlyViewedProducts(products, 4, [product.id]);
        if (recent.length > 0 && recentSection && recentGrid) {
            recentGrid.innerHTML = recent.map((p) => window.OSZA.renderProductCard(p)).join("");
            window.OSZA.bindProductCardEvents(recentGrid);
            recentSection.classList.remove("hidden");
        }
    } catch (err) {
        console.error("Failed to load product details:", err);
        container.innerHTML = `<div class="py-12 text-center text-gray-500">Unable to load product details right now.</div>`;
    }
});
