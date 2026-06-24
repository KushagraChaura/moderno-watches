// Moderno — shared app logic for all pages.
// Injects nav, footer, cart drawer, modal & toast, then wires up
// cart (localStorage), product rendering, filters, modal and menus.
(function () {
    "use strict";

    var STORAGE_KEY = "moderno_cart_v1";
    var BASE_URL = "https://kushagrachaura.github.io/moderno-watches";
    var cart = {}; // id -> qty

    var checkIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    var cartSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>';
    var closeSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';

    // ---------- Shared chrome (nav + footer + drawer + modal + toast) ----------
    function currentPage() {
        var path = location.pathname.split("/").pop();
        return path === "" ? "index.html" : path;
    }

    function navLink(href, label, page) {
        var active = page === href ? " class=\"active\"" : "";
        return '<li><a href="' + href + '"' + active + '>' + label + '</a></li>';
    }

    function injectChrome() {
        var page = currentPage();
        var links = [
            ["index.html", "Home"],
            ["shop.html", "Shop"],
            ["about.html", "About"],
            ["contact.html", "Contact"]
        ];
        var navItems = links.map(function (l) { return navLink(l[0], l[1], page); }).join("");
        var mobileItems = links.map(function (l) {
            return '<a href="' + l[0] + '">' + l[1] + '</a>';
        }).join("");

        var header =
            '<div class="top-banner">Complimentary Worldwide Shipping &middot; 2-Year International Warranty</div>' +
            '<nav class="site-nav">' +
                '<a href="index.html" class="logo" aria-label="Moderno home">MODERNO</a>' +
                '<ul class="nav-links">' + navItems + '</ul>' +
                '<div class="nav-right">' +
                    '<button class="icon-btn" id="cartBtn" aria-label="Open cart">' + cartSvg +
                        '<span>Cart</span><span class="cart-count" id="cartCount">0</span>' +
                    '</button>' +
                    '<button class="hamburger" id="hamburger" aria-label="Open menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
                '</div>' +
            '</nav>' +
            '<div class="mobile-menu" id="mobileMenu">' + mobileItems + '</div>';

        document.body.insertAdjacentHTML("afterbegin", header);

        var trailing =
            '<footer>' +
                '<div><a href="index.html" class="logo">MODERNO</a>' +
                '<p>Design-led timepieces built for everyday precision. Crafted with sustainable materials and a relentless focus on detail.</p></div>' +
                '<div><h5>Shop</h5><ul>' +
                    '<li><a href="shop.html">All Watches</a></li>' +
                    '<li><a href="shop.html">Ultra Thin</a></li>' +
                    '<li><a href="shop.html">Polycarbon</a></li>' +
                    '<li><a href="shop.html">Automatico</a></li>' +
                '</ul></div>' +
                '<div><h5>Support</h5><ul>' +
                    '<li><a href="contact.html">Contact</a></li>' +
                    '<li><a href="contact.html">Shipping</a></li>' +
                    '<li><a href="contact.html">Returns</a></li>' +
                    '<li><a href="contact.html">Warranty</a></li>' +
                '</ul></div>' +
                '<div><h5>Company</h5><ul>' +
                    '<li><a href="about.html">About</a></li>' +
                    '<li><a href="about.html">Sustainability</a></li>' +
                    '<li><a href="about.html">Press</a></li>' +
                    '<li><a href="about.html">Careers</a></li>' +
                '</ul></div>' +
                '<div class="footer-bottom">&copy; 2026 Moderno. All rights reserved.</div>' +
            '</footer>' +
            '<div class="overlay" id="overlay"></div>' +
            '<aside class="cart-drawer" id="cartDrawer" aria-label="Shopping cart" aria-hidden="true">' +
                '<div class="cart-header"><h3>Your Cart</h3>' +
                    '<button class="close-btn" id="closeCart" aria-label="Close cart">' + closeSvg + '</button></div>' +
                '<div class="cart-items" id="cartItems"></div>' +
                '<div class="cart-footer">' +
                    '<div class="cart-total"><span class="label">Total</span><span class="amount" id="cartTotal">$0</span></div>' +
                    '<button class="btn-stark checkout-btn" id="checkoutBtn">Checkout</button>' +
                '</div>' +
            '</aside>' +
            '<div class="modal" id="modal" role="dialog" aria-modal="true" aria-hidden="true">' +
                '<div class="modal-card">' +
                    '<div class="modal-media"><img id="modalImg" src="" alt=""></div>' +
                    '<div class="modal-body">' +
                        '<button class="modal-close" id="modalClose" aria-label="Close">' + closeSvg + '</button>' +
                        '<span class="label eyebrow" id="modalTag">Detail</span>' +
                        '<h3 id="modalTitle"></h3>' +
                        '<p class="m-series" id="modalSeries"></p>' +
                        '<table class="spec-table" id="modalSpecs"></table>' +
                        '<div class="modal-price" id="modalPrice"></div>' +
                        '<div class="modal-actions">' +
                            '<button class="btn-stark" id="modalAdd" style="width:100%; justify-content:center;">Add To Cart</button>' +
                            '<a class="modal-link" id="modalDetailsLink" href="#">View Full Details &rarr;</a>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="toast" id="toast">Added to cart</div>';

        document.body.insertAdjacentHTML("beforeend", trailing);
    }

    // ---------- Toast ----------
    var toastTimer;
    function showToast(msg) {
        var toast = document.getElementById("toast");
        toast.textContent = msg;
        toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2200);
    }

    // ---------- Cart ----------
    function loadCart() {
        try { Object.assign(cart, JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")); } catch (e) {}
    }
    function saveCart() { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); }

    function renderCart() {
        var itemsEl = document.getElementById("cartItems");
        var totalEl = document.getElementById("cartTotal");
        var countEl = document.getElementById("cartCount");
        var ids = Object.keys(cart).filter(function (id) { return cart[id] > 0; });
        countEl.textContent = ids.reduce(function (s, id) { return s + cart[id]; }, 0);

        if (ids.length === 0) {
            itemsEl.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
        } else {
            itemsEl.innerHTML = ids.map(function (id) {
                var p = findProduct(id);
                return '<div class="cart-item">' +
                    '<img src="' + p.img + '" alt="' + p.name + '">' +
                    '<div class="ci-info">' +
                        '<div class="ci-title">' + p.name + '</div>' +
                        '<div class="ci-price">$' + p.price + ' &times; ' + cart[id] + ' = $' + (p.price * cart[id]) + '</div>' +
                        '<div class="qty">' +
                            '<button data-dec="' + id + '" aria-label="Decrease">&minus;</button>' +
                            '<span>' + cart[id] + '</span>' +
                            '<button data-inc="' + id + '" aria-label="Increase">+</button>' +
                        '</div>' +
                        '<button class="ci-remove" data-remove="' + id + '">Remove</button>' +
                    '</div></div>';
            }).join("");
        }
        var total = ids.reduce(function (s, id) { return s + findProduct(id).price * cart[id]; }, 0);
        totalEl.textContent = "$" + total;
        saveCart();
    }

    function addToCart(id) {
        var p = findProduct(id);
        if (!p || p.soldOut) return;
        cart[id] = (cart[id] || 0) + 1;
        renderCart();
        showToast(p.name + " added — $" + p.price);
    }

    // ---------- Drawer + modal open/close ----------
    function openCart() {
        document.getElementById("cartDrawer").classList.add("show");
        document.getElementById("overlay").classList.add("show");
        document.getElementById("cartDrawer").setAttribute("aria-hidden", "false");
    }
    function closeCart() {
        document.getElementById("cartDrawer").classList.remove("show");
        document.getElementById("overlay").classList.remove("show");
        document.getElementById("cartDrawer").setAttribute("aria-hidden", "true");
    }

    var modalProductId = null;
    function openModal(id) {
        var p = findProduct(id);
        if (!p) return;
        modalProductId = id;
        var img = document.getElementById("modalImg");
        img.src = p.img; img.alt = p.name;
        document.getElementById("modalTag").textContent = p.tag || (p.soldOut ? "Sold Out" : "Detail");
        document.getElementById("modalTitle").textContent = p.name;
        document.getElementById("modalSeries").textContent = p.series + " · " + p.size;
        document.getElementById("modalSpecs").innerHTML =
            "<tr><td>Occasion</td><td>" + p.style.join(", ") + "</td></tr>" +
            "<tr><td>Movement</td><td>" + p.movement + "</td></tr>" +
            "<tr><td>Case Size</td><td>" + p.size + "</td></tr>" +
            "<tr><td>Water Resistance</td><td>" + p.water + "</td></tr>" +
            "<tr><td>Strap</td><td>" + p.strap + "</td></tr>" +
            "<tr><td>Highlights</td><td>" + p.features.join(", ") + "</td></tr>";
        document.getElementById("modalPrice").textContent = "$" + p.price;
        document.getElementById("modalDetailsLink").href = "watch-" + p.id + ".html";
        var addBtn = document.getElementById("modalAdd");
        addBtn.textContent = p.soldOut ? "Sold Out" : "Add To Cart";
        addBtn.disabled = !!p.soldOut;
        addBtn.style.opacity = p.soldOut ? 0.4 : 1;
        addBtn.style.cursor = p.soldOut ? "not-allowed" : "pointer";
        document.getElementById("modal").classList.add("show");
        document.getElementById("overlay").classList.add("show");
        document.getElementById("modal").setAttribute("aria-hidden", "false");
    }
    function closeModal() {
        document.getElementById("modal").classList.remove("show");
        document.getElementById("overlay").classList.remove("show");
        document.getElementById("modal").setAttribute("aria-hidden", "true");
    }
    function closeMenu() {
        document.body.classList.remove("menu-open");
        var h = document.getElementById("hamburger");
        if (h) h.setAttribute("aria-expanded", "false");
    }

    // ---------- Product card rendering ----------
    function cardHTML(p) {
        return '<div class="product-card" data-series="' + p.series + '" data-style="' + p.style.join(",") + '" data-price="' + p.price + '">' +
            '<div class="product-wrapper" data-view="' + p.id + '">' +
                (p.tag ? '<span class="product-tag">' + p.tag + '</span>' : "") +
                (p.soldOut ? '<span class="product-tag sold-out">Sold Out</span>' : "") +
                '<img src="' + p.img + '" alt="' + p.name + ' watch" class="product-img" loading="lazy">' +
                '<div class="quick-view"><span>Quick View</span></div>' +
            '</div>' +
            '<h3 class="product-title"><a href="watch-' + p.id + '.html">' + p.name + '</a></h3>' +
            '<p class="product-series">' + p.series + " &middot; " + p.size + " &middot; " + p.style.join(" / ") + '</p>' +
            '<ul class="feature-list">' +
                p.features.map(function (f) { return "<li>" + checkIcon + "<span>" + f + "</span></li>"; }).join("") +
            '</ul>' +
            '<div class="price-row"><div>' +
                '<span class="product-price">$' + p.price + '</span>' +
                (p.oldPrice ? '<span class="price-old">$' + p.oldPrice + '</span>' : "") +
            '</div>' +
            '<button class="add-btn" data-add="' + p.id + '"' + (p.soldOut ? " disabled" : "") + '>' +
                (p.soldOut ? "Sold Out" : "Add") +
            '</button></div></div>';
    }

    function renderGrid(el, list) {
        el.innerHTML = list.map(cardHTML).join("");
    }

    // ---------- Page wiring ----------
    function wireFilters() {
        var styleFilters = document.getElementById("styleFilters");
        var seriesFilters = document.getElementById("seriesFilters");
        if (!styleFilters || !seriesFilters) return;
        var resultCount = document.getElementById("resultCount");
        var noResults = document.getElementById("noResults");
        var activeStyle = "all", activeSeries = "all";

        function apply() {
            var visible = 0;
            var cards = document.querySelectorAll(".product-card");
            cards.forEach(function (card) {
                var styles = (card.dataset.style || "").split(",");
                var okStyle = activeStyle === "all" || styles.indexOf(activeStyle) !== -1;
                var okSeries = activeSeries === "all" || card.dataset.series === activeSeries;
                var show = okStyle && okSeries;
                card.classList.toggle("hidden", !show);
                if (show) visible++;
            });
            if (resultCount) resultCount.textContent = "Showing " + visible + " of " + cards.length + " watches";
            if (noResults) noResults.style.display = visible === 0 ? "block" : "none";
        }

        styleFilters.addEventListener("click", function (e) {
            var chip = e.target.closest(".chip");
            if (!chip) return;
            styleFilters.querySelectorAll(".chip").forEach(function (c) { c.classList.remove("active"); });
            chip.classList.add("active");
            activeStyle = chip.dataset.style;
            apply();
        });
        seriesFilters.addEventListener("click", function (e) {
            var chip = e.target.closest(".chip");
            if (!chip) return;
            seriesFilters.querySelectorAll(".chip").forEach(function (c) { c.classList.remove("active"); });
            chip.classList.add("active");
            activeSeries = chip.dataset.series;
            apply();
        });

        // Honor ?series= / ?style= from the URL (e.g. category links)
        var params = new URLSearchParams(location.search);
        var qs = params.get("series");
        var qst = params.get("style");
        if (qs) {
            var sChip = seriesFilters.querySelector('[data-series="' + qs + '"]');
            if (sChip) { seriesFilters.querySelectorAll(".chip").forEach(function (c) { c.classList.remove("active"); }); sChip.classList.add("active"); activeSeries = qs; }
        }
        if (qst) {
            var tChip = styleFilters.querySelector('[data-style="' + qst + '"]');
            if (tChip) { styleFilters.querySelectorAll(".chip").forEach(function (c) { c.classList.remove("active"); }); tChip.classList.add("active"); activeStyle = qst; }
        }
        apply();
    }

    function renderCompare() {
        var body = document.getElementById("compareBody");
        if (!body) return;
        body.innerHTML = PRODUCTS.map(function (p) {
            return "<tr><td>" + p.name + "</td><td>" + p.series + "</td><td>" + p.movement +
                "</td><td>" + p.size + "</td><td>" + p.water + "</td><td>" + p.strap +
                '</td><td><span class="cell-price">$' + p.price + "</span></td></tr>";
        }).join("");
    }

    // Set/replace a meta tag's content by name or property
    function setMeta(attr, key, value) {
        var sel = "meta[" + attr + '="' + key + '"]';
        var el = document.head.querySelector(sel);
        if (!el) {
            el = document.createElement("meta");
            el.setAttribute(attr, key);
            document.head.appendChild(el);
        }
        el.setAttribute("content", value);
    }

    // Inject per-product SEO (title, meta, OG/Twitter, JSON-LD) on the dynamic product.html fallback
    function injectProductSeo(p) {
        var canonical = BASE_URL + "/watch-" + p.id + ".html";
        var desc = p.name + " — " + p.series + " series " + p.size + " watch with " +
            p.movement + " movement and " + p.water + " water resistance. " +
            p.features.join(", ") + ". $" + p.price + ".";
        document.title = "MODERNO | " + p.name;
        var canEl = document.getElementById("canonicalLink");
        if (canEl) canEl.setAttribute("href", canonical);
        setMeta("name", "description", desc);
        setMeta("property", "og:title", "MODERNO | " + p.name);
        setMeta("property", "og:description", desc);
        setMeta("property", "og:image", p.img);
        setMeta("property", "og:url", canonical);
        setMeta("name", "twitter:title", "MODERNO | " + p.name);
        setMeta("name", "twitter:description", desc);
        setMeta("name", "twitter:image", p.img);

        var ld = {
            "@context": "https://schema.org/",
            "@type": "Product",
            "name": p.name,
            "image": [p.img],
            "description": p.features.join(", "),
            "sku": p.id,
            "brand": { "@type": "Brand", "name": "Moderno" },
            "offers": {
                "@type": "Offer",
                "url": canonical,
                "priceCurrency": "USD",
                "price": String(p.price),
                "availability": p.soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
                "itemCondition": "https://schema.org/NewCondition"
            }
        };
        var script = document.createElement("script");
        script.type = "application/ld+json";
        script.textContent = JSON.stringify(ld);
        document.head.appendChild(script);
    }

    function renderProductDetail() {
        var el = document.getElementById("productDetail");
        if (!el) return;
        // Pre-rendered static page (watch-<id>.html): content + SEO already baked in.
        if (el.hasAttribute("data-static")) return;
        var id = new URLSearchParams(location.search).get("id");
        var p = findProduct(id);
        if (!p) {
            el.innerHTML = '<div class="pd-notice"><h2>Watch not found</h2><p>That timepiece doesn\'t exist. <a href="shop.html" style="color:var(--accent);">Browse the collection &rarr;</a></p></div>';
            var crumb = document.getElementById("crumbName");
            if (crumb) crumb.textContent = "Not found";
            return;
        }
        injectProductSeo(p);
        var crumbName = document.getElementById("crumbName");
        if (crumbName) crumbName.textContent = p.name;

        el.innerHTML =
            '<div class="pd-media">' +
                (p.tag ? '<span class="product-tag">' + p.tag + '</span>' : "") +
                (p.soldOut ? '<span class="product-tag sold-out">Sold Out</span>' : "") +
                '<img src="' + p.img + '" alt="' + p.name + ' watch">' +
            '</div>' +
            '<div class="pd-info">' +
                '<span class="label eyebrow">' + p.series + " Series</span>" +
                "<h1>" + p.name + "</h1>" +
                '<p class="pd-series">' + p.size + " &middot; " + p.style.join(" / ") + " &middot; " + p.movement + "</p>" +
                '<div class="pd-price">$' + p.price + (p.oldPrice ? ' <span class="price-old">$' + p.oldPrice + "</span>" : "") + "</div>" +
                '<ul class="pd-feature-list">' +
                    p.features.map(function (f) { return "<li>" + checkIcon + "<span>" + f + "</span></li>"; }).join("") +
                "</ul>" +
                '<div class="pd-actions">' +
                    '<button class="btn-stark" data-add="' + p.id + '"' + (p.soldOut ? " disabled style=\"opacity:.4;cursor:not-allowed;\"" : "") + '>' + (p.soldOut ? "Sold Out" : "Add To Cart") + "</button>" +
                    '<a class="btn-outline" href="shop.html">Back To Shop</a>' +
                "</div>" +
                '<table class="pd-spec-table">' +
                    "<tr><td>Series</td><td>" + p.series + "</td></tr>" +
                    "<tr><td>Occasion</td><td>" + p.style.join(", ") + "</td></tr>" +
                    "<tr><td>Movement</td><td>" + p.movement + "</td></tr>" +
                    "<tr><td>Case Size</td><td>" + p.size + "</td></tr>" +
                    "<tr><td>Water Resistance</td><td>" + p.water + "</td></tr>" +
                    "<tr><td>Strap</td><td>" + p.strap + "</td></tr>" +
                "</table>" +
            "</div>";

        // Related: same series, excluding current
        var relatedGrid = document.getElementById("relatedGrid");
        if (relatedGrid) {
            var related = PRODUCTS.filter(function (x) { return x.series === p.series && x.id !== p.id; }).slice(0, 3);
            if (related.length === 0) related = PRODUCTS.filter(function (x) { return x.id !== p.id; }).slice(0, 3);
            renderGrid(relatedGrid, related);
        }
    }

    function renderFeatured() {
        var el = document.getElementById("featuredGrid");
        if (!el) return;
        var tagged = PRODUCTS.filter(function (p) { return p.tag; }).slice(0, 4);
        var featured = tagged.length >= 4 ? tagged : PRODUCTS.slice(0, 4);
        renderGrid(el, featured);
    }

    function renderShop() {
        var el = document.getElementById("productGrid");
        if (!el) return;
        renderGrid(el, PRODUCTS);
    }

    // ---------- Global event wiring ----------
    function wireEvents() {
        document.getElementById("cartBtn").addEventListener("click", openCart);
        document.getElementById("closeCart").addEventListener("click", closeCart);
        document.getElementById("overlay").addEventListener("click", function () { closeCart(); closeModal(); });
        document.getElementById("modalClose").addEventListener("click", closeModal);
        document.getElementById("modalAdd").addEventListener("click", function () { if (modalProductId) addToCart(modalProductId); });

        document.getElementById("checkoutBtn").addEventListener("click", function () {
            var count = Object.keys(cart).reduce(function (s, id) { return s + cart[id]; }, 0);
            if (count === 0) { showToast("Your cart is empty"); return; }
            showToast("Checkout is a demo — thank you!");
        });

        var hamburger = document.getElementById("hamburger");
        hamburger.addEventListener("click", function () {
            var open = document.body.classList.toggle("menu-open");
            hamburger.setAttribute("aria-expanded", open ? "true" : "false");
        });
        document.getElementById("mobileMenu").querySelectorAll("a").forEach(function (a) {
            a.addEventListener("click", closeMenu);
        });

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") { closeCart(); closeModal(); closeMenu(); }
        });

        // Delegated: add-to-cart + quick-view anywhere on the page
        document.addEventListener("click", function (e) {
            var addEl = e.target.closest("[data-add]");
            if (addEl && !addEl.disabled) { addToCart(addEl.dataset.add); return; }
            var viewEl = e.target.closest("[data-view]");
            if (viewEl) { openModal(viewEl.dataset.view); }
        });

        // Cart item +/- and remove
        document.getElementById("cartItems").addEventListener("click", function (e) {
            var inc = e.target.closest("[data-inc]");
            var dec = e.target.closest("[data-dec]");
            var rem = e.target.closest("[data-remove]");
            if (inc) { cart[inc.dataset.inc]++; renderCart(); }
            else if (dec) { var id = dec.dataset.dec; cart[id] = Math.max(0, cart[id] - 1); if (cart[id] === 0) delete cart[id]; renderCart(); }
            else if (rem) { delete cart[rem.dataset.remove]; renderCart(); }
        });

        // Forms: POST to a real endpoint if data-endpoint is set; otherwise demo toast.
        // A honeypot field (_gotcha) silently drops bot submissions.
        document.querySelectorAll("form[data-toast]").forEach(function (form) {
            form.addEventListener("submit", function (e) {
                e.preventDefault();
                var hp = form.querySelector('[name="_gotcha"]');
                if (hp && hp.value) { return; } // bot detected — ignore
                var endpoint = form.getAttribute("data-endpoint");
                var successMsg = form.getAttribute("data-toast");
                if (endpoint) {
                    var btn = form.querySelector('button[type="submit"]');
                    if (btn) { btn.disabled = true; }
                    fetch(endpoint, {
                        method: "POST",
                        body: new FormData(form),
                        headers: { "Accept": "application/json" }
                    }).then(function (res) {
                        if (res.ok) { form.reset(); showToast(successMsg); }
                        else { showToast("Something went wrong — please try again"); }
                    }).catch(function () {
                        showToast("Network error — please try again");
                    }).finally(function () {
                        if (btn) { btn.disabled = false; }
                    });
                } else {
                    form.reset();
                    showToast(successMsg);
                }
            });
        });
    }

    // ---------- Init ----------
    document.addEventListener("DOMContentLoaded", function () {
        injectChrome();
        loadCart();
        wireEvents();
        renderCart();

        renderFeatured();
        renderShop();
        renderCompare();
        wireFilters();
        renderProductDetail();
    });
})();
