(function () {
  "use strict";

  const products = window.VELORA_PRODUCTS || [];
  const CART_KEY = "velora-cart-v1";
  const WISHLIST_KEY = "velora-wishlist-v1";
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const money = (value) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const readStore = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      return value === null ? fallback : value;
    } catch (error) {
      console.error("Could not read VELORA saved data.", error);
      return fallback;
    }
  };
  let cart = readStore(CART_KEY, []);
  let wishlist = readStore(WISHLIST_KEY, []);
  let toastTimer;

  function persist(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("Could not save VELORA data in this browser.", error);
      showToast("Your browser could not save this change.");
    }
  }

  function cartCount() {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }

  function updateBagCount() {
    $$("[data-bag-count]").forEach((node) => { node.textContent = cartCount(); });
    const titleCount = $("[data-cart-title-count]");
    if (titleCount) titleCount.textContent = `(${cartCount()})`;
  }

  function showToast(message) {
    let node = $("[data-toast]");
    if (!node) {
      node = document.createElement("div");
      node.className = "toast";
      node.dataset.toast = "";
      node.setAttribute("role", "status");
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => node.classList.remove("is-visible"), 2300);
  }

  function productCard(product) {
    const wished = wishlist.includes(product.id);
    return `<article class="product-card">
      <a class="product-card__image" href="product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${escapeHtml(product.name)}">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
        ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ""}
      </a>
      <button class="icon-button ${wished ? "is-active" : ""}" type="button" data-wishlist="${escapeHtml(product.id)}" aria-label="${wished ? "Remove from" : "Add to"} wishlist" aria-pressed="${wished}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>
      </button>
      <button class="quick-add" type="button" data-quick-view="${escapeHtml(product.id)}">Quick view</button>
      <div class="product-card__info"><div><h3><a href="product.html?id=${encodeURIComponent(product.id)}">${escapeHtml(product.name)}</a></h3><p>${escapeHtml(product.category)} · ${escapeHtml(product.color)}</p></div><span class="product-card__price">${money(product.price)}</span></div>
    </article>`;
  }

  function renderCards(container, list) {
    if (!container) return;
    container.innerHTML = list.length ? list.map(productCard).join("") : `<div class="empty-state"><h2>No pieces found</h2><p>Try a different search or category.</p></div>`;
  }

  function renderHomeLists() {
    $$('[data-product-list="new"]').forEach((node) => renderCards(node, products.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)));
    $$('[data-product-list="popular"]').forEach((node) => renderCards(node, products.slice().sort((a, b) => b.popular - a.popular).slice(0, 4)));
    $$('[data-product-list="related"]').forEach((node) => {
      const currentId = new URLSearchParams(location.search).get("id");
      renderCards(node, products.filter((p) => p.id !== currentId).slice(0, 4));
    });
  }

  function setupShop() {
    const grid = $('[data-product-list="shop"]');
    if (!grid) return;
    const category = $("[data-filter-category]");
    const sort = $("[data-sort-products]");
    const search = $("[data-product-search]");
    const count = $("[data-result-count]");
    const params = new URLSearchParams(location.search);
    if (params.has("category") && category) category.value = params.get("category");
    if (params.has("sort") && sort) sort.value = params.get("sort") === "popular" ? "popular" : params.get("sort") === "newest" ? "newest" : "featured";
    function update() {
      const term = (search.value || "").trim().toLowerCase();
      const wishlistOnly = params.get("wishlist") === "true";
      let filtered = products.filter((product) => (!wishlistOnly || wishlist.includes(product.id)) && (category.value === "All" || product.category === category.value) && `${product.name} ${product.category} ${product.color}`.toLowerCase().includes(term));
      switch (sort.value) {
        case "newest": filtered.sort((a, b) => b.date.localeCompare(a.date)); break;
        case "price-low": filtered.sort((a, b) => a.price - b.price); break;
        case "price-high": filtered.sort((a, b) => b.price - a.price); break;
        case "popular": filtered.sort((a, b) => b.popular - a.popular); break;
        default: filtered.sort((a, b) => b.popular - a.popular);
      }
      count.textContent = filtered.length;
      renderCards(grid, filtered);
    }
    [category, sort].forEach((element) => element.addEventListener("change", update));
    search.addEventListener("input", update);
    $("[data-clear-filters]").addEventListener("click", () => { category.value = "All"; sort.value = "featured"; search.value = ""; update(); });
    $("[data-filter-toggle]").addEventListener("click", () => {
      const panel = $(".filter-panel");
      panel.classList.toggle("is-open");
      $("[data-filter-toggle]").textContent = panel.classList.contains("is-open") ? "Filters −" : "Filters +";
    });
    update();
  }

  function renderProductDetail() {
    const root = $("[data-product-detail]");
    if (!root) return;
    const product = products.find((item) => item.id === new URLSearchParams(location.search).get("id")) || products[0];
    if (!product) {
      root.innerHTML = `<div class="empty-state"><h2>Product unavailable</h2><a class="text-link" href="shop.html">Return to shop</a></div>`;
      return;
    }
    document.title = `${product.name} — VELORA`;
    $("[data-breadcrumb-product]").textContent = product.name;
    const images = product.detailImages || [product.image];
    root.innerHTML = `<div class="detail-gallery"><img class="detail-gallery__main" data-gallery-main src="${escapeHtml(images[0])}" alt="${escapeHtml(product.name)} — main view">
      <div class="detail-gallery__thumbs" aria-label="Product images">${images.map((image, index) => `<button class="detail-gallery__thumb ${index === 0 ? "is-selected" : ""}" type="button" data-gallery-image="${escapeHtml(image)}" aria-label="View product image ${index + 1}" aria-pressed="${index === 0}"><img src="${escapeHtml(image)}" alt="" loading="lazy"></button>`).join("")}</div></div>
      <div class="detail-info"><p class="eyebrow">${escapeHtml(product.category)} / VELORA essentials</p><h1>${escapeHtml(product.name)}</h1><p class="detail-price">${money(product.price)}</p><p class="detail-description">${escapeHtml(product.description)}</p>
        <div class="option-label">Colour <span data-selected-color>${escapeHtml(product.color)}</span></div>
        <div class="option-buttons" data-color-options>${product.colors.map((color, i) => `<button class="color-swatch ${color === product.color || i === 0 ? "is-selected" : ""}" style="background:${swatchColor(color)}" type="button" data-color="${escapeHtml(color)}" aria-label="${escapeHtml(color)}" aria-pressed="${color === product.color || i === 0}"></button>`).join("")}</div>
        <div class="option-label">Select size <span data-size-hint>Required</span></div>
        <div class="option-buttons" data-size-options>${product.sizes.map((size) => `<button class="option-button" type="button" data-size="${escapeHtml(size)}" aria-pressed="false">${escapeHtml(size)}</button>`).join("")}</div>
        <button class="button button--dark" type="button" data-add-detail="${escapeHtml(product.id)}">Add to bag <span>↗</span></button>
        <p class="detail-note">Complimentary delivery on orders over $200. Easy returns within 30 days.</p>
      </div>`;
  }

  function swatchColor(color) {
    const colors = { Oyster: "#e7dfd1", Black: "#292725", Sage: "#9da38f", Oat: "#c5b8a4", Charcoal: "#52504c", Cream: "#eee8dc", Stone: "#b1a99d", Cognac: "#9a5938", Natural: "#d7cdbb", White: "#f8f6f1", Blue: "#647c91", Espresso: "#49332a", Sand: "#c8b69b", Olive: "#77785c", Moss: "#6d7561" };
    return colors[color] || "#c8b69b";
  }

  function addToCart(productId, size, color) {
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    const selectedSize = size || product.sizes[0];
    const selectedColor = color || product.color;
    const existing = cart.find((item) => item.id === productId && item.size === selectedSize && item.color === selectedColor);
    if (existing) existing.quantity += 1;
    else cart.push({ id: productId, size: selectedSize, color: selectedColor, quantity: 1 });
    persist(CART_KEY, cart);
    updateBagCount();
    showToast(`${product.name} added to your bag.`);
  }

  function renderCart() {
    const root = $("[data-cart-content]");
    if (!root) return;
    const validItems = cart.filter((item) => products.some((product) => product.id === item.id) && Number.isInteger(item.quantity) && item.quantity > 0);
    if (validItems.length !== cart.length) { cart = validItems; persist(CART_KEY, cart); }
    if (!cart.length) {
      root.innerHTML = `<div class="empty-state"><h2>Your bag is taking a breather.</h2><p>It looks like you haven't found your favourites just yet.</p><a class="button button--dark" href="shop.html">Explore the collection <span>↗</span></a></div>`;
      updateBagCount();
      return;
    }
    const subtotal = cart.reduce((sum, item) => sum + products.find((product) => product.id === item.id).price * item.quantity, 0);
    root.innerHTML = `<div class="cart-layout"><div class="cart-items">${cart.map((item, index) => {
      const product = products.find((entry) => entry.id === item.id);
      return `<article class="cart-item"><a href="product.html?id=${encodeURIComponent(product.id)}"><img class="cart-item__image" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}"></a>
        <div><h2><a href="product.html?id=${encodeURIComponent(product.id)}">${escapeHtml(product.name)}</a></h2><p>${escapeHtml(item.color)} · Size ${escapeHtml(item.size)}</p><div class="quantity-control" aria-label="Quantity"><button type="button" data-quantity="${index}" data-change="-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button type="button" data-quantity="${index}" data-change="1" aria-label="Increase quantity">+</button></div><br><button class="cart-remove" type="button" data-remove="${index}">Remove</button></div>
        <div class="cart-item__price">${money(product.price * item.quantity)}</div></article>`;
    }).join("")}</div><aside class="cart-summary"><h2>Order summary</h2><div class="summary-row"><span>Subtotal</span><span>${money(subtotal)}</span></div><div class="summary-row"><span>Shipping</span><span>${subtotal >= 200 ? "Complimentary" : "Calculated at checkout"}</span></div><div class="summary-row summary-total"><span>Total</span><span>${money(subtotal)}</span></div><button class="button button--dark" type="button" data-checkout>Continue to checkout <span>↗</span></button><small>Checkout and payment are not available in this demo.</small></aside></div>`;
    updateBagCount();
  }

  function toggleWishlist(productId) {
    if (wishlist.includes(productId)) {
      wishlist = wishlist.filter((id) => id !== productId);
      showToast("Removed from your wishlist.");
    } else {
      wishlist.push(productId);
      showToast("Saved to your wishlist.");
    }
    persist(WISHLIST_KEY, wishlist);
    const shopGrid = $('[data-product-list="shop"]');
    if (shopGrid) $('[data-product-search]').dispatchEvent(new Event("input"));
    else renderHomeLists();
  }

  function showQuickView(productId) {
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    let modal = $("[data-modal]");
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "modal-backdrop";
      modal.dataset.modal = "";
      modal.innerHTML = `<section class="quick-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" type="button" aria-label="Close quick view">×</button><img class="quick-modal__image" data-modal-image alt=""><div class="quick-modal__copy"><p class="eyebrow">Quick view</p><h2 id="modal-title"></h2><p data-modal-price></p><p data-modal-description></p><a class="text-link" data-modal-link>Full details <span>↗</span></a><button class="button button--dark" type="button" data-modal-add>Add to bag <span>↗</span></button></div></section>`;
      document.body.appendChild(modal);
    }
    modal.dataset.productId = product.id;
    $("[data-modal-image]", modal).src = product.image;
    $("[data-modal-image]", modal).alt = product.name;
    $("#modal-title", modal).textContent = product.name;
    $("[data-modal-price]", modal).textContent = money(product.price);
    $("[data-modal-description]", modal).textContent = product.description;
    $("[data-modal-link]", modal).href = `product.html?id=${encodeURIComponent(product.id)}`;
    modal.classList.add("is-open");
    document.body.classList.add("menu-open");
    $("[data-modal-close]", modal)?.focus();
    $(".modal-close", modal).focus();
  }

  function closeModal() {
    const modal = $("[data-modal]");
    if (modal) modal.classList.remove("is-open");
    if (!$(".nav-links.is-open")) document.body.classList.remove("menu-open");
  }

  function setupHeader() {
    const host = $("#site-header");
    if (!host) return;
    const current = document.body.dataset.page;
    const nav = [["Home", "index.html", "home"], ["Shop", "shop.html", "shop"], ["Collections", "collections.html", "collections"], ["About", "about.html", "about"], ["Contact", "contact.html", "contact"]];
    host.innerHTML = `<div class="announcement">Complimentary shipping on orders over $200 <span aria-hidden="true">—</span> A little something, on us</div>
      <header class="site-header"><div class="nav-bar">
        <button class="menu-button" type="button" aria-label="Open navigation menu" aria-expanded="false" data-menu-button><span></span></button>
        <nav class="nav-links" aria-label="Main navigation">${nav.map(([label, href, page]) => `<a href="${href}" ${page === current ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
        <a class="wordmark" href="index.html" aria-label="VELORA home">VELORA</a>
        <div class="nav-actions"><button class="nav-action" type="button" aria-label="Open product search" data-search-toggle><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg><span>Search</span></button><a class="nav-action" href="shop.html?wishlist=true" aria-label="Wishlist"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><span>Saved</span></a><a class="nav-action" href="cart.html" aria-label="Shopping bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg><span>Bag</span><span class="bag-count" data-bag-count>0</span></a></div>
        <div class="search-drawer" data-search-drawer><form data-header-search><label class="sr-only" for="header-search">Search products</label><input id="header-search" type="search" placeholder="Search the collection"><button type="submit">Search ↗</button></form></div>
      </div></header>`;
    updateBagCount();
  }

  function setupFooter() {
    const host = $("#site-footer");
    if (!host) return;
    host.innerHTML = `<footer class="site-footer"><div class="footer-main">
      <div class="footer-brand"><a class="wordmark" href="index.html">VELORA</a><p>Style that speaks without words. Thoughtful pieces for wherever life takes you.</p></div>
      <div class="footer-col"><h3>Explore</h3><a href="shop.html">Shop all</a><a href="collections.html">Collections</a><a href="about.html">Our story</a></div>
      <div class="footer-col"><h3>Customer care</h3><a href="contact.html">Contact us</a><a href="cart.html">Your bag</a><a href="contact.html">Shipping & returns</a></div>
      <div class="footer-col"><h3>Follow along</h3><a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram ↗</a><a href="https://www.pinterest.com/" target="_blank" rel="noreferrer">Pinterest ↗</a></div>
    </div><div class="footer-bottom"><span>© ${new Date().getFullYear()} VELORA. All rights reserved.</span><span>A front-end portfolio project · No real purchases</span></div></footer>`;
  }

  function setupForms() {
    const newsletter = $("[data-newsletter-form]");
    if (newsletter) newsletter.addEventListener("submit", (event) => {
      event.preventDefault();
      const email = $("input[type=email]", newsletter).value.trim();
      $("[data-form-message]").textContent = `Thank you — ${email} is on the list for this demo. No email was sent.`;
      newsletter.reset();
    });
    const contact = $("[data-contact-form]");
    if (contact) contact.addEventListener("submit", (event) => {
      event.preventDefault();
      $("[data-contact-feedback]").textContent = "Thanks for reaching out. This demo does not send or store messages.";
      contact.reset();
    });
  }

  function setupReveal() {
    const targets = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((element) => element.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    targets.forEach((element) => observer.observe(element));
  }

  document.addEventListener("click", (event) => {
    const wishlistButton = event.target.closest("[data-wishlist]");
    if (wishlistButton) { toggleWishlist(wishlistButton.dataset.wishlist); return; }
    const quickButton = event.target.closest("[data-quick-view]");
    if (quickButton) { showQuickView(quickButton.dataset.quickView); return; }
    const addDetail = event.target.closest("[data-add-detail]");
    if (addDetail) {
      const selectedSize = $("[data-size-options] .is-selected");
      if (!selectedSize) { $("[data-size-hint]").textContent = "Please choose a size"; $("[data-size-options]").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      const color = $("[data-selected-color]").textContent;
      addToCart(addDetail.dataset.addDetail, selectedSize.dataset.size, color);
      return;
    }
    const modalAdd = event.target.closest("[data-modal-add]");
    if (modalAdd) { const modal = $("[data-modal]"); addToCart(modal.dataset.productId); closeModal(); return; }
    const remove = event.target.closest("[data-remove]");
    if (remove) { cart.splice(Number(remove.dataset.remove), 1); persist(CART_KEY, cart); renderCart(); showToast("Removed from your bag."); return; }
    const quantity = event.target.closest("[data-quantity]");
    if (quantity) {
      const index = Number(quantity.dataset.quantity);
      cart[index].quantity += Number(quantity.dataset.change);
      if (cart[index].quantity <= 0) cart.splice(index, 1);
      persist(CART_KEY, cart); renderCart(); return;
    }
    const sizeButton = event.target.closest("[data-size]");
    if (sizeButton) {
      $$("[data-size]").forEach((button) => { button.classList.remove("is-selected"); button.setAttribute("aria-pressed", "false"); });
      sizeButton.classList.add("is-selected");
      sizeButton.setAttribute("aria-pressed", "true");
      $("[data-size-hint]").textContent = sizeButton.dataset.size;
      return;
    }
    const colorButton = event.target.closest("[data-color]");
    if (colorButton) {
      $$("[data-color]").forEach((button) => { button.classList.remove("is-selected"); button.setAttribute("aria-pressed", "false"); });
      colorButton.classList.add("is-selected");
      colorButton.setAttribute("aria-pressed", "true");
      $("[data-selected-color]").textContent = colorButton.dataset.color;
      return;
    }
    const galleryButton = event.target.closest("[data-gallery-image]");
    if (galleryButton) {
      const mainImage = $("[data-gallery-main]");
      mainImage.src = galleryButton.dataset.galleryImage;
      $$("[data-gallery-image]").forEach((button) => {
        const selected = button === galleryButton;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      return;
    }
    if (event.target.closest("[data-checkout]")) { showToast("Checkout is not connected in this portfolio demo."); return; }
    if (event.target.closest(".modal-close") || event.target.matches("[data-modal]")) { closeModal(); return; }
    if (event.target.closest("[data-search-toggle]")) { $("[data-search-drawer]").classList.toggle("is-open"); return; }
    if (event.target.closest("[data-menu-button]")) {
      const button = $("[data-menu-button]");
      const open = document.body.classList.toggle("menu-open");
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
      return;
    }
  });

  document.addEventListener("submit", (event) => {
    if (!event.target.matches("[data-header-search]")) return;
    event.preventDefault();
    const query = $("#header-search").value.trim();
    location.href = `shop.html${query ? `?q=${encodeURIComponent(query)}` : ""}`;
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
      const drawer = $("[data-search-drawer]");
      if (drawer) drawer.classList.remove("is-open");
      if (document.body.classList.contains("menu-open")) {
        document.body.classList.remove("menu-open");
        const button = $("[data-menu-button]");
        if (button) { button.setAttribute("aria-expanded", "false"); button.setAttribute("aria-label", "Open navigation menu"); }
      }
    }
  });

  const originalSetupShop = setupShop;
  setupShop = function () {
    originalSetupShop();
    const search = $("[data-product-search]");
    const query = new URLSearchParams(location.search).get("q");
    if (search && query) { search.value = query; search.dispatchEvent(new Event("input")); }
  };

  setupHeader();
  setupFooter();
  renderHomeLists();
  setupShop();
  renderProductDetail();
  renderCart();
  setupForms();
  setupReveal();
})();
