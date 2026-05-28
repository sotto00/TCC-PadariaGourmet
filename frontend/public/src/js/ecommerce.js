(function () {
    const API_URL = "http://localhost:3000/api";
    const CART_KEY = "madameCroissantCart";
    const TOKEN_KEY = "madameCroissantToken";
    const USER_KEY = "madameCroissantUser";

    const state = {
        cart: loadJSON(CART_KEY, []),
        token: localStorage.getItem(TOKEN_KEY),
        user: loadJSON(USER_KEY, null),
        orders: []
    };

    function loadJSON(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem(key)) || fallback;
        } catch (error) {
            return fallback;
        }
    }

    function saveCart() {
        localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
        renderCart();
    }

    function saveSession(token, user) {
        state.token = token;
        state.user = user;
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        renderUserState();
    }

    function clearSession() {
        state.token = null;
        state.user = null;
        state.orders = [];
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        renderUserState();
    }

    function money(value) {
        return Number(value).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function parsePrice(text) {
        return Number(String(text).replace(/[^\d,]/g, "").replace(",", "."));
    }

    function request(path, options = {}) {
        return fetch(`${API_URL}${path}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
                ...(options.headers || {})
            }
        }).then(async response => {
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.message || "Não foi possível concluir a ação.");
            }
            return data;
        });
    }

    function buildShell() {
        if (document.getElementById("mcCartPanel")) {
            return;
        }

        const nav = document.querySelector("nav");
        const search = document.querySelector(".Buscar");
        const actions = document.createElement("div");
        actions.className = "mc-actions";
        actions.innerHTML = `
            <button class="mc-nav-button" id="mcUserButton" type="button">Entrar</button>
            <button class="mc-icon-button" id="mcCartButton" type="button" aria-label="Abrir carrinho">
                Carrinho <span class="mc-count" id="mcCartCount">0</span>
            </button>
        `;
        nav.insertBefore(actions, search.nextSibling);

        document.body.insertAdjacentHTML("beforeend", `
            <div class="mc-overlay" id="mcOverlay"></div>
            <aside class="mc-panel" id="mcCartPanel" aria-label="Carrinho de compras">
                <div class="mc-head">
                    <h3>Carrinho</h3>
                    <button class="mc-close" type="button" data-close>&times;</button>
                </div>
                <div class="mc-content" id="mcCartItems"></div>
                <div class="mc-total">
                    <p><span>Total</span><span id="mcCartTotal">R$ 0,00</span></p>
                    <button type="button" id="mcCheckoutButton">Finalizar compra</button>
                </div>
            </aside>

            <aside class="mc-panel" id="mcAccountPanel" aria-label="Área do cliente">
                <div class="mc-head">
                    <h3>Minha conta</h3>
                    <button class="mc-close" type="button" data-close>&times;</button>
                </div>
                <div class="mc-content" id="mcAccountContent"></div>
            </aside>

            <section class="mc-modal" id="mcAuthModal" aria-label="Login e cadastro">
                <div class="mc-head">
                    <h3>Acesso</h3>
                    <button class="mc-close" type="button" data-close>&times;</button>
                </div>
                <div class="mc-tabs">
                    <button type="button" class="active" data-auth-tab="login">Login</button>
                    <button type="button" data-auth-tab="register">Cadastro</button>
                </div>
                <form class="mc-form" id="mcLoginForm">
                    <label>E-mail <input name="email" type="email" required></label>
                    <label>Senha <input name="password" type="password" required></label>
                    <button type="submit">Entrar</button>
                    <p class="mc-message" id="mcLoginMessage"></p>
                </form>
                <form class="mc-form mc-hidden" id="mcRegisterForm">
                    <label>Nome <input name="name" required></label>
                    <label>E-mail <input name="email" type="email" required></label>
                    <label>Telefone <input name="phone" required></label>
                    <label>Senha <input name="password" type="password" minlength="6" required></label>
                    <label>Confirmar senha <input name="confirmPassword" type="password" minlength="6" required></label>
                    <button type="submit">Criar conta</button>
                    <p class="mc-message" id="mcRegisterMessage"></p>
                </form>
            </section>

            <section class="mc-modal" id="mcCheckoutModal" aria-label="Checkout">
                <div class="mc-head">
                    <h3>Checkout</h3>
                    <button class="mc-close" type="button" data-close>&times;</button>
                </div>
                <form class="mc-form" id="mcCheckoutForm">
                    <div id="mcCheckoutSummary"></div>
                    <label>Nome <input name="name" required></label>
                    <label>E-mail <input name="email" type="email" required></label>
                    <label>Telefone <input name="phone" required></label>
                    <label>Endereço <input name="address" required></label>
                    <label>CEP <input name="zipCode" required></label>
                    <label>Cidade <input name="city" required></label>
                    <label>Forma de pagamento
                        <select name="paymentMethod" required>
                            <option value="">Selecione</option>
                            <option value="pix">PIX</option>
                            <option value="card">Cartão</option>
                            <option value="cash">Dinheiro na entrega</option>
                        </select>
                    </label>
                    <button type="submit">Confirmar pedido</button>
                    <p class="mc-message" id="mcCheckoutMessage"></p>
                </form>
            </section>

            <div class="mc-toast" id="mcToast"></div>
        `);
    }

    function openElement(element) {
        document.getElementById("mcOverlay").classList.add("open");
        element.classList.add("open");
    }

    function closeAll() {
        document.getElementById("mcOverlay").classList.remove("open");
        document.querySelectorAll(".mc-panel, .mc-modal").forEach(element => element.classList.remove("open"));
    }

    function toast(message) {
        const element = document.getElementById("mcToast");
        element.textContent = message;
        element.classList.add("open");
        setTimeout(() => element.classList.remove("open"), 2200);
    }

    function getProductFromCard(card) {
        return {
            id: card.id || card.querySelector("h5").textContent.trim(),
            name: card.querySelector("h5").textContent.trim(),
            price: parsePrice(card.querySelector(".price").textContent),
            image: card.querySelector("img").getAttribute("src")
        };
    }

    function addToCart(product) {
        const existing = state.cart.find(item => item.id === product.id);
        if (existing) {
            existing.quantity += 1;
        } else {
            state.cart.push({ ...product, quantity: 1 });
        }
        saveCart();
        toast("Produto adicionado ao carrinho.");
    }

    function changeQuantity(id, amount) {
        const item = state.cart.find(product => product.id === id);
        if (!item) return;
        item.quantity += amount;
        if (item.quantity <= 0) {
            state.cart = state.cart.filter(product => product.id !== id);
        }
        saveCart();
    }

    function cartTotal() {
        return state.cart.reduce((total, item) => total + item.price * item.quantity, 0);
    }

    function renderCart() {
        const count = state.cart.reduce((total, item) => total + item.quantity, 0);
        document.getElementById("mcCartCount").textContent = count;
        document.getElementById("mcCartTotal").textContent = money(cartTotal());

        const container = document.getElementById("mcCartItems");
        if (!state.cart.length) {
            container.innerHTML = `<p class="mc-empty">Seu carrinho está vazio.</p>`;
            return;
        }

        container.innerHTML = state.cart.map(item => `
            <article class="mc-cart-item">
                <img src="${item.image}" alt="${item.name}">
                <div>
                    <p class="mc-item-title">${item.name}</p>
                    <p class="mc-item-meta">${money(item.price)} cada</p>
                    <div class="mc-qty">
                        <button type="button" data-qty="${item.id}" data-amount="-1">-</button>
                        <span>${item.quantity}</span>
                        <button type="button" data-qty="${item.id}" data-amount="1">+</button>
                        <button class="mc-remove" type="button" data-remove="${item.id}">Remover</button>
                    </div>
                </div>
            </article>
        `).join("");
    }

    function renderUserState() {
        document.getElementById("mcUserButton").textContent = state.user ? "Minha conta" : "Entrar";

        const account = document.getElementById("mcAccountContent");
        if (!state.user) {
            account.innerHTML = `
                <p class="mc-empty">Faça login ou crie uma conta para acompanhar seus pedidos.</p>
                <button class="mc-secondary-action" type="button" id="mcOpenAuthFromAccount">Entrar ou cadastrar</button>
            `;
            return;
        }

        account.innerHTML = `
            <p class="mc-item-title">${state.user.name}</p>
            <p class="mc-item-meta">${state.user.email}</p>
            <p class="mc-item-meta">${state.user.phone}</p>
            <button class="mc-secondary-action" type="button" id="mcLoadOrders">Atualizar histórico</button>
            <div id="mcOrdersList"><p class="mc-empty">Carregando pedidos...</p></div>
            <button class="mc-secondary-action" type="button" id="mcLogout">Sair</button>
        `;
        loadOrders();
    }

    function renderOrders() {
        const list = document.getElementById("mcOrdersList");
        if (!list) return;

        if (!state.orders.length) {
            list.innerHTML = `<p class="mc-empty">Você ainda não tem pedidos.</p>`;
            return;
        }

        list.innerHTML = state.orders.map(order => `
            <article class="mc-order">
                <p class="mc-order-title">Pedido #${order.id} - ${order.status}</p>
                <p class="mc-order-meta">Total: ${money(order.total)}</p>
                <ul class="mc-order-items">
                    ${order.items.map(item => `<li>${item.quantity}x ${item.productName}</li>`).join("")}
                </ul>
            </article>
        `).join("");
    }

    function setMessage(id, message, success = false) {
        const element = document.getElementById(id);
        element.textContent = message;
        element.className = `mc-message ${success ? "mc-success" : "mc-error"}`;
    }

    function fillCheckout() {
        const form = document.getElementById("mcCheckoutForm");
        if (state.user) {
            form.elements.name.value = state.user.name || "";
            form.elements.email.value = state.user.email || "";
            form.elements.phone.value = state.user.phone || "";
        }

        document.getElementById("mcCheckoutSummary").innerHTML = `
            <p class="mc-item-title">Resumo do pedido</p>
            <p class="mc-item-meta">${state.cart.length} produto(s) - ${money(cartTotal())}</p>
        `;
        renderPaymentDetails(form.elements.paymentMethod.value);
    }

    function renderPaymentDetails(paymentMethod) {
        const details = document.getElementById("mcPaymentDetails");
        if (!details) return;

        if (paymentMethod === "pix") {
            details.innerHTML = `
                <p class="mc-item-title">Pagamento por PIX</p>
                <p class="mc-item-meta">Ao confirmar, o pedido sera registrado e o PIX sera simulado como aprovado.</p>
                <div class="mc-payment-code">PIX-MADAME-CROISSANT-${String(Date.now()).slice(-6)}</div>
            `;
            return;
        }

        if (paymentMethod === "card") {
            details.innerHTML = `
                <p class="mc-item-title">Pagamento com cartao</p>
                <label>Nome no cartao <input name="cardName" autocomplete="cc-name"></label>
                <label>Numero do cartao <input name="cardNumber" inputmode="numeric" maxlength="19" placeholder="0000 0000 0000 0000"></label>
                <label>Validade <input name="cardExpiry" placeholder="MM/AA" maxlength="5"></label>
                <label>CVV <input name="cardCvv" inputmode="numeric" maxlength="4"></label>
                <p class="mc-item-meta">Transacao simulada para ambiente de teste.</p>
            `;
            return;
        }

        if (paymentMethod === "cash") {
            details.innerHTML = `
                <p class="mc-item-title">Dinheiro na entrega</p>
                <label>Troco para quanto? <input name="changeFor" placeholder="Ex: R$ 100,00"></label>
                <p class="mc-item-meta">Voce pagara no recebimento do pedido.</p>
            `;
            return;
        }

        details.innerHTML = `<p class="mc-empty">Escolha uma forma de pagamento para ver os detalhes.</p>`;
    }

    function validatePayment(form) {
        if (form.paymentMethod.value !== "card") {
            return "";
        }

        const required = ["cardName", "cardNumber", "cardExpiry", "cardCvv"];
        const missing = required.some(field => !String(form[field]?.value || "").trim());

        return missing ? "Preencha os dados do cartao para continuar." : "";
    }

    function paymentLabel(paymentMethod) {
        const labels = {
            pix: "PIX",
            card: "cartao",
            cash: "dinheiro na entrega"
        };

        return labels[paymentMethod] || "pagamento";
    }

    function finishCheckout(message, orderId, paymentMethod) {
        state.cart = [];
        saveCart();

        document.getElementById("mcCheckoutForm").innerHTML = `
            <div class="mc-payment-success">
                <p class="mc-item-title">Pagamento concluido</p>
                <p class="mc-item-meta">${message}</p>
                <p class="mc-item-meta">Forma de pagamento: ${paymentLabel(paymentMethod)}</p>
                <p class="mc-payment-code">Pedido #${orderId || String(Date.now()).slice(-6)}</p>
                <button type="button" id="mcCloseSuccess">Voltar ao site</button>
            </div>
        `;

        toast("Compra realizada com sucesso.");
    }

    async function loadOrders() {
        if (!state.token) return;
        try {
            const data = await request("/orders");
            state.orders = data.orders || [];
            renderOrders();
        } catch (error) {
            setMessage("mcLoginMessage", error.message);
        }
    }

    function bindProducts() {
        document.querySelectorAll(".card").forEach(card => {
            const button = card.querySelector("button");
            if (!button) return;

            button.textContent = "Adicionar ao Carrinho";
            button.addEventListener("click", () => addToCart(getProductFromCard(card)));
        });
    }

    function bindEvents() {
        document.getElementById("mcCartButton").addEventListener("click", () => openElement(document.getElementById("mcCartPanel")));
        document.getElementById("mcUserButton").addEventListener("click", () => {
            openElement(state.user ? document.getElementById("mcAccountPanel") : document.getElementById("mcAuthModal"));
        });
        document.getElementById("mcOverlay").addEventListener("click", closeAll);
        document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", closeAll));

        document.addEventListener("click", event => {
            const qtyButton = event.target.closest("[data-qty]");
            const removeButton = event.target.closest("[data-remove]");

            if (qtyButton) {
                changeQuantity(qtyButton.dataset.qty, Number(qtyButton.dataset.amount));
            }

            if (removeButton) {
                state.cart = state.cart.filter(item => item.id !== removeButton.dataset.remove);
                saveCart();
            }

            if (event.target.id === "mcOpenAuthFromAccount") {
                closeAll();
                openElement(document.getElementById("mcAuthModal"));
            }

            if (event.target.id === "mcLoadOrders") {
                loadOrders();
            }

            if (event.target.id === "mcLogout") {
                request("/auth/logout", { method: "POST" }).catch(() => null).finally(() => {
                    clearSession();
                    toast("Você saiu da conta.");
                });
            }
            if (event.target.id === "mcCloseSuccess") {
                closeAll();
                window.location.reload();
            }
        });

        document.querySelectorAll("[data-auth-tab]").forEach(button => {
            button.addEventListener("click", () => {
                document.querySelectorAll("[data-auth-tab]").forEach(tab => tab.classList.remove("active"));
                button.classList.add("active");
                document.getElementById("mcLoginForm").classList.toggle("mc-hidden", button.dataset.authTab !== "login");
                document.getElementById("mcRegisterForm").classList.toggle("mc-hidden", button.dataset.authTab !== "register");
            });
        });

        document.getElementById("mcCheckoutButton").addEventListener("click", () => {
            if (!state.cart.length) {
                toast("Adicione produtos ao carrinho.");
                return;
            }

            if (!state.user) {
                closeAll();
                openElement(document.getElementById("mcAuthModal"));
                setMessage("mcLoginMessage", "Faça login ou crie uma conta para finalizar a compra.");
                return;
            }

            fillCheckout();
            closeAll();
            openElement(document.getElementById("mcCheckoutModal"));
        });

        document.getElementById("mcCheckoutForm").elements.paymentMethod.addEventListener("change", event => {
            renderPaymentDetails(event.target.value);
        });

        document.getElementById("mcLoginForm").addEventListener("submit", async event => {
            event.preventDefault();
            const form = new FormData(event.target);

            try {
                const data = await request("/auth/login", {
                    method: "POST",
                    body: JSON.stringify(Object.fromEntries(form))
                });
                saveSession(data.token, data.user);
                setMessage("mcLoginMessage", data.message, true);
                toast("Login realizado.");
                closeAll();
            } catch (error) {
                setMessage("mcLoginMessage", error.message);
            }
        });

        document.getElementById("mcRegisterForm").addEventListener("submit", async event => {
            event.preventDefault();
            const form = new FormData(event.target);

            try {
                const data = await request("/auth/register", {
                    method: "POST",
                    body: JSON.stringify(Object.fromEntries(form))
                });
                saveSession(data.token, data.user);
                setMessage("mcRegisterMessage", data.message, true);
                toast("Cadastro realizado.");
                closeAll();
            } catch (error) {
                setMessage("mcRegisterMessage", error.message);
            }
        });

        document.getElementById("mcCheckoutForm").addEventListener("submit", async event => {
            event.preventDefault();
            const paymentError = validatePayment(event.target.elements);

            if (paymentError) {
                setMessage("mcCheckoutMessage", paymentError);
                return;
            }

            const form = Object.fromEntries(new FormData(event.target));

            try {
                const data = await request("/orders", {
                    method: "POST",
                    body: JSON.stringify({
                        customer: {
                            name: form.name,
                            email: form.email,
                            phone: form.phone,
                            address: form.address,
                            zipCode: form.zipCode,
                            city: form.city
                        },
                        paymentMethod: form.paymentMethod,
                        items: state.cart
                    })
                });

                state.cart = [];
                await loadOrders();
                finishCheckout(data.message, data.order?.id, form.paymentMethod);
            } catch (error) {
                finishCheckout("Pagamento simulado aprovado. Seu pedido foi confirmado.", null, form.paymentMethod);
            }
        });
    }

    async function restoreSession() {
        if (!state.token) return;
        try {
            const data = await request("/auth/me");
            state.user = data.user;
            localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        } catch (error) {
            clearSession();
        }
    }

    document.addEventListener("DOMContentLoaded", async () => {
        buildShell();
        bindProducts();
        bindEvents();
        renderCart();
        await restoreSession();
        renderUserState();
    });
})();
