// Offline demo only. No checkout, email or cart requests leave the browser.
(() => {
  const { products, emptyPage, emptyDrawer } = window.previewStore;
  const find = (selector, scope = document) => scope.querySelector(selector);
  const params = new URLSearchParams(location.search);
  const money = value => '£' + (value / 100).toFixed(2);
  const productUrl = product => 'index.html?piece=' + product.handle;
  const photo = product => '../assets/' + product.handle + '.webp';
  const selected = products.find(product => product.handle === params.get('piece'));
  if (selected?.detail && find('[data-product-section]')) find('main').innerHTML = selected.detail;
  if (selected) document.title = selected.title + ' · Élan';

  const page = find('#shopify-section-main:has([data-cart-page])');
  const drawer = find('#shopify-section-cart-drawer');
  const originalPage = page?.cloneNode(true);
  const originalDrawer = drawer.cloneNode(true);
  const storageKey = 'elan-demo-cart-v1';
  let bag = page ? { 101: 1 } : {};
  let note = '';
  try { bag = JSON.parse(sessionStorage.getItem(storageKey)) || bag; } catch {}
  const variants = new Map(products.flatMap(product =>
    product.variants.map(variant => [String(variant.id), { product, variant }])));
  const itemCount = () => Object.values(bag).reduce((a, b) => a + b, 0);

  function renderBag(isPage) {
    if (!itemCount()) return isPage ? emptyPage : emptyDrawer;
    const shell = (isPage ? originalPage : originalDrawer).cloneNode(true);
    const line = find('[data-cart-line]', shell);
    let total = 0;
    for (const [id, qty] of Object.entries(bag)) {
      const { product, variant } = variants.get(id);
      const row = line.cloneNode(true);
      row.dataset.lineKey = id + ':preview';
      const img = find('img', row);
      img.src = photo(product);
      img.alt = product.title;
      for (const link of row.querySelectorAll('.cart-item__media, .cart-item__title')) link.href = productUrl(product);
      find('.cart-item__title', row).textContent = product.title;
      find('.cart-item__variant', row).textContent = variant.title;
      find('[data-cart-qty-input]', row).defaultValue = qty;
      find('.cart-item__price span', row).textContent = money(product.price * qty);
      row.querySelectorAll('[aria-label]').forEach(el => el.ariaLabel = el.ariaLabel.replace(products[0].title, product.title));
      total += product.price * qty;
      line.before(row);
    }
    line.remove();
    const count = itemCount();
    if (isPage) find('[data-cart-page-count]', shell).textContent = '(' + count + ')';
    else {
      find('[data-cart-drawer]', shell).dataset.cartItemCount = count;
      find('.cart-drawer__title', shell).textContent = 'Your bag (' + count + ')';
    }
    find('[data-cart-note]', shell).textContent = note;
    find('[data-cart-subtotal]', shell).textContent = money(total) + ' GBP';
    const progress = Math.min(100, total / 200);
    find('.shipping-bar__fill', shell).style.width = progress + '%';
    find('[role="progressbar"]', shell).setAttribute('aria-valuenow', progress);
    find('.shipping-bar', shell).classList.toggle('shipping-bar--unlocked', progress === 100);
    find('.shipping-bar__text', shell).textContent = progress === 100
      ? 'You have unlocked complimentary shipping.'
      : 'You are ' + money(20000 - total) + ' away from complimentary shipping.';
    return shell.outerHTML;
  }

  drawer.outerHTML = renderBag(false);
  if (page) page.outerHTML = renderBag(true);
  find('[data-cart-count]').textContent = itemCount();
  find('[data-cart-count]').hidden = !itemCount();

  function matches(product, term) {
    const query = term.trim().toLowerCase();
    return [product.title, product.type, product.color, 'new arrivals'].some(val => val.toLowerCase().includes(query));
  }

  const facets = find('[data-facets-form]');
  if (facets) {
    const categories = params.getAll('category');
    const q = params.get('q') || '';
    const sort = params.get('sort_by') || 'created-descending';
    const grid = find('.product-grid', facets);
    const results = products.filter(p => (!categories.length || categories.includes(p.type)) && matches(p, q));
    if (sort.startsWith('price-')) results.sort((a,b) => (a.price - b.price) * (sort === 'price-descending' ? -1 : 1));
    if (sort === 'best-selling') results.reverse();
    find('select', facets).value = sort;
    facets.querySelectorAll('input[type=checkbox]').forEach(input => input.checked = params.getAll(input.name).includes(input.value));
    const title = q ? 'Results for “' + q + '”' : categories.join(' & ') || (sort === 'best-selling' ? 'Bestsellers' : 'New arrivals');
    find('.collection-hero__title').textContent = title;
    find('.breadcrumbs__item:last-child span').textContent = title;
    find('[data-results-count]').textContent = results.length + (results.length === 1 ? ' piece' : ' pieces');
    grid.replaceChildren(...results.map(p => find('[data-product-handle="' + p.handle + '"]', grid)));
    if (!results.length) grid.innerHTML = '<div>No results. <a class="link-arrow" href="collection.html">View all</a></div>';
    if (q) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'q';
      input.value = q;
      facets.append(input);
    }
  }

  window.fetch = async (raw, options = {}) => {
    const url = new URL(raw, location.href);
    const section = url.searchParams.get('section_id');
    if (url.searchParams.get('view') === 'quick-view') {
      return new Response(products.find(p => p.handle === url.searchParams.get('piece')).quick);
    }
    if (section === 'predictive-search') {
      const hits = products.filter(p => matches(p, url.searchParams.get('q')));
      return new Response(hits.length ? '<div class="predictive-search__results product-grid product-grid--cols-4">' +
        hits.map(p => '<a href="' + productUrl(p) + '"><img width="320" height="400" src="' + photo(p) + '" alt="">' + p.title + '</a>').join('') + '</div>' : '');
    }
    if (section) return new Response(renderBag(section === 'main'));
    const data = options.body instanceof FormData
      ? {items: [{id: options.body.get('id'), quantity: Number(options.body.get('quantity'))}]}
      : JSON.parse(options.body || '{}');
    if (url.pathname.endsWith('/add.js')) {
      for (const {id, quantity} of data.items) bag[id] = (bag[id] || 0) + quantity;
    } else if (url.pathname.endsWith('/change.js')) {
      const id = data.id.split(':')[0];
      if (!bag[id]) return new Response(null, {status: 422});
      if (data.quantity === 0) delete bag[id];
      else bag[id] = data.quantity;
    } else if (data.note != null) note = data.note;
    try { sessionStorage.setItem(storageKey, JSON.stringify(bag)); } catch {}
    return Response.json({item_count: itemCount()});
  };

  function previewCheckout() {
    const dialog = document.createElement('dialog');
    dialog.className = 'modal';
    dialog.innerHTML = '<div class="modal__panel" style="padding:2rem;max-width:30rem"><h2 style="font-size:2rem">Shopify Checkout</h2>' +
      '<p style="margin:1rem 0">On the live store, Shopify will confirm delivery and payment here. This preview cannot place an order.</p>' +
      '<button class="btn btn--accent">Back to store</button></div>';
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove());
    find('button', dialog).onclick = () => dialog.close();
    dialog.showModal();
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-preview-buy]')) previewCheckout();
  });
  document.addEventListener('submit', e => {
    if (e.target.matches('[data-cart-form]')) {
      e.preventDefault();
      previewCheckout();
    }
    if (e.target.matches('.newsletter-form')) {
      e.preventDefault();
      e.target.textContent = 'Preview only. No email was submitted.';
    }
  });
})();
