let allProducts = [];

document.addEventListener("DOMContentLoaded", async () => {
    const searchInput = document.querySelector(".search-input");
    const priceRange = document.querySelector(".price-range");
    const priceValue = document.querySelector(".price-value");
    const sortSelect = document.querySelector("#sort");
    const categoryChecks = document.querySelectorAll(".category-check");
    const displayProducts = document.querySelector(".display-product");
    const resultsCount = document.getElementById("results-count");
    const clearBtn = document.getElementById("clear-filters-btn");
    const mobileFilterToggle = document.getElementById("mobile-filter-toggle");
    const filterSidebar = document.getElementById("filter-sidebar");

    if (mobileFilterToggle && filterSidebar) {
        mobileFilterToggle.addEventListener("click", () => {
            filterSidebar.classList.toggle("hidden");
        });
    }

    // Read URL query params (?q=... or ?category=...) and localStorage selectedCategory
    const params = new URLSearchParams(window.location.search);
    const urlQuery = params.get("q");
    const urlCategory = params.get("category");
    const storedCategory = localStorage.getItem("selectedCategory");

    if (urlQuery && searchInput) {
        searchInput.value = urlQuery;
    }

    const initialCategory = urlCategory || storedCategory;
    if (initialCategory) {
        categoryChecks.forEach((chk) => {
            if (chk.value === initialCategory) {
                chk.checked = true;
            }
        });
        if (storedCategory) {
            localStorage.removeItem("selectedCategory");
        }
    }

    function applyFilters() {
        const searchText = (searchInput?.value || "").trim().toLowerCase();
        const maxPrice = Number(priceRange?.value ?? 5000);
        const sortValue = sortSelect?.value || "Featured";

        const selectedCategories = [];
        let allChecked = false;
        categoryChecks.forEach((chk) => {
            if (chk.checked) {
                if (chk.value === "all") allChecked = true;
                else selectedCategories.push(chk.value);
            }
        });

        let filtered = allProducts.filter((product) => {
            const nameMatch =
                !searchText ||
                product.name.toLowerCase().includes(searchText) ||
                (product.category || "").toLowerCase().includes(searchText) ||
                (Array.isArray(product.keywords) &&
                    product.keywords.some((k) => String(k).toLowerCase().includes(searchText)));

            const price = product.priceCents / 10;
            const priceMatch = price <= maxPrice;

            const categoryMatch =
                allChecked ||
                selectedCategories.length === 0 ||
                selectedCategories.includes(product.category);

            return nameMatch && priceMatch && categoryMatch;
        });

        if (sortValue === "Price: Low to High") {
            filtered.sort((a, b) => a.priceCents - b.priceCents);
        } else if (sortValue === "Price: High to Low") {
            filtered.sort((a, b) => b.priceCents - a.priceCents);
        } else if (sortValue === "A-Z") {
            filtered.sort((a, b) => a.name.localeCompare(b.name));
        } else if (sortValue === "Z-A") {
            filtered.sort((a, b) => b.name.localeCompare(a.name));
        }

        renderProducts(filtered);
    }

    function renderProducts(products) {
        if (!displayProducts) return;
        if (resultsCount) {
            resultsCount.textContent = `Showing ${products.length} of ${allProducts.length} products`;
        }

        if (products.length === 0) {
            displayProducts.innerHTML = `
                <div class="col-span-full bg-white rounded-2xl border border-purple-100 p-10 text-center">
                    <i class="fa-solid fa-box-open text-3xl text-purple-300 mb-3"></i>
                    <h3 class="text-lg font-bold text-gray-900">No matching products</h3>
                    <p class="text-sm text-gray-500 mt-1">Try adjusting your search, category, or price filter.</p>
                </div>
            `;
            return;
        }

        displayProducts.innerHTML = products.map((p) => window.OSZA.renderProductCard(p)).join("");
        window.OSZA.bindProductCardEvents(displayProducts);
    }

    if (searchInput) searchInput.addEventListener("input", applyFilters);
    if (priceRange) {
        priceRange.addEventListener("input", () => {
            if (priceValue) priceValue.textContent = `Rs.${priceRange.value}`;
            applyFilters();
        });
    }
    if (sortSelect) sortSelect.addEventListener("change", applyFilters);

    categoryChecks.forEach((check) => {
        check.addEventListener("change", (e) => {
            if (e.target.value === "all" && e.target.checked) {
                categoryChecks.forEach((c) => {
                    if (c.value !== "all") c.checked = false;
                });
            } else if (e.target.value !== "all" && e.target.checked) {
                const allBox = document.querySelector('.category-check[value="all"]');
                if (allBox) allBox.checked = false;
            }
            applyFilters();
        });
    });

    if (clearBtn) {
        clearBtn.addEventListener("click", () => {
            if (searchInput) searchInput.value = "";
            if (priceRange) {
                priceRange.value = 5000;
                if (priceValue) priceValue.textContent = "Rs.5000";
            }
            if (sortSelect) sortSelect.value = "Featured";
            categoryChecks.forEach((c) => (c.checked = false));
            applyFilters();
        });
    }

    try {
        allProducts = await window.OSZA.getProducts();
        applyFilters();

        const recSection = document.getElementById("products-recommended-section");
        const recGrid = document.getElementById("products-recommended-grid");
        if (recSection && recGrid) {
            const recs = window.OSZA.getRecommendedForYou(allProducts, 4);
            if (recs.length > 0) {
                recGrid.innerHTML = recs.map((p) => window.OSZA.renderProductCard(p)).join("");
                window.OSZA.bindProductCardEvents(recGrid);
                recSection.classList.remove("hidden");
            }
        }
    } catch (err) {
        console.error("Failed to load products:", err);
        if (displayProducts) {
            displayProducts.innerHTML = `<p class="col-span-full text-center text-gray-500 py-10">Unable to load products. Please refresh the page.</p>`;
        }
    }
});
