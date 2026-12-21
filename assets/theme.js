/* ==========================================================================
   Elan — Theme behaviour (no external dependencies)
   ========================================================================== */
(function () {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const shopify = window.Shopify || {};
  const routes = Object.assign({}, shopify.routes || {}, window.ElanRoutes || {});
  const rootUrl = String(routes.root || '/').replace(/\/?$/, '/');
  const cartUrl = routes.cart || rootUrl + 'cart';
  const cartAddUrl = routes.cartAdd || rootUrl + 'cart/add.js';
  const cartChangeUrl = routes.cartChange || rootUrl + 'cart/change.js';
  const cartUpdateUrl = routes.cartUpdate || rootUrl + 'cart/update.js';
  const searchSuggestUrl = routes.searchSuggest || rootUrl + 'search/suggest';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let strings = {};
  const stringsEl = doc.getElementById('ElanStrings');
  if (stringsEl) {
    try {
      strings = JSON.parse(stringsEl.textContent);
    } catch (error) {
      strings = {};
    }
  }

  function $(selector, scope) {
    return (scope || doc).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.from((scope || doc).querySelectorAll(selector));
  }

  function parseHTML(html) {
    return new DOMParser().parseFromString(html, 'text/html');
  }

  function safe(name, fn) {
    try {
      fn();
    } catch (error) {
      console.warn('[Elan] ' + name + ' failed:', error);
    }
  }

  /* ------------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------------ */

  let toastTimer = null;

  function showToast(message, duration) {
    const toast = $('[data-toast]');
    if (!toast) return;
    const text = $('[data-toast-message]', toast);
    if (text) text.textContent = message || '';
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, duration || 3800);
  }

  function initToast() {
    const toast = $('[data-toast]');
    if (!toast) return;
    const close = $('[data-toast-close]', toast);
    if (close) {
      close.addEventListener('click', function () {
        toast.hidden = true;
      });
    }
  }

  /* ------------------------------------------------------------------------
     Dialogs
     ------------------------------------------------------------------------ */

  function openDialog(dialog) {
    if (!dialog) return;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
  }

  function closeDialog(dialog) {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  function initDialogBackdrops() {
    doc.addEventListener('click', function (event) {
      const target = event.target;
      if (
        target instanceof HTMLDialogElement &&
        target.open &&
        target.matches('.modal, .menu-drawer, .search-modal, .cart-drawer, .zoom-modal')
      ) {
        target.close();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */

  let revealObserver = null;

  function getRevealObserver() {
    if (revealObserver) return revealObserver;
    if (!('IntersectionObserver' in window)) return null;
    revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.04 }
    );
    return revealObserver;
  }

  function initReveals(scope) {
    const container = scope || doc;
    if (root.dataset.animations !== 'true' || reduceMotion.matches) {
      $$('[data-reveal]', container).forEach(function (el) {
        el.classList.add('is-visible');
        el.dataset.revealReady = 'true';
      });
      return;
    }
    const observer = getRevealObserver();
    const items = $$('[data-reveal]', container).filter(function (el) {
      return !el.dataset.revealReady;
    });
    if (container instanceof Element && container.matches('[data-reveal]') && !container.dataset.revealReady) {
      items.push(container);
    }
    items.forEach(function (el) {
      el.dataset.revealReady = 'true';
      if (!observer) {
        el.classList.add('is-visible');
        return;
      }
      observer.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     Announcement bar
     ------------------------------------------------------------------------ */

  function initAnnouncement() {
    const bars = $$('[data-announcement-bar]');

    function updateHeight() {
      const bar = bars[0];
      const height = bar ? bar.offsetHeight : 0;
      root.style.setProperty('--announcement-height', height + 'px');
    }

    bars.forEach(function (bar) {
      const slides = $$('[data-announcement-slide]', bar);
      const dots = $$('[data-announcement-dot]', bar);
      if (slides.length < 2) return;

      const speed = parseInt(bar.dataset.rotateSpeed, 10) || 5000;
      let current = 0;
      let timer = null;
      let paused = false;

      function show(index) {
        current = (index + slides.length) % slides.length;
        slides.forEach(function (slide, i) {
          const active = i === current;
          slide.classList.toggle('is-active', active);
          if (active) slide.removeAttribute('aria-hidden');
          else slide.setAttribute('aria-hidden', 'true');
        });
        dots.forEach(function (dot, i) {
          const active = i === current;
          dot.classList.toggle('is-active', active);
          if (active) dot.setAttribute('aria-current', 'true');
          else dot.removeAttribute('aria-current');
        });
      }

      function start() {
        stop();
        timer = window.setInterval(function () {
          if (!paused && !doc.hidden) show(current + 1);
        }, speed);
      }

      function stop() {
        if (timer) window.clearInterval(timer);
        timer = null;
      }

      dots.forEach(function (dot) {
        dot.addEventListener('click', function () {
          show(parseInt(dot.dataset.announcementDot, 10) || 0);
          start();
        });
      });

      bar.addEventListener('mouseenter', function () {
        paused = true;
      });
      bar.addEventListener('mouseleave', function () {
        paused = false;
      });
      bar.addEventListener('focusin', function () {
        paused = true;
      });
      bar.addEventListener('focusout', function () {
        paused = false;
      });
      doc.addEventListener('visibilitychange', function () {
        if (doc.hidden) stop();
        else start();
      });

      start();
    });

    updateHeight();
    window.addEventListener('resize', updateHeight, { passive: true });
    if ('ResizeObserver' in window && bars[0]) {
      new ResizeObserver(updateHeight).observe(bars[0]);
    }
  }

  /* ------------------------------------------------------------------------
     Header, mega menu & mobile drawer
     ------------------------------------------------------------------------ */

  function initHeader() {
    const header = $('[data-header]');
    const menuDrawer = $('[data-menu-drawer]');

    if (header) {
      const wrapper = header.closest('.shopify-section') || header.parentElement;
      const isTransparent = header.dataset.transparent === 'true';
      const isSticky = header.dataset.sticky === 'true';
      wrapper.classList.add('is-ready');
      wrapper.classList.toggle('is-transparent', isTransparent);

      let ticking = false;

      function updateOnScroll() {
        ticking = false;
        const bar = $('[data-announcement-bar]');
        const barHeight = bar ? bar.offsetHeight : 0;
        const threshold = isTransparent ? barHeight + 4 : 10;
        const scrolled = window.scrollY > threshold;
        wrapper.classList.toggle('is-scrolled', scrolled);
        header.classList.toggle('is-scrolled', scrolled && (!isTransparent || isSticky));
      }

      window.addEventListener(
        'scroll',
        function () {
          if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(updateOnScroll);
          }
        },
        { passive: true }
      );
      updateOnScroll();

      const items = $$('[data-mega-item]', header);

      function closeAll(except) {
        items.forEach(function (item) {
          if (item === except) return;
          item.classList.remove('is-open');
          const trigger = $('[data-mega-trigger]', item);
          if (trigger) trigger.setAttribute('aria-expanded', 'false');
        });
      }

      function openItem(item) {
        closeAll(item);
        item.classList.add('is-open');
        const trigger = $('[data-mega-trigger]', item);
        if (trigger) trigger.setAttribute('aria-expanded', 'true');
      }

      function closeItem(item) {
        item.classList.remove('is-open');
        const trigger = $('[data-mega-trigger]', item);
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }

      items.forEach(function (item) {
        const trigger = $('[data-mega-trigger]', item);
        let leaveTimer = null;

        item.addEventListener('mouseenter', function () {
          window.clearTimeout(leaveTimer);
          openItem(item);
        });

        item.addEventListener('mouseleave', function () {
          window.clearTimeout(leaveTimer);
          leaveTimer = window.setTimeout(function () {
            if (!item.contains(doc.activeElement)) closeItem(item);
          }, 140);
        });

        item.addEventListener('focusin', function () {
          openItem(item);
        });

        item.addEventListener('focusout', function (event) {
          const next = event.relatedTarget;
          if (!next || !item.contains(next)) {
            window.setTimeout(function () {
              if (!item.contains(doc.activeElement)) closeItem(item);
            }, 0);
          }
        });

        if (trigger) {
          trigger.addEventListener('click', function (event) {
            if (trigger.getAttribute('href') === '#') {
              event.preventDefault();
              if (item.classList.contains('is-open')) closeItem(item);
              else openItem(item);
            }
          });

          trigger.addEventListener('keydown', function (event) {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              openItem(item);
              const firstLink = $('.mega-menu a', item);
              if (firstLink) firstLink.focus();
            }
          });
        }
      });

      doc.addEventListener('click', function (event) {
        if (!event.target.closest || !event.target.closest('[data-mega-item]')) closeAll(null);
      });

      doc.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          closeAll(null);
          const openItemEl = items.find(function (item) {
            return item.classList.contains('is-open');
          });
          if (openItemEl) {
            const trigger = $('[data-mega-trigger]', openItemEl);
            if (trigger) trigger.focus();
          }
        }
      });
    }

    const menuOpen = $('[data-menu-open]');
    const menuClose = $('[data-menu-close]');

    if (menuOpen && menuDrawer) {
      menuOpen.addEventListener('click', function () {
        openDialog(menuDrawer);
      });
    }

    if (menuClose && menuDrawer) {
      menuClose.addEventListener('click', function () {
        closeDialog(menuDrawer);
      });
    }

    if (menuDrawer) {
      menuDrawer.addEventListener('click', function (event) {
        const link = event.target.closest ? event.target.closest('a[href]') : null;
        if (link) closeDialog(menuDrawer);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Localization & address country selects
     ------------------------------------------------------------------------ */

  function initLocalization() {
    doc.addEventListener('change', function (event) {
      const select = event.target.closest ? event.target.closest('[data-localization-select]') : null;
      if (!select) return;
      const form = select.closest('form');
      if (form) form.submit();
    });
  }

  function initAddressCountries() {
    $$('select[data-address-country]').forEach(function (select) {
      const selected = select.dataset.default;
      if (!selected) return;
      const hasOption = Array.prototype.some.call(select.options, function (option) {
        return option.value === selected;
      });
      if (hasOption) select.value = selected;
    });
  }

  /* ------------------------------------------------------------------------
     Predictive search modal
     ------------------------------------------------------------------------ */

  function initSearch() {
    const modal = $('[data-search-modal]');
    if (!modal) return;

    const input = $('[data-search-input]', modal);
    const results = $('[data-predictive-results]', modal);
    const initial = $('[data-search-initial]', modal);
    const clearButton = $('[data-search-clear]', modal);
    const openButtons = $$('[data-search-open]');
    const closeButtons = $$('[data-search-close]', modal);

    if (!input || !results) return;

    let debounceTimer = null;
    let controller = null;
    let lastQuery = '';

    function setExpanded(expanded) {
      input.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }

    function resetSearch() {
      window.clearTimeout(debounceTimer);
      if (controller) controller.abort();
      controller = null;
      lastQuery = '';
      results.innerHTML = '';
      setExpanded(false);
      if (initial) initial.hidden = false;
      if (clearButton) clearButton.hidden = true;
    }

    function showInitial() {
      results.innerHTML = '';
      setExpanded(false);
      if (initial) initial.hidden = false;
      if (clearButton) clearButton.hidden = !input.value;
    }

    async function runSearch(query) {
      if (controller) controller.abort();
      controller = new AbortController();
      lastQuery = query;

      if (initial) initial.hidden = true;
      results.innerHTML = '<div class="quick-view-loading">' + (strings.loading || 'Loading') + '…</div>';
      setExpanded(true);

      const params = new URLSearchParams({
        q: query,
        section_id: 'predictive-search',
        'resources[type]': 'product,collection,article,page',
        'resources[limit]': '6',
        'resources[options][unavailable_products]': 'last',
        'resources[options][fields]': 'title,product_type,vendor,handle,tag,variants.title,variants.sku',
      });

      try {
        const response = await fetch(searchSuggestUrl + '?' + params.toString(), {
          signal: controller.signal,
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
        });
        if (!response.ok) throw new Error('Search request failed');
        const html = await response.text();
        if (query !== lastQuery) return;
        const parsed = parseHTML(html);
        const content = parsed.querySelector('.predictive-search__results');
        results.innerHTML = content ? content.outerHTML : '';
        if (!results.innerHTML.trim()) {
          results.innerHTML =
            '<div class="predictive-search__empty"><p class="predictive-search__empty-title">' +
            (strings.noResults || 'No results found') +
            '</p></div>';
        }
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        results.innerHTML =
          '<div class="predictive-search__empty"><p class="predictive-search__empty-title">' +
          (strings.noResults || 'No results found') +
          '</p></div>';
      }
    }

    function handleInput() {
      const query = input.value.trim();
      if (clearButton) clearButton.hidden = !input.value;
      window.clearTimeout(debounceTimer);

      if (query.length < 2) {
        resetSearch();
        if (clearButton) clearButton.hidden = !input.value;
        return;
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        debounceTimer = window.setTimeout(function () {
          runSearch(query);
        }, 180);
      } else {
        debounceTimer = window.setTimeout(function () {
          runSearch(query);
        }, 240);
      }
    }

    input.addEventListener('input', handleInput);

    input.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') {
        const first = $('a', results);
        if (first) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    results.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const links = $$('a', results);
      const index = links.indexOf(doc.activeElement);
      if (index === -1) return;
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
      if (links[next]) links[next].focus();
      else if (next < 0) input.focus();
    });

    if (clearButton) {
      clearButton.addEventListener('click', function () {
        input.value = '';
        resetSearch();
        input.focus();
      });
    }

    openButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        const menuDrawer = $('[data-menu-drawer]');
        if (menuDrawer && menuDrawer.open) closeDialog(menuDrawer);
        openDialog(modal);
        window.setTimeout(function () {
          input.focus();
          if (input.value.trim().length >= 2) handleInput();
        }, 60);
      });
    });

    closeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        closeDialog(modal);
      });
    });

    modal.addEventListener('close', function () {
      input.value = '';
      resetSearch();
    });
  }

  /* ------------------------------------------------------------------------
     Cart drawer & cart page (Section Rendering API)
     ------------------------------------------------------------------------ */

  let cartDialogEl = null;

  function getCartDialog() {
    if (!cartDialogEl || !doc.body.contains(cartDialogEl)) {
      cartDialogEl = $('[data-cart-drawer]');
    }
    return cartDialogEl;
  }

  function updateCartCount(count) {
    $$('[data-cart-count]').forEach(function (el) {
      el.textContent = String(count);
      el.hidden = Number(count) === 0;
    });
  }

  async function refreshCart(options) {
    const opts = options || {};
    const dialog = getCartDialog();
    let count = null;

    try {
      const response = await fetch(cartUrl + '?section_id=cart-drawer', {
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
      if (response.ok) {
        const html = await response.text();
        const parsed = parseHTML(html);
        const freshDialog = parsed.querySelector('[data-cart-drawer]');

        if (freshDialog && dialog) {
          const freshBody = $('[data-cart-drawer-body]', freshDialog);
          const freshFooter = $('[data-cart-drawer-footer]', freshDialog);
          const freshTitle = $('.cart-drawer__title', freshDialog);
          const body = $('[data-cart-drawer-body]', dialog);
          const footer = $('[data-cart-drawer-footer]', dialog);
          const title = $('.cart-drawer__title', dialog);

          if (freshBody && body) body.innerHTML = freshBody.innerHTML;
          if (freshFooter && footer) footer.innerHTML = freshFooter.innerHTML;
          if (freshTitle && title) title.textContent = freshTitle.textContent;
          dialog.classList.toggle('is-empty', freshDialog.classList.contains('is-empty'));
          dialog.dataset.cartItemCount = freshDialog.dataset.cartItemCount || '0';
          count = Number(freshDialog.dataset.cartItemCount || 0);
          updateCartCount(count);
        }
      }
    } catch (error) {
      console.warn('[Elan] Cart drawer refresh failed', error);
    }

    if (count === null) {
      try {
        const cart = await fetch(cartUrl + '.js', { headers: { Accept: 'application/json' } }).then(function (r) {
          return r.json();
        });
        count = Number(cart.item_count || 0);
        updateCartCount(count);
      } catch (error) {
        count = null;
      }
    }

    const cartPage = $('[data-cart-page]');
    if (cartPage) {
      const sectionId = cartPage.dataset.sectionId;
      if (sectionId) {
        try {
          const pageResponse = await fetch(cartUrl + '?section_id=' + encodeURIComponent(sectionId), {
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
          });
          if (pageResponse.ok) {
            const pageHtml = await pageResponse.text();
            const parsedPage = parseHTML(pageHtml);
            const currentWrapper = doc.getElementById('shopify-section-' + sectionId);
            const freshWrapper = parsedPage.getElementById('shopify-section-' + sectionId);
            if (currentWrapper && freshWrapper) {
              currentWrapper.innerHTML = freshWrapper.innerHTML;
              initReveals(currentWrapper);
              initAddressCountries();
            } else {
              const freshSection = parsedPage.querySelector('[data-cart-page]');
              if (freshSection && cartPage.parentNode) {
                cartPage.replaceWith(freshSection);
                initReveals(freshSection);
              }
            }
          }
        } catch (error) {
          console.warn('[Elan] Cart page refresh failed', error);
        }
      }
    }

    if (opts.open) openCartDrawer();
    return count;
  }

  function openCartDrawer() {
    if (doc.body.dataset.cartType !== 'drawer') return false;
    const dialog = getCartDialog();
    if (!dialog) return false;
    openDialog(dialog);
    return true;
  }

  async function addToCart(items) {
    let response;
    try {
      response = await fetch(cartAddUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items: items }),
      });
    } catch (error) {
      throw new Error(strings.addToCartError || 'Something went wrong. Please try again.');
    }

    let data = null;
    try {
      data = await response.json();
    } catch (error) {
      data = null;
    }

    if (!response.ok) {
      const message = (data && (data.description || data.message)) || strings.addToCartError || 'Something went wrong.';
      throw new Error(message);
    }

    return data;
  }

  async function changeCartLine(line, quantity) {
    try {
      const dialog = getCartDialog();
      const wasOpen = dialog && dialog.open;
      const response = await fetch(cartChangeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ line: Number(line), quantity: Number(quantity) }),
      });
      if (!response.ok) throw new Error('Cart update failed');
      await refreshCart({ open: Boolean(wasOpen) });
    } catch (error) {
      console.warn('[Elan] Cart update failed', error);
      showToast(strings.addToCartError || 'Something went wrong. Please try again.');
      await refreshCart({ open: false });
    }
  }

  function initCart() {
    doc.addEventListener('click', function (event) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const openButton = target.closest('[data-cart-drawer-open]');
      if (openButton) {
        if (!openCartDrawer() && openButton.tagName !== 'A') {
          window.location.href = cartUrl;
        }
        return;
      }

      const closeButton = target.closest('[data-cart-drawer-close]');
      if (closeButton) {
        const dialog = getCartDialog();
        if (dialog && dialog.open) closeDialog(dialog);
        return;
      }

      const qtyButton = target.closest('[data-qty-minus], [data-qty-plus]');
      if (qtyButton) {
        const quantityWrap = qtyButton.closest('[data-quantity]');
        if (!quantityWrap) return;

        const isCart = quantityWrap.closest('[data-cart-line]');
        const input = isCart ? $('[data-cart-qty-input]', quantityWrap) : $('[data-qty-input]', quantityWrap);
        if (!input) return;

        const current = parseInt(input.value, 10) || 0;
        const next = current + (qtyButton.matches('[data-qty-plus]') ? 1 : -1);

        if (isCart) {
          const line = isCart.dataset.line;
          const clamped = Math.max(0, next);
          if (clamped === current) return;
          input.value = clamped;
          changeCartLine(line, clamped);
        } else {
          const clamped = Math.max(1, next);
          input.value = clamped;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return;
      }

      const removeButton = target.closest('[data-cart-remove]');
      if (removeButton) {
        const lineEl = removeButton.closest('[data-cart-line]');
        if (lineEl) changeCartLine(lineEl.dataset.line, 0);
        return;
      }

      const quickAddButton = target.closest('[data-quick-add]');
      if (quickAddButton) {
        event.preventDefault();
        quickAdd(quickAddButton);
      }
    });

    doc.addEventListener('change', async function (event) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      if (target.matches('[data-cart-qty-input]')) {
        const lineEl = target.closest('[data-cart-line]');
        if (lineEl) {
          const quantity = Math.max(0, parseInt(target.value, 10) || 0);
          changeCartLine(lineEl.dataset.line, quantity);
        }
        return;
      }

      if (target.matches('[data-cart-note]')) {
        try {
          await fetch(cartUpdateUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ note: target.value }),
          });
        } catch (error) {
          showToast(strings.addToCartError || 'Something went wrong. Please try again.');
        }
      }
    });
  }

  async function quickAdd(button) {
    const variantId = Number(button.dataset.quickAdd);
    if (!variantId || button.dataset.busy === 'true') return;

    const originalHtml = button.innerHTML;
    const originalDisabled = button.disabled;
    button.dataset.busy = 'true';
    button.classList.add('is-loading');
    button.disabled = true;
    if (button.dataset.quickAddLabel) {
      button.textContent = strings.adding || 'Adding…';
    }

    try {
      await addToCart([{ id: variantId, quantity: 1 }]);
      await refreshCart({ open: false });
      button.classList.remove('is-loading');
      button.classList.add('is-added');
      button.textContent = strings.addedToCart || 'Added';
      const opened = openCartDrawer();
      if (!opened) showToast(strings.addedToCart || 'Added to bag');
      window.setTimeout(function () {
        button.innerHTML = originalHtml;
        button.classList.remove('is-added');
        button.disabled = originalDisabled;
        button.dataset.busy = 'false';
      }, 1600);
    } catch (error) {
      button.innerHTML = originalHtml;
      button.classList.remove('is-loading');
      button.disabled = originalDisabled;
      button.dataset.busy = 'false';
      showToast(error.message || strings.addToCartError || 'Something went wrong. Please try again.');
    }
  }

  /* ------------------------------------------------------------------------
     Product gallery, variant picker, add to cart, sticky bar
     ------------------------------------------------------------------------ */

  function createGallery(galleryEl) {
    const slides = $$('[data-media-id]', galleryEl);
    const thumbs = $$('[data-media-target]', galleryEl);
    const prevButton = $('[data-gallery-prev]', galleryEl);
    const nextButton = $('[data-gallery-next]', galleryEl);
    const counter = $('[data-gallery-counter]', galleryEl);
    const stage = $('[data-gallery-stage]', galleryEl);
    const thumbsWrap = $('[data-gallery-thumbs]', galleryEl);
    let activeIndex = Math.max(
      0,
      slides.findIndex(function (slide) {
        return slide.classList.contains('is-active');
      })
    );

    function pauseVideos(exceptSlide) {
      $$('video', galleryEl).forEach(function (video) {
        if (exceptSlide && exceptSlide.contains(video)) return;
        if (!video.paused) video.pause();
      });
    }

    function setActiveByIndex(index, options) {
      if (!slides.length) return;
      const opts = options || {};
      activeIndex = ((index % slides.length) + slides.length) % slides.length;
      const activeSlide = slides[activeIndex];
      const activeId = activeSlide.dataset.mediaId;

      slides.forEach(function (slide, i) {
        slide.classList.toggle('is-active', i === activeIndex);
      });
      pauseVideos(activeSlide);

      thumbs.forEach(function (thumb) {
        const active = thumb.dataset.mediaTarget === activeId;
        thumb.classList.toggle('is-active', active);
        thumb.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (counter) {
        const padIndex = function (value) {
          return value < 10 ? '0' + value : String(value);
        };
        counter.textContent = padIndex(activeIndex + 1) + ' / ' + padIndex(slides.length);
      }

      galleryEl.style.setProperty('--gallery-progress', String((activeIndex + 1) / slides.length));

      if (opts.scrollThumb && thumbsWrap) {
        const activeThumb = thumbs.find(function (thumb) {
          return thumb.dataset.mediaTarget === activeId;
        });
        if (activeThumb && thumbsWrap.scrollWidth > thumbsWrap.clientWidth + 4) {
          const left = activeThumb.offsetLeft - (thumbsWrap.clientWidth - activeThumb.clientWidth) / 2;
          thumbsWrap.scrollTo({ left: Math.max(0, left), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        } else if (activeThumb && thumbsWrap.scrollHeight > thumbsWrap.clientHeight + 4) {
          const top = activeThumb.offsetTop - (thumbsWrap.clientHeight - activeThumb.clientHeight) / 2;
          thumbsWrap.scrollTo({ top: Math.max(0, top), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        }
      }
    }

    function setActiveById(id, options) {
      if (!id) return false;
      const index = slides.findIndex(function (slide) {
        return String(slide.dataset.mediaId) === String(id);
      });
      if (index === -1) return false;
      setActiveByIndex(index, options);
      return true;
    }

    function next() {
      setActiveByIndex(activeIndex + 1, { scrollThumb: true });
    }

    function prev() {
      setActiveByIndex(activeIndex - 1, { scrollThumb: true });
    }

    thumbs.forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        setActiveById(thumb.dataset.mediaTarget, { scrollThumb: false });
      });
    });

    if (prevButton) prevButton.addEventListener('click', prev);
    if (nextButton) nextButton.addEventListener('click', next);

    if (stage) {
      let touchStartX = 0;
      let touchStartY = 0;

      stage.addEventListener(
        'touchstart',
        function (event) {
          if (event.touches.length !== 1) return;
          touchStartX = event.touches[0].clientX;
          touchStartY = event.touches[0].clientY;
        },
        { passive: true }
      );

      stage.addEventListener(
        'touchend',
        function (event) {
          if (!event.changedTouches.length || slides.length < 2) return;
          const deltaX = event.changedTouches[0].clientX - touchStartX;
          const deltaY = event.changedTouches[0].clientY - touchStartY;
          if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
            if (deltaX < 0) next();
            else prev();
          }
        },
        { passive: true }
      );
    }

    galleryEl.addEventListener('keydown', function (event) {
      if (slides.length < 2) return;
      const target = event.target;
      if (target && target.matches && target.matches('input, textarea, select')) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        prev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        next();
      }
    });

    if (slides.length) setActiveByIndex(activeIndex);

    return { setActiveById: setActiveById, setActiveByIndex: setActiveByIndex, next: next, prev: prev };
  }

  function priceTextFromHtml(html) {
    const holder = doc.createElement('template');
    holder.innerHTML = html || '';
    const current = holder.content.querySelector('.price__current');
    return current ? current.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function initProduct(productRoot) {
    if (!productRoot || productRoot.dataset.productInitialized === 'true') return;
    productRoot.dataset.productInitialized = 'true';

    const productPageSection = productRoot.closest('.product-page');
    const variantsScript =
      $('[data-variants]', productRoot) || (productPageSection ? $('[data-variants]', productPageSection) : null);
    let variants = [];
    if (variantsScript) {
      try {
        variants = JSON.parse(variantsScript.textContent);
      } catch (error) {
        variants = [];
      }
    }
    if (!Array.isArray(variants) || variants.length === 0) return;

    const isQuickView = Boolean(productRoot.closest('dialog'));
    const form = $('[data-product-form]', productRoot);
    const idInput = $('[data-variant-id]', productRoot);
    const priceTarget = $('[data-price-target]', productRoot);
    const picker = $('[data-variant-picker]', productRoot);
    const statusEl = $('[data-variant-status]', productRoot);
    const statusText = $('[data-variant-status-text]', productRoot);
    const skuWrap = $('[data-sku-wrap]', productRoot);
    const skuValue = $('[data-sku]', productRoot);
    const submitButton = form ? $('[data-add-to-cart]', form) : null;
    const submitText = submitButton ? $('[data-add-to-cart-text]', submitButton) : null;
    const buttonPrice = submitButton ? $('[data-button-price]', submitButton) : null;
    const dynamicCheckout = $('[data-dynamic-checkout]', productRoot);
    const errorEl = $('[data-product-error]', productRoot);
    const pageSection = !isQuickView ? productRoot.closest('.product-page') : null;
    const sticky = pageSection ? $('[data-sticky-atc]', pageSection) : null;
    const galleryEl = $('[data-product-gallery]', productRoot);
    const gallery = galleryEl ? createGallery(galleryEl) : null;
    const addLabel = productRoot.dataset.addLabel || strings.addToBag || 'Add to bag';
    const hasOptionButtons = picker ? $$('[data-option-value]', picker).length > 0 : false;
    const defaultTitleOnly =
      variants.length === 1 && variants[0].options.length === 1 && variants[0].options[0] === 'Default Title';

    let currentVariant =
      variants.find(function (variant) {
        return idInput && String(variant.id) === String(idInput.value);
      }) ||
      variants.find(function (variant) {
        return variant.available;
      }) ||
      variants[0];
    let selectedOptions = currentVariant.options.slice();

    function getOptionButtons(position) {
      if (!picker) return [];
      return $$('[data-option-position="' + position + '"]', picker);
    }

    function getSelectedValueLabel(index) {
      if (!picker) return null;
      return $('[data-selected-value="' + index + '"]', picker);
    }

    function variantMatches(variant, optionIndex, optionValue) {
      return variant.options.every(function (option, index) {
        return index === optionIndex ? option === optionValue : option === selectedOptions[index];
      });
    }

    function isLowStock(variant) {
      return (
        variant.available &&
        variant.inventory_management === 'shopify' &&
        Number(variant.inventory_quantity) > 0 &&
        Number(variant.inventory_quantity) <= 5 &&
        variant.inventory_policy === 'deny'
      );
    }

    function updateSticky(variant) {
      if (!sticky) return;
      const stickyPrice = $('[data-sticky-price]', sticky);
      const stickyButton = $('[data-sticky-atc-submit]', sticky);
      const stickyButtonText = $('[data-sticky-atc-text]', sticky);
      const stickyButtonPrice = $('[data-sticky-button-price]', sticky);
      const stickyVariant = $('[data-sticky-variant]', sticky);
      const stickyImage = $('[data-sticky-image]', sticky);

      if (stickyPrice) stickyPrice.innerHTML = variant.price_html;
      if (stickyButton) stickyButton.disabled = !variant.available;
      if (stickyButtonText) stickyButtonText.textContent = variant.available ? addLabel : strings.soldOut || 'Sold out';
      if (stickyButtonPrice) stickyButtonPrice.textContent = priceTextFromHtml(variant.price_html);

      if (stickyVariant) {
        if (defaultTitleOnly) {
          stickyVariant.hidden = true;
          stickyVariant.textContent = '';
        } else {
          stickyVariant.hidden = false;
          stickyVariant.textContent = variant.options.join(' / ');
        }
      }

      if (stickyImage && variant.image) stickyImage.src = variant.image;
    }

    function updateUI(options) {
      const opts = options || {};

      if (idInput) idInput.value = currentVariant.id;

      if (hasOptionButtons && picker) {
        currentVariant.options.forEach(function (value, optionIndex) {
          const label = getSelectedValueLabel(optionIndex);
          if (label) label.textContent = value;

          getOptionButtons(optionIndex + 1).forEach(function (button) {
            const buttonValue = button.dataset.optionValue;
            const isSelected = buttonValue === value;
            const matching = variants.filter(function (variant) {
              return variantMatches(variant, optionIndex, buttonValue);
            });
            const hasAvailable = matching.some(function (variant) {
              return variant.available;
            });

            button.classList.toggle('is-selected', isSelected);
            button.setAttribute('aria-checked', isSelected ? 'true' : 'false');
            button.classList.toggle('is-unavailable', !hasAvailable && !isSelected);
            button.disabled = !hasAvailable && !isSelected;
          });
        });
      }

      if (priceTarget) priceTarget.innerHTML = currentVariant.price_html;
      if (skuWrap) {
        skuWrap.hidden = !currentVariant.sku;
        if (skuValue) skuValue.textContent = currentVariant.sku || '';
      }

      if (statusEl) {
        let state = 'in-stock';
        let text = strings.inStock || 'In stock — ready to ship';
        if (!currentVariant.available) {
          state = 'sold-out';
          text = strings.soldOut || 'Sold out';
        } else if (isLowStock(currentVariant)) {
          state = 'low-stock';
          text = strings.lowStock || 'Only a few left';
        }
        statusEl.classList.remove('variant-status--in-stock', 'variant-status--low-stock', 'variant-status--sold-out');
        statusEl.classList.add('variant-status--' + state);
        if (statusText) statusText.textContent = text;
      }

      if (submitButton) {
        submitButton.disabled = !currentVariant.available;
        submitButton.classList.remove('is-loading');
      }
      if (submitText) {
        submitText.textContent = currentVariant.available ? addLabel : strings.soldOut || 'Sold out';
      }
      if (buttonPrice) buttonPrice.textContent = priceTextFromHtml(currentVariant.price_html);
      if (dynamicCheckout) dynamicCheckout.hidden = !currentVariant.available;

      updateSticky(currentVariant);

      if (opts.updateMedia !== false && gallery && currentVariant.media_id) {
        gallery.setActiveById(currentVariant.media_id, { scrollThumb: true });
      }

      if (opts.updateUrl !== false && !isQuickView) {
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('variant', currentVariant.id);
          window.history.replaceState({}, '', url.toString());
        } catch (error) {
          /* ignore */
        }
      }
    }

    if (picker) {
      picker.addEventListener('click', function (event) {
        const button = event.target.closest ? event.target.closest('[data-option-value]') : null;
        if (!button || button.disabled) return;

        const optionIndex = Number(button.dataset.optionPosition) - 1;
        const value = button.dataset.optionValue;
        if (optionIndex < 0) return;

        const candidate = selectedOptions.slice();
        candidate[optionIndex] = value;

        let nextVariant = variants.find(function (variant) {
          return (
            variant.available &&
            variant.options.every(function (option, index) {
              return option === candidate[index];
            })
          );
        });

        if (!nextVariant) {
          nextVariant = variants.find(function (variant) {
            return (
              variant.available &&
              variant.options.every(function (option, index) {
                return index === optionIndex ? option === value : option === selectedOptions[index];
              })
            );
          });
        }

        if (!nextVariant) {
          nextVariant = variants.find(function (variant) {
            return variant.options[optionIndex] === value;
          });
        }

        if (!nextVariant) return;

        currentVariant = nextVariant;
        selectedOptions = currentVariant.options.slice();
        if (errorEl) errorEl.hidden = true;
        updateUI({ updateMedia: true });
      });
    }

    if (form) {
      form.addEventListener('change', function (event) {
        if (event.target && event.target.matches && event.target.matches('[data-qty-input]')) {
          const value = parseInt(event.target.value, 10);
          if (!value || value < 1) event.target.value = 1;
        }
      });
    }

    if (gallery && currentVariant.media_id) {
      gallery.setActiveById(currentVariant.media_id);
    }

    updateUI({ updateMedia: false, updateUrl: false });
    productRoot._currentVariant = function () {
      return currentVariant;
    };

    if (sticky && !sticky.dataset.observed) {
      sticky.dataset.observed = 'true';
      const mainButton = $('[data-main-atc]', productRoot);
      if (mainButton && 'IntersectionObserver' in window) {
        const stickyObserver = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              const pastMainButton = !entry.isIntersecting && entry.boundingClientRect.top < 0;
              sticky.classList.toggle('is-visible', pastMainButton);
              sticky.setAttribute('aria-hidden', pastMainButton ? 'false' : 'true');
            });
          },
          { threshold: 0, rootMargin: '-8% 0px 0px 0px' }
        );
        stickyObserver.observe(mainButton);
      }

      const stickyButton = $('[data-sticky-atc-submit]', sticky);
      if (stickyButton) {
        stickyButton.addEventListener('click', function () {
          const targetForm = $('[data-product-form]', productRoot);
          if (!targetForm) return;
          if (typeof targetForm.requestSubmit === 'function') targetForm.requestSubmit();
          else targetForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        });
      }
    }
  }

  function initAllProducts() {
    $$('[data-product-root]').forEach(function (productRoot) {
      initProduct(productRoot);
    });
  }

  function initProductSubmit() {
    doc.addEventListener('submit', async function (event) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.matches('[data-product-form]')) return;
      event.preventDefault();

      const productRoot = form.closest('[data-product-root]');
      if (!productRoot) return;
      if (form.dataset.submitting === 'true') return;

      const idInput = $('[data-variant-id]', form);
      const quantityInput = $('input[name="quantity"]', form);
      const submitButton = $('[data-add-to-cart]', form);
      const submitText = submitButton ? $('[data-add-to-cart-text]', submitButton) : null;
      const errorEl = $('[data-product-error]', form);
      const variantId = idInput ? Number(idInput.value) : 0;
      const quantity = Math.max(1, parseInt(quantityInput ? quantityInput.value : '1', 10) || 1);

      if (!variantId) return;

      const addLabel = productRoot.dataset.addLabel || strings.addToBag || 'Add to bag';
      form.dataset.submitting = 'true';
      if (errorEl) {
        errorEl.hidden = true;
        errorEl.textContent = '';
      }
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.classList.add('is-loading');
      }
      if (submitText) submitText.textContent = strings.adding || 'Adding…';

      try {
        await addToCart([{ id: variantId, quantity: quantity }]);
        const quickViewDialog = productRoot.closest('dialog');
        if (quickViewDialog && quickViewDialog.open) closeDialog(quickViewDialog);
        await refreshCart({ open: false });

        if (submitText) submitText.textContent = strings.addedToCart || 'Added';
        const opened = openCartDrawer();
        if (!opened) showToast(strings.addedToCart || 'Added to bag');

        window.setTimeout(function () {
          form.dataset.submitting = 'false';
          if (!submitButton) return;
          submitButton.classList.remove('is-loading');
          const variantGetter = productRoot._currentVariant;
          const variant = variantGetter ? variantGetter() : null;
          submitButton.disabled = variant ? !variant.available : false;
          if (submitText) submitText.textContent = variant && !variant.available ? strings.soldOut || 'Sold out' : addLabel;
        }, 1200);
      } catch (error) {
        form.dataset.submitting = 'false';
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.classList.remove('is-loading');
        }
        if (submitText) submitText.textContent = addLabel;
        if (errorEl) {
          errorEl.textContent = error.message || strings.addToCartError || 'Something went wrong. Please try again.';
          errorEl.hidden = false;
        } else {
          showToast(error.message || strings.addToCartError || 'Something went wrong. Please try again.');
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Quick view
     ------------------------------------------------------------------------ */

  function initQuickView() {
    const dialog = $('[data-quick-view-modal]');
    if (!dialog) return;
    const content = $('[data-quick-view-content]', dialog);
    const closeButtons = $$('[data-quick-view-close]', dialog);
    const cache = new Map();

    closeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        closeDialog(dialog);
      });
    });

    dialog.addEventListener('close', function () {
      if (content) content.innerHTML = '';
    });

    async function openQuickView(url) {
      if (!content) return;
      content.innerHTML = '<div class="quick-view-loading">' + (strings.loading || 'Loading') + '…</div>';
      openDialog(dialog);

      try {
        let html = cache.get(url);
        if (!html) {
          const response = await fetch(url + (url.indexOf('?') > -1 ? '&' : '?') + 'view=quick-view', {
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
          });
          if (!response.ok) throw new Error('Quick view request failed');
          const pageHtml = await response.text();
          const parsed = parseHTML(pageHtml);
          const quickView = parsed.querySelector('.quick-view');
          if (!quickView) throw new Error('Quick view markup missing');
          html = quickView.outerHTML;
          cache.set(url, html);
        }

        const holder = doc.createElement('div');
        holder.innerHTML = html;
        const fresh = holder.firstElementChild;
        content.innerHTML = '';
        content.appendChild(fresh);
        initProduct(fresh);
      } catch (error) {
        content.innerHTML = '<div class="quick-view-loading">' + (strings.quickViewError || 'Unable to load product.') + '</div>';
      }
    }

    doc.addEventListener('click', function (event) {
      const trigger = event.target.closest ? event.target.closest('[data-quick-view]') : null;
      if (!trigger) return;
      const url = trigger.dataset.productUrl;
      if (!url) return;
      event.preventDefault();
      openQuickView(url);
    });
  }

  /* ------------------------------------------------------------------------
     Zoom modal
     ------------------------------------------------------------------------ */

  function initZoom() {
    const dialog = $('[data-zoom-modal]');
    if (!dialog) return;
    const image = $('[data-zoom-image]', dialog);

    doc.addEventListener('click', function (event) {
      const trigger = event.target.closest ? event.target.closest('[data-zoom]') : null;
      if (!trigger) return;
      if (image) {
        image.src = trigger.dataset.zoomSrc || '';
        image.alt = trigger.dataset.zoomAlt || '';
      }
      openDialog(dialog);
    });

    $$('[data-zoom-close]', dialog).forEach(function (button) {
      button.addEventListener('click', function () {
        closeDialog(dialog);
      });
    });

    dialog.addEventListener('close', function () {
      if (image) {
        image.removeAttribute('src');
        image.alt = '';
      }
    });
  }

  /* ------------------------------------------------------------------------
     Size guide
     ------------------------------------------------------------------------ */

  function initSizeGuide() {
    doc.addEventListener('click', function (event) {
      const opener = event.target.closest ? event.target.closest('[data-size-guide-open]') : null;
      if (opener) {
        const target = doc.getElementById(opener.dataset.sizeGuideTarget);
        if (target) openDialog(target);
        return;
      }

      const closer = event.target.closest ? event.target.closest('[data-size-guide-close]') : null;
      if (closer) {
        const dialog = closer.closest('dialog');
        if (dialog) closeDialog(dialog);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Product recommendations & recently viewed
     ------------------------------------------------------------------------ */

  async function initRecommendations() {
    const sections = $$('[data-recommendations]');
    await Promise.all(
      sections.map(async function (section) {
        const url = section.dataset.url;
        const sectionId = section.dataset.sectionId;
        const productId = section.dataset.productId;
        const intent = section.dataset.intent || 'related';
        const limit = section.dataset.limit || '4';
        if (!url || !sectionId || !productId) return;

        try {
          const separator = url.indexOf('?') > -1 ? '&' : '?';
          const endpoint =
            url +
            separator +
            'section_id=' +
            encodeURIComponent(sectionId) +
            '&product_id=' +
            encodeURIComponent(productId) +
            '&limit=' +
            encodeURIComponent(limit) +
            '&intent=' +
            encodeURIComponent(intent);

          const response = await fetch(endpoint, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
          if (!response.ok) return;
          const html = await response.text();
          const parsed = parseHTML(html);
          const fresh = parsed.querySelector('[data-recommendations]');
          if (!fresh) return;
          const inner = fresh.innerHTML.trim();
          if (!inner) {
            section.hidden = true;
            return;
          }
          section.innerHTML = inner;
          section.hidden = false;
          initReveals(section);
        } catch (error) {
          section.hidden = true;
        }
      })
    );
  }

  function initRecentlyViewed() {
    const STORAGE_KEY = 'elan:recently-viewed';
    const cardCache = new Map();

    function getRecent() {
      try {
        const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(stored) ? stored.filter(function (item) {
          return typeof item === 'string' && item;
        }) : [];
      } catch (error) {
        return [];
      }
    }

    function saveRecent(list) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 12)));
      } catch (error) {
        /* storage unavailable */
      }
    }

    function recordViewed(handle) {
      if (!handle) return;
      const list = getRecent().filter(function (item) {
        return item !== handle;
      });
      list.unshift(handle);
      saveRecent(list);
    }

    async function fetchCard(handle) {
      if (cardCache.has(handle)) return cardCache.get(handle);
      const response = await fetch(rootUrl + 'products/' + encodeURIComponent(handle) + '?view=card', {
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
      if (!response.ok) throw new Error('Card request failed');
      const html = await response.text();
      const parsed = parseHTML(html);
      const card = parsed.querySelector('[data-product-card]');
      if (!card) throw new Error('Card markup missing');
      const cardHtml = card.outerHTML;
      cardCache.set(handle, cardHtml);
      return cardHtml;
    }

    const sections = $$('[data-recently-viewed]');
    if (!sections.length) {
      return { recordViewed: recordViewed };
    }

    const recentSnapshot = getRecent();

    sections.forEach(async function (section) {
      const grid = $('[data-recently-viewed-grid]', section);
      if (!grid) return;
      const exclude = section.dataset.exclude || '';
      const max = parseInt(section.dataset.max, 10) || 4;
      const handles = recentSnapshot
        .filter(function (handle) {
          return handle !== exclude;
        })
        .slice(0, max);

      if (!handles.length) {
        section.hidden = true;
        return;
      }

      const results = await Promise.allSettled(handles.map(fetchCard));
      const cards = results
        .filter(function (result) {
          return result.status === 'fulfilled';
        })
        .map(function (result) {
          return result.value;
        });

      if (!cards.length) {
        section.hidden = true;
        return;
      }

      grid.innerHTML = cards.join('');
      section.hidden = false;
    });

    return { recordViewed: recordViewed };
  }

  /* ------------------------------------------------------------------------
     Collection facets
     ------------------------------------------------------------------------ */

  function initFacets() {
    const form = $('[data-facets-form]');
    if (!form) return;

    const sidebar = $('[data-facets-sidebar]', form);
    const overlayEl = $('.facets__overlay', form);
    const openButton = $('[data-filter-open]', form);
    const desktopQuery = window.matchMedia('(min-width: 1024px)');

    function openFilters() {
      if (!sidebar) return;
      sidebar.classList.add('is-open');
      if (overlayEl) overlayEl.hidden = false;
      const closeButton = $('.facets__close', sidebar);
      if (closeButton) closeButton.focus();
    }

    function closeFilters() {
      if (!sidebar) return;
      sidebar.classList.remove('is-open');
      if (overlayEl) overlayEl.hidden = true;
    }

    if (openButton) openButton.addEventListener('click', openFilters);
    if (overlayEl) overlayEl.addEventListener('click', closeFilters);

    $$('[data-filter-close]', form).forEach(function (button) {
      if (button !== overlayEl) button.addEventListener('click', closeFilters);
    });

    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeFilters();
    });

    form.addEventListener('change', function (event) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.matches('select[data-auto-submit]')) {
        if (typeof form.requestSubmit === 'function') form.requestSubmit();
        else form.submit();
        return;
      }
      if (target.matches('input[data-auto-submit]') && desktopQuery.matches) {
        if (typeof form.requestSubmit === 'function') form.requestSubmit();
        else form.submit();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Carousels
     ------------------------------------------------------------------------ */

  function initCarousels() {
    $$('[data-carousel]').forEach(function (carousel) {
      const track = $('[data-carousel-track]', carousel);
      const prev = $('[data-carousel-prev]', carousel);
      const next = $('[data-carousel-next]', carousel);
      if (!track) return;

      function updateButtons() {
        const maxScroll = track.scrollWidth - track.clientWidth;
        if (prev) prev.disabled = track.scrollLeft <= 4;
        if (next) next.disabled = track.scrollLeft >= maxScroll - 4;
      }

      function scrollByDirection(direction) {
        const amount = Math.max(240, track.clientWidth * 0.82);
        track.scrollBy({ left: direction * amount, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }

      if (prev) {
        prev.addEventListener('click', function () {
          scrollByDirection(-1);
        });
      }
      if (next) {
        next.addEventListener('click', function () {
          scrollByDirection(1);
        });
      }

      let raf = null;
      track.addEventListener(
        'scroll',
        function () {
          if (raf) return;
          raf = window.requestAnimationFrame(function () {
            raf = null;
            updateButtons();
          });
        },
        { passive: true }
      );
      window.addEventListener('resize', updateButtons, { passive: true });
      updateButtons();
    });
  }

  /* ------------------------------------------------------------------------
     Hotspots, sharing, account helpers
     ------------------------------------------------------------------------ */

  function initHotspots() {
    const hotspots = $$('[data-hotspot]');
    if (!hotspots.length) return;

    hotspots.forEach(function (hotspot) {
      hotspot.addEventListener('toggle', function () {
        if (hotspot.open) {
          hotspots.forEach(function (other) {
            if (other !== hotspot && other.open) other.open = false;
          });
        }
      });
    });

    doc.addEventListener('click', function (event) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const closeButton = target.closest('[data-hotspot-close]');
      if (closeButton) {
        const details = closeButton.closest('[data-hotspot]');
        if (details) details.open = false;
        return;
      }

      if (target.closest('[data-quick-add]')) {
        const inside = target.closest('[data-hotspot]');
        if (inside) inside.open = false;
        return;
      }

      hotspots.forEach(function (hotspot) {
        if (hotspot.open && !hotspot.contains(target)) hotspot.open = false;
      });
    });

    doc.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      hotspots.forEach(function (hotspot) {
        if (hotspot.open) hotspot.open = false;
      });
    });
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = doc.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    doc.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = doc.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    textarea.remove();
    return ok;
  }

  function initShare() {
    doc.addEventListener('click', async function (event) {
      const nativeButton = event.target.closest ? event.target.closest('[data-share-native]') : null;
      const copyButton = event.target.closest ? event.target.closest('[data-share-copy]') : null;
      if (!nativeButton && !copyButton) return;

      const button = nativeButton || copyButton;
      const url = button.dataset.shareUrl || window.location.href;
      const title = button.dataset.shareTitle || doc.title;

      if (nativeButton && navigator.share) {
        try {
          await navigator.share({ title: title, url: url });
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        }
      }

      const copied = await copyText(url);
      showToast(copied ? strings.linkCopied || 'Link copied' : url);
    });
  }

  function initRecoverForm() {
    const toggle = $('[data-recover-toggle]');
    const recover = doc.getElementById('recover');
    if (!toggle || !recover) return;

    function openRecover() {
      recover.hidden = false;
      const email = $('input[type="email"]', recover);
      if (email) email.focus();
    }

    toggle.addEventListener('click', function (event) {
      event.preventDefault();
      openRecover();
    });

    if (window.location.hash === '#recover') openRecover();
  }

  function initConfirmDelete() {
    doc.addEventListener('submit', function (event) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.matches('[data-confirm-delete]')) return;
      const message = strings.confirmDelete || 'Delete this address?';
      if (!window.confirm(message)) event.preventDefault();
    });
  }

  /* ------------------------------------------------------------------------
     Atelier hero — word reveal & pointer parallax
     ------------------------------------------------------------------------ */

  function initHeroAtelier() {
    const heroes = $$('[data-hero-atelier]');
    if (!heroes.length) return;

    function splitHeading(title) {
      if (title.dataset.heroSplitReady === 'true') return;
      let wordIndex = 0;

      function processNode(node, target) {
        if (node.nodeType === Node.TEXT_NODE) {
          const parts = node.textContent.split(/(\s+)/);
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              target.appendChild(doc.createTextNode(' '));
              return;
            }
            const word = doc.createElement('span');
            word.className = 'hero-word';
            word.style.setProperty('--word-index', String(wordIndex++));
            const inner = doc.createElement('span');
            inner.className = 'hero-word__inner';
            inner.textContent = part;
            word.appendChild(inner);
            target.appendChild(word);
          });
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const clone = node.cloneNode(false);
          node.childNodes.forEach(function (child) {
            processNode(child, clone);
          });
          target.appendChild(clone);
        }
      }

      const fragment = doc.createDocumentFragment();
      title.childNodes.forEach(function (child) {
        processNode(child, fragment);
      });
      title.innerHTML = '';
      title.appendChild(fragment);
      title.dataset.heroSplitReady = 'true';
    }

    heroes.forEach(function (hero) {
      const title = $('[data-hero-split]', hero);
      if (title && !reduceMotion.matches) {
        splitHeading(title);
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            hero.classList.add('is-ready');
          });
        });
      } else {
        hero.classList.add('is-ready');
      }

      const heroVideo = $('video', hero);
      if (heroVideo) {
        if (reduceMotion.matches) {
          heroVideo.pause();
          heroVideo.removeAttribute('autoplay');
        } else if ('IntersectionObserver' in window) {
          const heroVideoObserver = new IntersectionObserver(
            function (entries) {
              entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                  const playPromise = heroVideo.play();
                  if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(function () {});
                } else {
                  heroVideo.pause();
                }
              });
            },
            { threshold: 0.05 }
          );
          heroVideoObserver.observe(hero);
        }
      }

      const layers = $$('[data-hero-layer]', hero);
      const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
      if (!layers.length || reduceMotion.matches || !finePointer.matches) return;

      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;
      let rafId = null;

      function tick() {
        rafId = null;
        currentX += (targetX - currentX) * 0.085;
        currentY += (targetY - currentY) * 0.085;
        hero.style.setProperty('--hero-mx', currentX.toFixed(4));
        hero.style.setProperty('--hero-my', currentY.toFixed(4));
        const settled = Math.abs(targetX - currentX) < 0.0006 && Math.abs(targetY - currentY) < 0.0006;
        if (!settled) rafId = window.requestAnimationFrame(tick);
      }

      function schedule() {
        if (rafId === null) rafId = window.requestAnimationFrame(tick);
      }

      hero.addEventListener('pointermove', function (event) {
        if (event.pointerType === 'touch') return;
        const rect = hero.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetX = (event.clientX - rect.left) / rect.width - 0.5;
        targetY = (event.clientY - rect.top) / rect.height - 0.5;
        schedule();
      });

      hero.addEventListener('pointerleave', function () {
        targetX = 0;
        targetY = 0;
        schedule();
      });
    });
  }

  /* ------------------------------------------------------------------------
     Checkout page (information step, size advisor, reviews)
     ------------------------------------------------------------------------ */

  function initCheckout() {
    const page = $('[data-checkout-page]');
    if (!page) return;

    const form = $('[data-checkout-form]', page);
    const steps = $$('[data-checkout-step]', page);
    const isPreview = page.hasAttribute('data-checkout-preview');
    const reduce = reduceMotion.matches;

    function formatMoney(cents) {
      const value = (cents / 100).toLocaleString('en-GB', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return '£' + value;
    }

    function updateProgress(step) {
      const progress = $$('[data-progress-step]', page);
      if (!progress.length || !step) return;
      const stepName = step.dataset.step || '';
      const currentKey = stepName === 'payment' ? 'payment' : 'details';
      const order = ['bag', 'details', 'payment'];
      const currentPos = order.indexOf(currentKey);
      progress.forEach(function (item) {
        const name = item.dataset.progressStep;
        if (name === 'bag') return;
        const pos = order.indexOf(name);
        item.classList.toggle('is-current', pos === currentPos);
        item.classList.toggle('is-complete', pos < currentPos);
      });
    }

    function openStep(step, options) {
      if (!step) return;
      const opts = options || {};
      steps.forEach(function (other) {
        const isOpen = other === step;
        other.classList.toggle('is-open', isOpen);
        const toggle = $('[data-step-toggle]', other);
        if (toggle) toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
      updateProgress(step);
      if (opts.scroll) {
        window.requestAnimationFrame(function () {
          step.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        });
      }
    }

    function validateStep(step) {
      if (!step) return true;
      const fields = $$('input[required], select[required], textarea[required]', step);
      let firstInvalid = null;
      fields.forEach(function (field) {
        const panel = field.closest('[data-payment-panel]');
        if (panel && !panel.classList.contains('is-active')) return;
        if (field.type === 'radio') {
          const group = $$('input[type="radio"][name="' + field.name + '"]', step);
          const valid = group.some(function (radio) {
            return radio.checked;
          });
          if (!valid && !firstInvalid) firstInvalid = field;
          return;
        }
        if (!field.checkValidity()) {
          field.setAttribute('aria-invalid', 'true');
          if (!firstInvalid) firstInvalid = field;
        } else {
          field.removeAttribute('aria-invalid');
        }
      });
      if (firstInvalid) {
        if (firstInvalid.type !== 'radio' && typeof firstInvalid.focus === 'function') {
          firstInvalid.focus();
          if (typeof firstInvalid.reportValidity === 'function') firstInvalid.reportValidity();
        }
        return false;
      }
      return true;
    }

    function markComplete(step) {
      step.classList.add('is-complete');
      const hint = $('[data-step-hint]', step);
      if (!hint) return;
      const stepName = step.dataset.step;
      if (stepName === 'contact') {
        const email = $('[name="email"]', step);
        hint.textContent = email ? email.value.trim() : '';
      } else if (stepName === 'delivery') {
        const address = $('[name="address1"]', step);
        const city = $('[name="city"]', step);
        const country = $('[name="country"]', step);
        const parts = [];
        if (address && address.value.trim()) parts.push(address.value.trim());
        if (city && city.value.trim()) parts.push(city.value.trim());
        if (country && country.value) parts.push(country.value);
        hint.textContent = parts.join(', ');
      }
    }

    steps.forEach(function (step) {
      const toggle = $('[data-step-toggle]', step);
      if (toggle) {
        toggle.addEventListener('click', function () {
          if (step.classList.contains('is-open')) {
            step.classList.remove('is-open');
            toggle.setAttribute('aria-expanded', 'false');
          } else {
            openStep(step);
          }
        });
      }
      const nextButton = $('[data-step-next]', step);
      if (nextButton) {
        nextButton.addEventListener('click', function () {
          if (!validateStep(step)) return;
          markComplete(step);
          const index = steps.indexOf(step);
          const nextStep = steps[index + 1];
          if (nextStep) openStep(nextStep, { scroll: true });
        });
      }
    });

    if (form) {
      form.addEventListener('input', function (event) {
        const target = event.target;
        if (target instanceof Element && target.hasAttribute('aria-invalid')) {
          target.removeAttribute('aria-invalid');
        }
      });
    }

    /* Radio card selection */
    $$('.checkout-option input[type="radio"]', page).forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (!radio.checked) return;
        $$('input[type="radio"][name="' + radio.name + '"]', page).forEach(function (other) {
          const label = other.closest('.checkout-option');
          if (label) label.classList.toggle('is-selected', other.checked);
        });
      });
    });

    /* Mobile order summary toggle */
    const summary = $('[data-checkout-summary]', page);
    const summaryToggle = $('[data-summary-toggle]', page);
    if (summary && summaryToggle) {
      summaryToggle.addEventListener('click', function () {
        const isOpen = summary.classList.toggle('is-open');
        summaryToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }

    /* Preview-only cart calculations */
    let previewSubtotal = 0;
    if (isPreview) {
      const subtotalEl = $('[data-checkout-subtotal]', page);
      previewSubtotal = subtotalEl ? parseInt(subtotalEl.dataset.cents || '0', 10) || 0 : 0;
    }
    let previewDiscountRate = 0;
    let previewDiscountCode = '';
    let previewShipping = 0;

    function updatePreviewTotals() {
      if (!isPreview) return;
      const shippingEl = $('[data-checkout-shipping]', page);
      const discountRow = $('[data-checkout-discount-row]', page);
      const discountAmountEl = $('[data-checkout-discount-amount]', page);
      const discountLabelEl = $('[data-checkout-discount-label]', page);
      const totalEls = $$('[data-checkout-total]', page);
      const discountCents = Math.round(previewSubtotal * previewDiscountRate);
      const totalCents = Math.max(0, previewSubtotal - discountCents + previewShipping);
      if (shippingEl) {
        shippingEl.textContent =
          previewShipping > 0 ? formatMoney(previewShipping) : shippingEl.dataset.freeLabel || 'Complimentary';
      }
      if (discountRow) discountRow.hidden = discountCents <= 0;
      if (discountAmountEl) discountAmountEl.textContent = '−' + formatMoney(discountCents);
      if (discountLabelEl) {
        discountLabelEl.textContent = previewDiscountCode ? 'Discount (' + previewDiscountCode + ')' : 'Discount';
      }
      totalEls.forEach(function (el) {
        el.textContent = formatMoney(totalCents);
      });
    }

    $$('[data-delivery-option]', page).forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (!radio.checked) return;
        previewShipping = parseInt(radio.dataset.deliveryPrice || '0', 10) || 0;
        updatePreviewTotals();
      });
    });

    /* Payment method tabs (preview) */
    $$('[data-payment-method]', page).forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (!radio.checked) return;
        $$('[data-payment-panel]', page).forEach(function (panel) {
          panel.classList.toggle('is-active', panel.dataset.paymentPanel === radio.value);
        });
      });
    });

    /* Card field formatting (preview) */
    $$('[data-card-number]', page).forEach(function (input) {
      input.addEventListener('input', function () {
        const digits = input.value.replace(/\D/g, '').slice(0, 19);
        const groups = digits.match(/.{1,4}/g);
        input.value = groups ? groups.join(' ') : '';
      });
    });
    $$('[data-card-expiry]', page).forEach(function (input) {
      input.addEventListener('input', function () {
        const digits = input.value.replace(/\D/g, '').slice(0, 4);
        input.value = digits.length > 2 ? digits.slice(0, 2) + ' / ' + digits.slice(2) : digits;
      });
    });
    $$('[data-card-cvc]', page).forEach(function (input) {
      input.addEventListener('input', function () {
        input.value = input.value.replace(/\D/g, '').slice(0, 4);
      });
    });

    /* Discount code */
    const discountForm = $('[data-checkout-discount-form]', page);
    if (discountForm) {
      const discountInput = $('[data-checkout-discount-input]', discountForm);
      const discountMessage = $('[data-checkout-discount-message]', page);
      function setDiscountMessage(message, isError) {
        if (!discountMessage) return;
        discountMessage.textContent = message;
        discountMessage.classList.toggle('is-error', Boolean(isError));
        discountMessage.hidden = !message;
      }
      discountForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const code = discountInput ? discountInput.value.trim() : '';
        if (!code) {
          setDiscountMessage(strings.checkoutDiscountRequired || 'Enter a discount code.', true);
          return;
        }
        if (isPreview) {
          const normalized = code.toUpperCase();
          if (normalized === 'ELAN10') {
            previewDiscountRate = 0.1;
            previewDiscountCode = 'ELAN10';
            if (discountInput) discountInput.value = 'ELAN10';
            setDiscountMessage('ELAN10 applied — 10% off your order.', false);
          } else {
            previewDiscountRate = 0;
            previewDiscountCode = '';
            setDiscountMessage("That code isn't valid. Try ELAN10.", true);
          }
          updatePreviewTotals();
          return;
        }
        const redirect = window.location.pathname + window.location.search;
        window.location.href =
          window.location.origin + '/discount/' + encodeURIComponent(code) + '?redirect=' + encodeURIComponent(redirect);
      });
    }

    /* Recommended size advisor */
    const fit = $('[data-checkout-fit]', page);
    if (fit) {
      const fitToggle = $('[data-fit-toggle]', fit);
      const fitPanel = $('[data-fit-panel]', fit);
      const fitForm = $('[data-fit-form]', fit);
      const fitSize = $('[data-fit-size]', fit);
      const fitMeta = $('[data-fit-meta]', fit);
      const fitLabel = fitToggle ? $('[data-fit-toggle-label]', fitToggle) : null;
      const adjustLabel = fitLabel ? fitLabel.textContent : 'Adjust';

      if (fitToggle && fitPanel) {
        fitToggle.addEventListener('click', function () {
          const willOpen = fitPanel.hidden;
          fitPanel.hidden = !willOpen;
          fitToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          if (fitLabel) fitLabel.textContent = willOpen ? 'Close' : adjustLabel;
        });
      }

      function recommendSize(height, preference) {
        const sizes = ['XS', 'S', 'M', 'L', 'XL'];
        let index;
        if (height < 160) index = 0;
        else if (height <= 170) index = 1;
        else if (height <= 177) index = 2;
        else if (height <= 184) index = 3;
        else index = 4;
        if (preference === 'relaxed' && index < sizes.length - 1) index += 1;
        return sizes[index];
      }

      if (fitForm) {
        fitForm.addEventListener('submit', function (event) {
          event.preventDefault();
          const heightInput = $('[data-fit-height]', fitForm);
          const preferenceSelect = $('[data-fit-preference]', fitForm);
          let height = parseInt(heightInput ? heightInput.value : '168', 10);
          if (!height || height < 140) height = 140;
          if (height > 210) height = 210;
          if (heightInput) heightInput.value = String(height);
          const preference = preferenceSelect ? preferenceSelect.value : 'true';
          let preferenceLabel = preference;
          if (preferenceSelect && preferenceSelect.options[preferenceSelect.selectedIndex]) {
            const selectedOption = preferenceSelect.options[preferenceSelect.selectedIndex];
            preferenceLabel = (selectedOption.dataset.fitLabel || selectedOption.textContent).trim();
          }
          const size = recommendSize(height, preference);
          if (fitSize) fitSize.textContent = size;
          if (fitMeta) {
            const template = fit.dataset.fitMetaTemplate || 'Based on {height} cm, {fit} fit';
            fitMeta.textContent =
              '· ' + template.replace('{height}', String(height)).replace('{fit}', preferenceLabel.toLowerCase());
          }
          if (fitPanel && fitToggle) {
            fitPanel.hidden = true;
            fitToggle.setAttribute('aria-expanded', 'false');
            if (fitLabel) fitLabel.textContent = adjustLabel;
          }
        });
      }
    }

    /* Submit */
    if (form) {
      const submitButton = $('[data-checkout-submit]', form);
      const submitLabel = $('[data-checkout-submit-label]', form);
      const initialSubmitLabel = submitLabel ? submitLabel.textContent : '';
      const errorBox = $('[data-checkout-error]', page);

      form.addEventListener('submit', async function (event) {
        event.preventDefault();
        for (let i = 0; i < steps.length; i += 1) {
          if (!validateStep(steps[i])) {
            openStep(steps[i], { scroll: true });
            return;
          }
        }

        if (isPreview) {
          const successNote = $('[data-checkout-success]', page);
          if (successNote) {
            successNote.textContent =
              'Preview mode — validation passed. On the live Shopify store this button opens Shopify\'s secure checkout for payment.';
            successNote.hidden = false;
            successNote.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
          }
          return;
        }

        if (errorBox) errorBox.hidden = true;
        if (submitButton) submitButton.disabled = true;
        if (submitLabel) submitLabel.textContent = strings.checkoutSaving || 'Redirecting to secure payment…';

        const attributes = {};
        $$('[data-cart-attribute]', form).forEach(function (field) {
          const key = field.dataset.cartAttribute;
          if (!key) return;
          if (field.type === 'radio') {
            if (field.checked) attributes[key] = field.value;
            return;
          }
          if (field.type === 'checkbox') {
            attributes[key] = field.checked ? 'Yes' : 'No';
            return;
          }
          const value = field.value.trim();
          if (value) attributes[key] = value;
        });

        const checkoutUrl = form.dataset.checkoutUrl || rootUrl + 'checkout';

        try {
          const response = await fetch(cartUpdateUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ attributes: attributes }),
          });
          if (!response.ok) throw new Error('Cart update failed');
          window.location.assign(checkoutUrl);
        } catch (error) {
          if (errorBox) {
            errorBox.textContent = strings.checkoutError || "We couldn't save your details. Please try again.";
            errorBox.hidden = false;
          }
          if (submitButton) submitButton.disabled = false;
          if (submitLabel) submitLabel.textContent = initialSubmitLabel;
        }
      });
    }

    if (isPreview) updatePreviewTotals();
  }

  /* ------------------------------------------------------------------------
     Homepage helpers — scroll cue & back to top
     ------------------------------------------------------------------------ */

  function initScrollNext() {
    $$('[data-scroll-next]').forEach(function (button) {
      button.addEventListener('click', function () {
        const section = button.closest('section');
        const target = section ? section.nextElementSibling : null;
        if (!target) return;
        target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      });
    });
  }

  function initBackToTop() {
    const button = $('[data-back-to-top]');
    if (!button) return;

    function updateVisibility() {
      button.classList.toggle('is-visible', window.scrollY > 640);
    }

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    button.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */

  function init() {
    root.dataset.jsReady = 'true';
    safe('toast', initToast);
    safe('dialog backdrops', initDialogBackdrops);
    safe('hero atelier', initHeroAtelier);
    safe('scroll next', initScrollNext);
    safe('back to top', initBackToTop);
    safe('announcement', initAnnouncement);
    safe('header', initHeader);
    safe('localization', initLocalization);
    safe('address countries', initAddressCountries);
    safe('search', initSearch);
    safe('cart', initCart);
    safe('checkout', initCheckout);
    safe('products', initAllProducts);
    safe('product submit', initProductSubmit);
    safe('quick view', initQuickView);
    safe('zoom', initZoom);
    safe('size guide', initSizeGuide);
    safe('carousels', initCarousels);
    safe('hotspots', initHotspots);
    safe('share', initShare);
    safe('recover form', initRecoverForm);
    safe('confirm delete', initConfirmDelete);
    safe('facets', initFacets);
    safe('recommendations', initRecommendations);

    let recentApi = null;
    safe('recently viewed', function () {
      recentApi = initRecentlyViewed();
    });

    if (recentApi) {
      safe('record recently viewed', function () {
        const productRoot = $('.product-page [data-product-root]');
        if (productRoot && productRoot.dataset.productHandle) {
          recentApi.recordViewed(productRoot.dataset.productHandle);
        }
      });
    }

    safe('reveals', function () {
      initReveals(doc);
    });
  }

  window.Elan = {
    initProduct: initProduct,
    initReveals: initReveals,
    refreshCart: refreshCart,
    openCart: openCartDrawer,
    showToast: showToast,
  };

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
