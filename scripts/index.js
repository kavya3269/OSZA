document.addEventListener("DOMContentLoaded", async () => {
    const productsBlock = document.querySelector(".product-block");
    const categoriesBlock = document.querySelector(".categories-block");
    const productSeeAll = document.querySelector(".see-all-products");

    if (productSeeAll) {
        productSeeAll.addEventListener("click", () => {
            window.location.href = "products.html";
        });
    }

    // Preserve cart protection when logged out on Home if user clicks cart without items,
    // or allow viewing cart smoothly
    const cartLink = document.querySelector(".cart-link");
    if (cartLink) {
        cartLink.addEventListener("click", (e) => {
            const user = window.OSZA.getLoggedUser();
            const guestCart = window.OSZA.getCart();
            if (!user && guestCart.length === 0) {
                e.preventDefault();
                window.OSZA.showToast("Please login or add items to view your cart.", "error");
                setTimeout(() => {
                    window.location.href = "login.html";
                }, 700);
            }
        });
    }

    try {
        const products = await window.OSZA.getProducts();
        renderFeaturedProducts(products, productsBlock);
        renderCategories(products, categoriesBlock);
        renderRecommendations(products);
    } catch (err) {
        console.error("Failed to load home catalogue:", err);
        if (productsBlock) {
            productsBlock.innerHTML = `<p class="col-span-full text-center text-gray-500 py-8">Unable to load products right now. Please refresh.</p>`;
        }
    }
});

function renderFeaturedProducts(products, container) {
    if (!container) return;
    const featured = products.slice(0, 4);
    container.innerHTML = featured.map((p) => window.OSZA.renderProductCard(p)).join("");
    window.OSZA.bindProductCardEvents(container);
}

function renderCategories(products, container) {
    if (!container) return;
    const categories = [];
    products.forEach((product) => {
        if (!categories.find((item) => item.category === product.category)) {
            categories.push({
                category: product.category,
                image: product.image,
                count: products.filter((p) => p.category === product.category).length
            });
        }
    });

    container.innerHTML = categories
        .slice(0, 4)
        .map(
            (item) => `
        <div class="category-card osza-card bg-white rounded-2xl border border-purple-100/80 shadow-sm p-5 cursor-pointer flex flex-col items-center text-center"
             data-category="${window.OSZA.escapeHtml(item.category)}">
            <div class="w-full h-44 bg-[#FAF7FF] rounded-xl flex items-center justify-center p-4 overflow-hidden">
                <img src="${window.OSZA.escapeHtml(item.image)}"
                     alt="${window.OSZA.escapeHtml(item.category)}"
                     loading="lazy"
                     class="osza-card-img max-w-full max-h-full object-contain">
            </div>
            <h3 class="text-base font-bold mt-4 text-gray-900">
                ${window.OSZA.escapeHtml(item.category)}
            </h3>
            <p class="text-xs text-purple-700 font-medium mt-1">${item.count} items &rarr;</p>
        </div>`
        )
        .join("");

    container.querySelectorAll(".category-card").forEach((card) => {
        card.addEventListener("click", () => {
            const category = card.dataset.category;
            localStorage.setItem("selectedCategory", category);
            window.location.href = "products.html";
        });
    });
}

function renderRecommendations(products) {
    const recSection = document.getElementById("recommended-section");
    const recGrid = document.getElementById("recommended-grid");
    const recentSection = document.getElementById("recently-viewed-section");
    const recentGrid = document.getElementById("recently-viewed-grid");

    const featuredIds = products.slice(0, 4).map((p) => String(p.id));

    if (recSection && recGrid) {
        const recs = window.OSZA.getRecommendedForYou(products, 4, featuredIds);
        if (recs.length > 0) {
            recGrid.innerHTML = recs.map((p) => window.OSZA.renderProductCard(p)).join("");
            window.OSZA.bindProductCardEvents(recGrid);
            recSection.classList.remove("hidden");
        }
    }

    if (recentSection && recentGrid) {
        const recent = window.OSZA.getRecentlyViewedProducts(products, 4);
        if (recent.length > 0) {
            recentGrid.innerHTML = recent.map((p) => window.OSZA.renderProductCard(p)).join("");
            window.OSZA.bindProductCardEvents(recentGrid);
            recentSection.classList.remove("hidden");
        }
    }
}
