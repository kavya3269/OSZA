(() => {
    const PRODUCTS_URL = "https://kolzsticks.github.io/Free-Ecommerce-Products-Api/main/products.json";
    const CACHE_KEY = "osza_products_cache_v1";
    const RECENT_KEY_PREFIX = "osza_recently_viewed";
    let memoryProducts = null;

    function getLoggedUser() {
        try {
            return JSON.parse(localStorage.getItem("loggedInUser"));
        } catch {
            return null;
        }
    }

    function getUserKey(baseKey, user = getLoggedUser()) {
        if (user && user.email) {
            return `${baseKey}_${user.email.toLowerCase()}`;
        }
        return baseKey;
    }

    function escapeHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatPrice(priceCents) {
        return `Rs.${(Number(priceCents || 0) / 10).toFixed(2)}`;
    }

    async function getProducts() {
        if (Array.isArray(memoryProducts) && memoryProducts.length > 0) {
            return memoryProducts;
        }
        try {
            const cached = sessionStorage.getItem(CACHE_KEY);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    memoryProducts = parsed;
                    return memoryProducts;
                }
            }
        } catch {
            // ignore storage errors
        }

        const res = await fetch(PRODUCTS_URL);
        if (!res.ok) {
            throw new Error(`Failed to load products (${res.status})`);
        }
        const data = await res.json();
        memoryProducts = Array.isArray(data) ? data : [];
        try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(memoryProducts));
        } catch {
            // ignore quota errors
        }
        return memoryProducts;
    }

    function showToast(message, type = "success") {
        let container = document.querySelector(".osza-toast-container");
        if (!container) {
            container = document.createElement("div");
            container.className = "osza-toast-container";
            document.body.appendChild(container);
        }
        const toast = document.createElement("div");
        toast.className = `osza-toast ${type}`;
        const icon =
            type === "error"
                ? '<i class="fa-solid fa-circle-exclamation text-red-300"></i>'
                : '<i class="fa-solid fa-circle-check text-purple-300"></i>';
        toast.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform = "translateY(-6px)";
            toast.style.transition = "all 0.2s ease";
            setTimeout(() => toast.remove(), 220);
        }, 2600);
    }

    function getCart() {
        try {
            return JSON.parse(localStorage.getItem("cart")) || [];
        } catch {
            return [];
        }
    }

    function saveCart(cart) {
        localStorage.setItem("cart", JSON.stringify(cart));
        const user = getLoggedUser();
        if (user && user.email) {
            localStorage.setItem(getUserKey("cart", user), JSON.stringify(cart));
        }
        updateNavBadges();
    }

    function getWishlist() {
        try {
            return JSON.parse(localStorage.getItem("wishlist")) || [];
        } catch {
            return [];
        }
    }

    function saveWishlist(wishlist) {
        localStorage.setItem("wishlist", JSON.stringify(wishlist));
        const user = getLoggedUser();
        if (user && user.email) {
            localStorage.setItem(getUserKey("wishlist", user), JSON.stringify(wishlist));
        }
        updateNavBadges();
    }

    function isInWishlist(productId) {
        const idStr = String(productId);
        return getWishlist().some((item) => String(item.id) === idStr);
    }

    function addToCart(productId, qty = 1) {
        const user = getLoggedUser();
        if (!user) {
            showToast("Please login to add items to your cart.", "error");
            setTimeout(() => {
                window.location.href = "login.html";
            }, 750);
            return false;
        }
        const idStr = String(productId);
        const cart = getCart();
        const existing = cart.find((item) => String(item.id) === idStr);
        if (existing) {
            existing.quantity += qty;
        } else {
            cart.push({ id: idStr, quantity: qty });
        }
        saveCart(cart);
        showToast("Added to your cart");
        return true;
    }

    function toggleWishlist(productId) {
        const idStr = String(productId);
        let wishlist = getWishlist();
        const exists = wishlist.some((item) => String(item.id) === idStr);
        if (exists) {
            wishlist = wishlist.filter((item) => String(item.id) !== idStr);
            saveWishlist(wishlist);
            showToast("Removed from wishlist");
            return false;
        } else {
            wishlist.push({ id: idStr });
            saveWishlist(wishlist);
            showToast("Saved to wishlist");
            return true;
        }
    }

    function syncUserStorageOnLogin(user) {
        if (!user || !user.email) return;
        const guestCart = getCart();
        const guestWishlist = getWishlist();

        let userCart = [];
        let userWishlist = [];
        try {
            userCart = JSON.parse(localStorage.getItem(getUserKey("cart", user))) || [];
        } catch {
            userCart = [];
        }
        try {
            userWishlist = JSON.parse(localStorage.getItem(getUserKey("wishlist", user))) || [];
        } catch {
            userWishlist = [];
        }

        // Merge guest cart into user cart
        guestCart.forEach((gItem) => {
            const match = userCart.find((uItem) => String(uItem.id) === String(gItem.id));
            if (match) {
                match.quantity += Number(gItem.quantity || 1);
            } else {
                userCart.push({ id: String(gItem.id), quantity: Number(gItem.quantity || 1) });
            }
        });

        // Merge guest wishlist into user wishlist
        guestWishlist.forEach((gItem) => {
            if (!userWishlist.some((uItem) => String(uItem.id) === String(gItem.id))) {
                userWishlist.push({ id: String(gItem.id) });
            }
        });

        localStorage.setItem(getUserKey("cart", user), JSON.stringify(userCart));
        localStorage.setItem(getUserKey("wishlist", user), JSON.stringify(userWishlist));
        localStorage.setItem("cart", JSON.stringify(userCart));
        localStorage.setItem("wishlist", JSON.stringify(userWishlist));
    }

    function logout() {
        const user = getLoggedUser();
        if (user && user.email) {
            localStorage.setItem(getUserKey("cart", user), JSON.stringify(getCart()));
            localStorage.setItem(getUserKey("wishlist", user), JSON.stringify(getWishlist()));
        }
        localStorage.removeItem("loggedInUser");
        localStorage.setItem("cart", JSON.stringify([]));
        localStorage.setItem("wishlist", JSON.stringify([]));
        window.location.href = "index.html";
    }

    function getRecentlyViewedIds() {
        try {
            const key = getUserKey(RECENT_KEY_PREFIX);
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch {
            return [];
        }
    }

    function trackProductView(productId) {
        const idStr = String(productId);
        const key = getUserKey(RECENT_KEY_PREFIX);
        let ids = getRecentlyViewedIds().filter((id) => String(id) !== idStr);
        ids.unshift(idStr);
        ids = ids.slice(0, 12);
        localStorage.setItem(key, JSON.stringify(ids));
    }

    function getRecentlyViewedProducts(products, limit = 4, excludeIds = []) {
        const excludeSet = new Set(excludeIds.map(String));
        const ids = getRecentlyViewedIds();
        const result = [];
        for (const id of ids) {
            if (excludeSet.has(String(id))) continue;
            const found = products.find((p) => String(p.id) === String(id));
            if (found) result.push(found);
            if (result.length >= limit) break;
        }
        return result;
    }

    function getRecommendedForYou(products, limit = 4, excludeIds = []) {
        const excludeSet = new Set(excludeIds.map(String));
        const recentIds = getRecentlyViewedIds();
        const wishlistIds = getWishlist().map((w) => String(w.id));
        const cartIds = getCart().map((c) => String(c.id));

        const interactionIds = [...new Set([...cartIds, ...wishlistIds, ...recentIds])];
        const interactedProducts = interactionIds
            .map((id) => products.find((p) => String(p.id) === String(id)))
            .filter(Boolean);

        if (interactedProducts.length === 0) {
            // Cold start: top rated diverse products across categories
            const sorted = [...products]
                .filter((p) => !excludeSet.has(String(p.id)))
                .sort((a, b) => (b.rating?.stars || 0) - (a.rating?.stars || 0));
            const picked = [];
            const usedCats = new Set();
            for (const p of sorted) {
                if (!usedCats.has(p.category)) {
                    picked.push(p);
                    usedCats.add(p.category);
                }
                if (picked.length >= limit) break;
            }
            for (const p of sorted) {
                if (picked.length >= limit) break;
                if (!picked.some((x) => x.id === p.id)) picked.push(p);
            }
            return picked;
        }

        const categoryWeights = {};
        const keywordWeights = {};
        let totalPrice = 0;

        interactedProducts.forEach((p, idx) => {
            const weight = idx < cartIds.length ? 3 : 2;
            categoryWeights[p.category] = (categoryWeights[p.category] || 0) + weight;
            totalPrice += p.priceCents;
            if (Array.isArray(p.keywords)) {
                p.keywords.forEach((kw) => {
                    const k = String(kw).toLowerCase();
                    keywordWeights[k] = (keywordWeights[k] || 0) + 1;
                });
            }
        });

        const avgPrice = totalPrice / interactedProducts.length;
        const cartSet = new Set(cartIds);

        return products
            .filter((p) => !excludeSet.has(String(p.id)) && !cartSet.has(String(p.id)))
            .map((p) => {
                let score = (p.rating?.stars || 3.5) * 3;
                if (categoryWeights[p.category]) {
                    score += categoryWeights[p.category] * 18;
                }
                if (avgPrice > 0) {
                    const diffRatio = Math.abs(p.priceCents - avgPrice) / avgPrice;
                    if (diffRatio <= 0.4) score += 15 * (1 - diffRatio);
                }
                if (Array.isArray(p.keywords)) {
                    p.keywords.forEach((kw) => {
                        const k = String(kw).toLowerCase();
                        if (keywordWeights[k]) score += 8;
                    });
                }
                return { product: p, score };
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, limit)
            .map((entry) => entry.product);
    }

    function getYouMayAlsoLike(products, baseProducts, limit = 4) {
        const bases = Array.isArray(baseProducts) ? baseProducts.filter(Boolean) : [baseProducts].filter(Boolean);
        if (bases.length === 0) return getRecommendedForYou(products, limit);

        const baseIds = new Set(bases.map((b) => String(b.id)));
        const baseCats = new Set(bases.map((b) => b.category));
        const baseKeywords = new Set();
        let avgPrice = 0;

        bases.forEach((b) => {
            avgPrice += b.priceCents;
            if (Array.isArray(b.keywords)) {
                b.keywords.forEach((k) => baseKeywords.add(String(k).toLowerCase()));
            }
        });
        avgPrice /= bases.length;

        return products
            .filter((p) => !baseIds.has(String(p.id)))
            .map((p) => {
                let score = (p.rating?.stars || 3.5) * 2;
                if (baseCats.has(p.category)) score += 40;
                if (avgPrice > 0) {
                    const diffRatio = Math.abs(p.priceCents - avgPrice) / avgPrice;
                    if (diffRatio <= 0.35) score += 20 * (1 - diffRatio);
                }
                if (Array.isArray(p.keywords)) {
                    p.keywords.forEach((k) => {
                        if (baseKeywords.has(String(k).toLowerCase())) score += 12;
                    });
                }
                return { product: p, score };
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, limit)
            .map((entry) => entry.product);
    }

    function renderProductCard(product) {
        const inWish = isInWishlist(product.id);
        const stars = product.rating?.stars ?? 4.5;
        const count = product.rating?.count ?? 0;
        const detailsUrl = `product.html?id=${encodeURIComponent(product.id)}`;

        return `
        <div class="products-card osza-card bg-white rounded-2xl border border-purple-100/80 shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
                <div class="relative bg-[#FAF7FF] h-48 sm:h-52 flex items-center justify-center p-4 overflow-hidden">
                    <a href="${detailsUrl}" class="w-full h-full flex items-center justify-center">
                        <img src="${escapeHtml(product.image)}"
                             alt="${escapeHtml(product.name)}"
                             loading="lazy"
                             class="osza-card-img max-w-full max-h-full object-contain">
                    </a>
                    <button
                        type="button"
                        aria-label="Toggle wishlist"
                        class="wishlist-btn absolute top-3 right-3 bg-white/95 hover:bg-white rounded-full h-9 w-9 shadow-sm border border-purple-100 flex items-center justify-center transition cursor-pointer ${inWish ? "text-red-500" : "text-gray-600 hover:text-red-500"}"
                        data-id="${escapeHtml(product.id)}">
                        <i class="${inWish ? "fa-solid" : "fa-regular"} fa-heart text-sm"></i>
                    </button>
                </div>

                <div class="px-4 pt-4 pb-2">
                    <p class="text-[11px] uppercase tracking-wider text-purple-600 font-semibold mb-1 truncate">
                        ${escapeHtml(product.category || "")}
                    </p>
                    <a href="${detailsUrl}" class="block">
                        <h3 class="text-sm font-semibold text-gray-900 line-clamp-2 min-h-[2.5rem] hover:text-purple-700 transition">
                            ${escapeHtml(product.name)}
                        </h3>
                    </a>
                    <div class="flex items-center justify-between mt-2">
                        <p class="text-lg font-bold text-gray-900">
                            ${formatPrice(product.priceCents)}
                        </p>
                        <span class="text-xs text-gray-500 flex items-center gap-1">
                            <i class="fa-solid fa-star text-amber-400"></i>
                            ${escapeHtml(stars)}${count ? ` (${escapeHtml(count)})` : ""}
                        </span>
                    </div>
                </div>
            </div>

            <div class="px-4 pb-4 pt-2">
                <button
                    type="button"
                    class="add-cart w-full bg-[#F5EDFF] hover:bg-[#EADCFF] text-purple-900 font-semibold text-sm py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                    data-id="${escapeHtml(product.id)}">
                    <i class="fa-solid fa-bag-shopping text-xs"></i>
                    Add to Cart
                </button>
            </div>
        </div>`;
    }

    function bindProductCardEvents(container) {
        if (!container) return;
        container.querySelectorAll(".add-cart").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                const id = e.currentTarget.dataset.id;
                addToCart(id, 1);
            });
        });

        container.querySelectorAll(".wishlist-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                const button = e.currentTarget;
                const id = button.dataset.id;
                const added = toggleWishlist(id);
                const icon = button.querySelector("i");
                if (added) {
                    button.classList.remove("text-gray-600");
                    button.classList.add("text-red-500");
                    if (icon) {
                        icon.classList.remove("fa-regular");
                        icon.classList.add("fa-solid");
                    }
                } else {
                    button.classList.remove("text-red-500");
                    button.classList.add("text-gray-600");
                    if (icon) {
                        icon.classList.remove("fa-solid");
                        icon.classList.add("fa-regular");
                    }
                }
            });
        });
    }

    function updateNavBadges() {
        const cartCount = getCart().reduce((sum, item) => sum + Number(item.quantity || 1), 0);
        const wishCount = getWishlist().length;

        document.querySelectorAll(".osza-cart-badge").forEach((el) => {
            el.textContent = cartCount;
            el.classList.toggle("hidden", cartCount === 0);
        });
        document.querySelectorAll(".osza-wish-badge").forEach((el) => {
            el.textContent = wishCount;
            el.classList.toggle("hidden", wishCount === 0);
        });
    }

    function initNavbar() {
        const user = getLoggedUser();
        const guestLinks = document.querySelectorAll(".guest-links");
        const userMenus = document.querySelectorAll(".user-menu");
        const usernames = document.querySelectorAll(".username");

        if (user) {
            guestLinks.forEach((el) => el.classList.add("hidden"));
            userMenus.forEach((el) => el.classList.remove("hidden"));
            usernames.forEach((el) => {
                el.textContent = `Hi, ${user.name}`;
            });
        } else {
            guestLinks.forEach((el) => el.classList.remove("hidden"));
            userMenus.forEach((el) => el.classList.add("hidden"));
        }

        // User dropdown toggle on click
        document.querySelectorAll(".user-menu-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const dropdown = btn.closest(".user-menu")?.querySelector(".user-dropdown");
                if (dropdown) dropdown.classList.toggle("hidden");
            });
        });
        document.addEventListener("click", () => {
            document.querySelectorAll(".user-dropdown").forEach((d) => d.classList.add("hidden"));
        });

        document.querySelectorAll(".logout-btn").forEach((btn) => {
            btn.addEventListener("click", logout);
        });

        // Mobile menu toggle
        const mobileBtn = document.querySelector(".osza-mobile-menu-btn");
        const mobileDrawer = document.querySelector(".osza-mobile-menu");
        if (mobileBtn && mobileDrawer) {
            mobileBtn.addEventListener("click", () => {
                mobileDrawer.classList.toggle("hidden");
            });
        }

        // Navbar quick search
        document.querySelectorAll(".osza-nav-search-form").forEach((form) => {
            form.addEventListener("submit", (e) => {
                e.preventDefault();
                const input = form.querySelector("input");
                const q = input ? input.value.trim() : "";
                if (q) {
                    window.location.href = `products.html?q=${encodeURIComponent(q)}`;
                } else {
                    window.location.href = "products.html";
                }
            });
        });

        updateNavBadges();
    }

    // ================= AI SHOPPING ASSISTANT =================
    let aiWidgetInitialized = false;
    let aiHistory = [];

    function getChatEndpoint() {
        if (window.location.protocol === "file:") {
            return "http://localhost:3000/api/chat";
        }
        return "/api/chat";
    }

    function initAIAssistant() {
        if (aiWidgetInitialized) return;
        // Skip on login/signup/success pages if desired, or keep available on shopping pages
        const page = window.location.pathname.split("/").pop() || "index.html";
        if (["login.html", "signup.html"].includes(page)) return;
        aiWidgetInitialized = true;

        const wrapper = document.createElement("div");
        wrapper.id = "osza-ai-assistant";
        wrapper.innerHTML = `
            <!-- Floating Button -->
            <button
                type="button"
                id="osza-ai-toggle"
                aria-label="Open OSZA AI Shopping Assistant"
                class="fixed bottom-5 right-5 z-50 bg-purple-600 hover:bg-purple-700 text-white rounded-full shadow-lg px-4 py-3.5 flex items-center gap-2.5 transition cursor-pointer border border-purple-400/40">
                <i class="fa-solid fa-wand-magic-sparkles text-lg"></i>
                <span class="font-semibold text-sm hidden sm:inline">OSZA AI Assistant</span>
            </button>

            <!-- Chat Window -->
            <div
                id="osza-ai-window"
                class="hidden fixed bottom-20 right-4 sm:right-5 z-50 w-[calc(100vw-2rem)] sm:w-[390px] max-h-[78vh] bg-white rounded-2xl shadow-2xl border border-purple-200 flex flex-col overflow-hidden">
                <!-- Header -->
                <div class="bg-[#F5EDFF] border-b border-purple-200 px-4 py-3.5 flex items-center justify-between">
                    <div class="flex items-center gap-2.5">
                        <div class="w-9 h-9 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-sm">
                            <i class="fa-solid fa-wand-magic-sparkles text-sm"></i>
                        </div>
                        <div>
                            <h3 class="font-bold text-sm text-gray-900 leading-tight">OSZA Shopping Assistant</h3>
                            <p class="text-[11px] text-purple-700">AI-powered product advisor</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" id="osza-ai-minimize" title="Minimize" class="w-8 h-8 rounded-lg hover:bg-purple-200/60 text-gray-700 flex items-center justify-center cursor-pointer">
                            <i class="fa-solid fa-minus text-xs"></i>
                        </button>
                        <button type="button" id="osza-ai-close" title="Close" class="w-8 h-8 rounded-lg hover:bg-purple-200/60 text-gray-700 flex items-center justify-center cursor-pointer">
                            <i class="fa-solid fa-xmark text-sm"></i>
                        </button>
                    </div>
                </div>

                <!-- Messages -->
                <div id="osza-ai-messages" class="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FCFAFF] osza-scroll min-h-[260px] max-h-[420px]">
                    <div class="flex items-start gap-2.5">
                        <div class="w-7 h-7 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                            <i class="fa-solid fa-sparkles text-xs"></i>
                        </div>
                        <div class="bg-white border border-purple-100 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm text-gray-800 shadow-xs">
                            Hi! I'm your OSZA Shopping Assistant. Looking for something special? Tell me what you need, and I'll help you find the perfect product!
                        </div>
                    </div>

                    <!-- Quick Suggestions -->
                    <div id="osza-ai-chips" class="flex flex-wrap gap-1.5 pl-9">
                        <button type="button" class="osza-ai-chip text-xs bg-[#F5EDFF] hover:bg-[#EADCFF] text-purple-900 px-3 py-1.5 rounded-full transition cursor-pointer">
                            Suggest something under ₹1,000
                        </button>
                        <button type="button" class="osza-ai-chip text-xs bg-[#F5EDFF] hover:bg-[#EADCFF] text-purple-900 px-3 py-1.5 rounded-full transition cursor-pointer">
                            Gift for a friend
                        </button>
                        <button type="button" class="osza-ai-chip text-xs bg-[#F5EDFF] hover:bg-[#EADCFF] text-purple-900 px-3 py-1.5 rounded-full transition cursor-pointer">
                            Best everyday essentials
                        </button>
                    </div>
                </div>

                <!-- Input -->
                <form id="osza-ai-form" class="p-3 bg-white border-t border-purple-100 flex items-center gap-2">
                    <input
                        type="text"
                        id="osza-ai-input"
                        placeholder="Ask for products, gifts, budgets..."
                        autocomplete="off"
                        class="flex-1 text-sm border border-purple-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-600 bg-[#FAF7FF]">
                    <button
                        type="submit"
                        id="osza-ai-send"
                        class="bg-purple-600 hover:bg-purple-700 text-white rounded-xl px-4 py-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-50">
                        <i class="fa-solid fa-paper-plane"></i>
                    </button>
                </form>
            </div>
        `;

        document.body.appendChild(wrapper);

        const toggleBtn = document.getElementById("osza-ai-toggle");
        const chatWindow = document.getElementById("osza-ai-window");
        const closeBtn = document.getElementById("osza-ai-close");
        const minBtn = document.getElementById("osza-ai-minimize");
        const form = document.getElementById("osza-ai-form");
        const input = document.getElementById("osza-ai-input");

        function toggleChat(forceOpen) {
            const isHidden = chatWindow.classList.contains("hidden");
            const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : isHidden;
            chatWindow.classList.toggle("hidden", !shouldOpen);
            if (shouldOpen) {
                setTimeout(() => input.focus(), 50);
            }
        }

        toggleBtn.addEventListener("click", () => toggleChat());
        closeBtn.addEventListener("click", () => toggleChat(false));
        minBtn.addEventListener("click", () => toggleChat(false));

        wrapper.querySelectorAll(".osza-ai-chip").forEach((chip) => {
            chip.addEventListener("click", () => {
                const text = chip.textContent.trim();
                sendAIMessage(text);
            });
        });

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const text = input.value.trim();
            if (!text) return;
            input.value = "";
            sendAIMessage(text);
        });

        window.OSZA.openAIAssistant = (prefillText = "") => {
            toggleChat(true);
            if (prefillText) {
                input.value = prefillText;
                input.focus();
            }
        };
    }

    function appendChatMessage(role, text, products = [], isError = false) {
        const messagesEl = document.getElementById("osza-ai-messages");
        if (!messagesEl) return;

        const msgWrap = document.createElement("div");
        if (role === "user") {
            msgWrap.className = "flex justify-end";
            msgWrap.innerHTML = `
                <div class="bg-purple-600 text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-sm max-w-[85%] shadow-xs">
                    ${escapeHtml(text)}
                </div>
            `;
        } else {
            msgWrap.className = "flex items-start gap-2.5";
            const bubbleClass = isError
                ? "bg-amber-50 border border-amber-200 text-amber-900"
                : "bg-white border border-purple-100 text-gray-800";

            let productsHtml = "";
            if (Array.isArray(products) && products.length > 0) {
                productsHtml = `<div class="mt-2.5 space-y-2">` +
                    products
                        .map(
                            (p) => `
                        <div class="flex items-center gap-2.5 p-2 rounded-xl bg-[#FAF7FF] border border-purple-100 hover:border-purple-300 transition">
                            <a href="product.html?id=${encodeURIComponent(p.id)}" class="w-12 h-12 bg-white rounded-lg p-1 flex items-center justify-center shrink-0">
                                <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="max-w-full max-h-full object-contain">
                            </a>
                            <div class="flex-1 min-w-0">
                                <a href="product.html?id=${encodeURIComponent(p.id)}" class="text-xs font-semibold text-gray-900 hover:text-purple-700 line-clamp-1 block">
                                    ${escapeHtml(p.name)}
                                </a>
                                <p class="text-xs font-bold text-purple-700 mt-0.5">${formatPrice(p.priceCents)}</p>
                            </div>
                            <div class="flex items-center gap-1 shrink-0">
                                <a href="product.html?id=${encodeURIComponent(p.id)}" class="text-[11px] px-2 py-1 rounded-lg bg-white border border-purple-200 text-purple-800 hover:bg-purple-50">
                                    View
                                </a>
                                <button type="button" class="ai-add-cart text-[11px] px-2 py-1 rounded-lg bg-purple-600 text-white hover:bg-purple-700 cursor-pointer" data-id="${escapeHtml(p.id)}">
                                    +Cart
                                </button>
                            </div>
                        </div>`
                        )
                        .join("") +
                    `</div>`;
            }

            msgWrap.innerHTML = `
                <div class="w-7 h-7 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                    <i class="fa-solid fa-sparkles text-xs"></i>
                </div>
                <div class="${bubbleClass} rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm max-w-[88%] shadow-xs">
                    <p class="whitespace-pre-line">${escapeHtml(text)}</p>
                    ${productsHtml}
                </div>
            `;
        }

        messagesEl.appendChild(msgWrap);
        msgWrap.querySelectorAll(".ai-add-cart").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                addToCart(e.currentTarget.dataset.id, 1);
            });
        });
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function showTypingIndicator() {
        const messagesEl = document.getElementById("osza-ai-messages");
        if (!messagesEl) return null;
        const el = document.createElement("div");
        el.id = "osza-ai-typing";
        el.className = "flex items-start gap-2.5";
        el.innerHTML = `
            <div class="w-7 h-7 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <i class="fa-solid fa-sparkles text-xs"></i>
            </div>
            <div class="bg-white border border-purple-100 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5 shadow-xs">
                <span class="ai-typing-dot"></span>
                <span class="ai-typing-dot"></span>
                <span class="ai-typing-dot"></span>
            </div>
        `;
        messagesEl.appendChild(el);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return el;
    }

    let lastRecommendedProducts = [];

    function runLocalAssistant(message, catalogue, currentProductId) {
        const text = String(message || "").trim();
        const lower = text.toLowerCase();

        if (!Array.isArray(catalogue) || catalogue.length === 0) {
            return {
                reply: "I'm still loading the OSZA product catalogue. Please try again in a moment!",
                products: []
            };
        }

        // Greeting
        if (/^(hi|hello|hey|hii|hola|good\s*(morning|afternoon|evening))\b/i.test(lower)) {
            return {
                reply: "Hi! I'm your OSZA Shopping Assistant. Tell me your budget (e.g., 'under ₹1,000'), a category (Beauty, Fashion, Electronics, Home, Fitness), or what you're shopping for, and I'll find the best matches!",
                products: getRecommendedForYou(catalogue, 3)
            };
        }

        // Similar product query
        if (/(similar|like this|alternative|related)/i.test(lower)) {
            let base = currentProductId
                ? catalogue.find((p) => String(p.id) === String(currentProductId))
                : null;
            if (!base && lastRecommendedProducts.length > 0) {
                base = lastRecommendedProducts[0];
            }
            if (!base) {
                const recent = getRecentlyViewedProducts(catalogue, 1);
                if (recent.length > 0) base = recent[0];
            }
            if (base) {
                const similar = getYouMayAlsoLike(catalogue, base, 4);
                lastRecommendedProducts = similar;
                return {
                    reply: `Here are products similar to "${base.name}" (${formatPrice(base.priceCents)}) based on category, price range, and attributes:`,
                    products: similar
                };
            }
        }

        // Compare / Choose between two products
        if (/(choose between|compare|which is better|vs\b)/i.test(lower)) {
            const pair =
                lastRecommendedProducts.length >= 2
                    ? lastRecommendedProducts.slice(0, 2)
                    : getRecommendedForYou(catalogue, 2);
            if (pair.length >= 2) {
                const [a, b] = pair;
                const priceA = a.priceCents / 10;
                const priceB = b.priceCents / 10;
                const rateA = a.rating?.stars ?? 4.0;
                const rateB = b.rating?.stars ?? 4.0;
                const winner = rateA > rateB ? a : rateB > rateA ? b : priceA <= priceB ? a : b;
                lastRecommendedProducts = [a, b];
                return {
                    reply:
                        `Comparing these two options:\n` +
                        `• ${a.name}: ${formatPrice(a.priceCents)} (★ ${rateA})\n` +
                        `• ${b.name}: ${formatPrice(b.priceCents)} (★ ${rateB})\n\n` +
                        `Recommendation: "${winner.name}" stands out for its ${rateA !== rateB ? "higher customer rating" : "better value"}.`,
                    products: [a, b]
                };
            }
        }

        // Parse price constraints
        let maxPrice = null;
        let minPrice = null;
        const betweenMatch = lower.match(/between\s*(?:rs\.?|₹)?\s*([\d,]+)\s*(?:and|to|-)\s*(?:rs\.?|₹)?\s*([\d,]+)/i);
        if (betweenMatch) {
            minPrice = Number(betweenMatch[1].replace(/,/g, ""));
            maxPrice = Number(betweenMatch[2].replace(/,/g, ""));
        } else {
            const underMatch = lower.match(/(?:under|below|less than|within|max|upto|up to|budget)\s*(?:rs\.?|₹)?\s*([\d,]+)/i);
            if (underMatch) {
                maxPrice = Number(underMatch[1].replace(/,/g, ""));
            }
            const aboveMatch = lower.match(/(?:above|over|more than|min|at least)\s*(?:rs\.?|₹)?\s*([\d,]+)/i);
            if (aboveMatch) {
                minPrice = Number(aboveMatch[1].replace(/,/g, ""));
            }
        }

        if (maxPrice === null && /(cheap|affordable|budget-friendly|inexpensive)/i.test(lower)) {
            maxPrice = 800;
        }

        // Category intent mapping
        const categoryHints = [
            { cat: "Beauty & Personal Care", words: ["beauty", "makeup", "skin", "skincare", "lipstick", "mascara", "eyeshadow", "cream", "serum", "perfume", "fragrance", "hair", "cosmetic", "grooming"] },
            { cat: "Fashion & Apparel", words: ["fashion", "apparel", "cloth", "clothes", "shirt", "t-shirt", "dress", "jeans", "jacket", "shoes", "bag", "tote", "watch", "wear", "outfit"] },
            { cat: "Electronics & Gadgets", words: ["electronic", "electronics", "gadget", "gadgets", "tech", "headphone", "earbud", "speaker", "charger", "smart", "watch", "usb", "cable", "phone"] },
            { cat: "Home & Kitchen", words: ["home", "kitchen", "decor", "lamp", "mug", "bottle", "cook", "storage", "organizer", "bed", "cushion", "table"] },
            { cat: "Health & Fitness", words: ["health", "fitness", "gym", "workout", "yoga", "exercise", "protein", "sport", "running", "wellness"] }
        ];

        const matchedCats = new Set();
        categoryHints.forEach((hint) => {
            if (hint.words.some((w) => lower.includes(w))) {
                matchedCats.add(hint.cat);
            }
        });

        const isGift = /(gift|present|friend|birthday|anniversary|surprise)/i.test(lower);
        const isEveryday = /(everyday|daily|regular|essential|essentials|use)/i.test(lower);
        const isBest = /(best|top|popular|highest|rated|recommend|suggest)/i.test(lower);

        const stopWords = new Set([
            "i", "am", "im", "looking", "for", "a", "an", "the", "to", "of", "in", "on", "with",
            "suggest", "show", "me", "some", "something", "products", "product", "items", "item",
            "which", "are", "is", "available", "under", "below", "less", "than", "above", "over",
            "between", "and", "or", "rs", "inr", "please", "can", "you", "find", "need", "want",
            "best", "good", "my", "friend", "gift", "everyday", "daily", "use"
        ]);

        const tokens = lower
            .replace(/[^a-z0-9\s]/g, " ")
            .split(/\s+/)
            .filter((t) => t.length > 2 && !stopWords.has(t) && !/^\d+$/.test(t));

        let pool = catalogue.filter((p) => {
            const price = p.priceCents / 10;
            if (maxPrice !== null && price > maxPrice) return false;
            if (minPrice !== null && price < minPrice) return false;
            return true;
        });

        if (pool.length === 0 && maxPrice !== null) {
            const lowest = [...catalogue].sort((a, b) => a.priceCents - b.priceCents).slice(0, 3);
            lastRecommendedProducts = lowest;
            return {
                reply: `I couldn't find any products under Rs.${maxPrice}, but here are the most affordable options in our store:`,
                products: lowest
            };
        }

        const scored = pool.map((p) => {
            let score = (p.rating?.stars || 3.5) * 4;
            if (isBest) score += (p.rating?.stars || 3.5) * 6;
            if (matchedCats.has(p.category)) score += 35;

            const nameLower = (p.name || "").toLowerCase();
            const catLower = (p.category || "").toLowerCase();
            const kwList = Array.isArray(p.keywords) ? p.keywords.map((k) => String(k).toLowerCase()) : [];

            tokens.forEach((tok) => {
                if (nameLower.includes(tok)) score += 30;
                if (catLower.includes(tok)) score += 18;
                if (kwList.some((k) => k.includes(tok))) score += 22;
            });

            if (isGift && (p.rating?.stars || 0) >= 4.2) {
                score += 12;
            }
            if (isEveryday && p.priceCents / 10 <= 1500) {
                score += 10;
            }

            return { product: p, score };
        });

        scored.sort((a, b) => b.score - a.score);
        const topProducts = scored.slice(0, 4).map((s) => s.product);
        lastRecommendedProducts = topProducts;

        let intro = "Here are the best matches from OSZA for you:";
        if (maxPrice !== null && minPrice !== null) {
            intro = `Here are top products between Rs.${minPrice} and Rs.${maxPrice}:`;
        } else if (maxPrice !== null) {
            intro = `Here are great OSZA products available under Rs.${maxPrice}:`;
        } else if (isGift) {
            intro = "Here are thoughtful, top-rated gift ideas from OSZA:";
        } else if (isEveryday) {
            intro = "Here are our best products for everyday use:";
        } else if (matchedCats.size > 0) {
            intro = `Here are top picks in ${Array.from(matchedCats).join(", ")}:`;
        }

        return { reply: intro, products: topProducts };
    }

    async function sendAIMessage(message) {
        const sendBtn = document.getElementById("osza-ai-send");
        const chips = document.getElementById("osza-ai-chips");
        if (chips) chips.classList.add("hidden");

        appendChatMessage("user", message);
        aiHistory.push({ role: "user", content: message });

        if (sendBtn) sendBtn.disabled = true;
        const typingEl = showTypingIndicator();

        let catalogue = [];
        try {
            catalogue = await getProducts();
        } catch {
            catalogue = [];
        }

        const params = new URLSearchParams(window.location.search);
        const currentProductId = params.get("id") || null;

        try {
            const response = await fetch(getChatEndpoint(), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message,
                    history: aiHistory.slice(-8),
                    currentProductId,
                    catalogue: catalogue.map((p) => ({
                        id: p.id,
                        name: p.name,
                        category: p.category,
                        priceCents: p.priceCents,
                        rating: p.rating,
                        keywords: p.keywords
                    }))
                })
            });

            const data = await response.json().catch(() => ({}));
            if (response.ok) {
                if (typingEl) typingEl.remove();
                const recIds = Array.isArray(data.recommendedIds) ? data.recommendedIds.map(String) : [];
                const matchedProducts = recIds
                    .map((id) => catalogue.find((p) => String(p.id) === id))
                    .filter(Boolean);

                if (matchedProducts.length > 0) lastRecommendedProducts = matchedProducts;
                const replyText = data.reply || "Here are some options from OSZA:";
                aiHistory.push({ role: "assistant", content: replyText });
                appendChatMessage("assistant", replyText, matchedProducts, false);
                if (sendBtn) sendBtn.disabled = false;
                return;
            }
        } catch {
            // Backend not running or no API key; fall back seamlessly to built-in smart assistant
        }

        // Built-in local intelligent shopping assistant (works without any external API key)
        setTimeout(() => {
            if (typingEl) typingEl.remove();
            const localResult = runLocalAssistant(message, catalogue, currentProductId);
            aiHistory.push({ role: "assistant", content: localResult.reply });
            appendChatMessage("assistant", localResult.reply, localResult.products, false);
            if (sendBtn) sendBtn.disabled = false;
        }, 350);
        return;
    }

    window.OSZA = {
        PRODUCTS_URL,
        escapeHtml,
        formatPrice,
        getProducts,
        showToast,
        getCart,
        saveCart,
        getWishlist,
        saveWishlist,
        isInWishlist,
        addToCart,
        toggleWishlist,
        getLoggedUser,
        syncUserStorageOnLogin,
        logout,
        trackProductView,
        getRecentlyViewedProducts,
        getRecommendedForYou,
        getYouMayAlsoLike,
        renderProductCard,
        bindProductCardEvents,
        updateNavBadges,
        initNavbar,
        initAIAssistant
    };

    document.addEventListener("DOMContentLoaded", () => {
        initNavbar();
        initAIAssistant();
    });
})();
