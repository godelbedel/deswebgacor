/* ==========================================================================
   RE:CAMPUS — Shared Multi-Page Interactivity
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    saved: 'recampus_saved_items',
    listings: 'recampus_user_listings',
  };

  /* ------------------------------------------------------------------------
     Toast Notification Helper (replaces window.alert)
     ------------------------------------------------------------------------ */
  let toastTimer = null;

  function showToast(message, iconName) {
    let toast = document.getElementById('global-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'global-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    toast.textContent = '';
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined';
    icon.textContent = iconName || 'check_circle';
    const text = document.createElement('span');
    text.textContent = message;
    toast.appendChild(icon);
    toast.appendChild(text);

    toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     Local Storage Helpers
     ------------------------------------------------------------------------ */
  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage unavailable
    }
  }

  /* ------------------------------------------------------------------------
     Auth Modal & Standalone Auth Tabs
     ------------------------------------------------------------------------ */
  function switchAuthTab(scope, targetTab) {
    const regBtn = scope.querySelector('[data-auth-tab="register"]');
    const loginBtn = scope.querySelector('[data-auth-tab="login"]');
    const regPanel = scope.querySelector('[data-auth-panel="register"]');
    const loginPanel = scope.querySelector('[data-auth-panel="login"]');
    const inlineToast = scope.querySelector('.auth-inline-toast');

    if (!regBtn || !loginBtn || !regPanel || !loginPanel) return;

    const isRegister = targetTab === 'register';
    regBtn.classList.toggle('is-active', isRegister);
    regBtn.setAttribute('aria-selected', String(isRegister));
    loginBtn.classList.toggle('is-active', !isRegister);
    loginBtn.setAttribute('aria-selected', String(!isRegister));

    regPanel.classList.toggle('is-active', isRegister);
    loginPanel.classList.toggle('is-active', !isRegister);

    if (inlineToast) inlineToast.classList.remove('is-open');
  }

  function showAuthFeedback(scope, message, isInfo) {
    const inlineToast = scope.querySelector('.auth-inline-toast');
    if (!inlineToast) {
      showToast(message, isInfo ? 'info' : 'check_circle');
      return;
    }
    const icon = inlineToast.querySelector('.material-symbols-outlined');
    const text = inlineToast.querySelector('[data-toast-text]');
    if (icon) icon.textContent = isInfo ? 'info' : 'check_circle';
    if (text) text.textContent = message;
    inlineToast.classList.toggle('is-info', Boolean(isInfo));
    inlineToast.classList.add('is-open');
  }

  function initAuthScopes() {
    const authModal = document.getElementById('auth-modal');

    document.querySelectorAll('[data-open-auth]').forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        if (!authModal) return;
        event.preventDefault();
        const mode = trigger.getAttribute('data-open-auth') || 'login';
        switchAuthTab(authModal, mode);
        authModal.classList.add('is-open');
        authModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      });
    });

    if (authModal) {
      authModal.addEventListener('click', (event) => {
        if (event.target === authModal || event.target.closest('[data-close-auth]')) {
          authModal.classList.remove('is-open');
          authModal.setAttribute('aria-hidden', 'true');
          document.body.style.overflow = '';
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && authModal.classList.contains('is-open')) {
          authModal.classList.remove('is-open');
          authModal.setAttribute('aria-hidden', 'true');
          document.body.style.overflow = '';
        }
      });
    }

    document.querySelectorAll('[data-auth-scope]').forEach((scope) => {
      scope.querySelectorAll('[data-auth-tab]').forEach((tab) => {
        tab.addEventListener('click', () => {
          switchAuthTab(scope, tab.getAttribute('data-auth-tab'));
        });
      });

      scope.querySelectorAll('[data-toggle-password]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inputId = btn.getAttribute('data-toggle-password');
          const input = scope.querySelector('#' + inputId) || document.getElementById(inputId);
          const icon = btn.querySelector('.material-symbols-outlined');
          if (!input || !icon) return;
          const hidden = input.type === 'password';
          input.type = hidden ? 'text' : 'password';
          icon.textContent = hidden ? 'visibility_off' : 'visibility';
        });
      });

      scope.querySelectorAll('[data-auth-close-toast]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const toast = scope.querySelector('.auth-inline-toast');
          if (toast) toast.classList.remove('is-open');
        });
      });

      scope.querySelectorAll('[data-forgot-password]').forEach((btn) => {
        btn.addEventListener('click', () => {
          showAuthFeedback(scope, 'Masukkan email @mhs.unj.ac.id atau @unj.ac.id Anda di kolom untuk pemulihan akun.', true);
        });
      });

      scope.querySelectorAll('[data-google-sso]').forEach((btn) => {
        btn.addEventListener('click', () => {
          showAuthFeedback(scope, 'Menghubungkan ke Google Workspace Single Sign-On UNJ...', false);
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 900);
        });
      });

      const regForm = scope.querySelector('[data-auth-form="register"]');
      if (regForm) {
        regForm.addEventListener('submit', (event) => {
          event.preventDefault();
          showAuthFeedback(scope, 'Tautan aktivasi KTM terkirim ke email @unj.ac.id Anda! Mohon verifikasi.', false);
        });
      }

      const loginForm = scope.querySelector('[data-auth-form="login"]');
      if (loginForm) {
        loginForm.addEventListener('submit', (event) => {
          event.preventDefault();
          showAuthFeedback(scope, 'Autentikasi berhasil! Mengarahkan ke bursa UNJ...', false);
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 850);
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Landing Page Catalog Filtering & Favorites
     ------------------------------------------------------------------------ */
  function initCatalogFilters() {
    const cards = Array.from(document.querySelectorAll('.product-card[data-category]'));
    if (!cards.length) return;

    const filterButtons = Array.from(document.querySelectorAll('.filter-pill[data-filter]'));
    const facultySelect = document.getElementById('faculty-filter');
    const searchInputs = Array.from(document.querySelectorAll('[data-catalog-search]'));
    const emptyState = document.getElementById('catalog-empty');
    const resetBtn = document.getElementById('reset-catalog-btn');

    let activeCategory = 'all';
    let activeFaculty = 'all';
    let query = '';

    function applyFilters() {
      const normalized = query.trim().toLowerCase();
      let visibleCount = 0;

      cards.forEach((card) => {
        const cat = card.getAttribute('data-category') || '';
        const fac = card.getAttribute('data-faculty') || '';
        const text = card.textContent.toLowerCase();

        const matchCat = activeCategory === 'all' || cat === activeCategory;
        const matchFac = activeFaculty === 'all' || fac === activeFaculty;
        const matchQuery = !normalized || text.includes(normalized);

        const show = matchCat && matchFac && matchQuery;
        card.classList.toggle('is-hidden', !show);
        if (show) visibleCount += 1;
      });

      if (emptyState) {
        emptyState.classList.toggle('is-visible', visibleCount === 0);
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-filter') || 'all';
        filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
        applyFilters();
      });
    });

    if (facultySelect) {
      facultySelect.addEventListener('change', () => {
        activeFaculty = facultySelect.value;
        applyFilters();
      });
    }

    searchInputs.forEach((input) => {
      input.addEventListener('input', () => {
        query = input.value;
        searchInputs.forEach((other) => {
          if (other !== input) other.value = query;
        });
        applyFilters();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        activeCategory = 'all';
        activeFaculty = 'all';
        query = '';
        filterButtons.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-filter') === 'all'));
        if (facultySelect) facultySelect.value = 'all';
        searchInputs.forEach((i) => { i.value = ''; });
        applyFilters();
      });
    }

    // Favorites persistence
    const saved = new Set(readJson(STORAGE_KEYS.saved, []));
    document.querySelectorAll('[data-fav-id]').forEach((btn) => {
      const id = btn.getAttribute('data-fav-id');
      const icon = btn.querySelector('.material-symbols-outlined');

      function syncUI() {
        const isSaved = saved.has(id);
        btn.classList.toggle('is-saved', isSaved);
        btn.setAttribute('aria-pressed', String(isSaved));
        if (icon) {
          icon.textContent = isSaved ? 'favorite' : 'favorite_border';
          icon.classList.toggle('icon-filled', isSaved);
        }
        const label = btn.querySelector('[data-fav-label]');
        if (label) label.textContent = isSaved ? 'Tersimpan' : 'Simpan';
      }

      syncUI();
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (saved.has(id)) {
          saved.delete(id);
          showToast('Barang dihapus dari daftar simpanan.', 'favorite_border');
        } else {
          saved.add(id);
          showToast('Barang disimpan ke daftar favoritmu!', 'favorite');
        }
        writeJson(STORAGE_KEYS.saved, Array.from(saved));
        syncUI();
      });
    });
  }

  /* ------------------------------------------------------------------------
     Product Detail Page Interactions
     ------------------------------------------------------------------------ */
  function initProductDetail() {
    const mainImg = document.getElementById('main-product-image');
    const thumbButtons = Array.from(document.querySelectorAll('.thumb-btn'));
    const zoomBtn = document.getElementById('zoom-photo-btn');

    if (mainImg && thumbButtons.length) {
      thumbButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const img = btn.querySelector('img');
          if (!img) return;
          thumbButtons.forEach((t) => t.classList.remove('is-active'));
          btn.classList.add('is-active');
          mainImg.style.opacity = '0.65';
          setTimeout(() => {
            mainImg.src = img.src;
            mainImg.alt = img.alt;
            mainImg.style.opacity = '1';
          }, 120);
        });
      });
    }

    if (mainImg && zoomBtn) {
      zoomBtn.addEventListener('click', () => {
        const zoomed = mainImg.classList.toggle('is-zoomed');
        const label = zoomBtn.querySelector('span:last-child');
        if (label) label.textContent = zoomed ? 'Perkecil Foto' : 'Perbesar Foto';
      });
    }

    document.querySelectorAll('[data-share-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(window.location.href).catch(() => {});
        }
        showToast('Tautan berhasil disalin untuk dibagikan ke grup kelas WhatsApp!', 'share');
      });
    });

    document.querySelectorAll('[data-barter-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showToast('Ajukan tukar tambah modul/buku semester lain langsung via WhatsApp ke Dimas!', 'swap_horiz');
      });
    });

    // Nego Modal
    const negoModal = document.getElementById('nego-modal');
    if (negoModal) {
      const negoInput = document.getElementById('nego-input');
      const negoForm = document.getElementById('nego-form');

      function openNego() {
        negoModal.classList.add('is-open');
        negoModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      }

      function closeNego() {
        negoModal.classList.remove('is-open');
        negoModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }

      document.querySelectorAll('[data-open-nego]').forEach((btn) => {
        btn.addEventListener('click', openNego);
      });

      negoModal.querySelectorAll('[data-close-nego]').forEach((btn) => {
        btn.addEventListener('click', closeNego);
      });

      negoModal.addEventListener('click', (event) => {
        if (event.target === negoModal) closeNego();
      });

      negoModal.querySelectorAll('[data-nego-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (negoInput) negoInput.value = btn.getAttribute('data-nego-preset');
        });
      });

      if (negoForm) {
        negoForm.addEventListener('submit', (event) => {
          event.preventDefault();
          const price = Number(negoInput ? negoInput.value : 55000);
          closeNego();
          showToast(
            'Tawaran nego Rp ' + price.toLocaleString('id-ID') + ' berhasil dikirimkan ke Dimas Arya Pratama!',
            'price_change'
          );
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Sell Item Form Page
     ------------------------------------------------------------------------ */
  function initSellForm() {
    const form = document.getElementById('sellItemForm');
    if (!form) return;

    const fileInput = document.getElementById('fileInput');
    const previewGrid = document.getElementById('photoPreviewGrid');

    if (fileInput && previewGrid) {
      fileInput.addEventListener('change', () => {
        const files = Array.from(fileInput.files || []).slice(0, 4);
        files.forEach((file) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const emptySlot = previewGrid.querySelector('.photo-slot--empty');
            if (emptySlot) {
              const slot = document.createElement('div');
              slot.className = 'photo-slot';
              const img = document.createElement('img');
              img.src = e.target.result;
              img.alt = file.name;
              const top = document.createElement('div');
              top.className = 'photo-slot__top';
              const rm = document.createElement('button');
              rm.type = 'button';
              rm.className = 'photo-slot__remove';
              rm.setAttribute('aria-label', 'Hapus foto');
              rm.innerHTML = '<span class="material-symbols-outlined icon-size-sm">close</span>';
              rm.addEventListener('click', () => {
                slot.remove();
              });
              top.appendChild(rm);
              slot.appendChild(img);
              slot.appendChild(top);
              previewGrid.replaceChild(slot, emptySlot);
            }
          };
          reader.readAsDataURL(file);
        });
      });

      previewGrid.addEventListener('click', (event) => {
        const rmBtn = event.target.closest('.photo-slot__remove');
        if (rmBtn) {
          const slot = rmBtn.closest('.photo-slot');
          if (slot) {
            slot.remove();
            showToast('Foto berhasil dihapus dari galeri.', 'delete');
          }
          return;
        }
        if (event.target.closest('.photo-slot--empty')) {
          fileInput.click();
        }
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const titleEl = document.getElementById('itemName');
      const priceEl = document.getElementById('priceInput');
      const catEl = document.getElementById('category');
      const codEl = document.getElementById('codLocationSelect');
      const firstImg = previewGrid ? previewGrid.querySelector('.photo-slot img') : null;

      const listing = {
        id: 'user-' + Date.now(),
        title: titleEl ? titleEl.value.trim() : 'Barang Preloved Kampus',
        price: Number(priceEl ? priceEl.value : 0) || 0,
        category: catEl && catEl.selectedOptions[0] ? catEl.selectedOptions[0].textContent : 'Barang Kampus',
        cod: codEl && codEl.selectedOptions[0] ? codEl.selectedOptions[0].textContent.replace(/^[^\w]+/, '').trim() : 'Plaza UNJ',
        image: firstImg ? firstImg.src : '',
        status: 'active',
        createdAt: 'Baru saja',
      };

      const existing = readJson(STORAGE_KEYS.listings, []);
      existing.unshift(listing);
      writeJson(STORAGE_KEYS.listings, existing);

      showToast('Iklan barang berhasil dipublikasikan ke RE:CAMPUS!', 'rocket_launch');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 950);
    });
  }

  /* ------------------------------------------------------------------------
     Student Dashboard Tabs, Actions & User Listings
     ------------------------------------------------------------------------ */
  function initDashboard() {
    const stack = document.getElementById('dashboard-listing-stack');
    if (!stack) return;

    // Render any newly added listings from Sell Item Form
    const savedListings = readJson(STORAGE_KEYS.listings, []);
    savedListings.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'listing-card';
      card.setAttribute('data-status', item.status || 'active');

      const main = document.createElement('div');
      main.className = 'listing-card__main';

      const thumb = document.createElement('div');
      thumb.className = 'listing-card__thumb';
      if (item.image) {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = item.title;
        img.setAttribute('referrerpolicy', 'no-referrer');
        thumb.appendChild(img);
      } else {
        thumb.style.display = 'flex';
        thumb.style.alignItems = 'center';
        thumb.style.justifyContent = 'center';
        thumb.innerHTML = '<span class="material-symbols-outlined">inventory_2</span>';
      }

      const body = document.createElement('div');
      body.className = 'listing-card__body';

      const statusRow = document.createElement('div');
      statusRow.className = 'chip-row';
      const statusBadge = document.createElement('span');
      statusBadge.className = 'meta-chip meta-chip--lime';
      statusBadge.textContent = item.status === 'sold' ? 'Terjual (COD Selesai)' : '● Aktif Tayang';
      const time = document.createElement('span');
      time.className = 'field__hint';
      time.textContent = 'Dipasang ' + (item.createdAt || 'baru saja');
      statusRow.appendChild(statusBadge);
      statusRow.appendChild(time);

      const h3 = document.createElement('h3');
      h3.style.fontFamily = 'var(--font-headline)';
      h3.style.fontSize = '1.05rem';
      h3.textContent = item.title;

      const priceRow = document.createElement('div');
      priceRow.className = 'chip-row';
      const price = document.createElement('span');
      price.className = 'listing-card__price tabular-nums';
      price.textContent = 'Rp ' + Number(item.price || 0).toLocaleString('id-ID');
      const cod = document.createElement('span');
      cod.className = 'meta-chip meta-chip--lavender';
      cod.textContent = 'COD ' + (item.cod || 'Plaza UNJ');
      priceRow.appendChild(price);
      priceRow.appendChild(cod);

      body.appendChild(statusRow);
      body.appendChild(h3);
      body.appendChild(priceRow);

      main.appendChild(thumb);
      main.appendChild(body);

      const actions = document.createElement('div');
      actions.className = 'listing-card__actions';
      const soldBtn = document.createElement('button');
      soldBtn.type = 'button';
      soldBtn.className = 'btn btn--lime-bright btn--sm btn--rect';
      soldBtn.setAttribute('data-mark-sold', '');
      soldBtn.innerHTML = '<span class="material-symbols-outlined icon-size-md">check</span><span>Tandai Terjual</span>';
      actions.appendChild(soldBtn);

      card.appendChild(main);
      card.appendChild(actions);
      stack.prepend(card);
    });

    const tabButtons = Array.from(document.querySelectorAll('[data-dash-tab]'));
    const emptyState = document.getElementById('dashboard-empty');
    let activeTab = 'all';

    function updateCountsAndFilter() {
      const cards = Array.from(stack.querySelectorAll('.listing-card'));
      let countAll = cards.length;
      let countActive = 0;
      let countSold = 0;
      let countDraft = 0;
      let visible = 0;

      cards.forEach((card) => {
        const st = card.getAttribute('data-status') || 'active';
        if (st === 'active') countActive += 1;
        if (st === 'sold') countSold += 1;
        if (st === 'draft') countDraft += 1;

        const show = activeTab === 'all' || st === activeTab;
        card.classList.toggle('is-hidden', !show);
        if (show) visible += 1;
      });

      tabButtons.forEach((btn) => {
        const key = btn.getAttribute('data-dash-tab');
        btn.classList.toggle('is-active', key === activeTab);
        if (key === 'all') btn.textContent = 'Semua (' + countAll + ')';
        if (key === 'active') btn.textContent = 'Aktif (' + countActive + ')';
        if (key === 'sold') btn.textContent = 'Terjual (' + countSold + ')';
        if (key === 'draft') btn.textContent = 'Draft (' + countDraft + ')';
      });

      if (emptyState) emptyState.classList.toggle('is-visible', visible === 0);
    }

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-dash-tab') || 'all';
        updateCountsAndFilter();
      });
    });

    stack.addEventListener('click', (event) => {
      const soldBtn = event.target.closest('[data-mark-sold]');
      if (soldBtn) {
        const card = soldBtn.closest('.listing-card');
        if (!card) return;
        card.setAttribute('data-status', 'sold');
        card.classList.add('listing-card--sold');
        const chip = card.querySelector('.meta-chip');
        if (chip) {
          chip.className = 'meta-chip meta-chip--pink';
          chip.textContent = 'Terjual (COD Selesai)';
        }
        soldBtn.remove();
        updateCountsAndFilter();
        showToast('Barang berhasil ditandai terjual!', 'check_circle');
        return;
      }

      const archiveBtn = event.target.closest('[data-archive-listing]');
      if (archiveBtn) {
        const card = archiveBtn.closest('.listing-card');
        if (!card) return;
        card.remove();
        updateCountsAndFilter();
        showToast('Listing berhasil diarsipkan.', 'archive');
        return;
      }

      const chatBtn = event.target.closest('[data-chat-buyer]');
      if (chatBtn) {
        showToast('Membuka obrolan calon pembeli via WhatsApp Mahasiswa UNJ...', 'forum');
        return;
      }

      const editBtn = event.target.closest('[data-edit-listing]');
      if (editBtn) {
        window.location.href = 'jual.html';
      }
    });

    updateCountsAndFilter();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initAuthScopes();
    initCatalogFilters();
    initProductDetail();
    initSellForm();
    initDashboard();
  });
})();
