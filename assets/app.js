// Moderno — shared app logic for all pages.
// Injects nav, footer, cart drawer, modal & toast, then wires up
// cart (localStorage), product rendering, filters, modal and menus.
(function () {
    "use strict";

    var BASE_URL = "https://kushagrachaura.github.io/moderno-watches";
    var USERS_KEY = "moderno_users";
    var SESSION_KEY = "moderno_session";
    var cart = {}; // id -> qty
    var pendingAddId = null;   // product queued while the user signs in
    var authMode = "login";    // "login" | "signup"

    var checkIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    var cartSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>';
    var closeSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    var userSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
    var sparkleSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"/><path d="M19 14l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z"/></svg>';
    var searchSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';
    var gearSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';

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
            ["straps.html", "Straps"],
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
                    '<button class="icon-btn icon-btn-search" id="navSearchBtn" aria-label="Search watches">' + searchSvg +
                        '<span>Search</span>' +
                    '</button>' +
                    '<div class="account-wrap">' +
                        '<button class="icon-btn" id="accountBtn" aria-label="Account">' + userSvg +
                            '<span id="accountLabel">Sign In</span>' +
                        '</button>' +
                        '<div class="account-menu" id="accountMenu" hidden>' +
                            '<p class="am-greet" id="amGreet"></p>' +
                            '<button class="am-logout" id="logoutBtn">Sign Out</button>' +
                        '</div>' +
                    '</div>' +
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
                    '<li><a href="straps.html">Watch Straps</a></li>' +
                    '<li><a href="shop.html?series=Ultra Thin">Ultra Thin</a></li>' +
                    '<li><a href="shop.html?series=Polycarbon">Polycarbon</a></li>' +
                    '<li><a href="shop.html?series=Automatico">Automatico</a></li>' +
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
            '<div class="modal auth-modal" id="authModal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="authTitle">' +
                '<div class="auth-card">' +
                    '<button class="modal-close" id="authClose" aria-label="Close">' + closeSvg + '</button>' +
                    '<span class="label eyebrow" id="authEyebrow">Account</span>' +
                    '<h3 id="authTitle">Sign In</h3>' +
                    '<p class="auth-sub" id="authSub">Sign in to save your cart and check out faster.</p>' +
                    '<form id="authForm" novalidate>' +
                        '<div class="form-field" id="nameField" hidden>' +
                            '<label for="authName">Name</label>' +
                            '<input type="text" id="authName" autocomplete="name" placeholder="Your name">' +
                        '</div>' +
                        '<div class="form-field">' +
                            '<label for="authEmail">Email</label>' +
                            '<input type="email" id="authEmail" autocomplete="email" placeholder="you@example.com" required>' +
                        '</div>' +
                        '<div class="form-field">' +
                            '<label for="authPass">Password</label>' +
                            '<input type="password" id="authPass" autocomplete="current-password" placeholder="••••••••" required>' +
                        '</div>' +
                        '<p class="auth-error" id="authError" hidden></p>' +
                        '<button type="submit" class="btn-stark" id="authSubmit" style="width:100%; justify-content:center;">Sign In</button>' +
                    '</form>' +
                    '<p class="auth-switch"><span id="authSwitchText">New here?</span> ' +
                        '<button type="button" id="authSwitch">Create an account</button></p>' +
                '</div>' +
            '</div>' +
            '<button class="samay-launcher" id="samayLauncher" aria-label="Ask Samay, the watch concierge">' +
                sparkleSvg + '<span>Ask Samay</span>' +
            '</button>' +
            '<div class="modal samay-modal" id="samayModal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="samayTitle">' +
                '<div class="samay-card">' +
                    '<button class="modal-close" id="samayClose" aria-label="Close">' + closeSvg + '</button>' +
                    '<div class="samay-head">' +
                        '<span class="samay-avatar">' + sparkleSvg + '</span>' +
                        '<div class="samay-head-text">' +
                            '<span class="label eyebrow">Watch Concierge</span>' +
                            '<h3 id="samayTitle">Samay</h3>' +
                        '</div>' +
                        '<div class="samay-head-tools">' +
                            '<span class="samay-status off" id="samayStatus">AI: Offline rules</span>' +
                            '<button class="samay-gear" id="samayGear" aria-label="Connect AI (Gemini) settings">' + gearSvg + '</button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="samay-body" id="samayBody"></div>' +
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

    // ---------- Accounts (client-side demo auth; data persisted in localStorage) ----------
    function getUsers() { try { return JSON.parse(localStorage.getItem(USERS_KEY) || "{}"); } catch (e) { return {}; } }
    function saveUsers(u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }
    function currentUser() { return localStorage.getItem(SESSION_KEY); }
    function setSession(email) { localStorage.setItem(SESSION_KEY, email); }

    // ---------- Cart (scoped per signed-in user) ----------
    function cartStorageKey() {
        var email = currentUser();
        return email ? "moderno_cart_" + email : "moderno_cart_guest";
    }
    function loadCart() {
        for (var k in cart) { if (cart.hasOwnProperty(k)) delete cart[k]; }
        try { Object.assign(cart, JSON.parse(localStorage.getItem(cartStorageKey()) || "{}")); } catch (e) {}
    }
    function saveCart() { localStorage.setItem(cartStorageKey(), JSON.stringify(cart)); }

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
        // Require an account before adding, so the cart can be saved to the user.
        if (!currentUser()) {
            pendingAddId = id;
            closeModal();
            openAuth("login");
            return;
        }
        cart[id] = (cart[id] || 0) + 1;
        renderCart();
        showToast(p.name + " added — $" + p.price);
    }

    // ---------- Auth modal + account UI ----------
    function setAuthMode(mode) {
        authMode = mode === "signup" ? "signup" : "login";
        var isSignup = authMode === "signup";
        document.getElementById("nameField").hidden = !isSignup;
        document.getElementById("authTitle").textContent = isSignup ? "Create Account" : "Sign In";
        document.getElementById("authSub").textContent = isSignup
            ? "Create an account to save your cart and check out faster."
            : "Sign in to save your cart and check out faster.";
        document.getElementById("authSubmit").textContent = isSignup ? "Create Account" : "Sign In";
        document.getElementById("authSwitchText").textContent = isSignup ? "Already have an account?" : "New here?";
        document.getElementById("authSwitch").textContent = isSignup ? "Sign in" : "Create an account";
        document.getElementById("authPass").setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
        hideAuthError();
    }
    function showAuthError(msg) {
        var el = document.getElementById("authError");
        el.textContent = msg; el.hidden = false;
    }
    function hideAuthError() {
        var el = document.getElementById("authError");
        if (el) { el.hidden = true; el.textContent = ""; }
    }
    function openAuth(mode) {
        setAuthMode(mode || "login");
        document.getElementById("authModal").classList.add("show");
        document.getElementById("overlay").classList.add("show");
        document.getElementById("authModal").setAttribute("aria-hidden", "false");
        var em = document.getElementById("authEmail");
        if (em) setTimeout(function () { em.focus(); }, 60);
    }
    function closeAuth() {
        var m = document.getElementById("authModal");
        if (!m) return;
        m.classList.remove("show");
        m.setAttribute("aria-hidden", "true");
        if (!document.getElementById("modal").classList.contains("show") &&
            !document.getElementById("cartDrawer").classList.contains("show")) {
            document.getElementById("overlay").classList.remove("show");
        }
        pendingAddId = null;
    }

    function reloadCartForSession() { loadCart(); renderCart(); }

    function handleAuthSubmit() {
        var email = (document.getElementById("authEmail").value || "").trim().toLowerCase();
        var pass = document.getElementById("authPass").value || "";
        var name = (document.getElementById("authName").value || "").trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showAuthError("Please enter a valid email address."); return; }
        if (pass.length < 4) { showAuthError("Password must be at least 4 characters."); return; }

        var users = getUsers();
        if (authMode === "signup") {
            if (!name) { showAuthError("Please enter your name."); return; }
            if (users[email]) { showAuthError("An account with that email already exists. Try signing in."); return; }
            users[email] = { name: name, email: email, pass: btoa(pass) };
            saveUsers(users);
            setSession(email);
        } else {
            var u = users[email];
            if (!u || u.pass !== btoa(pass)) { showAuthError("Incorrect email or password."); return; }
            setSession(email);
        }
        onAuthSuccess();
    }

    function onAuthSuccess() {
        var queued = pendingAddId;
        pendingAddId = null;
        document.getElementById("authForm").reset();
        closeAuth();
        updateAccountUI();
        reloadCartForSession();
        var user = getUsers()[currentUser()];
        var first = user && user.name ? user.name.split(" ")[0] : "there";
        if (queued) {
            var p = findProduct(queued);
            if (p && !p.soldOut) {
                cart[queued] = (cart[queued] || 0) + 1;
                renderCart();
                showToast("Welcome, " + first + " — " + p.name + " added");
                openCart();
                return;
            }
        }
        showToast("Welcome, " + first + " — you're signed in");
    }

    function logout() {
        localStorage.removeItem(SESSION_KEY);
        var menu = document.getElementById("accountMenu");
        if (menu) menu.hidden = true;
        updateAccountUI();
        reloadCartForSession();
        showToast("Signed out");
    }

    function updateAccountUI() {
        var email = currentUser();
        var label = document.getElementById("accountLabel");
        var greet = document.getElementById("amGreet");
        var menu = document.getElementById("accountMenu");
        if (!label) return;
        if (email) {
            var u = getUsers()[email];
            label.textContent = u && u.name ? u.name.split(" ")[0] : "Account";
            if (greet) greet.textContent = "Signed in as " + (u ? u.name : email);
        } else {
            label.textContent = "Sign In";
            if (menu) menu.hidden = true;
        }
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
        var sizeMm = parseInt(p.size, 10) || 0;
        return '<div class="product-card" data-series="' + p.series + '" data-style="' + p.style.join(",") + '" data-price="' + p.price + '"' +
            ' data-gender="' + (p.gender || "") + '" data-dialshape="' + (p.dialShape || "") + '" data-strapcolor="' + (p.strapColor || "") + '" data-size="' + sizeMm + '">' +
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
    // Generalized multi-facet filter. Each group is single-select (default "all");
    // a card is shown only if it satisfies the active selection in EVERY group (AND).
    function wireFilters() {
        // attr = chip/card dataset key (lowercased); type = how to compare.
        var groupDefs = [
            { id: "styleFilters",  attr: "style",      type: "list"  },
            { id: "seriesFilters", attr: "series",     type: "exact" },
            { id: "priceFilters",  attr: "price",      type: "range" },
            { id: "genderFilters", attr: "gender",     type: "exact" },
            { id: "sizeFilters",   attr: "size",       type: "range" },
            { id: "shapeFilters",  attr: "dialshape",  type: "exact" },
            { id: "colorFilters",  attr: "strapcolor", type: "exact" }
        ];

        var groups = [];
        groupDefs.forEach(function (def) {
            var el = document.getElementById(def.id);
            if (el) groups.push({ def: def, el: el, active: "all" });
        });
        if (groups.length === 0) return; // nothing to filter on this page

        var resultCount = document.getElementById("resultCount");
        var noResults = document.getElementById("noResults");

        function matches(card, group) {
            var active = group.active;
            if (!active || active === "all") return true;
            var cv = card.dataset[group.def.attr];
            if (group.def.type === "list") {
                return (cv || "").split(",").indexOf(active) !== -1;
            }
            if (group.def.type === "range") {
                var parts = active.split("-");
                var lo = parseFloat(parts[0]);
                var hi = parseFloat(parts[1]);
                var n = parseFloat(cv);
                if (isNaN(n)) return false;
                if (!isNaN(lo) && n < lo) return false;
                if (!isNaN(hi) && n > hi) return false;
                return true;
            }
            return cv === active;
        }

        function apply() {
            var cards = document.querySelectorAll(".product-card");
            var visible = 0;
            cards.forEach(function (card) {
                var show = groups.every(function (g) { return matches(card, g); });
                card.classList.toggle("hidden", !show);
                if (show) visible++;
            });
            if (resultCount) resultCount.textContent = "Showing " + visible + " of " + cards.length + " watches";
            if (noResults) noResults.style.display = visible === 0 ? "block" : "none";
        }

        function selectChip(group, chip) {
            group.el.querySelectorAll(".chip").forEach(function (c) { c.classList.remove("active"); });
            chip.classList.add("active");
            group.active = chip.dataset[group.def.attr];
        }

        groups.forEach(function (g) {
            g.el.addEventListener("click", function (e) {
                var chip = e.target.closest(".chip");
                if (!chip) return;
                selectChip(g, chip);
                apply();
            });
        });

        // Clear-all: reset every group back to its "all" chip.
        var clearBtn = document.getElementById("clearFilters");
        if (clearBtn) {
            clearBtn.addEventListener("click", function () {
                groups.forEach(function (g) {
                    g.active = "all";
                    var chips = g.el.querySelectorAll(".chip");
                    chips.forEach(function (c) { c.classList.remove("active"); });
                    var allChip = g.el.querySelector('[data-' + g.def.attr + '="all"]');
                    if (allChip) allChip.classList.add("active");
                    else if (chips[0]) chips[0].classList.add("active");
                });
                apply();
            });
        }

        // Honor URL params (category links): ?series=, ?style=, ?gender=
        var params = new URLSearchParams(location.search);
        function applyParam(attr, value) {
            if (!value) return;
            var g = groups.filter(function (x) { return x.def.attr === attr; })[0];
            if (!g) return;
            var chip = g.el.querySelector('[data-' + attr + '="' + value + '"]');
            if (chip) selectChip(g, chip);
        }
        applyParam("series", params.get("series"));
        applyParam("style", params.get("style"));
        applyParam("gender", params.get("gender"));

        apply();
    }

    // Collapsible "Filters" panel on the shop page (filters hidden by default).
    function wireFilterToggle() {
        var toggle = document.getElementById("filterToggle");
        var panel = document.getElementById("filterPanel");
        if (!toggle || !panel) return;
        var countEl = document.getElementById("filterCount");

        function activeCount() {
            var n = 0;
            panel.querySelectorAll(".filter-group").forEach(function (g) {
                var active = g.querySelector(".chip.active");
                if (!active) return;
                var keys = Object.keys(active.dataset);
                if (keys.length && active.dataset[keys[0]] !== "all") n++;
            });
            return n;
        }
        function updateCount() {
            if (!countEl) return;
            var n = activeCount();
            countEl.textContent = n;
            countEl.hidden = n === 0;
        }
        function setOpen(open) {
            panel.hidden = !open;
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
            toggle.classList.toggle("open", open);
        }

        toggle.addEventListener("click", function () { setOpen(panel.hidden); });
        // Any chip selection / clear-all bubbles up here — refresh the active badge.
        panel.addEventListener("click", updateCount);
        updateCount();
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
        // Product images are relative paths; OG/Twitter/JSON-LD need absolute URLs.
        var imageUrl = p.img.indexOf("http") === 0 ? p.img : BASE_URL + "/" + p.img;
        document.title = "MODERNO | " + p.name;
        var canEl = document.getElementById("canonicalLink");
        if (canEl) canEl.setAttribute("href", canonical);
        setMeta("name", "description", desc);
        setMeta("property", "og:title", "MODERNO | " + p.name);
        setMeta("property", "og:description", desc);
        setMeta("property", "og:image", imageUrl);
        setMeta("property", "og:url", canonical);
        setMeta("name", "twitter:title", "MODERNO | " + p.name);
        setMeta("name", "twitter:description", desc);
        setMeta("name", "twitter:image", imageUrl);

        var ld = {
            "@context": "https://schema.org/",
            "@type": "Product",
            "name": p.name,
            "image": [imageUrl],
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

    function renderNewCollection() {
        var el = document.getElementById("newCollectionGrid");
        if (!el) return;
        // Latest arrivals first, then best-loved favourites — capped at 10.
        var fresh = PRODUCTS.filter(function (p) { return p.tag === "New"; });
        var best = PRODUCTS.filter(function (p) { return p.tag === "Bestseller"; });
        renderGrid(el, fresh.concat(best).slice(0, 10));
    }

    // ---------- Straps (accessory category) ----------
    function strapCardHTML(s) {
        return '<div class="product-card strap-card">' +
            '<div class="product-wrapper no-zoom">' +
                '<img src="' + s.img + '" alt="' + s.name + ' watch strap" class="product-img" loading="lazy" width="600" height="400">' +
            '</div>' +
            '<h3 class="product-title">' + s.name + '</h3>' +
            '<p class="product-series">' + s.material + " &middot; " + s.width + " &middot; " + s.color + '</p>' +
            '<ul class="feature-list">' +
                s.features.map(function (f) { return "<li>" + checkIcon + "<span>" + f + "</span></li>"; }).join("") +
            '</ul>' +
            '<div class="price-row"><div>' +
                '<span class="product-price">$' + s.price + '</span>' +
            '</div>' +
            '<button class="add-btn" data-add="' + s.id + '">Add</button></div></div>';
    }

    function renderStraps() {
        var el = document.getElementById("strapGrid");
        if (!el || typeof STRAPS === "undefined") return;
        el.innerHTML = STRAPS.map(strapCardHTML).join("");
    }

    // ---------- Samay: rule-based watch recommender (client-side, no API) ----------
    // "Samay" means "time". Samay asks a few one-tap questions, then soft-scores
    // the catalogue (not strict AND) and suggests the best matches.
    var samayQuestions = [
        { key: "gender", q: "Who is this watch for?", options: [
            { label: "For Him", value: "Men" },
            { label: "For Her", value: "Women" },
            { label: "No preference", value: "any" }
        ] },
        { key: "budget", q: "What's your budget?", options: [
            { label: "Under $300", value: "0-299" },
            { label: "$300 – $500", value: "300-500" },
            { label: "$500 – $700", value: "500-700" },
            { label: "$700+", value: "700-99999" }
        ] },
        { key: "occasion", q: "Where will you wear it most?", options: [
            { label: "Casual", value: "Casual" },
            { label: "Formal", value: "Formal" },
            { label: "Sport", value: "Sport" },
            { label: "Dress", value: "Dress" }
        ] },
        { key: "dial", q: "Preferred dial size?", options: [
            { label: "Small (under 38mm)", value: "0-37.9" },
            { label: "Medium (38–42mm)", value: "38-42" },
            { label: "Large (over 42mm)", value: "42.1-99" },
            { label: "No preference", value: "any" }
        ] },
        { key: "color", q: "A strap colour you love?", options: [
            { label: "Black", value: "Black" },
            { label: "Brown", value: "Brown" },
            { label: "Silver", value: "Silver" },
            { label: "Gold", value: "Gold" },
            { label: "Blue", value: "Blue" },
            { label: "No preference", value: "any" }
        ] }
    ];
    // step/answers drive the guided quiz; criteria/thread power the free-text
    // conversation (multi-turn memory + a running thread of what the user said).
    // aiHistory holds the multi-turn user/model turns sent to Gemini (AI path).
    var samayState = { step: 0, answers: {}, criteria: {}, thread: [], aiHistory: [] };

    // ---------- Samay AI (bring-your-own-key, 100% client-side Google Gemini) ----------
    // The key lives ONLY in this browser's localStorage and is sent directly to
    // Google's Generative Language API from the client. It is never logged, never
    // bundled, and never sent anywhere else. When absent (or the API fails) Samay
    // transparently falls back to the rule-based engine above.
    var GEMINI_KEY_STORE = "moderno_gemini_key";
    var GEMINI_MODEL = "gemini-1.5-flash";
    var GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";

    function samayGetKey() {
        try { return (localStorage.getItem(GEMINI_KEY_STORE) || "").trim(); } catch (e) { return ""; }
    }
    function samaySetKey(k) {
        try { localStorage.setItem(GEMINI_KEY_STORE, k); } catch (e) {}
    }
    function samayClearKey() {
        try { localStorage.removeItem(GEMINI_KEY_STORE); } catch (e) {}
    }
    function samayHasKey() { return !!samayGetKey(); }

    // Reflect connection state in the small header pill.
    function samayUpdateStatus() {
        var el = document.getElementById("samayStatus");
        if (!el) return;
        if (samayHasKey()) {
            el.textContent = "AI: Gemini";
            el.classList.add("on"); el.classList.remove("off");
        } else {
            el.textContent = "AI: Offline rules";
            el.classList.add("off"); el.classList.remove("on");
        }
    }

    // Compact catalogue projection sent to Gemini for grounding (no long copy).
    function samayCatalogue() {
        return PRODUCTS.map(function (p) {
            return {
                id: p.id, name: p.name, price: p.price, gender: p.gender,
                series: p.series, size: p.size, dialShape: p.dialShape,
                strapColor: p.strapColor, movement: p.movement, strap: p.strap,
                style: p.style, tag: p.tag || "", soldOut: !!p.soldOut
            };
        });
    }

    // Call Google Gemini (generateContent) with structured JSON output, grounded
    // in the catalogue. Returns a Promise resolving to { reply, picks:[{p,reason}] }.
    // Rejects on any failure (no key, network, HTTP error, malformed/zero picks).
    function samayAskGemini(userText, history) {
        var key = samayGetKey();
        if (!key) return Promise.reject(new Error("no-key"));
        var url = GEMINI_BASE + GEMINI_MODEL + ":generateContent?key=" + encodeURIComponent(key);

        var sys = "You are Samay, a warm, concise watch concierge for the Moderno store. " +
            "Recommend ONLY watches from the provided catalogue JSON — match shoppers by id. " +
            "Never invent products, ids, prices, specs, or links, and never recommend any watch whose " +
            "soldOut is true. Choose at most 3 picks that best fit the shopper's request, each with a short, " +
            "specific reason grounded in the catalogue fields. Keep your reply friendly and under ~50 words. " +
            "If the request is vague, make sensible suggestions and gently ask one clarifying question in the reply. " +
            "Catalogue (JSON): " + JSON.stringify(samayCatalogue());

        var contents = [];
        (history || []).forEach(function (h) {
            if (!h || !h.text) return;
            contents.push({ role: h.role === "model" ? "model" : "user", parts: [{ text: h.text }] });
        });
        contents.push({ role: "user", parts: [{ text: String(userText || "") }] });

        var payload = {
            systemInstruction: { parts: [{ text: sys }] },
            contents: contents,
            generationConfig: {
                temperature: 0.4,
                responseMimeType: "application/json",
                responseSchema: {
                    type: "OBJECT",
                    properties: {
                        reply: { type: "STRING" },
                        picks: {
                            type: "ARRAY",
                            items: {
                                type: "OBJECT",
                                properties: {
                                    id: { type: "STRING" },
                                    reason: { type: "STRING" }
                                },
                                required: ["id", "reason"]
                            }
                        }
                    },
                    required: ["reply", "picks"]
                }
            }
        };

        return fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        }).then(function (res) {
            if (!res.ok) throw new Error("gemini-http-" + res.status);
            return res.json();
        }).then(function (data) {
            var cand = data && data.candidates && data.candidates[0];
            var parts = cand && cand.content && cand.content.parts;
            var txt = parts && parts[0] && parts[0].text;
            if (!txt) throw new Error("gemini-empty");
            var parsed = JSON.parse(txt); // throws on malformed JSON → caught by caller
            var picks = [];
            (parsed.picks || []).forEach(function (pk) {
                if (picks.length >= 3) return;
                var prod = findProduct(pk && pk.id);
                // Only real, in-stock watches (findProduct also matches straps → exclude those).
                if (prod && !prod.soldOut && PRODUCTS.indexOf(prod) !== -1) {
                    picks.push({ p: prod, reason: String(pk.reason || "") });
                }
            });
            if (!picks.length) throw new Error("gemini-no-valid-picks");
            return { reply: String(parsed.reply || ""), picks: picks };
        });
    }

    function samayInRange(value, range) {
        var parts = range.split("-");
        var lo = parseFloat(parts[0]);
        var hi = parseFloat(parts[1]);
        if (isNaN(value)) return false;
        if (!isNaN(lo) && value < lo) return false;
        if (!isNaN(hi) && value > hi) return false;
        return true;
    }

    // Readable labels for budget/dial ranges (shared by summary + "why" lines).
    function samayBudgetLabel(b) {
        var parts = String(b).split("-");
        if (parts[0] === "0") return "under $" + parts[1];
        if (parts[1] === "99999") return "over $" + parts[0];
        return "$" + parts[0] + "–$" + parts[1];
    }
    function samayDialLabel(d) {
        var map = {
            "0-37.9": "small case", "0-38": "small case", "0-38.9": "small case",
            "38-42": "medium case", "40-99": "larger case", "42.1-99": "large case"
        };
        return map[d] || "that size";
    }

    // Evaluate one product against a criteria object. Returns the soft score plus
    // the facets it matched (reasons → the "why"), the criteria it missed, and any
    // hard exclusions it violates (used for filtering + graceful relaxation).
    function samayEvaluate(p, a) {
        a = a || {};
        var ex = a.exclude || {};
        var score = 0;
        var reasons = [], missed = [], violations = [];
        function hit(label, w) { score += w; reasons.push(label); }

        // Gender (Unisex always counts as a soft match)
        if (a.gender && a.gender !== "any") {
            var gLabel = a.gender === "Women" ? "for her" : (a.gender === "Men" ? "for him" : "unisex");
            if (p.gender === a.gender) hit(gLabel, 3);
            else if (p.gender === "Unisex") { score += 1.5; reasons.push("unisex-friendly"); }
            else missed.push(gLabel);
        }
        // Budget
        if (a.budget) {
            var bLabel = samayBudgetLabel(a.budget);
            if (samayInRange(p.price, a.budget)) hit(bLabel, 3);
            else missed.push(bLabel);
        }
        // Occasion
        if (a.occasion) {
            if ((p.style || []).indexOf(a.occasion) !== -1) hit(a.occasion.toLowerCase(), 3);
            else missed.push(a.occasion.toLowerCase());
        }
        // Series
        if (a.series) {
            if (p.series === a.series) hit(a.series, 2.5);
            else missed.push(a.series);
        }
        // Movement
        if (a.movement) {
            if (p.movement === a.movement) hit(a.movement.toLowerCase(), 2);
            else missed.push(a.movement.toLowerCase());
        }
        // Skeleton dial
        if (a.skeleton) {
            if (/skeleton/i.test(((p.features || []).join(" ")) + " " + p.name)) hit("skeleton dial", 2);
            else missed.push("skeleton dial");
        }
        // Dive-ready
        if (a.diver) {
            var atm = parseFloat(p.water);
            if (!isNaN(atm) && atm >= 10) { hit("dive-ready", 1.5); if ((p.style || []).indexOf("Sport") !== -1) score += 0.5; }
            else missed.push("dive-ready");
        }
        // Dial shape
        if (a.dialShape) {
            if (p.dialShape === a.dialShape) hit(a.dialShape.toLowerCase() + " dial", 1.5);
            else missed.push(a.dialShape.toLowerCase() + " dial");
        }
        // Dial size
        if (a.dial && a.dial !== "any") {
            var mm = parseFloat(p.size);
            var dLabel = samayDialLabel(a.dial);
            if (samayInRange(mm, a.dial)) hit(dLabel, 2);
            else missed.push(dLabel);
        }
        // Strap colour
        if (a.color && a.color !== "any") {
            if (p.strapColor === a.color) hit(a.color.toLowerCase() + " strap", 2);
            else missed.push(a.color.toLowerCase() + " strap");
        }
        // Strap material
        if (a.strap) {
            if (p.strap === a.strap) hit(a.strap.toLowerCase() + " strap", 1.5);
            else missed.push(a.strap.toLowerCase() + " strap");
        }

        // --- Hard exclusions from negations ("no leather", "without gold", "not too big") ---
        if (ex.strap && ex.strap.indexOf(p.strap) !== -1) { violations.push("no " + p.strap.toLowerCase()); score -= 100; }
        if (ex.color && ex.color.indexOf(p.strapColor) !== -1) { violations.push("no " + p.strapColor.toLowerCase()); score -= 100; }
        if (ex.maxSizeExclusive) {
            var msz = parseFloat(p.size);
            if (!isNaN(msz) && msz > ex.maxSizeExclusive) { violations.push("nothing over " + ex.maxSizeExclusive + "mm"); score -= 100; }
        }
        return { score: score, reasons: reasons, missed: missed, violations: violations };
    }

    // Back-compat wrapper + the explicit "why" helper used by the result cards.
    function samayScore(p, a) { return samayEvaluate(p, a).score; }
    function samayMatchReasons(p, a) { return samayEvaluate(p, a).reasons; }

    // Best score a perfect match could earn for these criteria (for relaxation maths).
    function samayMaxPossible(a) {
        a = a || {};
        var w = 0;
        if (a.gender && a.gender !== "any") w += 3;
        if (a.budget) w += 3;
        if (a.occasion) w += 3;
        if (a.series) w += 2.5;
        if (a.movement) w += 2;
        if (a.skeleton) w += 2;
        if (a.diver) w += 1.5;
        if (a.dialShape) w += 1.5;
        if (a.dial && a.dial !== "any") w += 2;
        if (a.color && a.color !== "any") w += 2;
        if (a.strap) w += 1.5;
        return w;
    }

    // How many meaningful signals the user has given (drives follow-up questions).
    function samayCountSignals(a) {
        if (!a) return 0;
        var n = 0;
        ["gender", "budget", "occasion", "series", "movement", "dialShape", "dial", "color", "strap"].forEach(function (k) {
            if (a[k] && a[k] !== "any") n++;
        });
        if (a.skeleton) n++;
        if (a.diver) n++;
        var ex = a.exclude || {};
        if (ex.strap && ex.strap.length) n++;
        if (ex.color && ex.color.length) n++;
        if (ex.maxSizeExclusive) n++;
        return n;
    }

    // Escape user-typed text before putting it in innerHTML
    function samayEscape(s) {
        return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
            .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    // True if a term (regex source) appears NEGATED in the text — i.e. preceded
    // within a short window by a negation cue ("no leather", "without gold",
    // "don't want a square", "not too big", "skip the rubber").
    function samayNegated(t, src) {
        var cue = "(?:\\bno\\b|\\bnot\\b|\\bwithout\\b|\\bavoid\\b|\\bskip\\b|\\bexcept\\b|\\bnothing\\b|\\bnone\\b|\\banything but\\b|\\bdon'?t\\s+(?:want|like)\\b|\\bdoesn'?t\\s+(?:want|like)\\b|\\bhate\\b|\\bno\\s+more\\b)";
        return new RegExp(cue + "[\\w\\s'-]{0,16}?\\b(?:" + src + ")", "i").test(t);
    }

    // Parse a free-text request into a Samay criteria delta (rule-based, no API).
    // Records positive facets, plus negations as exclusions (exclude.strap,
    // exclude.color, exclude.maxSizeExclusive) and relative directions
    // (budgetDir / sizeDir) used when refining across turns.
    function samayParse(text) {
        var t = " " + String(text).toLowerCase() + " ";
        var a = { exclude: { strap: [], color: [], maxSizeExclusive: null } };
        var m;
        // Gender
        if (/\b(women|woman|female|wife|girlfriend|girl|mother|mom|mum|grandmother|grandma|daughter|sister|aunt|ladies|lady|\bher\b)\b/.test(t)) a.gender = "Women";
        else if (/\b(men|man|male|husband|boyfriend|father|dad|grandfather|grandpa|son|brother|uncle|gents|guy|\bhis\b|\bhim\b)\b/.test(t)) a.gender = "Men";
        else if (/\bunisex\b/.test(t)) a.gender = "Unisex";
        // Budget → range string compatible with samayInRange ((?!\s*mm) so "under 42mm" stays a size, not a price)
        if ((m = t.match(/(?:under|below|less than|up\s?to|upto|within|max(?:imum)?|no more than|nothing over|not over|no higher than|cheaper than)\s*\$?\s*(\d{2,4})(?!\s*mm)/))) a.budget = "0-" + m[1];
        else if ((m = t.match(/(?:over|above|more than|at least|min(?:imum)?|starting at|from)\s*\$?\s*(\d{2,4})(?!\s*mm)/))) a.budget = m[1] + "-99999";
        else if ((m = t.match(/between\s*\$?\s*(\d{2,4})\s*(?:and|to|-|–)\s*\$?\s*(\d{2,4})/))) a.budget = m[1] + "-" + m[2];
        else if ((m = t.match(/(?:around|about|approx(?:imately)?|near|~|roughly)\s*\$?\s*(\d{2,4})(?!\s*mm)/))) { var n = parseInt(m[1], 10); a.budget = Math.max(0, n - 100) + "-" + (n + 100); }
        else if ((m = (t.match(/\$\s*(\d{2,4})/) || t.match(/(\d{2,4})\s*(?:dollars|usd|bucks|rs|rupees)/)))) a.budget = "0-" + m[1];
        // Relative budget moves (no number) — refine "make it cheaper" / "splurge a bit more"
        if (!a.budget) {
            if (/\b(cheaper|less expensive|more affordable|lighter on the wallet|lower (?:price|budget)|spend less|tighter budget)\b/.test(t)) a.budgetDir = "down";
            else if (/\b(pricier|more expensive|higher (?:price|budget|end)|spend more|fancier)\b/.test(t)) a.budgetDir = "up";
            // Absolute budget keywords
            else if (/\b(cheap|affordable|budget|inexpensive|economical|low\s?cost)\b/.test(t)) a.budget = "0-300";
            else if (/\b(luxury|luxurious|premium|high[\s-]?end|expensive|top[\s-]?tier|flagship|splurge)\b/.test(t)) a.budget = "600-99999";
        }
        // Occasion
        if (/\b(casual|everyday|daily|day[\s-]?to[\s-]?day|relaxed|weekend|travel|beach|vacation)\b/.test(t)) a.occasion = "Casual";
        else if (/\b(formal|business|office|work|professional|boardroom|meeting|interview)\b/.test(t)) a.occasion = "Formal";
        else if (/\b(sport|sporty|sports|gym|active|running|outdoor|adventure|training|hiking)\b/.test(t)) a.occasion = "Sport";
        else if (/\b(dress|party|evening|elegant|wedding|anniversary|date\s?night|gala|black[\s-]?tie|occasion)\b/.test(t)) a.occasion = "Dress";
        // Gift framing → bias toward a dressy, giftable piece when no occasion stated
        if (!a.occasion && /\b(gift|present|surprise|for my)\b/.test(t)) a.occasion = "Dress";
        // Series
        if (/\bpolycarbon\b/.test(t)) a.series = "Polycarbon";
        else if (/\b(ultra[\s-]?thin|thin|slim|slimline|sleek)\b/.test(t)) a.series = "Ultra Thin";
        else if (/\bautomatico\b/.test(t)) a.series = "Automatico";
        // Movement / type
        if (/\b(automatic|self[\s-]?winding|mechanical)\b/.test(t)) { a.movement = "Automatic"; if (!a.series) a.series = "Automatico"; }
        if (/\b(chronograph|chrono)\b/.test(t)) a.movement = "Quartz Chronograph";
        else if (/\bquartz\b/.test(t)) a.movement = a.movement || "Japanese Quartz";
        if (/\b(skeleton|exposed|see[\s-]?through|open[\s-]?heart)\b/.test(t)) a.skeleton = true;
        if (/\b(diver|dive|diving|scuba|sea|ocean|nautical|water[\s-]?resist)\b/.test(t)) a.diver = true;
        // Dial shape (respect negations → exclude is not modelled for shape; just skip the positive)
        if (/\b(square|rectangular|rectangle|tank)\b/.test(t) && !samayNegated(t, "square|rectangular|rectangle|tank")) a.dialShape = "Square";
        else if (/\b(tonneau|barrel)\b/.test(t) && !samayNegated(t, "tonneau|barrel")) a.dialShape = "Tonneau";
        else if (/\bround\b/.test(t) && !samayNegated(t, "round")) a.dialShape = "Round";
        // Dial size — explicit mm, comparatives, or size words
        if ((m = t.match(/(\d{2})\s*mm/))) { var sz = parseInt(m[1], 10); a.dial = (sz - 1) + "-" + (sz + 1); }
        else if (/\b(smaller|more compact|downsize|less bulky)\b/.test(t)) a.sizeDir = "smaller";
        else if (/\b(bigger|larger|chunkier|more presence)\b/.test(t)) a.sizeDir = "bigger";
        else if (/\b(small|petite|compact|minimal|dainty|tiny|little)\b/.test(t)) a.dial = "0-37.9";
        else if (/\b(medium|mid[\s-]?size|standard)\b/.test(t)) a.dial = "38-42";
        else if (/\b(large|big|oversized|bold|chunky|huge)\b/.test(t) && !samayNegated(t, "large|big|oversized|bold|chunky|huge")) a.dial = "42.1-99";
        // Size negations → a hard upper bound on the case (exclude.maxSizeExclusive)
        if ((m = t.match(/(?:under|below|less than|no(?:thing)?\s+(?:bigger|larger|more)\s+than|smaller\s+than|max(?:imum)?|no\s+more\s+than)\s*(\d{2})\s*mm/))) a.exclude.maxSizeExclusive = parseInt(m[1], 10);
        if (/\bnot\s+too\s+(?:big|large|chunky|bulky)\b|\bnothing\s+too\s+(?:big|large)\b/.test(t)) a.exclude.maxSizeExclusive = Math.min(a.exclude.maxSizeExclusive || 99, 40);

        // Strap colour — positive (rose-gold before gold) unless negated; negated → exclusion.
        var colorDefs = [
            { v: "Rose", re: "rose[\\s-]?gold|\\brose\\b|\\bpink\\b" },
            { v: "Gold", re: "gold(en)?" },
            { v: "Black", re: "black" },
            { v: "Brown", re: "brown|tan|cognac" },
            { v: "Silver", re: "silver|grey|gray" },
            { v: "Blue", re: "blue|navy|azure" },
            { v: "Green", re: "green|olive" },
            { v: "White", re: "white|ivory|cream|pearl" }
        ];
        colorDefs.forEach(function (d) {
            if (!new RegExp("(?:" + d.re + ")", "i").test(t)) return;
            if (samayNegated(t, d.re)) { if (a.exclude.color.indexOf(d.v) === -1) a.exclude.color.push(d.v); }
            else if (!a.color) a.color = d.v;
        });
        // Strap material — same negation-aware handling.
        var strapDefs = [
            { v: "Leather", re: "leather" },
            { v: "Steel mesh", re: "mesh|milanese" },
            { v: "Rubber", re: "rubber" },
            { v: "Silicone", re: "silicone" },
            { v: "Canvas", re: "canvas|nato|nylon|fabric" },
            { v: "Steel", re: "steel|metal|bracelet" }
        ];
        strapDefs.forEach(function (d) {
            if (!new RegExp("\\b(?:" + d.re + ")\\b", "i").test(t)) return;
            if (samayNegated(t, d.re)) { if (a.exclude.strap.indexOf(d.v) === -1) a.exclude.strap.push(d.v); }
            else if (!a.strap) a.strap = d.v;
        });
        return a;
    }

    // Merge a freshly-parsed delta into the running criteria (multi-turn memory):
    // newer positive facets override; exclusions accumulate; relative directions
    // (budget/size) are resolved against the current criteria.
    function samayMergeCriteria(base, delta) {
        base = base || {};
        delta = delta || {};
        var out = {};
        for (var k in base) { if (base.hasOwnProperty(k)) out[k] = base[k]; }
        out.exclude = {
            strap: (base.exclude && base.exclude.strap ? base.exclude.strap.slice() : []),
            color: (base.exclude && base.exclude.color ? base.exclude.color.slice() : []),
            maxSizeExclusive: (base.exclude && base.exclude.maxSizeExclusive) || null
        };
        ["gender", "budget", "occasion", "series", "movement", "dialShape", "dial", "color", "strap"].forEach(function (key) {
            if (delta[key]) out[key] = delta[key];
        });
        if (delta.skeleton) out.skeleton = true;
        if (delta.diver) out.diver = true;
        var dex = delta.exclude || {};
        (dex.strap || []).forEach(function (s) { if (out.exclude.strap.indexOf(s) === -1) out.exclude.strap.push(s); });
        (dex.color || []).forEach(function (c) { if (out.exclude.color.indexOf(c) === -1) out.exclude.color.push(c); });
        if (dex.maxSizeExclusive) out.exclude.maxSizeExclusive = out.exclude.maxSizeExclusive ? Math.min(out.exclude.maxSizeExclusive, dex.maxSizeExclusive) : dex.maxSizeExclusive;
        // A newer positive choice overrides an earlier exclusion of the same value.
        if (delta.color) out.exclude.color = out.exclude.color.filter(function (c) { return c !== delta.color; });
        if (delta.strap) out.exclude.strap = out.exclude.strap.filter(function (s) { return s !== delta.strap; });
        // Relative refinements
        if (delta.budgetDir) samayApplyBudgetDir(out, delta.budgetDir);
        if (delta.sizeDir === "smaller") { out.dial = "0-38.9"; if (out.exclude.maxSizeExclusive) out.exclude.maxSizeExclusive = Math.min(out.exclude.maxSizeExclusive, 39); }
        else if (delta.sizeDir === "bigger") { out.dial = "40-99"; }
        return out;
    }

    function samayApplyBudgetDir(a, dir) {
        var hi = NaN;
        if (a.budget) { hi = parseFloat(a.budget.split("-")[1]); }
        if (dir === "down") {
            var newHi = (!isNaN(hi) && hi < 99999) ? Math.round(hi * 0.7) : 300;
            a.budget = "0-" + newHi;
        } else if (dir === "up") {
            var floor = (!isNaN(hi) && hi < 99999) ? hi : 500;
            a.budget = Math.round(floor) + "-99999";
        }
        return a;
    }

    // Human-readable summary of everything Samay is currently holding in memory.
    function samaySummary(a) {
        a = a || {};
        var bits = [];
        if (a.gender && a.gender !== "any") bits.push(a.gender === "Women" ? "for her" : (a.gender === "Men" ? "for him" : "unisex"));
        if (a.movement) bits.push(a.movement.toLowerCase());
        else if (a.skeleton) bits.push("skeleton");
        if (a.diver) bits.push("dive-ready");
        if (a.series) bits.push(a.series);
        if (a.occasion) bits.push(a.occasion.toLowerCase());
        if (a.dialShape) bits.push(a.dialShape.toLowerCase() + " dial");
        if (a.dial && a.dial !== "any") bits.push(samayDialLabel(a.dial));
        if (a.color && a.color !== "any") bits.push("a " + a.color.toLowerCase() + " strap");
        if (a.strap) bits.push(a.strap.toLowerCase());
        if (a.budget) bits.push(samayBudgetLabel(a.budget));
        var ex = a.exclude || {};
        (ex.strap || []).forEach(function (s) { bits.push("no " + s.toLowerCase()); });
        (ex.color || []).forEach(function (c) { bits.push("no " + c.toLowerCase()); });
        if (ex.maxSizeExclusive) bits.push("nothing over " + ex.maxSizeExclusive + "mm");
        return bits.join(", ");
    }

    // Pick the single most useful missing dimension to ask about next.
    function samayFollowUp(a) {
        a = a || {};
        function has(k) { return a[k] && a[k] !== "any"; }
        if (!has("budget")) return { key: "budget", q: "To point you well — what's your budget?", options: [
            { label: "Under $300", value: "0-299" }, { label: "$300 – $500", value: "300-500" },
            { label: "$500 – $700", value: "500-700" }, { label: "$700+", value: "700-99999" } ] };
        if (!has("gender")) return { key: "gender", q: "Who is it for?", options: [
            { label: "For him", value: "Men" }, { label: "For her", value: "Women" }, { label: "No preference", value: "any" } ] };
        if (!has("occasion")) return { key: "occasion", q: "Where will you wear it most?", options: [
            { label: "Casual", value: "Casual" }, { label: "Formal", value: "Formal" },
            { label: "Sport", value: "Sport" }, { label: "Dress", value: "Dress" } ] };
        return null;
    }

    var samayExamples = ["Gold automatic under $700", "Rose-gold for her", "Sporty diver", "Minimal dress watch"];

    function samayRenderIntro() {
        var body = document.getElementById("samayBody");
        if (!body) return;
        samayState = { step: 0, answers: {}, criteria: {}, thread: [], aiHistory: [] };
        body.innerHTML =
            '<p class="samay-msg">Hello, I\'m <strong>Samay</strong> — your watch concierge. Tell me what you\'re after and I\'ll find your match. You can keep refining as we go.</p>' +
            '<div class="samay-input-row">' +
                '<input type="text" id="samayInput" class="samay-input" placeholder="e.g. a gold automatic for formal wear under $700" autocomplete="off">' +
                '<button class="btn-stark samay-send" id="samaySend">Ask</button>' +
            '</div>' +
            '<div class="samay-examples">' +
                samayExamples.map(function (ex) {
                    return '<button class="chip samay-example" data-ex="' + samayEscape(ex) + '">' + samayEscape(ex) + '</button>';
                }).join("") +
            '</div>' +
            '<button class="samay-quiz-link" id="samayQuizLink">…or answer a few quick questions instead</button>';
        setTimeout(function () { var i = document.getElementById("samayInput"); if (i) i.focus(); }, 60);
    }

    // Apply a free-text utterance: parse → merge into memory → log to the thread → re-rank.
    function samayApplyText(text) {
        var delta = samayParse(text);
        samayState.criteria = samayMergeCriteria(samayState.criteria || {}, delta);
        if (!samayState.thread) samayState.thread = [];
        samayState.thread.push(text);
        samayRenderResultsView();
    }

    // Merge a tapped follow-up answer ({key: value}) into memory and re-rank.
    function samayApplyFollowUp(key, value, label) {
        var delta = {};
        delta[key] = value;
        samayState.criteria = samayMergeCriteria(samayState.criteria || {}, delta);
        if (!samayState.thread) samayState.thread = [];
        samayState.thread.push(label || value);
        samayRenderResultsView();
    }

    // Single entry point for free-text turns. With a key → try Gemini (loading
    // state, then AI reply + picks); on ANY failure fall back to the rule-based
    // engine with a subtle note. Without a key → straight to the rule-based path.
    // Criteria/thread are kept updated on both paths so multi-turn memory survives
    // a fallback, and aiHistory carries the AI conversation across turns.
    function samayRouteText(text) {
        text = (text || "").trim();
        if (!text) return;
        if (!samayHasKey()) { samayApplyText(text); return; }

        if (!samayState.thread) samayState.thread = [];
        if (!samayState.aiHistory) samayState.aiHistory = [];
        samayState.thread.push(text);
        // Keep rule-based memory in sync so a fallback render is coherent.
        samayState.criteria = samayMergeCriteria(samayState.criteria || {}, samayParse(text));
        samayRenderLoading();

        var historyBeforeTurn = samayState.aiHistory.slice();
        samayAskGemini(text, historyBeforeTurn).then(function (res) {
            samayState.aiHistory.push({ role: "user", text: text });
            samayState.aiHistory.push({ role: "model", text: res.reply });
            samayRenderAIResults(res.reply, res.picks);
        }).catch(function () {
            // Thread + criteria already updated above; render rule-based with a note.
            samayRenderResultsView(true);
        });
    }

    // Typing/loading state while we wait on Gemini.
    function samayThreadHtml() {
        if (!samayState.thread || !samayState.thread.length) return "";
        return '<div class="samay-thread">' + samayState.thread.map(function (msg) {
            return '<span class="samay-bubble">' + samayEscape(msg) + '</span>';
        }).join("") + '</div>';
    }
    function samayRenderLoading() {
        var body = document.getElementById("samayBody");
        if (!body) return;
        body.innerHTML =
            samayThreadHtml() +
            '<div class="samay-typing" aria-live="polite" aria-label="Samay is thinking">' +
                '<span></span><span></span><span></span>' +
            '</div>';
    }

    // Render an AI turn: Gemini badge, conversational reply, and grounded picks
    // (each "why" line is the model's reason). Includes the continue/refine input.
    function samayRenderAIResults(reply, picks) {
        var body = document.getElementById("samayBody");
        if (!body) return;
        var recsHtml = picks.map(function (r) { return samayResultCard(r.p, null, r.reason); }).join("");
        body.innerHTML =
            samayThreadHtml() +
            '<p class="samay-ai-badge">' + sparkleSvg + '<span>Gemini</span></p>' +
            '<p class="samay-msg samay-ai-reply">' + samayEscape(reply || "Here are my picks:") + '</p>' +
            '<div class="samay-recs">' + recsHtml + '</div>' +
            '<div class="samay-continue">' +
                '<div class="samay-input-row">' +
                    '<input type="text" id="samayInput" class="samay-input" placeholder="Refine — e.g. “more gold” or “a bit cheaper”" autocomplete="off">' +
                    '<button class="btn-stark samay-send" id="samaySend">Send</button>' +
                '</div>' +
                '<div class="samay-actions">' +
                    '<button class="btn-outline samay-restart" id="samayRestart">Start over</button>' +
                    '<button class="btn-outline samay-quiz-link" id="samayQuizLink">Guided questions</button>' +
                '</div>' +
            '</div>';
        setTimeout(function () { var i = document.getElementById("samayInput"); if (i) i.focus(); }, 60);
    }

    // Tiny BYOK settings view rendered inside the Samay panel.
    function samayRenderSettings() {
        var body = document.getElementById("samayBody");
        if (!body) return;
        var hasKey = samayHasKey();
        body.innerHTML =
            '<p class="samay-msg">Connect your own <strong>Google Gemini</strong> key to let Samay answer with live AI. ' +
                'Without a key, Samay uses the built-in offline recommendation engine.</p>' +
            '<div class="samay-settings">' +
                '<label class="samay-set-label" for="samayKeyInput">Gemini API key</label>' +
                '<input type="password" id="samayKeyInput" class="samay-input" autocomplete="off" spellcheck="false" ' +
                    'placeholder="' + (hasKey ? "•••••••••• (saved — paste to replace)" : "Paste your key (AIza…)") + '">' +
                '<div class="samay-set-actions">' +
                    '<button class="btn-stark" id="samayKeySave">Save</button>' +
                    '<button class="btn-outline" id="samayKeyClear">Clear</button>' +
                '</div>' +
                '<p class="samay-set-note" id="samaySetNote" hidden></p>' +
                '<p class="samay-privacy">Stored only in this browser; used to call Google Gemini directly. ' +
                    'It is never sent to Moderno or anyone else.</p>' +
                '<a class="samay-get-key" href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Get a free key from Google AI Studio &rarr;</a>' +
            '</div>' +
            '<button class="btn-outline samay-restart" id="samayBackFromSettings">Back to chat</button>';
    }

    function samaySetNote(msg) {
        var el = document.getElementById("samaySetNote");
        if (!el) return;
        el.textContent = msg;
        el.hidden = false;
    }

    // The conversational results view: running thread, what Samay understood, the
    // picks (each with a "why"), an optional single follow-up, and a live input
    // so the conversation can continue. Powered entirely by samayState.criteria.
    function samayRenderResultsView(aiFailed) {
        var body = document.getElementById("samayBody");
        if (!body) return;
        var a = samayState.criteria || {};
        var signals = samayCountSignals(a);
        var result = samayRecommend(a);
        var recs = result.recs;
        var understood;

        if (signals === 0) {
            // Nothing concrete yet — lead with favourites but still nudge with a question.
            var favs = PRODUCTS.filter(function (p) { return !p.soldOut && (p.tag === "Bestseller" || p.tag === "New"); });
            if (favs.length < 3) favs = PRODUCTS.filter(function (p) { return !p.soldOut; });
            recs = favs.slice(0, 3).map(function (p) { return { p: p, reasons: [] }; });
            understood = "I couldn't pin down specifics there — here are a few favourites our customers love:";
        } else {
            understood = "Got it — " + samaySummary(a) + ". Here " + (recs.length === 1 ? "is my pick" : "are my picks") + ":";
        }

        var relaxHtml = "";
        if (result.relaxed) {
            relaxHtml = '<p class="samay-relax">I couldn\'t find an exact match for everything'
                + (result.relaxNote ? ", so I eased <strong>" + samayEscape(result.relaxNote) + "</strong>" : "")
                + " — here are the closest:</p>";
        }

        var threadHtml = "";
        if (samayState.thread && samayState.thread.length) {
            threadHtml = '<div class="samay-thread">' + samayState.thread.map(function (msg) {
                return '<span class="samay-bubble">' + samayEscape(msg) + '</span>';
            }).join("") + '</div>';
        }

        var recsHtml = recs.map(function (r) { return samayResultCard(r.p, r.reasons); }).join("");

        // Ask ONE follow-up when the request is vague (<2 signals) or the best
        // match is weak — but never when we've already had to relax (over-constrained).
        var vague = signals < 2;
        var weak = !result.relaxed && result.maxPossible > 0 && result.maxScore < 0.6 * result.maxPossible;
        var fu = (!result.relaxed && (vague || weak)) ? samayFollowUp(a) : null;
        var fuHtml = "";
        if (fu) {
            fuHtml = '<div class="samay-followup">' +
                '<p class="samay-fu-q">' + fu.q + '</p>' +
                '<div class="samay-fu-chips">' + fu.options.map(function (o) {
                    return '<button class="chip samay-fu-chip" data-fu-key="' + fu.key + '" data-fu-value="' + samayEscape(o.value) + '" data-fu-label="' + samayEscape(o.label) + '">' + o.label + '</button>';
                }).join("") + '</div></div>';
        }

        var aiNoteHtml = aiFailed
            ? '<p class="samay-ai-note">AI unavailable — using offline recommendations.</p>'
            : "";

        body.innerHTML =
            threadHtml +
            aiNoteHtml +
            relaxHtml +
            '<p class="samay-msg">' + understood + '</p>' +
            '<div class="samay-recs">' + recsHtml + '</div>' +
            fuHtml +
            '<div class="samay-continue">' +
                '<div class="samay-input-row">' +
                    '<input type="text" id="samayInput" class="samay-input" placeholder="Refine — e.g. “actually under $500” or “more gold”" autocomplete="off">' +
                    '<button class="btn-stark samay-send" id="samaySend">Send</button>' +
                '</div>' +
                '<div class="samay-actions">' +
                    '<button class="btn-outline samay-restart" id="samayRestart">Start over</button>' +
                    '<button class="btn-outline samay-quiz-link" id="samayQuizLink">Guided questions</button>' +
                '</div>' +
            '</div>';
    }

    function samaySubmitInput() {
        var input = document.getElementById("samayInput");
        if (!input) return;
        var v = (input.value || "").trim();
        if (v) samayRouteText(v);
    }

    // Rank the catalogue against the criteria. Returns the top picks (with their
    // matched reasons), plus relaxation metadata when nothing matches cleanly.
    function samayRecommend(a) {
        var scored = PRODUCTS.filter(function (p) { return !p.soldOut; }).map(function (p) {
            var ev = samayEvaluate(p, a);
            return { p: p, s: ev.score, reasons: ev.reasons, missed: ev.missed, violations: ev.violations };
        });
        function sorter(x, y) {
            if (y.s !== x.s) return y.s - x.s;
            return x.p.price - y.p.price; // tie-break: gentler on the wallet first
        }
        // Prefer picks that violate no hard exclusion; fall back to everything if none qualify.
        var clean = scored.filter(function (d) { return d.violations.length === 0; });
        var pool = clean.length ? clean : scored;
        pool.sort(sorter);
        var top = pool.slice(0, 3);
        var maxScore = pool.length ? pool[0].s : 0;
        var maxPossible = samayMaxPossible(a);
        var signals = samayCountSignals(a);
        var relaxed = false, relaxNote = "";
        if (signals > 0 && (!clean.length || (maxPossible > 0 && maxScore < 0.75 * maxPossible))) {
            relaxed = true;
            if (top.length) {
                // Name what we eased: the binding violations + missed facets of the best pick.
                var eased = (top[0].violations || []).concat(top[0].missed || []);
                var seen = {}, uniq = [];
                eased.forEach(function (e) { if (e && !seen[e]) { seen[e] = 1; uniq.push(e); } });
                relaxNote = uniq.slice(0, 2).join(" and ");
            }
        }
        return { recs: top, relaxed: relaxed, relaxNote: relaxNote, maxScore: maxScore, maxPossible: maxPossible, signals: signals };
    }

    function samayResultCard(p, reasons, aiReason) {
        var why = "";
        if (aiReason) {
            why = '<span class="samay-rec-why">' + samayEscape(aiReason) + '</span>';
        } else if (reasons && reasons.length) {
            why = '<span class="samay-rec-why">Matches: ' + reasons.map(samayEscape).join(" · ") + '</span>';
        }
        return '<div class="samay-rec">' +
            '<a class="samay-rec-media" href="watch-' + p.id + '.html">' +
                '<img src="' + p.img + '" alt="' + p.name + ' watch" loading="lazy"></a>' +
            '<div class="samay-rec-info">' +
                '<a class="samay-rec-name" href="watch-' + p.id + '.html">' + p.name + '</a>' +
                '<span class="samay-rec-meta">' + p.series + " · " + p.size + '</span>' +
                why +
                '<div class="samay-rec-row">' +
                    '<span class="samay-rec-price">$' + p.price + '</span>' +
                    '<button class="add-btn" data-add="' + p.id + '"' + (p.soldOut ? " disabled" : "") + '>' +
                        (p.soldOut ? "Sold Out" : "Add") + '</button>' +
                '</div>' +
            '</div>' +
        '</div>';
    }

    function samayRenderStep() {
        var body = document.getElementById("samayBody");
        if (!body) return;
        var total = samayQuestions.length;
        if (samayState.step >= total) { samayRenderResults(); return; }
        var q = samayQuestions[samayState.step];
        var intro = samayState.step === 0
            ? '<p class="samay-msg">Hello, I\'m Samay — your watch concierge. Answer a few quick questions and I\'ll find your match.</p>'
            : "";
        body.innerHTML =
            intro +
            '<div class="samay-progress">Question ' + (samayState.step + 1) + ' of ' + total + '</div>' +
            '<p class="samay-q">' + q.q + '</p>' +
            '<div class="samay-options">' +
                q.options.map(function (o) {
                    return '<button class="chip samay-opt" data-value="' + o.value + '">' + o.label + '</button>';
                }).join("") +
            '</div>';
    }

    function samayRenderResults() {
        var body = document.getElementById("samayBody");
        if (!body) return;
        var a = samayState.answers;
        var result = samayRecommend(a);
        var recs = result.recs;
        var bits = [];
        if (a.occasion) bits.push(a.occasion.toLowerCase() + " wear");
        if (a.budget) {
            var labelMap = { "0-299": "under $300", "300-500": "$300–$500", "500-700": "$500–$700", "700-99999": "the $700+ tier" };
            if (labelMap[a.budget]) bits.push(labelMap[a.budget]);
        }
        if (a.color && a.color !== "any") bits.push("a " + a.color.toLowerCase() + " strap");
        var line = bits.length
            ? "Based on your taste for " + bits.join(", ") + ", here are my top picks:"
            : "Here are three timepieces I think you'll love:";
        body.innerHTML =
            '<p class="samay-msg">' + line + '</p>' +
            '<div class="samay-recs">' + recs.map(function (r) { return samayResultCard(r.p, r.reasons); }).join("") + '</div>' +
            '<button class="btn-outline samay-restart" id="samayRestart">Start over</button>';
    }

    function openSamay() {
        samayState = { step: 0, answers: {}, criteria: {}, thread: [], aiHistory: [] };
        samayRenderIntro();
        samayUpdateStatus();
        document.getElementById("samayModal").classList.add("show");
        document.getElementById("overlay").classList.add("show");
        document.getElementById("samayModal").setAttribute("aria-hidden", "false");
    }
    function closeSamay() {
        var m = document.getElementById("samayModal");
        if (!m) return;
        m.classList.remove("show");
        m.setAttribute("aria-hidden", "true");
        if (!document.getElementById("modal").classList.contains("show") &&
            !document.getElementById("cartDrawer").classList.contains("show") &&
            !document.getElementById("authModal").classList.contains("show")) {
            document.getElementById("overlay").classList.remove("show");
        }
    }

    function wireSamay() {
        var launcher = document.getElementById("samayLauncher");
        if (launcher) launcher.addEventListener("click", openSamay);
        var closeBtn = document.getElementById("samayClose");
        if (closeBtn) closeBtn.addEventListener("click", closeSamay);
        var gear = document.getElementById("samayGear");
        if (gear) gear.addEventListener("click", samayRenderSettings);
        samayUpdateStatus();
        var body = document.getElementById("samayBody");
        if (body) {
            body.addEventListener("click", function (e) {
                // Free-text: send button
                if (e.target.closest("#samaySend")) { samaySubmitInput(); return; }
                // Free-text: example prompt chip
                var ex = e.target.closest(".samay-example");
                if (ex) { samayRouteText(ex.dataset.ex); return; }
                // Settings: save the pasted key
                if (e.target.closest("#samayKeySave")) {
                    var keyInput = document.getElementById("samayKeyInput");
                    var keyVal = keyInput ? (keyInput.value || "").trim() : "";
                    if (!keyVal) { samaySetNote("Please paste a key first."); return; }
                    samaySetKey(keyVal);
                    if (keyInput) keyInput.value = "";
                    samayUpdateStatus();
                    samaySetNote("Saved. Samay will now answer with Gemini.");
                    return;
                }
                // Settings: clear the stored key
                if (e.target.closest("#samayKeyClear")) {
                    samayClearKey();
                    var ki = document.getElementById("samayKeyInput");
                    if (ki) ki.value = "";
                    samayUpdateStatus();
                    samaySetNote("Key cleared. Using offline recommendations.");
                    return;
                }
                // Settings: return to the conversation
                if (e.target.closest("#samayBackFromSettings")) { samayRenderIntro(); return; }
                // Tapped follow-up chip → merge that answer into memory and re-rank
                var fuChip = e.target.closest(".samay-fu-chip");
                if (fuChip) {
                    samayApplyFollowUp(fuChip.dataset.fuKey, fuChip.dataset.fuValue, fuChip.dataset.fuLabel);
                    return;
                }
                // Switch to the guided quiz (keeps current criteria intact for free-text)
                if (e.target.closest("#samayQuizLink")) {
                    samayState.step = 0;
                    samayState.answers = {};
                    samayRenderStep();
                    return;
                }
                // Start over → wipe accumulated criteria + thread + AI history, back to the intro
                if (e.target.closest("#samayRestart")) {
                    samayState.criteria = {};
                    samayState.thread = [];
                    samayState.aiHistory = [];
                    samayRenderIntro();
                    return;
                }
                // Guided quiz option tap
                var opt = e.target.closest(".samay-opt");
                if (opt) {
                    var q = samayQuestions[samayState.step];
                    samayState.answers[q.key] = opt.dataset.value;
                    samayState.step++;
                    samayRenderStep();
                    return;
                }
                // Add-to-cart inside Samay is handled by the global delegated [data-add] listener.
            });
            // Enter key in the free-text input submits
            body.addEventListener("keydown", function (e) {
                if (e.key === "Enter" && e.target && e.target.id === "samayInput") {
                    e.preventDefault();
                    samaySubmitInput();
                }
            });
        }
    }

    // ---------- Home search (live filter by name + series/occasion/colour/gender) ----------
    function wireSearch() {
        var input = document.getElementById("watchSearch");
        var results = document.getElementById("searchResults");
        if (!input || !results) return;

        function render(q) {
            var query = (q || "").trim().toLowerCase();
            if (!query) {
                results.innerHTML = '<li class="search-hint">Start typing — try “diver”, “gold”, or “dress”.</li>';
                return;
            }
            var matches = PRODUCTS.filter(function (p) {
                var hay = [
                    p.name, p.series, (p.style || []).join(" "),
                    p.strapColor || "", p.gender || "", p.size || ""
                ].join(" ").toLowerCase();
                return hay.indexOf(query) !== -1;
            }).slice(0, 6);

            if (matches.length === 0) {
                results.innerHTML = '<li class="search-empty">No watches match “' + query + '”. Try another term.</li>';
                return;
            }
            results.innerHTML = matches.map(function (p) {
                return '<li class="search-item">' +
                    '<a class="search-link" href="watch-' + p.id + '.html">' +
                        '<img src="' + p.img + '" alt="' + p.name + '" loading="lazy">' +
                        '<span class="search-meta">' +
                            '<span class="search-name">' + p.name + '</span>' +
                            '<span class="search-sub">' + p.series + " · " + p.size + " · $" + p.price + '</span>' +
                        '</span>' +
                    '</a>' +
                    '<button class="add-btn" data-add="' + p.id + '"' + (p.soldOut ? " disabled" : "") + '>' +
                        (p.soldOut ? "Sold Out" : "Add") + '</button>' +
                '</li>';
            }).join("");
        }

        input.addEventListener("input", function () { render(input.value); });
        render("");
    }

    // ---------- Store locator (Leaflet + OpenStreetMap, no API key) ----------
    // Placeholder flagship locations — the owner can replace these with real stores.
    var storeLocations = [
        { name: "Moderno Mumbai (Flagship)", address: "Placeholder: Linking Road, Bandra West, Mumbai 400050", lat: 19.0596, lng: 72.8295 },
        { name: "Moderno New Delhi", address: "Placeholder: Connaught Place, New Delhi 110001", lat: 28.6315, lng: 77.2167 },
        { name: "Moderno Bengaluru", address: "Placeholder: 100 Feet Road, Indiranagar, Bengaluru 560038", lat: 12.9719, lng: 77.6412 }
    ];

    function initStoreMap() {
        var el = document.getElementById("storeMap");
        if (!el || typeof L === "undefined") return;
        var map = L.map(el, { scrollWheelZoom: false }).setView([20.5, 78.0], 4);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
        var storeIcon = L.icon({
            iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
            iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
            shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
            iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
        });
        var bounds = [];
        storeLocations.forEach(function (s) {
            L.marker([s.lat, s.lng], { icon: storeIcon }).addTo(map)
                .bindPopup("<strong>" + s.name + "</strong><br>" + s.address);
            bounds.push([s.lat, s.lng]);
        });
        if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40] });
        // Re-measure after layout settles (map lives inside a flex column).
        setTimeout(function () { map.invalidateSize(); }, 200);
    }

    // ---------- Global event wiring ----------
    function wireEvents() {
        document.getElementById("cartBtn").addEventListener("click", openCart);
        document.getElementById("closeCart").addEventListener("click", closeCart);

        // Header search: jump to the on-page search on the home page, otherwise link to it.
        var navSearchBtn = document.getElementById("navSearchBtn");
        if (navSearchBtn) {
            navSearchBtn.addEventListener("click", function () {
                closeMenu();
                var input = document.getElementById("watchSearch");
                if (input) {
                    var section = document.getElementById("findStore");
                    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
                    setTimeout(function () { input.focus(); }, 320);
                } else {
                    location.href = "index.html#findStore";
                }
            });
        }
        document.getElementById("overlay").addEventListener("click", function () { closeCart(); closeModal(); closeAuth(); closeSamay(); });
        document.getElementById("modalClose").addEventListener("click", closeModal);
        document.getElementById("modalAdd").addEventListener("click", function () { if (modalProductId) addToCart(modalProductId); });

        // Account + auth
        var accountBtn = document.getElementById("accountBtn");
        var accountMenu = document.getElementById("accountMenu");
        accountBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            if (currentUser()) { accountMenu.hidden = !accountMenu.hidden; }
            else { openAuth("login"); }
        });
        document.getElementById("logoutBtn").addEventListener("click", logout);
        document.getElementById("authClose").addEventListener("click", closeAuth);
        document.getElementById("authSwitch").addEventListener("click", function () {
            setAuthMode(authMode === "login" ? "signup" : "login");
        });
        document.getElementById("authForm").addEventListener("submit", function (e) {
            e.preventDefault();
            handleAuthSubmit();
        });
        // Close the account dropdown when clicking elsewhere
        document.addEventListener("click", function (e) {
            if (!accountMenu.hidden && !e.target.closest(".account-wrap")) { accountMenu.hidden = true; }
        });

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
            if (e.key === "Escape") { closeCart(); closeModal(); closeMenu(); closeAuth(); closeSamay(); }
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

    // ---------- Cinematic in-browser ad reel (shared player) ----------
    // Drives any .ad-reel element: cycles its .ad-scene frames with Ken Burns
    // motion + crossfades, a persistent headline/CTA, a per-scene progress bar
    // and play/pause/replay/mute controls. Autoplays muted/looping; pauses when
    // the tab is hidden or the user hits pause. Falls back to a single static
    // frame when prefers-reduced-motion is set. No-ops if the element/scenes are
    // missing, so each caller can safely run on pages that lack its reel.
    // Used by both the Shop launch ad (#launchAd) and the Home teaser (#homeAd).
    function initAdReel(reel, captions) {
        if (!reel) return;

        var scenes = Array.prototype.slice.call(reel.querySelectorAll(".ad-scene"));
        var bars = Array.prototype.slice.call(reel.querySelectorAll(".ad-bar"));
        var captionEl = reel.querySelector(".ad-caption");
        var playBtn = reel.querySelector(".ad-play");
        var replayBtn = reel.querySelector(".ad-replay");
        var muteBtn = reel.querySelector(".ad-mute");
        if (scenes.length === 0) return;

        captions = captions || [];
        var SCENE_MS = 3500;
        var total = scenes.length;
        var idx = 0;
        var timer = null;
        var playing = false;

        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        function showScene(i) {
            for (var n = 0; n < total; n++) {
                scenes[n].classList.toggle("active", n === i);
                if (bars[n]) {
                    bars[n].classList.toggle("filled", n < i);
                    bars[n].classList.toggle("active", n === i);
                }
            }
            if (captionEl && captions[i]) {
                captionEl.textContent = captions[i];
                // Re-trigger the caption fade by restarting its animation.
                captionEl.style.animation = "none";
                void captionEl.offsetWidth;
                captionEl.style.animation = "";
            }
            // Restart the active progress bar fill (element is reused on loop).
            var fill = bars[i] && bars[i].querySelector("i");
            if (fill) { fill.style.animation = "none"; void fill.offsetWidth; fill.style.animation = ""; }
        }

        function advance() {
            idx = (idx + 1) % total;
            showScene(idx);
        }

        function startTimer() {
            clearInterval(timer);
            timer = setInterval(advance, SCENE_MS);
        }

        function play() {
            if (reduce) return;
            playing = true;
            reel.classList.add("playing");
            if (playBtn) { playBtn.setAttribute("aria-pressed", "true"); playBtn.setAttribute("aria-label", "Pause ad"); }
            startTimer();
        }
        function pause() {
            playing = false;
            reel.classList.remove("playing");
            if (playBtn) { playBtn.setAttribute("aria-pressed", "false"); playBtn.setAttribute("aria-label", "Play ad"); }
            clearInterval(timer);
        }
        function restart() {
            idx = 0;
            showScene(0);
            if (!reduce) play();
        }

        if (playBtn) playBtn.addEventListener("click", function () { playing ? pause() : play(); });
        if (replayBtn) replayBtn.addEventListener("click", restart);
        if (muteBtn) muteBtn.addEventListener("click", function () {
            var nowMuted = muteBtn.getAttribute("aria-pressed") !== "true";
            muteBtn.setAttribute("aria-pressed", nowMuted ? "true" : "false");
            muteBtn.classList.toggle("muted", nowMuted);
            muteBtn.setAttribute("aria-label", (nowMuted ? "Unmute" : "Mute") + " ad (decorative — this ad has no audio)");
        });

        // Pause while the tab is hidden; resume if it was playing.
        document.addEventListener("visibilitychange", function () {
            if (document.hidden) { clearInterval(timer); }
            else if (playing && !reduce) { startTimer(); }
        });

        if (reduce) {
            reel.classList.add("reduced");
            showScene(0);
        } else {
            showScene(0);
            play();
        }
    }

    // Shop page launch ad: cycles 4 gold/black frames + a closing reveal scene.
    function initLaunchAd() {
        initAdReel(document.getElementById("launchAd"), [
            "Where precision meets pure gold.",
            "Every detail, obsessively finished.",
            "Light that traces your every move.",
            "Crafted for those who arrive in time.",
            "The Halo Shine — now launching."
        ]);
    }

    // Home page teaser: same player mechanics, but framed as a coming-soon
    // sneak peek for the unreleased Eclipse Collection (no purchase actions).
    function initHomeAd() {
        initAdReel(document.getElementById("homeAd"), [
            "Something is about to surface.",
            "Shaped in shadow, finished in gold.",
            "A silhouette you'll know in the dark.",
            "The wait is almost over.",
            "The Eclipse Collection — arriving soon."
        ]);
    }

    // ---------- Init ----------
    document.addEventListener("DOMContentLoaded", function () {
        injectChrome();
        loadCart();
        wireEvents();
        updateAccountUI();
        renderCart();

        renderFeatured();
        renderNewCollection();
        renderShop();
        renderStraps();
        renderCompare();
        wireFilters();
        renderProductDetail();

        wireSamay();
        wireSearch();
        initStoreMap();
        wireFilterToggle();
        initLaunchAd();
        initHomeAd();

        // Arriving via the header search link from another page: focus the search field.
        if (location.hash === "#findStore") {
            var hashInput = document.getElementById("watchSearch");
            if (hashInput) setTimeout(function () { hashInput.focus(); }, 400);
        }
    });
})();
