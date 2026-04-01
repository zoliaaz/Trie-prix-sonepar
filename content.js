// -------------------------------
// UTILITAIRES
// -------------------------------

function parsePrice(text) {
    return parseFloat(text.replace(/\s/g, '').replace('€', '').replace(',', '.'));
}

function detectLotQuantity(item) {
    const raw = item.innerText.toLowerCase();

    // Normalisation légère
    const text = raw.replace(/[\s\-]+/g, ' ').trim();

    // 1) "lot de 490"
    let m = text.match(/\blot\s*(?:de)?\s*(\d+)\b/);
    if (m) return parseInt(m[1], 10);

    // 2) "lot490" ou "-lot490"
    m = raw.replace(/\s+/g, '').match(/-?lot(\d+)/);
    if (m) return parseInt(m[1], 10);

    // 3) "pack de 10"
    m = text.match(/\bpack\s*(?:de)?\s*(\d+)\b/);
    if (m) return parseInt(m[1], 10);

    // 4) "x10" ou "10x" mais uniquement si "lot" est présent
    if (text.includes("lot")) {
        m = text.match(/x\s*(\d+)/);
        if (m) return parseInt(m[1], 10);

        m = text.match(/(\d+)\s*x/);
        if (m) return parseInt(m[1], 10);
    }

    // ❌ Tous les autres nombres sont ignorés
    return 1;
}




function addLotBadge(item, qty, realPrice) {
    if (qty === 1) return;

    const iconsSection = item.querySelector('section.product-card-icons_iconsContainer__mBeRP');
    if (!iconsSection) return;

    const old = iconsSection.querySelector('.lot-badge');
    if (old) old.remove();

    const badge = document.createElement("button");
    badge.className = "lot-badge watts-button watts-button--m watts-button--primary-inverse";
    badge.type = "button";
    badge.textContent = `LOT ×${qty} — ${realPrice.toFixed(2)} €`;

    badge.style.background = "#d9534f";
    badge.style.color = "white";
    badge.style.border = "none";
    badge.style.fontWeight = "600";
    badge.style.whiteSpace = "nowrap";

    iconsSection.prepend(badge);
}

// -------------------------------
// TRI (version sans déplacement DOM)
// -------------------------------

function getUnitPrice(item) {
    const priceEl = item.querySelector('[data-testid^="priceunit"]');
    if (!priceEl) return null;

    const price = parsePrice(priceEl.textContent);
    const lotQty = detectLotQuantity(item);
    const realPrice = price / lotQty;

    return { price, lotQty, realPrice };
}

function sortProducts(order = "asc") {
    const container = document.querySelector('.new-product-list_container__FaYpD');
    if (!container) return;

    container.classList.add("unit-sort-flex");

    const items = [...container.querySelectorAll('li.product-list-card_product-list-card__ZXO4e')];

    const enriched = items.map(item => {
        const info = getUnitPrice(item);
        if (!info) return null;

        addLotBadge(item, info.lotQty, info.realPrice);
        return { item, ...info };
    }).filter(Boolean);

    enriched.sort((a, b) => {
        return order === "asc"
            ? a.realPrice - b.realPrice
            : b.realPrice - a.realPrice;
    });

    enriched.forEach((obj, index) => {
        obj.item.style.order = index;
    });
}

function resetSorting() {
    const items = document.querySelectorAll('li.product-list-card_product-list-card__ZXO4e');
    items.forEach(item => item.style.order = "");
}

// -------------------------------
// UI : BOUTON TRIER SÉPARÉ
// -------------------------------

function injectSortButton() {
    const switcher = document.querySelector('[data-testid="view-switcher"]');
    if (!switcher) return;

    if (document.getElementById("unit-sort-button")) return;

    const sortBtn = document.createElement("button");
    sortBtn.id = "unit-sort-button";
    sortBtn.className = "watts-button watts-button--s watts-button--ghost";
    sortBtn.type = "button";
    sortBtn.textContent = "Trier";
    sortBtn.style.marginRight = "8px";
    sortBtn.style.position = "relative";

    const menu = document.createElement("div");
    menu.id = "unit-sort-menu";
    menu.style.position = "absolute";
    menu.style.top = "100%";
    menu.style.left = "0";
    menu.style.marginTop = "4px";
    menu.style.background = "white";
    menu.style.border = "1px solid #ccc";
    menu.style.borderRadius = "4px";
    menu.style.padding = "6px 0";
    menu.style.boxShadow = "0 2px 6px rgba(0,0,0,0.15)";
    menu.style.display = "none";
    menu.style.zIndex = "9999";

    const options = [
        { value: "asc", label: "Prix unitaire ↑" },
        { value: "desc", label: "Prix unitaire ↓" },
        { value: "reset", label: "Réinitialiser" }
    ];

    options.forEach(opt => {
        const btn = document.createElement("button");
        btn.textContent = opt.label;
        btn.style.display = "block";
        btn.style.width = "100%";
        btn.style.padding = "6px 12px";
        btn.style.background = "white";
        btn.style.border = "none";
        btn.style.textAlign = "left";
        btn.style.cursor = "pointer";
        btn.style.fontSize = "14px";

        btn.addEventListener("mouseover", () => btn.style.background = "#eee");
        btn.addEventListener("mouseout", () => btn.style.background = "white");

        btn.addEventListener("click", () => {
            menu.style.display = "none";

            if (opt.value === "asc") {
                localStorage.setItem("unitSortMode", "asc");
                sortProducts("asc");
                activateSortButton(sortBtn);
            }
            else if (opt.value === "desc") {
                localStorage.setItem("unitSortMode", "desc");
                sortProducts("desc");
                activateSortButton(sortBtn);
            }
            else {
                localStorage.removeItem("unitSortMode");
                resetSorting();
                deactivateSortButton(sortBtn);
            }
        });

        menu.appendChild(btn);
    });

    sortBtn.appendChild(menu);

    sortBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        menu.style.display = menu.style.display === "none" ? "block" : "none";
    });

    document.addEventListener("click", () => {
        menu.style.display = "none";
    });

    switcher.prepend(sortBtn);
}

function activateSortButton(btn) {
    btn.classList.remove("watts-button--ghost");
    btn.classList.add("watts-button--primary");
}

function deactivateSortButton(btn) {
    btn.classList.remove("watts-button--primary");
    btn.classList.add("watts-button--ghost");
}

// -------------------------------
// TRI SAUVEGARDÉ
// -------------------------------

function applySavedSort() {
    const mode = localStorage.getItem("unitSortMode");
    const btn = document.getElementById("unit-sort-button");

    if (mode === "asc") {
        sortProducts("asc");
        if (btn) activateSortButton(btn);
    }
    else if (mode === "desc") {
        sortProducts("desc");
        if (btn) activateSortButton(btn);
    }
    else {
        if (btn) deactivateSortButton(btn);
    }
}

// -------------------------------
// OBSERVER LES CHANGEMENTS DE PAGE
// -------------------------------

function observeProductList() {
    const parent = document.querySelector('.new-product-list_container__FaYpD')?.parentNode;
    if (!parent) return;

    const observer = new MutationObserver(() => {
        setTimeout(() => {
            injectSortButton();
            applySavedSort();
        }, 200);
    });

    observer.observe(parent, { childList: true, subtree: true });
}

// -------------------------------
// INITIALISATION
// -------------------------------

setTimeout(() => {
    injectSortButton();
    applySavedSort();
    observeProductList();
}, 1000);
