document.addEventListener("DOMContentLoaded", async () => {
    const categoryContainer = document.querySelector(".category-container");

    try {
        const allProducts = await window.OSZA.getProducts();
        const categories = [];

        allProducts.forEach((product) => {
            if (!categories.find((item) => item.category === product.category)) {
                categories.push({
                    category: product.category,
                    image: product.image,
                    count: allProducts.filter((p) => p.category === product.category).length
                });
            }
        });

        categoryContainer.innerHTML = categories
            .map(
                (item) => `
            <div class="category-card osza-card bg-white rounded-2xl border border-purple-100/80 shadow-sm p-5 text-center cursor-pointer flex flex-col justify-between"
                 data-category="${window.OSZA.escapeHtml(item.category)}">
                <div>
                    <div class="w-full h-44 bg-[#FAF7FF] rounded-xl flex items-center justify-center p-4 overflow-hidden mb-4">
                        <img src="${window.OSZA.escapeHtml(item.image)}"
                             alt="${window.OSZA.escapeHtml(item.category)}"
                             loading="lazy"
                             class="osza-card-img max-w-full max-h-full object-contain">
                    </div>
                    <h2 class="text-lg font-bold text-gray-900">
                        ${window.OSZA.escapeHtml(item.category)}
                    </h2>
                    <p class="text-xs text-gray-500 mt-1">${item.count} products available</p>
                </div>
                <span class="mt-4 inline-flex items-center justify-center gap-1.5 text-sm text-purple-700 font-semibold">
                    Explore <i class="fa-solid fa-arrow-right text-xs"></i>
                </span>
            </div>`
            )
            .join("");

        categoryContainer.querySelectorAll(".category-card").forEach((card) => {
            card.addEventListener("click", (e) => {
                const category = e.currentTarget.dataset.category;
                localStorage.setItem("selectedCategory", category);
                window.location.href = "products.html";
            });
        });
    } catch (err) {
        console.error("Failed to load categories:", err);
        if (categoryContainer) {
            categoryContainer.innerHTML = `<p class="col-span-full text-center text-gray-500 py-10">Unable to load categories right now.</p>`;
        }
    }
});
