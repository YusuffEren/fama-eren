import { BOOK_PALETTE, LIBRARY_CATALOG } from '../data/booksCatalog.js';
import { libraryStore } from '../state/libraryStore.js';
import { libraryAudio } from '../audio/ambience.js';

export class LibraryUI {
  constructor(sceneController) {
    this.sceneCtrl = sceneController;
    this.activeSlotIndex = null;
    this.selectedPaletteIdx = 0;
    this.activeBookMeta = null;

    this.el = {
      hud: document.getElementById('hud'),
      ownerName: document.getElementById('hud-owner-name'),
      goalRatio: document.getElementById('hud-goal-ratio'),
      goalBar: document.getElementById('hud-goal-bar'),
      goalRead: document.getElementById('hud-goal-read'),
      goalEmpty: document.getElementById('hud-goal-empty'),
      goalCardTrigger: document.getElementById('goal-card-trigger'),
      btnEditGoal: document.getElementById('btn-edit-goal'),
      btnOpenSearch: document.getElementById('btn-open-search'),
      btnSound: document.getElementById('btn-sound'),
      iconSoundOff: document.getElementById('icon-sound-off'),
      iconSoundOn: document.getElementById('icon-sound-on'),
      moodBtns: document.querySelectorAll('.mood-btn'),
      dockBtns: document.querySelectorAll('.dock-btn'),

      welcomeModal: document.getElementById('welcome-modal'),
      goalForm: document.getElementById('goal-setup-form'),
      inputGoalCount: document.getElementById('input-goal-count'),
      inputOwnerName: document.getElementById('input-owner-name'),
      btnGoalDec: document.getElementById('btn-goal-dec'),
      btnGoalInc: document.getElementById('btn-goal-inc'),
      presetChips: document.querySelectorAll('.preset-chips .chip'),

      tooltip: document.getElementById('book-tooltip'),
      tooltipBadge: document.getElementById('tooltip-badge'),
      tooltipTitle: document.getElementById('tooltip-title'),
      tooltipAuthor: document.getElementById('tooltip-author'),

      inspector: document.getElementById('book-inspector'),
      btnCloseInspector: document.getElementById('btn-close-inspector'),
      inspCoverSwatch: document.getElementById('insp-cover-swatch'),
      inspCoverTitle: document.getElementById('insp-cover-title'),
      inspCoverAuthor: document.getElementById('insp-cover-author'),
      inspGenre: document.getElementById('insp-genre'),
      inspTitle: document.getElementById('insp-title'),
      inspAuthor: document.getElementById('insp-author'),
      inspMeta: document.getElementById('insp-meta'),
      inspSummary: document.getElementById('insp-summary'),
      inspQuote: document.getElementById('insp-quote'),
      inspLibraryActions: document.getElementById('insp-library-actions'),
      btnAddToGoal: document.getElementById('btn-add-to-goal'),
      inspGoalActions: document.getElementById('insp-goal-actions'),
      inspSlotBadge: document.getElementById('insp-slot-badge'),
      inspStatusPills: document.querySelectorAll('#insp-status-pills .status-pill'),
      inspStars: document.querySelectorAll('#insp-stars button'),
      inspNote: document.getElementById('insp-note'),
      btnSaveGoalNote: document.getElementById('btn-save-goal-note'),
      btnRemoveGoalBook: document.getElementById('btn-remove-goal-book'),

      slotModal: document.getElementById('slot-modal'),
      btnCloseSlotModal: document.getElementById('btn-close-slot-modal'),
      slotModalEyebrow: document.getElementById('slot-modal-eyebrow'),
      tabBtns: document.querySelectorAll('.tab-btn'),
      customBookForm: document.getElementById('custom-book-form'),
      catalogPickTab: document.getElementById('catalog-pick-tab'),
      cbTitle: document.getElementById('cb-title'),
      cbAuthor: document.getElementById('cb-author'),
      cbPages: document.getElementById('cb-pages'),
      cbStatus: document.getElementById('cb-status'),
      cbNote: document.getElementById('cb-note'),
      cbColorSwatches: document.getElementById('cb-color-swatches'),
      catalogPickSearch: document.getElementById('catalog-pick-search'),
      catalogPickList: document.getElementById('catalog-pick-list'),

      searchModal: document.getElementById('search-modal'),
      globalSearchInput: document.getElementById('global-search-input'),
      globalSearchResults: document.getElementById('global-search-results'),
      btnCloseSearch: document.getElementById('btn-close-search'),

      toastContainer: document.getElementById('toast-container')
    };

    this.initSwatches();
    this.bindUIEvents();
    this.syncFromStore();

    libraryStore.subscribe((state, eventType) => {
      this.syncFromStore();
      if (eventType === 'goalChanged' || eventType === 'slotUpdated') {
        this.sceneCtrl.rebuildGoalShelf(state.goalCount, state.goalSlots, state.ownerName, state.year);
      }
      if (eventType === 'moodChanged') {
        this.sceneCtrl.applyMood(state.mood);
        libraryAudio.setMood(state.mood);
      }
    });
  }

  initSwatches() {
    this.el.cbColorSwatches.innerHTML = '';
    BOOK_PALETTE.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (idx === 0 ? ' selected' : '');
      btn.style.background = `linear-gradient(135deg, ${p.color}, #160c08)`;
      btn.title = p.name;
      btn.addEventListener('click', () => {
        this.selectedPaletteIdx = idx;
        this.el.cbColorSwatches.querySelectorAll('.swatch-btn').forEach((b, i) => {
          b.classList.toggle('selected', i === idx);
        });
      });
      this.el.cbColorSwatches.appendChild(btn);
    });
  }

  bindUIEvents() {
    // Goal stepper & presets
    this.el.presetChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = parseInt(chip.dataset.goal, 10);
        this.el.inputGoalCount.value = val;
        this.updatePresetChipHighlight(val);
      });
    });

    this.el.inputGoalCount.addEventListener('input', () => {
      this.updatePresetChipHighlight(parseInt(this.el.inputGoalCount.value, 10));
    });

    this.el.btnGoalDec.addEventListener('click', () => {
      const cur = Math.max(1, (parseInt(this.el.inputGoalCount.value, 10) || 24) - 1);
      this.el.inputGoalCount.value = cur;
      this.updatePresetChipHighlight(cur);
    });

    this.el.btnGoalInc.addEventListener('click', () => {
      const cur = Math.min(120, (parseInt(this.el.inputGoalCount.value, 10) || 24) + 1);
      this.el.inputGoalCount.value = cur;
      this.updatePresetChipHighlight(cur);
    });

    // Submit Welcome / Edit Goal Form
    this.el.goalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const goalCount = parseInt(this.el.inputGoalCount.value, 10) || 24;
      const ownerName = this.el.inputOwnerName.value.trim();

      libraryStore.setGoalSetup({ goalCount, ownerName });
      this.el.welcomeModal.classList.add('hidden');
      this.el.hud.classList.remove('hidden');

      this.setActiveDock('goal');
      this.sceneCtrl.flyToPreset('goal');
      this.toast(`2026 hedef rafında ${goalCount} kitaplık yer hazırlandı!`);
    });

    // Edit goal button in HUD
    this.el.btnEditGoal.addEventListener('click', () => {
      const s = libraryStore.state;
      this.el.inputGoalCount.value = s.goalCount;
      this.el.inputOwnerName.value = s.ownerName;
      this.updatePresetChipHighlight(s.goalCount);
      this.el.welcomeModal.classList.remove('hidden');
    });

    // Click progress block -> fly to goal shelf
    this.el.goalCardTrigger.addEventListener('click', () => {
      this.setActiveDock('goal');
      this.sceneCtrl.flyToPreset('goal');
    });

    // Wing Navigation Dock
    this.el.dockBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        this.setActiveDock(preset);
        this.sceneCtrl.flyToPreset(preset);
      });
    });

    // Mood switcher
    this.el.moodBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        libraryStore.setMood(btn.dataset.mood);
      });
    });

    // Sound toggle
    this.el.btnSound.addEventListener('click', () => {
      const next = !libraryStore.state.soundEnabled;
      libraryStore.setSoundEnabled(next);
      libraryAudio.setEnabled(next, libraryStore.state.mood);
      this.toast(next ? 'Kütüphane ambiyans sesi açıldı' : 'Ses kapatıldı');
    });

    // Inspector close
    this.el.btnCloseInspector.addEventListener('click', () => {
      this.sceneCtrl.clearSelection();
    });

    // Add catalog book to next empty goal slot
    this.el.btnAddToGoal.addEventListener('click', () => {
      if (!this.activeBookMeta || !this.activeBookMeta.book) return;
      const nextSlot = libraryStore.getNextEmptySlot();
      if (nextSlot === -1) {
        this.toast('Hedef rafın tamamen dolu! Yeni kitap için hedef sayını artırabilirsin.');
        return;
      }
      const b = this.activeBookMeta.book;
      libraryStore.placeBookInSlot(nextSlot, {
        ...b,
        status: 'planned'
      });
      libraryAudio.playBookTouch('place');
      this.sceneCtrl.clearSelection();
      this.setActiveDock('goal');
      this.sceneCtrl.flyToPreset('goal');
      this.toast(`"${b.title}" hedef rafının #${nextSlot + 1} numaralı yerine yerleştirildi!`);
    });

    // Goal book status pills
    this.el.inspStatusPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        if (!this.activeBookMeta?.book?.isGoalBook) return;
        const slotIdx = this.activeBookMeta.book.slotIndex;
        const status = pill.dataset.status;
        libraryStore.updateGoalBook(slotIdx, { status });
        this.activeBookMeta.book.status = status;
        this.renderStatusAndStars(this.activeBookMeta.book);
        this.toast(status === 'read' ? 'Harika! Kitap okundu olarak işaretlendi.' : 'Durum güncellendi.');
      });
    });

    // Goal book stars
    this.el.inspStars.forEach((starBtn) => {
      starBtn.addEventListener('click', () => {
        if (!this.activeBookMeta?.book?.isGoalBook) return;
        const slotIdx = this.activeBookMeta.book.slotIndex;
        const rating = parseInt(starBtn.dataset.star, 10);
        libraryStore.updateGoalBook(slotIdx, { rating });
        this.activeBookMeta.book.rating = rating;
        this.renderStatusAndStars(this.activeBookMeta.book);
      });
    });

    // Save goal book note
    this.el.btnSaveGoalNote.addEventListener('click', () => {
      if (!this.activeBookMeta?.book?.isGoalBook) return;
      const slotIdx = this.activeBookMeta.book.slotIndex;
      libraryStore.updateGoalBook(slotIdx, { note: this.el.inspNote.value.trim() });
      this.toast('Kişisel notun kaydedildi.');
    });

    // Remove goal book
    this.el.btnRemoveGoalBook.addEventListener('click', () => {
      if (!this.activeBookMeta?.book?.isGoalBook) return;
      const slotIdx = this.activeBookMeta.book.slotIndex;
      const title = this.activeBookMeta.book.title;
      libraryStore.removeBookFromSlot(slotIdx);
      this.sceneCtrl.clearSelection();
      this.toast(`"${title}" raftan kaldırıldı, #${slotIdx + 1} numaralı yer tekrar ayrıldı.`);
    });

    // Slot Modal controls
    this.el.btnCloseSlotModal.addEventListener('click', () => this.closeSlotModal());
    this.el.slotModal.addEventListener('click', (e) => {
      if (e.target === this.el.slotModal) this.closeSlotModal();
    });

    this.el.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        this.el.tabBtns.forEach((b) => b.classList.toggle('active', b === btn));
        this.el.customBookForm.classList.toggle('hidden', tab !== 'custom');
        this.el.catalogPickTab.classList.toggle('hidden', tab !== 'catalog');
        if (tab === 'catalog') {
          this.renderCatalogPickList(this.el.catalogPickSearch.value);
        }
      });
    });

    this.el.catalogPickSearch.addEventListener('input', () => {
      this.renderCatalogPickList(this.el.catalogPickSearch.value);
    });

    this.el.customBookForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.activeSlotIndex === null) return;
      const pal = BOOK_PALETTE[this.selectedPaletteIdx] || BOOK_PALETTE[0];
      const title = this.el.cbTitle.value.trim();
      const author = this.el.cbAuthor.value.trim();
      if (!title || !author) return;

      libraryStore.placeBookInSlot(this.activeSlotIndex, {
        title,
        author,
        pages: parseInt(this.el.cbPages.value, 10) || 280,
        status: this.el.cbStatus.value,
        note: this.el.cbNote.value.trim(),
        color: pal.color,
        accent: pal.accent,
        style: pal.style
      });
      libraryAudio.playBookTouch('place');
      this.toast(`"${title}" #${this.activeSlotIndex + 1} numaralı hedef yerine konuldu!`);
      this.closeSlotModal();
    });

    // Global Search Modal
    this.el.btnOpenSearch.addEventListener('click', () => this.openSearchModal());
    this.el.btnCloseSearch.addEventListener('click', () => this.closeSearchModal());
    this.el.searchModal.addEventListener('click', (e) => {
      if (e.target === this.el.searchModal) this.closeSearchModal();
    });
    this.el.globalSearchInput.addEventListener('input', () => {
      this.renderGlobalSearch(this.el.globalSearchInput.value);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        if (libraryStore.state.initialized) this.openSearchModal();
      } else if (e.key === 'Escape') {
        this.closeSearchModal();
        this.closeSlotModal();
      }
    });
  }

  updatePresetChipHighlight(val) {
    this.el.presetChips.forEach((chip) => {
      chip.classList.toggle('active', parseInt(chip.dataset.goal, 10) === val);
    });
  }

  setActiveDock(presetKey) {
    this.el.dockBtns.forEach((b) => b.classList.toggle('active', b.dataset.preset === presetKey));
  }

  syncFromStore() {
    const s = libraryStore.state;
    const stats = libraryStore.getStats();

    this.el.ownerName.textContent = s.ownerName || 'Benim Kütüphanem';
    this.el.goalRatio.textContent = `${stats.filled} / ${stats.goalCount}`;
    const pct = stats.goalCount > 0 ? Math.min(100, (stats.filled / stats.goalCount) * 100) : 0;
    this.el.goalBar.style.width = `${pct}%`;
    this.el.goalRead.textContent = `${stats.read} okundu`;
    this.el.goalEmpty.textContent = `${stats.empty} boş yer ayrıldı`;

    this.el.moodBtns.forEach((b) => b.classList.toggle('active', b.dataset.mood === s.mood));
    this.el.btnSound.classList.toggle('active', s.soundEnabled);
    this.el.iconSoundOff.classList.toggle('hidden', s.soundEnabled);
    this.el.iconSoundOn.classList.toggle('hidden', !s.soundEnabled);

    if (s.initialized) {
      this.el.welcomeModal.classList.add('hidden');
      this.el.hud.classList.remove('hidden');
    } else {
      this.el.welcomeModal.classList.remove('hidden');
      this.el.hud.classList.add('hidden');
    }
  }

  handlePointerMove(x, y) {
    if (!this.el.tooltip.classList.contains('hidden')) {
      const clampedX = Math.min(x, window.innerWidth - 280);
      const clampedY = Math.max(40, Math.min(y, window.innerHeight - 60));
      this.el.tooltip.style.left = `${clampedX}px`;
      this.el.tooltip.style.top = `${clampedY}px`;
    }
  }

  handleHover(meta) {
    if (!meta) {
      this.el.tooltip.classList.add('hidden');
      return;
    }

    libraryAudio.playBookTouch('hover');
    if (meta.type === 'book' && meta.book) {
      const b = meta.book;
      this.el.tooltipBadge.textContent = b.isGoalBook
        ? `★ HEDEF RAFI • SLOT #${String(b.slotIndex + 1).padStart(2, '0')}`
        : b.genreLabel || 'KÜTÜPHANE';
      this.el.tooltipTitle.textContent = b.title;
      this.el.tooltipAuthor.textContent = b.author;
    } else if (meta.type === 'empty-slot') {
      this.el.tooltipBadge.textContent = `2026 HEDEF YERİ #${String(meta.slotIndex + 1).padStart(2, '0')}`;
      this.el.tooltipTitle.textContent = 'Ayrılmış Boş Kitap Yeri';
      this.el.tooltipAuthor.textContent = 'Bu rafa kitap yerleştirmek için tıkla';
    }
    this.el.tooltip.classList.remove('hidden');
  }

  handleSelect(meta) {
    this.el.tooltip.classList.add('hidden');
    if (!meta) {
      this.activeBookMeta = null;
      this.el.inspector.classList.add('hidden');
      return;
    }

    libraryAudio.playBookTouch('select');

    if (meta.type === 'empty-slot') {
      this.el.inspector.classList.add('hidden');
      this.openSlotModal(meta.slotIndex);
      return;
    }

    if (meta.type === 'book' && meta.book) {
      this.activeBookMeta = meta;
      this.showBookInspector(meta.book);
    }
  }

  showBookInspector(book) {
    this.el.inspCoverSwatch.style.background = `linear-gradient(135deg, ${book.color || '#5c1a24'}, #140b08)`;
    this.el.inspCoverSwatch.style.color = book.accent || '#e2c179';
    this.el.inspCoverTitle.textContent = book.title;
    this.el.inspCoverAuthor.textContent = book.author;

    this.el.inspGenre.textContent = book.isGoalBook ? '★ 2026 Hedef Rafı' : book.genreLabel || 'Kütüphane';
    this.el.inspTitle.textContent = book.title;
    this.el.inspAuthor.textContent = book.author;

    const yearStr = book.year ? (book.year < 0 ? `MÖ ${Math.abs(book.year)}` : `${book.year}`) : '';
    const pagesStr = book.pages ? `${book.pages} sayfa` : '';
    this.el.inspMeta.textContent = [yearStr, pagesStr].filter(Boolean).join('  •  ');

    this.el.inspSummary.textContent =
      book.summary || 'Kişisel 2026 okuma hedefiniz için özel olarak rafa yerleştirilmiş seçkin eser.';
    this.el.inspQuote.textContent = book.quote ? `“${book.quote}”` : '';
    this.el.inspQuote.classList.toggle('hidden', !book.quote);

    if (book.isGoalBook) {
      this.el.inspLibraryActions.classList.add('hidden');
      this.el.inspGoalActions.classList.remove('hidden');
      this.el.inspSlotBadge.textContent = `AYRILMIŞ YER #${String(book.slotIndex + 1).padStart(2, '0')}`;
      this.el.inspNote.value = book.note || '';
      this.renderStatusAndStars(book);
    } else {
      this.el.inspLibraryActions.classList.remove('hidden');
      this.el.inspGoalActions.classList.add('hidden');
    }

    this.el.inspector.classList.remove('hidden');
  }

  renderStatusAndStars(book) {
    this.el.inspStatusPills.forEach((p) => p.classList.toggle('active', p.dataset.status === book.status));
    this.el.inspStars.forEach((s) => {
      const v = parseInt(s.dataset.star, 10);
      s.classList.toggle('lit', v <= (book.rating || 0));
    });
  }

  openSlotModal(slotIndex) {
    this.activeSlotIndex = slotIndex;
    this.el.slotModalEyebrow.textContent = `2026 HEDEF RAFI • AYRILMIŞ YER #${String(slotIndex + 1).padStart(2, '0')}`;
    this.el.cbTitle.value = '';
    this.el.cbAuthor.value = '';
    this.el.cbPages.value = 300;
    this.el.cbNote.value = '';
    this.el.slotModal.classList.remove('hidden');
    setTimeout(() => this.el.cbTitle.focus(), 60);
  }

  closeSlotModal() {
    this.activeSlotIndex = null;
    this.el.slotModal.classList.add('hidden');
    this.sceneCtrl.clearSelection();
  }

  renderCatalogPickList(query = '') {
    const q = query.trim().toLocaleLowerCase('tr');
    const filtered = LIBRARY_CATALOG.filter(
      (b) =>
        !q ||
        b.title.toLocaleLowerCase('tr').includes(q) ||
        b.author.toLocaleLowerCase('tr').includes(q) ||
        b.genreLabel.toLocaleLowerCase('tr').includes(q)
    ).slice(0, 40);

    this.el.catalogPickList.innerHTML = '';
    for (const book of filtered) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'pick-item';
      item.innerHTML = `
        <span class="pick-spine" style="background:${book.color}"></span>
        <div class="pick-info">
          <div class="pick-title">${this.escapeHtml(book.title)}</div>
          <div class="pick-sub">${this.escapeHtml(book.author)} • ${this.escapeHtml(book.genreLabel)}</div>
        </div>
      `;
      item.addEventListener('click', () => {
        if (this.activeSlotIndex === null) return;
        libraryStore.placeBookInSlot(this.activeSlotIndex, { ...book, status: 'planned' });
        libraryAudio.playBookTouch('place');
        this.toast(`"${book.title}" #${this.activeSlotIndex + 1} numaralı yerine yerleştirildi!`);
        this.closeSlotModal();
      });
      this.el.catalogPickList.appendChild(item);
    }
  }

  openSearchModal() {
    this.el.searchModal.classList.remove('hidden');
    this.el.globalSearchInput.value = '';
    this.renderGlobalSearch('');
    setTimeout(() => this.el.globalSearchInput.focus(), 50);
  }

  closeSearchModal() {
    this.el.searchModal.classList.add('hidden');
  }

  renderGlobalSearch(query = '') {
    const q = query.trim().toLocaleLowerCase('tr');
    const allMetas = this.sceneCtrl.getAllBookMetas();

    // Deduplicate by title+author while prioritizing goal books first
    const seen = new Set();
    const results = [];
    const sorted = [...allMetas].sort((a, b) => (b.book.isGoalBook ? 1 : 0) - (a.book.isGoalBook ? 1 : 0));

    for (const meta of sorted) {
      const b = meta.book;
      const key = `${b.isGoalBook ? 'g:' : ''}${b.title}|${b.author}`;
      if (seen.has(key)) continue;
      if (
        !q ||
        b.title.toLocaleLowerCase('tr').includes(q) ||
        b.author.toLocaleLowerCase('tr').includes(q) ||
        (b.genreLabel || '').toLocaleLowerCase('tr').includes(q)
      ) {
        seen.add(key);
        results.push(meta);
      }
      if (results.length >= 35) break;
    }

    this.el.globalSearchResults.innerHTML = '';
    if (results.length === 0) {
      this.el.globalSearchResults.innerHTML =
        '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px;">Aradığınız kriterde kitap bulunamadı.</div>';
      return;
    }

    for (const meta of results) {
      const b = meta.book;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pick-item';
      btn.innerHTML = `
        <span class="pick-spine" style="background:${b.color}"></span>
        <div class="pick-info">
          <div class="pick-title">${this.escapeHtml(b.title)}</div>
          <div class="pick-sub">${this.escapeHtml(b.author)} • ${b.isGoalBook ? '★ 2026 Hedef Rafı' : this.escapeHtml(b.genreLabel)}</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        this.closeSearchModal();
        this.sceneCtrl.flyToBookMeta(meta);
      });
      this.el.globalSearchResults.appendChild(btn);
    }
  }

  toast(message) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = message;
    this.el.toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.3s ease';
      setTimeout(() => div.remove(), 320);
    }, 3200);
  }

  escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
