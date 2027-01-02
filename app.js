(() => {
  'use strict';

  /* =========================================================
     Constants & Storage Keys
     ========================================================= */
  const STORAGE_KEY_DATA = 'rayhan_service_tracker_data_v1';
  const STORAGE_KEY_SETTINGS = 'rayhan_service_tracker_settings_v1';
  const SESSION_KEY_OWNER_PASS = 'rayhan_owner_key_v1';
  const LOCAL_DEFAULT_PASS = 'rayhan123';

  const STATUS_OPTIONS = [
    'Antre / Dicek',
    'Tunggu Sparepart',
    'Selesai',
    'Sudah Diambil'
  ];

  const DEVICE_TYPES = [
    'TV LED/CRT',
    'Kipas Angin',
    'Amplifier/Audio',
    'Setrika',
    'Mesin Cuci',
    'Rice Cooker',
    'Blender',
    'Lainnya'
  ];

  const DEFAULT_SETTINGS = {
    businessName: 'Rayhan Service Elektronik Rumah Tangga',
    address: '',
    phone: '',
    receiptFooter: 'Terima kasih telah mempercayakan servis kepada kami.\nSimpan nota ini sebagai bukti pengambilan barang.',
    paperWidth: '58mm',
    gasUrl: ''
  };

  /* =========================================================
     Application State
     ========================================================= */
  let state = {
    records: [],
    nextSeq: 1,
    settings: { ...DEFAULT_SETTINGS },
    searchQuery: '',
    statusFilter: 'ALL',
    activeReceiptId: null,
    activePaperWidth: '58mm',
    pendingConfirmAction: null,
    pendingImportPayload: null,
    isSyncing: false,
    isOwnerMode: false,
    ownerKey: ''
  };

  /* =========================================================
     DOM Cache
     ========================================================= */
  const dom = {
    headerBusinessSubtitle: document.getElementById('header-business-subtitle'),
    syncStatusBtn: document.getElementById('sync-status-btn'),
    syncStatusText: document.getElementById('sync-status-text'),
    btnOwnerLock: document.getElementById('btn-owner-lock'),
    iconLockClosed: document.getElementById('icon-lock-closed'),
    iconLockOpen: document.getElementById('icon-lock-open'),
    statActiveCount: document.getElementById('stat-active-count'),
    statActiveMeta: document.getElementById('stat-active-meta'),
    statWaitingCount: document.getElementById('stat-waiting-count'),
    statCompletedCount: document.getElementById('stat-completed-count'),
    statCompletedMeta: document.getElementById('stat-completed-meta'),
    sampleBanner: document.getElementById('sample-banner'),
    btnClearSample: document.getElementById('btn-clear-sample'),

    publicModeNotice: document.getElementById('public-mode-notice'),
    searchInput: document.getElementById('search-input'),
    filterPills: document.getElementById('status-filter-pills'),
    tableWrapper: document.getElementById('table-wrapper'),
    serviceTableHead: document.getElementById('service-table-head'),
    tableBody: document.getElementById('service-table-body'),
    cardsContainer: document.getElementById('service-cards-container'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDesc: document.getElementById('empty-desc'),
    btnEmptyAction: document.getElementById('btn-empty-action'),
    footerNoteText: document.getElementById('footer-note-text'),
    footerRecordCount: document.getElementById('footer-record-count'),

    btnAddService: document.getElementById('btn-add-service'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    importFileInput: document.getElementById('import-file-input'),
    btnOpenSettings: document.getElementById('btn-open-settings'),

    /* Service modal */
    serviceModal: document.getElementById('service-modal'),
    serviceModalTitle: document.getElementById('service-modal-title'),
    serviceModalSubtitle: document.getElementById('service-modal-subtitle'),
    serviceForm: document.getElementById('service-form'),
    serviceFormError: document.getElementById('service-form-error'),
    fieldId: document.getElementById('field-id'),
    fieldCustomerName: document.getElementById('field-customer-name'),
    fieldWhatsapp: document.getElementById('field-whatsapp'),
    fieldDeviceType: document.getElementById('field-device-type'),
    fieldCustomDeviceWrap: document.getElementById('field-custom-device-wrap'),
    fieldCustomDevice: document.getElementById('field-custom-device'),
    fieldBrandModel: document.getElementById('field-brand-model'),
    fieldIssue: document.getElementById('field-issue'),
    fieldEstimatedCost: document.getElementById('field-estimated-cost'),
    fieldFinalCost: document.getElementById('field-final-cost'),
    fieldDateIn: document.getElementById('field-date-in'),
    fieldStatus: document.getElementById('field-status'),
    fieldTechNote: document.getElementById('field-tech-note'),
    btnSaveService: document.getElementById('btn-save-service'),

    /* Receipt modal */
    receiptModal: document.getElementById('receipt-modal'),
    receiptPrintable: document.getElementById('receipt-printable'),
    btnPrintReceipt: document.getElementById('btn-print-receipt'),
    printPageStyle: document.getElementById('print-page-style'),

    /* Settings modal */
    settingsModal: document.getElementById('settings-modal'),
    settingsForm: document.getElementById('settings-form'),
    settingBusinessName: document.getElementById('setting-business-name'),
    settingBusinessAddress: document.getElementById('setting-business-address'),
    settingBusinessPhone: document.getElementById('setting-business-phone'),
    settingReceiptFooter: document.getElementById('setting-receipt-footer'),
    settingPaperWidth: document.getElementById('setting-paper-width'),
    settingGasUrl: document.getElementById('setting-gas-url'),
    btnTestSync: document.getElementById('btn-test-sync'),
    btnPushAllSheets: document.getElementById('btn-push-all-sheets'),
    btnSettingsClearSample: document.getElementById('btn-settings-clear-sample'),
    btnSettingsWipeAll: document.getElementById('btn-settings-wipe-all'),

    /* Confirm modal */
    confirmModal: document.getElementById('confirm-modal'),
    confirmTitle: document.getElementById('confirm-modal-title'),
    confirmMessage: document.getElementById('confirm-modal-message'),
    btnConfirmProceed: document.getElementById('btn-confirm-proceed'),

    /* Import modal */
    importModal: document.getElementById('import-modal'),
    importSummary: document.getElementById('import-modal-summary'),
    btnImportMerge: document.getElementById('btn-import-merge'),
    btnImportReplace: document.getElementById('btn-import-replace'),

    /* Owner Login modal */
    ownerLoginModal: document.getElementById('owner-login-modal'),
    ownerLoginForm: document.getElementById('owner-login-form'),
    ownerPasswordInput: document.getElementById('owner-password-input'),
    ownerLoginHint: document.getElementById('owner-login-hint'),
    ownerLoginError: document.getElementById('owner-login-error'),
    btnOwnerLoginSubmit: document.getElementById('btn-owner-login-submit'),

    toastContainer: document.getElementById('toast-container')
  };

  /* =========================================================
     Utility Helpers
     ========================================================= */
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRupiah(amount) {
    if (amount === null || amount === undefined || amount === '' || Number.isNaN(Number(amount))) {
      return '-';
    }
    const num = Math.max(0, Math.round(Number(amount)));
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getOffsetDateISO(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDateID(isoDate) {
    if (!isoDate) return '-';
    const parts = String(isoDate).slice(0, 10).split('-');
    if (parts.length !== 3) return isoDate;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const mIdx = parseInt(parts[1], 10) - 1;
    if (mIdx < 0 || mIdx > 11) return isoDate;
    return `${parseInt(parts[2], 10)} ${months[mIdx]} ${parts[0]}`;
  }

  function formatCurrentMonthLabel() {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const now = new Date();
    return `${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  function formatPrintTimestamp() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }

  function formatReceiptCode(seq) {
    return 'RST-' + String(seq).padStart(3, '0');
  }

  function extractSeqFromCode(code) {
    const match = String(code || '').match(/(\d+)$/);
    return match ? parseInt(match[1], 10) : 0;
  }

  function generateUid() {
    return 'srv_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function getStatusClass(status) {
    switch (status) {
      case 'Antre / Dicek':
        return { pill: 'status--antre', dot: 'status-dot--antre' };
      case 'Tunggu Sparepart':
        return { pill: 'status--tunggu', dot: 'status-dot--tunggu' };
      case 'Selesai':
        return { pill: 'status--selesai', dot: 'status-dot--selesai' };
      case 'Sudah Diambil':
        return { pill: 'status--diambil', dot: 'status-dot--diambil' };
      default:
        return { pill: 'status--antre', dot: 'status-dot--antre' };
    }
  }

  function isCurrentMonth(isoDate) {
    if (!isoDate) return false;
    const now = new Date();
    const targetPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return String(isoDate).startsWith(targetPrefix);
  }

  function parseOptionalCost(raw) {
    if (raw === '' || raw === null || raw === undefined) return null;
    const num = Number(raw);
    if (Number.isNaN(num) || num < 0) return null;
    return Math.round(num);
  }

  function getDeviceDisplay(record) {
    if (record.deviceType === 'Lainnya' && record.customDevice) {
      return record.customDevice;
    }
    return record.deviceType || 'Lainnya';
  }

  /* =========================================================
     Initial Seed Data (Marked as isSample: true)
     ========================================================= */
  function createSampleData() {
    const nowIso = new Date().toISOString();
    return {
      nextSeq: 6,
      records: [
        {
          id: 'sample_1',
          notaCode: 'RST-001',
          customerName: 'Budi Santoso',
          whatsapp: '081234567890',
          deviceType: 'TV LED/CRT',
          customDevice: '',
          brandModel: 'Samsung UA32T4003',
          issue: 'Layar gelap tapi suara normal, lampu indikator berkedip 2x.',
          estimatedCost: 350000,
          finalCost: null,
          techNote: 'Kemungkinan backlight putus, menunggu stok LED strip.',
          dateIn: getOffsetDateISO(-3),
          status: 'Tunggu Sparepart',
          completedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
          isSample: true
        },
        {
          id: 'sample_2',
          notaCode: 'RST-002',
          customerName: 'Siti Aminah',
          whatsapp: '085678901234',
          deviceType: 'Kipas Angin',
          customDevice: '',
          brandModel: 'Miyako KAS-1618',
          issue: 'Putaran sangat pelan dan motor cepat panas.',
          estimatedCost: 75000,
          finalCost: 65000,
          techNote: 'Ganti kapasitor 1.5uF & bersihkan + lumasi bushing.',
          dateIn: getOffsetDateISO(-2),
          status: 'Selesai',
          completedAt: getTodayISO(),
          createdAt: nowIso,
          updatedAt: nowIso,
          isSample: true
        },
        {
          id: 'sample_3',
          notaCode: 'RST-003',
          customerName: 'Hendra Wijaya',
          whatsapp: '082198765432',
          deviceType: 'Amplifier/Audio',
          customDevice: '',
          brandModel: 'Polytron PMA 9502',
          issue: 'Suara dengung keras di channel kiri dan volume kresek.',
          estimatedCost: 150000,
          finalCost: null,
          techNote: '',
          dateIn: getTodayISO(),
          status: 'Antre / Dicek',
          completedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
          isSample: true
        },
        {
          id: 'sample_4',
          notaCode: 'RST-004',
          customerName: 'Dewi Lestari',
          whatsapp: '081355443322',
          deviceType: 'Setrika',
          customDevice: '',
          brandModel: 'Philips GC1418',
          issue: 'Tidak mau panas sama sekali saat dicolokkan.',
          estimatedCost: 60000,
          finalCost: 55000,
          techNote: 'Ganti thermal fuse & rapikan konektor kabel.',
          dateIn: getOffsetDateISO(-6),
          status: 'Sudah Diambil',
          completedAt: getOffsetDateISO(-4),
          createdAt: nowIso,
          updatedAt: nowIso,
          isSample: true
        },
        {
          id: 'sample_5',
          notaCode: 'RST-005',
          customerName: 'Rizky Pratama',
          whatsapp: '087811223344',
          deviceType: 'Rice Cooker',
          customDevice: '',
          brandModel: 'Miyako MCM-508',
          issue: 'Nasi cepat basi dan mode penghangat tidak panas.',
          estimatedCost: 70000,
          finalCost: null,
          techNote: 'Cek elemen penghangat samping & thermostat.',
          dateIn: getOffsetDateISO(-1),
          status: 'Antre / Dicek',
          completedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
          isSample: true
        }
      ]
    };
  }

  /* =========================================================
     Storage Layer
     ========================================================= */
  function loadFromStorage() {
    /* Settings */
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        if (parsed && typeof parsed === 'object') {
          state.settings = {
            ...DEFAULT_SETTINGS,
            businessName: typeof parsed.businessName === 'string' && parsed.businessName.trim()
              ? parsed.businessName.trim()
              : DEFAULT_SETTINGS.businessName,
            address: typeof parsed.address === 'string' ? parsed.address : '',
            phone: typeof parsed.phone === 'string' ? parsed.phone : '',
            receiptFooter: typeof parsed.receiptFooter === 'string' ? parsed.receiptFooter : DEFAULT_SETTINGS.receiptFooter,
            paperWidth: parsed.paperWidth === '80mm' ? '80mm' : '58mm',
            gasUrl: typeof parsed.gasUrl === 'string' ? parsed.gasUrl.trim() : ''
          };
        }
      }
    } catch (err) {
      console.warn('Gagal memuat pengaturan:', err);
      state.settings = { ...DEFAULT_SETTINGS };
    }

    state.activePaperWidth = state.settings.paperWidth;

    /* Service Records */
    try {
      const savedData = localStorage.getItem(STORAGE_KEY_DATA);
      if (savedData === null) {
        const seed = createSampleData();
        state.records = seed.records;
        state.nextSeq = seed.nextSeq;
        saveData();
      } else {
        const parsed = JSON.parse(savedData);
        if (parsed && Array.isArray(parsed.records)) {
          state.records = parsed.records.map(normalizeRecord).filter(Boolean);
          const maxSeq = state.records.reduce((max, r) => Math.max(max, extractSeqFromCode(r.notaCode)), 0);
          state.nextSeq = Math.max(Number(parsed.nextSeq) || 1, maxSeq + 1);
        } else {
          state.records = [];
          state.nextSeq = 1;
        }
      }
    } catch (err) {
      console.warn('Gagal memuat data servis:', err);
      state.records = [];
      state.nextSeq = 1;
      showToast('Gagal membaca data tersimpan di browser.', 'error');
    }
  }

  function normalizeRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const status = STATUS_OPTIONS.includes(raw.status) ? raw.status : 'Antre / Dicek';
    const rawDeviceType = String(raw.deviceType || '').trim();
    const isKnownType = DEVICE_TYPES.includes(rawDeviceType);
    const deviceType = isKnownType ? rawDeviceType : 'Lainnya';
    const customDevice = deviceType === 'Lainnya'
      ? String(raw.customDevice || (!isKnownType ? rawDeviceType : '')).trim()
      : '';
    return {
      id: raw.id ? String(raw.id) : generateUid(),
      notaCode: raw.notaCode ? String(raw.notaCode) : 'RST-000',
      customerName: String(raw.customerName || '').trim(),
      whatsapp: String(raw.whatsapp || '').trim(),
      deviceType,
      customDevice,
      brandModel: String(raw.brandModel || '').trim(),
      issue: String(raw.issue || '').trim(),
      estimatedCost: parseOptionalCost(raw.estimatedCost) ?? 0,
      finalCost: parseOptionalCost(raw.finalCost),
      techNote: String(raw.techNote || '').trim(),
      dateIn: raw.dateIn ? String(raw.dateIn).slice(0, 10) : getTodayISO(),
      status,
      completedAt: raw.completedAt ? String(raw.completedAt).slice(0, 10) : null,
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
      isSample: Boolean(raw.isSample)
    };
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify({
        version: 1,
        nextSeq: state.nextSeq,
        records: state.records
      }));
    } catch (err) {
      console.error('Gagal menyimpan data:', err);
      showToast('Penyimpanan browser penuh atau diblokir.', 'error');
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(state.settings));
    } catch (err) {
      console.error('Gagal menyimpan pengaturan:', err);
      showToast('Gagal menyimpan pengaturan usaha.', 'error');
    }
  }

  /* =========================================================
     Google Sheets Sync Layer (via Apps Script Web App)
     ========================================================= */
  function isSheetsEnabled() {
    const url = (state.settings.gasUrl || '').trim();
    return /^https:\/\/script\.google(usercontent)?\.com\//i.test(url);
  }

  function setSyncStatus(mode, label) {
    if (!dom.syncStatusBtn || !dom.syncStatusText) return;
    dom.syncStatusBtn.classList.remove(
      'sync-pill--local',
      'sync-pill--syncing',
      'sync-pill--synced',
      'sync-pill--error'
    );
    dom.syncStatusBtn.classList.add(`sync-pill--${mode}`);
    dom.syncStatusText.textContent = label;
    state.isSyncing = mode === 'syncing';
  }

  function refreshIdleSyncBadge() {
    if (isSheetsEnabled()) {
      setSyncStatus('synced', 'Tersinkron');
    } else {
      setSyncStatus('local', 'Mode Lokal');
    }
  }

  async function sheetsGetAll({ silent = false, keyOverride = null } = {}) {
    if (!isSheetsEnabled()) {
      setSyncStatus('local', 'Mode Lokal');
      return false;
    }

    const url = state.settings.gasUrl.trim();
    const activeKey = keyOverride !== null ? keyOverride : (state.isOwnerMode ? state.ownerKey : '');
    setSyncStatus('syncing', 'Menyinkronkan...');

    try {
      const sep = url.includes('?') ? '&' : '?';
      const keyParam = activeKey ? `&key=${encodeURIComponent(activeKey)}` : '';
      const res = await fetch(`${url}${sep}t=${Date.now()}${keyParam}`, {
        method: 'GET',
        cache: 'no-store'
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (!data || data.ok === false) {
        throw new Error((data && data.error) || 'Respons tidak valid dari Apps Script');
      }

      const records = Array.isArray(data.records)
        ? data.records.map(normalizeRecord).filter(Boolean)
        : [];

      if (data.isAdmin) {
        const maxSeq = records.reduce((max, r) => Math.max(max, extractSeqFromCode(r.notaCode)), 0);
        state.records = records;
        state.nextSeq = Math.max(Number(data.nextSeq) || 1, maxSeq + 1);
        saveData();
      } else {
        /* Mode Pengunjung: jangan timpa data lokal penuh jika server hanya mengirim data publik */
        if (state.isOwnerMode) {
          state.isOwnerMode = false;
          state.ownerKey = '';
          sessionStorage.removeItem(SESSION_KEY_OWNER_PASS);
          applyAuthModeUI();
        }
        state.records = records;
      }

      renderRecords();
      setSyncStatus('synced', 'Tersinkron');

      if (!silent) {
        showToast(`Data berhasil ditarik dari Google Sheets (${records.length} catatan).`, 'success');
      }
      return true;
    } catch (err) {
      console.error('Google Sheets GET error:', err);
      setSyncStatus('error', 'Gagal Sinkron');
      if (!silent) {
        showToast('Gagal mengambil data dari Google Sheets. Periksa URL Web App & izin deploy.', 'error');
      }
      return false;
    }
  }

  async function sheetsPost(payload, { silent = false } = {}) {
    if (!isSheetsEnabled()) return false;
    if (!state.isOwnerMode || !state.ownerKey) return false;

    const url = state.settings.gasUrl.trim();
    setSyncStatus('syncing', 'Menyinkronkan...');

    try {
      // Gunakan text/plain agar browser tidak mengirim preflight OPTIONS ke Apps Script
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          ...payload,
          key: state.ownerKey
        })
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (!data || data.ok === false) {
        if (data && data.unauthorized) {
          lockOwnerMode({ skipToast: true, skipFetch: true });
          showToast('Sesi Mode Pemilik tidak valid atau password berubah.', 'error');
          return false;
        }
        throw new Error((data && data.error) || 'Gagal menyimpan ke Google Sheets');
      }

      setSyncStatus('synced', 'Tersinkron');
      return true;
    } catch (err) {
      console.error('Google Sheets POST error:', err);
      setSyncStatus('error', 'Gagal Sinkron');
      if (!silent) {
        showToast('Tersimpan lokal, tapi gagal sinkron ke Google Sheets.', 'error');
      }
      return false;
    }
  }

  /* =========================================================
     Toast Notifications
     ========================================================= */
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `<span class="toast-dot" aria-hidden="true"></span><span>${escapeHtml(message)}</span>`;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => toast.remove(), 200);
    }, 3200);
  }

  /* =========================================================
     Modal Helpers
     ========================================================= */
  function openModal(modalEl) {
    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    const anyOpen = document.querySelector('.modal-backdrop:not([hidden])');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }

  function openConfirmModal({ title, messageHtml, confirmText = 'Hapus', onConfirm }) {
    dom.confirmTitle.textContent = title;
    dom.confirmMessage.innerHTML = messageHtml;
    dom.btnConfirmProceed.textContent = confirmText;
    state.pendingConfirmAction = onConfirm;
    openModal(dom.confirmModal);
  }

  /* =========================================================
     Filtering & Stats Calculation
     ========================================================= */
  function getFilteredRecords() {
    const query = state.searchQuery.trim().toLowerCase();
    return state.records
      .filter((item) => {
        if (!state.isOwnerMode) {
          if (item.status !== 'Selesai' && item.status !== 'Sudah Diambil') {
            return false;
          }
          if (!query) return true;
          return (
            getDeviceDisplay(item).toLowerCase().includes(query) ||
            item.deviceType.toLowerCase().includes(query) ||
            item.brandModel.toLowerCase().includes(query) ||
            item.issue.toLowerCase().includes(query)
          );
        }

        if (state.statusFilter !== 'ALL' && item.status !== state.statusFilter) {
          return false;
        }
        if (!query) return true;
        return (
          item.customerName.toLowerCase().includes(query) ||
          getDeviceDisplay(item).toLowerCase().includes(query) ||
          item.deviceType.toLowerCase().includes(query) ||
          item.brandModel.toLowerCase().includes(query) ||
          item.notaCode.toLowerCase().includes(query) ||
          item.whatsapp.toLowerCase().includes(query) ||
          item.issue.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        /* Newest date first, then highest nota sequence */
        if (b.dateIn !== a.dateIn) {
          return b.dateIn.localeCompare(a.dateIn);
        }
        return extractSeqFromCode(b.notaCode) - extractSeqFromCode(a.notaCode);
      });
  }

  function applyAuthModeUI() {
    document.querySelectorAll('[data-owner-only]').forEach((el) => {
      el.hidden = !state.isOwnerMode;
    });

    if (dom.publicModeNotice) {
      dom.publicModeNotice.hidden = state.isOwnerMode;
    }

    if (dom.btnOwnerLock) {
      dom.btnOwnerLock.classList.toggle('btn-lock-unlocked', state.isOwnerMode);
      dom.btnOwnerLock.title = state.isOwnerMode
        ? 'Kunci Kembali / Keluar Mode Pemilik'
        : 'Masuk Mode Pemilik';
      dom.btnOwnerLock.setAttribute('aria-label', dom.btnOwnerLock.title);
    }

    if (dom.iconLockClosed && dom.iconLockOpen) {
      dom.iconLockClosed.hidden = state.isOwnerMode;
      dom.iconLockOpen.hidden = !state.isOwnerMode;
    }

    if (dom.searchInput) {
      dom.searchInput.placeholder = state.isOwnerMode
        ? 'Cari nama pelanggan, jenis barang, merek, atau no. nota...'
        : 'Cari nama barang, merek, atau jenis kerusakan...';
    }

    if (dom.footerNoteText) {
      dom.footerNoteText.innerHTML = state.isOwnerMode
        ? 'Mode Pemilik aktif. Lakukan <strong>Export JSON</strong> secara berkala untuk cadangan.'
        : 'Daftar status servis selesai — Rayhan Service Elektronik Rumah Tangga.';
    }
  }

  function updateStatsAndCounts() {
    let antreCount = 0;
    let waitingCount = 0;
    let readyCount = 0;
    let pickedUpCount = 0;
    let completedThisMonth = 0;
    let hasSample = false;

    for (const r of state.records) {
      if (r.isSample) hasSample = true;

      if (r.status === 'Antre / Dicek') antreCount++;
      else if (r.status === 'Tunggu Sparepart') waitingCount++;
      else if (r.status === 'Selesai') readyCount++;
      else if (r.status === 'Sudah Diambil') pickedUpCount++;

      if (r.status === 'Selesai' || r.status === 'Sudah Diambil') {
        const refDate = r.completedAt || r.dateIn;
        if (isCurrentMonth(refDate)) {
          completedThisMonth++;
        }
      }
    }

    const activeTotal = antreCount + waitingCount + readyCount;

    dom.statActiveCount.textContent = String(activeTotal);
    dom.statActiveMeta.textContent = activeTotal > 0
      ? `${antreCount} antre · ${waitingCount} tunggu part · ${readyCount} siap diambil`
      : 'Semua barang sudah diambil';

    dom.statWaitingCount.textContent = String(waitingCount);
    dom.statCompletedCount.textContent = String(completedThisMonth);
    dom.statCompletedMeta.textContent = `Periode ${formatCurrentMonthLabel()}`;

    /* Update filter pill badges */
    const countMap = {
      'ALL': state.records.length,
      'Antre / Dicek': antreCount,
      'Tunggu Sparepart': waitingCount,
      'Selesai': readyCount,
      'Sudah Diambil': pickedUpCount
    };

    dom.filterPills.querySelectorAll('[data-count-for]').forEach((el) => {
      const key = el.getAttribute('data-count-for');
      el.textContent = String(countMap[key] ?? 0);
    });

    /* Header business subtitle */
    dom.headerBusinessSubtitle.textContent = state.settings.businessName;

    /* Footer count */
    const visibleCount = state.isOwnerMode
      ? state.records.length
      : state.records.filter((r) => r.status === 'Selesai' || r.status === 'Sudah Diambil').length;
    dom.footerRecordCount.textContent = `${visibleCount} catatan servis`;

    /* Sample banner & button state (Owner Mode only) */
    dom.sampleBanner.hidden = !(state.isOwnerMode && hasSample);
    dom.btnSettingsClearSample.hidden = !hasSample;
  }

  /* =========================================================
     Rendering Service Table & Mobile Cards
     ========================================================= */
  function buildStatusBadgeHtml(record) {
    const cls = getStatusClass(record.status);
    return `
      <span class="status-badge ${cls.pill}">
        <span class="status-badge-dot ${cls.dot}" aria-hidden="true"></span>
        <span>${escapeHtml(record.status)}</span>
      </span>
    `;
  }

  function buildStatusSelectHtml(record) {
    const cls = getStatusClass(record.status);
    const options = STATUS_OPTIONS.map((opt) => (
      `<option value="${escapeHtml(opt)}"${opt === record.status ? ' selected' : ''}>${escapeHtml(opt)}</option>`
    )).join('');

    return `
      <span class="status-select-wrap">
        <span class="status-dot ${cls.dot}" aria-hidden="true"></span>
        <select
          class="status-select ${cls.pill}"
          data-action="change-status"
          data-id="${escapeHtml(record.id)}"
          aria-label="Ubah status untuk ${escapeHtml(record.customerName)}"
        >
          ${options}
        </select>
      </span>
    `;
  }

  function renderCostHtml(record) {
    if (record.finalCost !== null && record.finalCost !== undefined) {
      return `
        <div class="cost-main">${escapeHtml(formatRupiah(record.finalCost))}</div>
        <div class="cost-sub">Est. ${escapeHtml(formatRupiah(record.estimatedCost))}</div>
      `;
    }
    return `
      <div class="cost-main">${escapeHtml(formatRupiah(record.estimatedCost))}</div>
      <div class="cost-sub">Estimasi</div>
    `;
  }

  function renderRecords() {
    applyAuthModeUI();
    updateStatsAndCounts();

    const filtered = getFilteredRecords();

    if (filtered.length === 0) {
      dom.tableWrapper.hidden = true;
      dom.cardsContainer.hidden = true;
      dom.emptyState.hidden = false;

      if (!state.isOwnerMode) {
        dom.emptyTitle.textContent = state.searchQuery.trim()
          ? 'Tidak ada hasil yang cocok'
          : 'Belum ada servis yang selesai';
        dom.emptyDesc.textContent = state.searchQuery.trim()
          ? 'Coba ubah kata kunci pencarian nama barang atau kerusakan.'
          : 'Perangkat yang sudah selesai diperbaiki akan tampil di halaman ini.';
        dom.btnEmptyAction.hidden = !state.searchQuery.trim();
        dom.btnEmptyAction.textContent = 'Reset Pencarian';
        dom.btnEmptyAction.dataset.mode = 'reset';
      } else if (state.records.length === 0) {
        dom.btnEmptyAction.hidden = false;
        dom.emptyTitle.textContent = 'Belum ada data servis';
        dom.emptyDesc.textContent = 'Tambahkan servis baru untuk mulai mencatat perbaikan pelanggan Anda.';
        dom.btnEmptyAction.textContent = 'Tambah Servis Baru';
        dom.btnEmptyAction.dataset.mode = 'add';
      } else {
        dom.btnEmptyAction.hidden = false;
        dom.emptyTitle.textContent = 'Tidak ada hasil yang cocok';
        dom.emptyDesc.textContent = 'Coba ubah kata kunci pencarian atau pilih filter status "Semua".';
        dom.btnEmptyAction.textContent = 'Reset Pencarian & Filter';
        dom.btnEmptyAction.dataset.mode = 'reset';
      }
      return;
    }

    dom.emptyState.hidden = true;
    dom.tableWrapper.hidden = false;
    dom.cardsContainer.hidden = false;

    if (!state.isOwnerMode) {
      /* Mode Pengunjung (Publik): hanya 3 kolom aman */
      dom.serviceTableHead.innerHTML = `
        <tr>
          <th>Perangkat / Merek</th>
          <th>Kerusakan</th>
          <th>Status</th>
        </tr>
      `;

      dom.tableBody.innerHTML = filtered.map((r) => `
        <tr>
          <td>
            <div class="cell-primary">${escapeHtml(getDeviceDisplay(r))}</div>
            <div class="cell-secondary">${escapeHtml(r.brandModel)}</div>
          </td>
          <td>
            <div class="cell-issue">${escapeHtml(r.issue)}</div>
          </td>
          <td>
            ${buildStatusBadgeHtml(r)}
          </td>
        </tr>
      `).join('');

      dom.cardsContainer.innerHTML = filtered.map((r) => `
        <article class="service-card">
          <div class="service-card-top">
            <div>
              <div class="cell-primary">${escapeHtml(getDeviceDisplay(r))}</div>
              <div class="cell-secondary">${escapeHtml(r.brandModel)}</div>
            </div>
            ${buildStatusBadgeHtml(r)}
          </div>
          <div class="service-card-issue">${escapeHtml(r.issue)}</div>
        </article>
      `).join('');
      return;
    }

    /* Mode Pemilik (Lengkap): 8 kolom */
    dom.serviceTableHead.innerHTML = `
      <tr>
        <th>No. Nota</th>
        <th>Pelanggan</th>
        <th>Perangkat</th>
        <th>Kerusakan &amp; Catatan</th>
        <th>Tgl Masuk</th>
        <th class="text-right">Biaya</th>
        <th>Status</th>
        <th class="text-right">Aksi</th>
      </tr>
    `;

    /* Desktop Table Rows */
    dom.tableBody.innerHTML = filtered.map((r) => `
      <tr>
        <td>
          <span class="nota-code">${escapeHtml(r.notaCode)}</span>
        </td>
        <td>
          <div class="cell-primary">${escapeHtml(r.customerName)}</div>
          <div class="cell-secondary cell-mono">${escapeHtml(r.whatsapp)}</div>
        </td>
        <td>
          <div class="cell-primary">${escapeHtml(getDeviceDisplay(r))}</div>
          <div class="cell-secondary">${escapeHtml(r.brandModel)}</div>
        </td>
        <td>
          <div class="cell-issue">${escapeHtml(r.issue)}</div>
          ${r.techNote ? `<div class="cell-note">Catatan: ${escapeHtml(r.techNote)}</div>` : ''}
        </td>
        <td>
          <span class="cell-date">${escapeHtml(formatDateID(r.dateIn))}</span>
        </td>
        <td class="text-right">
          ${renderCostHtml(r)}
        </td>
        <td>
          ${buildStatusSelectHtml(r)}
        </td>
        <td class="text-right">
          <div class="row-actions">
            <button type="button" class="action-btn action-btn--icon-only action-btn--print" data-action="print" data-id="${escapeHtml(r.id)}" title="Cetak Nota" aria-label="Cetak Nota ${escapeHtml(r.notaCode)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="6 9 6 2 18 2 18 9"/>
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
                <rect x="6" y="14" width="12" height="8"/>
              </svg>
            </button>
            <button type="button" class="action-btn action-btn--icon-only" data-action="edit" data-id="${escapeHtml(r.id)}" title="Edit data servis" aria-label="Edit ${escapeHtml(r.notaCode)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
            <button type="button" class="action-btn action-btn--icon-only action-btn--delete" data-action="delete" data-id="${escapeHtml(r.id)}" title="Hapus data servis" aria-label="Hapus ${escapeHtml(r.notaCode)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                <path d="M10 11v6"/>
                <path d="M14 11v6"/>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    /* Mobile Card Layout */
    dom.cardsContainer.innerHTML = filtered.map((r) => `
      <article class="service-card">
        <div class="service-card-top">
          <div>
            <span class="nota-code">${escapeHtml(r.notaCode)}</span>
            <div class="cell-primary" style="margin-top:2px;">${escapeHtml(r.customerName)}</div>
            <div class="cell-secondary cell-mono">${escapeHtml(r.whatsapp)}</div>
          </div>
          ${buildStatusSelectHtml(r)}
        </div>

        <div class="service-card-grid">
          <div>
            <span class="service-card-label">Perangkat</span>
            <strong>${escapeHtml(getDeviceDisplay(r))}</strong>
            <div class="cell-secondary">${escapeHtml(r.brandModel)}</div>
          </div>
          <div>
            <span class="service-card-label">Tgl Masuk</span>
            <span>${escapeHtml(formatDateID(r.dateIn))}</span>
            <div class="cell-secondary" style="margin-top:4px;">
              ${r.finalCost !== null && r.finalCost !== undefined
                ? `Akhir: <strong style="color:var(--text-primary)">${escapeHtml(formatRupiah(r.finalCost))}</strong>`
                : `Est.: <strong style="color:var(--text-primary)">${escapeHtml(formatRupiah(r.estimatedCost))}</strong>`}
            </div>
          </div>
        </div>

        <div class="service-card-issue">
          ${escapeHtml(r.issue)}
          ${r.techNote ? `<div class="cell-note">Catatan: ${escapeHtml(r.techNote)}</div>` : ''}
        </div>

        <div class="service-card-actions">
          <button type="button" class="action-btn action-btn--print" data-action="print" data-id="${escapeHtml(r.id)}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="6 9 6 2 18 2 18 9"/>
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
              <rect x="6" y="14" width="12" height="8"/>
            </svg>
            <span>Cetak Nota</span>
          </button>
          <button type="button" class="action-btn" data-action="edit" data-id="${escapeHtml(r.id)}">Edit</button>
          <button type="button" class="action-btn action-btn--delete" data-action="delete" data-id="${escapeHtml(r.id)}">Hapus</button>
        </div>
      </article>
    `).join('');
  }

  /* =========================================================
     Add / Edit Service Modal
     ========================================================= */
  function syncCustomDeviceVisibility(shouldFocus = false) {
    const isOther = dom.fieldDeviceType.value === 'Lainnya';
    dom.fieldCustomDeviceWrap.hidden = !isOther;
    dom.fieldCustomDevice.required = isOther;
    if (!isOther) {
      dom.fieldCustomDevice.value = '';
    } else if (shouldFocus) {
      setTimeout(() => dom.fieldCustomDevice.focus(), 40);
    }
  }

  function openAddServiceModal() {
    dom.serviceForm.reset();
    dom.serviceFormError.hidden = true;
    dom.fieldId.value = '';
    dom.fieldDateIn.value = getTodayISO();
    dom.fieldDeviceType.value = 'TV LED/CRT';
    dom.fieldCustomDevice.value = '';
    syncCustomDeviceVisibility(false);
    dom.fieldStatus.value = 'Antre / Dicek';
    dom.serviceModalTitle.textContent = 'Catat Servis Baru';
    dom.serviceModalSubtitle.textContent = `Nomor nota otomatis berikutnya: ${formatReceiptCode(state.nextSeq)}`;
    dom.btnSaveService.textContent = 'Simpan Servis';
    openModal(dom.serviceModal);
    setTimeout(() => dom.fieldCustomerName.focus(), 60);
  }

  function openEditServiceModal(recordId) {
    const record = state.records.find((r) => r.id === recordId);
    if (!record) return;

    dom.serviceForm.reset();
    dom.serviceFormError.hidden = true;
    dom.fieldId.value = record.id;
    dom.fieldCustomerName.value = record.customerName;
    dom.fieldWhatsapp.value = record.whatsapp;
    dom.fieldDeviceType.value = record.deviceType;
    dom.fieldCustomDevice.value = record.customDevice || '';
    syncCustomDeviceVisibility(false);
    dom.fieldBrandModel.value = record.brandModel;
    dom.fieldIssue.value = record.issue;
    dom.fieldEstimatedCost.value = record.estimatedCost || '';
    dom.fieldFinalCost.value = record.finalCost !== null && record.finalCost !== undefined ? record.finalCost : '';
    dom.fieldDateIn.value = record.dateIn;
    dom.fieldStatus.value = record.status;
    dom.fieldTechNote.value = record.techNote || '';

    dom.serviceModalTitle.textContent = `Edit Servis — ${record.notaCode}`;
    dom.serviceModalSubtitle.textContent = `Pelanggan: ${record.customerName}`;
    dom.btnSaveService.textContent = 'Simpan Perubahan';
    openModal(dom.serviceModal);
  }

  function handleSaveService(event) {
    event.preventDefault();

    const customerName = dom.fieldCustomerName.value.trim();
    const whatsapp = dom.fieldWhatsapp.value.trim();
    const deviceType = dom.fieldDeviceType.value;
    const customDevice = deviceType === 'Lainnya' ? dom.fieldCustomDevice.value.trim() : '';
    const brandModel = dom.fieldBrandModel.value.trim();
    const issue = dom.fieldIssue.value.trim();
    const estimatedCost = parseOptionalCost(dom.fieldEstimatedCost.value) ?? 0;
    const finalCost = parseOptionalCost(dom.fieldFinalCost.value);
    const dateIn = dom.fieldDateIn.value || getTodayISO();
    const status = STATUS_OPTIONS.includes(dom.fieldStatus.value) ? dom.fieldStatus.value : 'Antre / Dicek';
    const techNote = dom.fieldTechNote.value.trim();

    if (!customerName || !whatsapp || !brandModel || !issue) {
      dom.serviceFormError.textContent = 'Harap lengkapi Nama Pelanggan, Nomor WhatsApp, Merek/Model, dan Gejala Kerusakan.';
      dom.serviceFormError.hidden = false;
      return;
    }

    if (deviceType === 'Lainnya' && !customDevice) {
      dom.serviceFormError.textContent = 'Harap isi nama jenis barang pada kolom Lainnya.';
      dom.serviceFormError.hidden = false;
      dom.fieldCustomDevice.focus();
      return;
    }

    const editingId = dom.fieldId.value;
    const nowIso = new Date().toISOString();

    if (editingId) {
      const idx = state.records.findIndex((r) => r.id === editingId);
      if (idx === -1) return;

      const prev = state.records[idx];
      let completedAt = prev.completedAt;
      if (status === 'Selesai' || status === 'Sudah Diambil') {
        completedAt = completedAt || getTodayISO();
      } else {
        completedAt = null;
      }

      const updatedRecord = {
        ...prev,
        customerName,
        whatsapp,
        deviceType,
        customDevice,
        brandModel,
        issue,
        estimatedCost,
        finalCost,
        dateIn,
        status,
        techNote,
        completedAt,
        updatedAt: nowIso
      };

      state.records[idx] = updatedRecord;

      saveData();
      closeModal(dom.serviceModal);
      renderRecords();
      showToast(`Data servis ${prev.notaCode} berhasil diperbarui.`, 'success');
      sheetsPost({ action: 'update', record: updatedRecord });
    } else {
      const notaCode = formatReceiptCode(state.nextSeq);
      state.nextSeq += 1;

      const completedAt = (status === 'Selesai' || status === 'Sudah Diambil') ? getTodayISO() : null;

      const newRecord = {
        id: generateUid(),
        notaCode,
        customerName,
        whatsapp,
        deviceType,
        customDevice,
        brandModel,
        issue,
        estimatedCost,
        finalCost,
        dateIn,
        status,
        techNote,
        completedAt,
        createdAt: nowIso,
        updatedAt: nowIso,
        isSample: false
      };

      state.records.unshift(newRecord);

      saveData();
      closeModal(dom.serviceModal);
      renderRecords();
      showToast(`Servis baru ${notaCode} berhasil dicatat.`, 'success');
      sheetsPost({ action: 'add', record: newRecord });
    }
  }

  /* =========================================================
     Quick Status Change & Delete
     ========================================================= */
  function handleQuickStatusChange(recordId, newStatus) {
    if (!STATUS_OPTIONS.includes(newStatus)) return;
    const record = state.records.find((r) => r.id === recordId);
    if (!record || record.status === newStatus) return;

    record.status = newStatus;
    record.updatedAt = new Date().toISOString();
    if (newStatus === 'Selesai' || newStatus === 'Sudah Diambil') {
      record.completedAt = record.completedAt || getTodayISO();
    } else {
      record.completedAt = null;
    }

    saveData();
    renderRecords();
    showToast(`Status ${record.notaCode} diubah ke "${newStatus}".`, 'info');
    sheetsPost({
      action: 'updateStatus',
      id: record.id,
      status: record.status,
      completedAt: record.completedAt,
      updatedAt: record.updatedAt
    });
  }

  function handleDeleteRequest(recordId) {
    const record = state.records.find((r) => r.id === recordId);
    if (!record) return;

    openConfirmModal({
      title: 'Hapus Data Servis',
      messageHtml: `Hapus catatan servis <strong>${escapeHtml(record.notaCode)}</strong> milik <strong>${escapeHtml(record.customerName)}</strong> (${escapeHtml(getDeviceDisplay(record))} — ${escapeHtml(record.brandModel)})? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: 'Ya, Hapus',
      onConfirm: () => {
        state.records = state.records.filter((r) => r.id !== recordId);
        saveData();
        renderRecords();
        showToast(`Data servis ${record.notaCode} telah dihapus.`, 'info');
        sheetsPost({ action: 'delete', id: recordId });
      }
    });
  }

  /* =========================================================
     Thermal Receipt Preview & Print (58mm / 80mm)
     ========================================================= */
  function openReceiptModal(recordId) {
    const record = state.records.find((r) => r.id === recordId);
    if (!record) return;

    state.activeReceiptId = recordId;
    state.activePaperWidth = state.settings.paperWidth === '80mm' ? '80mm' : '58mm';
    renderReceiptPreview(record);
    openModal(dom.receiptModal);
  }

  function updatePaperWidthUI() {
    dom.receiptPrintable.classList.remove('paper-58mm', 'paper-80mm');
    dom.receiptPrintable.classList.add(state.activePaperWidth === '80mm' ? 'paper-80mm' : 'paper-58mm');

    dom.receiptModal.querySelectorAll('[data-paper-width]').forEach((btn) => {
      const isMatch = btn.getAttribute('data-paper-width') === state.activePaperWidth;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    /* Inject matching @page rule for thermal cash-register printers */
    dom.printPageStyle.textContent = `@media print { @page { size: ${state.activePaperWidth} auto; margin: 0mm; } }`;
  }

  function renderReceiptPreview(record) {
    updatePaperWidthUI();

    const s = state.settings;
    const hasFinalCost = record.finalCost !== null && record.finalCost !== undefined;
    const totalLabel = hasFinalCost ? 'TOTAL BIAYA' : 'ESTIMASI BIAYA';
    const totalValue = hasFinalCost ? record.finalCost : record.estimatedCost;

    const shopInfoLines = [];
    if (s.address && s.address.trim()) shopInfoLines.push(s.address.trim());
    if (s.phone && s.phone.trim()) shopInfoLines.push('WA/Telp: ' + s.phone.trim());

    dom.receiptPrintable.innerHTML = `
      <div class="rcpt-center">
        <div class="rcpt-title-tag">NOTA TANDA TERIMA SERVIS</div>
        ${shopInfoLines.length ? `<p class="rcpt-shop-info">${escapeHtml(shopInfoLines.join('\n'))}</p>` : ''}
      </div>

      <hr class="rcpt-divider-solid">

      <div class="rcpt-row">
        <span class="rcpt-label">No. Nota</span>
        <span class="rcpt-val">${escapeHtml(record.notaCode)}</span>
      </div>
      <div class="rcpt-row">
        <span class="rcpt-label">Tgl Masuk</span>
        <span class="rcpt-val">${escapeHtml(formatDateID(record.dateIn))}</span>
      </div>
      <div class="rcpt-row">
        <span class="rcpt-label">Status</span>
        <span class="rcpt-val">${escapeHtml(record.status)}</span>
      </div>

      <hr class="rcpt-divider">

      <div class="rcpt-row">
        <span class="rcpt-label">Pelanggan</span>
        <span class="rcpt-val">${escapeHtml(record.customerName)}</span>
      </div>
      <div class="rcpt-row">
        <span class="rcpt-label">WhatsApp</span>
        <span class="rcpt-val">${escapeHtml(record.whatsapp)}</span>
      </div>

      <hr class="rcpt-divider">

      <div class="rcpt-block">
        <div class="rcpt-block-label">Unit Elektronik</div>
        <p class="rcpt-block-text">${escapeHtml(getDeviceDisplay(record))} — ${escapeHtml(record.brandModel)}</p>
      </div>

      <div class="rcpt-block" style="margin-top:6px;">
        <div class="rcpt-block-label">Gejala Kerusakan</div>
        <p class="rcpt-block-text">${escapeHtml(record.issue)}</p>
      </div>

      ${record.techNote ? `
      <div class="rcpt-block" style="margin-top:6px;">
        <div class="rcpt-block-label">Catatan Teknisi</div>
        <p class="rcpt-block-text">${escapeHtml(record.techNote)}</p>
      </div>
      ` : ''}

      <hr class="rcpt-divider">

      ${hasFinalCost ? `
      <div class="rcpt-row">
        <span class="rcpt-label">Estimasi Awal</span>
        <span class="rcpt-val">${escapeHtml(formatRupiah(record.estimatedCost))}</span>
      </div>
      ` : ''}

      <div class="rcpt-total-row">
        <span>${escapeHtml(totalLabel)}</span>
        <span>${escapeHtml(formatRupiah(totalValue))}</span>
      </div>

      <hr class="rcpt-divider-solid">

      ${s.receiptFooter && s.receiptFooter.trim()
        ? `<p class="rcpt-footer-note">${escapeHtml(s.receiptFooter.trim())}</p>`
        : ''}

      <p class="rcpt-printed-at">Dicetak: ${escapeHtml(formatPrintTimestamp())}</p>
    `;
  }

  /* =========================================================
     Settings Modal
     ========================================================= */
  function openSettingsModal() {
    dom.settingBusinessName.value = state.settings.businessName;
    dom.settingBusinessAddress.value = state.settings.address;
    dom.settingBusinessPhone.value = state.settings.phone;
    dom.settingReceiptFooter.value = state.settings.receiptFooter;
    dom.settingPaperWidth.value = state.settings.paperWidth;
    dom.settingGasUrl.value = state.settings.gasUrl || '';
    openModal(dom.settingsModal);
  }

  function handleSaveSettings(event) {
    event.preventDefault();
    const prevGasUrl = (state.settings.gasUrl || '').trim();
    const nextGasUrl = dom.settingGasUrl.value.trim();

    if (nextGasUrl && !/^https:\/\/script\.google(usercontent)?\.com\//i.test(nextGasUrl)) {
      showToast('URL Apps Script harus diawali https://script.google.com/...', 'error');
      dom.settingGasUrl.focus();
      return;
    }

    const businessName = dom.settingBusinessName.value.trim() || DEFAULT_SETTINGS.businessName;
    state.settings = {
      businessName,
      address: dom.settingBusinessAddress.value.trim(),
      phone: dom.settingBusinessPhone.value.trim(),
      receiptFooter: dom.settingReceiptFooter.value.trim(),
      paperWidth: dom.settingPaperWidth.value === '80mm' ? '80mm' : '58mm',
      gasUrl: nextGasUrl
    };
    state.activePaperWidth = state.settings.paperWidth;
    saveSettings();
    closeModal(dom.settingsModal);
    updateStatsAndCounts();
    refreshIdleSyncBadge();
    showToast('Pengaturan usaha berhasil disimpan.', 'success');

    if (nextGasUrl && nextGasUrl !== prevGasUrl) {
      sheetsGetAll();
    }
  }

  function clearSampleRecords() {
    const sampleCount = state.records.filter((r) => r.isSample).length;
    if (sampleCount === 0) return;

    openConfirmModal({
      title: 'Hapus Contoh Data',
      messageHtml: `Hapus <strong>${sampleCount} contoh data servis</strong> awal? Data asli yang Anda tambahkan sendiri tidak akan ikut terhapus.`,
      confirmText: 'Hapus Contoh',
      onConfirm: () => {
        state.records = state.records.filter((r) => !r.isSample);
        if (state.records.length === 0) {
          state.nextSeq = 1;
        }
        saveData();
        renderRecords();
        closeModal(dom.settingsModal);
        showToast(`${sampleCount} contoh data berhasil dihapus.`, 'info');
        sheetsPost({ action: 'replaceAll', records: state.records });
      }
    });
  }

  function wipeAllRecords() {
    openConfirmModal({
      title: 'Kosongkan Semua Data',
      messageHtml: `Tindakan ini akan menghapus <strong>seluruh ${state.records.length} catatan servis</strong> dari penyimpanan saat ini. Pastikan Anda sudah melakukan <strong>Export JSON</strong> jika masih membutuhkan data tersebut.`,
      confirmText: 'Kosongkan Semua',
      onConfirm: () => {
        state.records = [];
        state.nextSeq = 1;
        saveData();
        renderRecords();
        closeModal(dom.settingsModal);
        showToast('Semua data servis telah dikosongkan.', 'info');
        sheetsPost({ action: 'replaceAll', records: [] });
      }
    });
  }

  /* =========================================================
     Backup: Export & Import JSON
     ========================================================= */
  function handleExportJson() {
    const payload = {
      app: 'Rayhan Service Tracker',
      version: 1,
      exportedAt: new Date().toISOString(),
      nextSeq: state.nextSeq,
      settings: state.settings,
      records: state.records
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rayhan-service-backup-${getTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast(`Backup JSON berhasil diunduh (${state.records.length} catatan).`, 'success');
  }

  function handleImportFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        let importedRecords = null;
        let importedSettings = null;
        let importedNextSeq = 1;

        if (Array.isArray(parsed)) {
          importedRecords = parsed;
        } else if (parsed && Array.isArray(parsed.records)) {
          importedRecords = parsed.records;
          importedNextSeq = Number(parsed.nextSeq) || 1;
          if (parsed.settings && typeof parsed.settings === 'object') {
            importedSettings = parsed.settings;
          }
        } else {
          throw new Error('Format JSON tidak sesuai.');
        }

        const normalized = importedRecords.map(normalizeRecord).filter(Boolean);
        state.pendingImportPayload = {
          records: normalized,
          nextSeq: importedNextSeq,
          settings: importedSettings
        };

        dom.importSummary.innerHTML = `Ditemukan <strong>${normalized.length} data servis</strong> di file <strong>${escapeHtml(file.name)}</strong>${importedSettings ? ' beserta pengaturan usaha' : ''}.`;
        openModal(dom.importModal);
      } catch (err) {
        console.error('Import error:', err);
        showToast('File JSON tidak valid atau rusak.', 'error');
      }
    };
    reader.onerror = () => {
      showToast('Gagal membaca file JSON.', 'error');
    };
    reader.readAsText(file, 'utf-8');
  }

  function executeImport(mode) {
    const payload = state.pendingImportPayload;
    if (!payload) return;

    if (mode === 'replace') {
      state.records = payload.records;
      const maxSeq = state.records.reduce((m, r) => Math.max(m, extractSeqFromCode(r.notaCode)), 0);
      state.nextSeq = Math.max(payload.nextSeq, maxSeq + 1);
      if (payload.settings) {
        state.settings = { ...DEFAULT_SETTINGS, ...payload.settings };
        state.activePaperWidth = state.settings.paperWidth === '80mm' ? '80mm' : '58mm';
        saveSettings();
      }
      saveData();
      renderRecords();
      refreshIdleSyncBadge();
      showToast(`Berhasil memulihkan ${payload.records.length} data servis (mengganti semua data).`, 'success');
      sheetsPost({ action: 'replaceAll', records: state.records });
    } else {
      /* Merge without overwriting existing IDs */
      const existingIds = new Set(state.records.map((r) => r.id));
      const existingCodes = new Set(state.records.map((r) => r.notaCode));
      let addedCount = 0;

      for (const rec of payload.records) {
        if (existingIds.has(rec.id)) continue;
        const copy = { ...rec };
        if (existingCodes.has(copy.notaCode)) {
          copy.notaCode = formatReceiptCode(state.nextSeq++);
        }
        existingIds.add(copy.id);
        existingCodes.add(copy.notaCode);
        state.records.push(copy);
        addedCount++;
      }

      const maxSeq = state.records.reduce((m, r) => Math.max(m, extractSeqFromCode(r.notaCode)), 0);
      state.nextSeq = Math.max(state.nextSeq, maxSeq + 1);
      saveData();
      renderRecords();
      showToast(`Berhasil menggabungkan ${addedCount} data baru.`, 'success');
      if (addedCount > 0) {
        sheetsPost({ action: 'syncAll', records: state.records });
      }
    }

    state.pendingImportPayload = null;
    closeModal(dom.importModal);
  }

  /* =========================================================
     Owner Mode Authentication (Lock / Unlock)
     ========================================================= */
  function openOwnerLoginModal() {
    dom.ownerLoginForm.reset();
    dom.ownerLoginError.hidden = true;
    dom.btnOwnerLoginSubmit.disabled = false;
    dom.btnOwnerLoginSubmit.textContent = 'Buka Mode Pemilik';
    if (dom.ownerLoginHint) {
      dom.ownerLoginHint.innerHTML = isSheetsEnabled()
        ? 'Masukkan password sesuai <code>ADMIN_PASSWORD</code> di <code>Code.gs</code>.'
        : 'Mode Lokal aktif (belum terhubung Google Sheets). Password bawaan: <code>rayhan123</code>.';
    }
    openModal(dom.ownerLoginModal);
    setTimeout(() => dom.ownerPasswordInput.focus(), 60);
  }

  function lockOwnerMode({ skipToast = false, skipFetch = false } = {}) {
    state.isOwnerMode = false;
    state.ownerKey = '';
    state.statusFilter = 'ALL';
    state.searchQuery = '';
    if (dom.searchInput) dom.searchInput.value = '';
    dom.filterPills.querySelectorAll('.filter-pill').forEach((pill) => {
      const active = pill.getAttribute('data-status') === 'ALL';
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-selected', String(active));
    });
    sessionStorage.removeItem(SESSION_KEY_OWNER_PASS);

    /* Tutup modal khusus pemilik jika sedang terbuka */
    [dom.serviceModal, dom.settingsModal, dom.receiptModal, dom.importModal, dom.confirmModal].forEach((m) => {
      if (m && !m.hidden) closeModal(m);
    });

    renderRecords();
    if (!skipToast) {
      showToast('Kembali ke Mode Pengunjung (terkunci).', 'info');
    }
    if (!skipFetch && isSheetsEnabled()) {
      sheetsGetAll({ silent: true });
    }
  }

  async function handleOwnerLoginSubmit(event) {
    event.preventDefault();
    const password = dom.ownerPasswordInput.value.trim();
    if (!password) {
      dom.ownerLoginError.textContent = 'Harap masukkan PIN / Password pemilik.';
      dom.ownerLoginError.hidden = false;
      dom.ownerPasswordInput.focus();
      return;
    }

    dom.ownerLoginError.hidden = true;

    if (!isSheetsEnabled()) {
      if (password !== LOCAL_DEFAULT_PASS) {
        dom.ownerLoginError.textContent = 'Password salah (Mode Lokal default: rayhan123).';
        dom.ownerLoginError.hidden = false;
        dom.ownerPasswordInput.select();
        return;
      }

      state.isOwnerMode = true;
      state.ownerKey = password;
      sessionStorage.setItem(SESSION_KEY_OWNER_PASS, password);
      closeModal(dom.ownerLoginModal);
      renderRecords();
      showToast('Mode Pemilik berhasil dibuka.', 'success');
      return;
    }

    /* Validasi langsung ke Code.gs */
    const url = state.settings.gasUrl.trim();
    const sep = url.includes('?') ? '&' : '?';
    dom.btnOwnerLoginSubmit.disabled = true;
    dom.btnOwnerLoginSubmit.textContent = 'Memeriksa...';

    try {
      const res = await fetch(`${url}${sep}verify=1&key=${encodeURIComponent(password)}&t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store'
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (!data || !data.ok || !data.isAdmin) {
        dom.ownerLoginError.textContent = (data && data.error) || 'Password / PIN pemilik salah.';
        dom.ownerLoginError.hidden = false;
        dom.ownerPasswordInput.select();
        return;
      }

      const records = Array.isArray(data.records)
        ? data.records.map(normalizeRecord).filter(Boolean)
        : [];
      const maxSeq = records.reduce((max, r) => Math.max(max, extractSeqFromCode(r.notaCode)), 0);

      state.isOwnerMode = true;
      state.ownerKey = password;
      state.records = records;
      state.nextSeq = Math.max(Number(data.nextSeq) || 1, maxSeq + 1);
      sessionStorage.setItem(SESSION_KEY_OWNER_PASS, password);
      saveData();

      closeModal(dom.ownerLoginModal);
      renderRecords();
      setSyncStatus('synced', 'Tersinkron');
      showToast('Mode Pemilik berhasil dibuka.', 'success');
    } catch (err) {
      console.error('Owner login error:', err);
      dom.ownerLoginError.textContent = 'Gagal terhubung ke Google Sheets. Periksa koneksi atau URL Web App.';
      dom.ownerLoginError.hidden = false;
    } finally {
      dom.btnOwnerLoginSubmit.disabled = false;
      dom.btnOwnerLoginSubmit.textContent = 'Buka Mode Pemilik';
    }
  }

  /* =========================================================
     Event Wiring
     ========================================================= */
  function bindEvents() {
    dom.btnOwnerLock.addEventListener('click', () => {
      if (state.isOwnerMode) {
        lockOwnerMode();
      } else {
        openOwnerLoginModal();
      }
    });
    dom.ownerLoginForm.addEventListener('submit', handleOwnerLoginSubmit);

    dom.btnAddService.addEventListener('click', openAddServiceModal);
    dom.btnExportJson.addEventListener('click', handleExportJson);
    dom.btnImportJson.addEventListener('click', () => dom.importFileInput.click());
    dom.importFileInput.addEventListener('change', handleImportFileSelected);
    dom.btnOpenSettings.addEventListener('click', openSettingsModal);

    dom.syncStatusBtn.addEventListener('click', () => {
      if (!state.isOwnerMode) return;
      if (isSheetsEnabled()) {
        sheetsGetAll();
      } else {
        openSettingsModal();
      }
    });

    dom.btnTestSync.addEventListener('click', async () => {
      const candidateUrl = dom.settingGasUrl.value.trim();
      if (!candidateUrl || !/^https:\/\/script\.google(usercontent)?\.com\//i.test(candidateUrl)) {
        showToast('Masukkan URL Web App Apps Script yang valid terlebih dahulu.', 'error');
        dom.settingGasUrl.focus();
        return;
      }
      state.settings.gasUrl = candidateUrl;
      saveSettings();
      await sheetsGetAll();
    });

    dom.btnPushAllSheets.addEventListener('click', async () => {
      const candidateUrl = dom.settingGasUrl.value.trim();
      if (!candidateUrl || !/^https:\/\/script\.google(usercontent)?\.com\//i.test(candidateUrl)) {
        showToast('Masukkan URL Web App Apps Script yang valid terlebih dahulu.', 'error');
        dom.settingGasUrl.focus();
        return;
      }
      state.settings.gasUrl = candidateUrl;
      saveSettings();
      const ok = await sheetsPost({ action: 'replaceAll', records: state.records });
      if (ok) {
        showToast(`${state.records.length} data lokal berhasil dikirim ke Google Sheets.`, 'success');
      }
    });

    dom.btnClearSample.addEventListener('click', clearSampleRecords);
    dom.btnSettingsClearSample.addEventListener('click', clearSampleRecords);
    dom.btnSettingsWipeAll.addEventListener('click', wipeAllRecords);

    /* Search */
    dom.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderRecords();
    });

    /* Status Filter Pills */
    dom.filterPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      state.statusFilter = btn.getAttribute('data-status') || 'ALL';
      dom.filterPills.querySelectorAll('.filter-pill').forEach((pill) => {
        const active = pill === btn;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-selected', String(active));
      });
      renderRecords();
    });

    /* Empty state CTA */
    dom.btnEmptyAction.addEventListener('click', () => {
      if (dom.btnEmptyAction.dataset.mode === 'reset') {
        state.searchQuery = '';
        state.statusFilter = 'ALL';
        dom.searchInput.value = '';
        dom.filterPills.querySelectorAll('.filter-pill').forEach((pill) => {
          const active = pill.getAttribute('data-status') === 'ALL';
          pill.classList.toggle('is-active', active);
          pill.setAttribute('aria-selected', String(active));
        });
        renderRecords();
      } else if (state.isOwnerMode) {
        openAddServiceModal();
      }
    });

    /* Delegated Table & Card Actions */
    const handleListClick = (e) => {
      if (!state.isOwnerMode) return;
      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn || actionBtn.tagName === 'SELECT') return;
      const action = actionBtn.getAttribute('data-action');
      const id = actionBtn.getAttribute('data-id');
      if (action === 'print') openReceiptModal(id);
      else if (action === 'edit') openEditServiceModal(id);
      else if (action === 'delete') handleDeleteRequest(id);
    };

    const handleListChange = (e) => {
      if (!state.isOwnerMode) return;
      const select = e.target.closest('select[data-action="change-status"]');
      if (!select) return;
      handleQuickStatusChange(select.getAttribute('data-id'), select.value);
    };

    dom.tableBody.addEventListener('click', handleListClick);
    dom.tableBody.addEventListener('change', handleListChange);
    dom.cardsContainer.addEventListener('click', handleListClick);
    dom.cardsContainer.addEventListener('change', handleListChange);

    /* Forms */
    dom.fieldDeviceType.addEventListener('change', () => syncCustomDeviceVisibility(true));
    dom.serviceForm.addEventListener('submit', handleSaveService);
    dom.settingsForm.addEventListener('submit', handleSaveSettings);

    /* Receipt paper width toggle & print */
    dom.receiptModal.addEventListener('click', (e) => {
      const widthBtn = e.target.closest('[data-paper-width]');
      if (!widthBtn) return;
      state.activePaperWidth = widthBtn.getAttribute('data-paper-width') === '80mm' ? '80mm' : '58mm';
      updatePaperWidthUI();
    });

    dom.btnPrintReceipt.addEventListener('click', () => {
      updatePaperWidthUI();
      window.print();
    });

    /* Confirm modal proceed */
    dom.btnConfirmProceed.addEventListener('click', () => {
      const fn = state.pendingConfirmAction;
      state.pendingConfirmAction = null;
      closeModal(dom.confirmModal);
      if (typeof fn === 'function') fn();
    });

    /* Import mode buttons */
    dom.btnImportMerge.addEventListener('click', () => executeImport('merge'));
    dom.btnImportReplace.addEventListener('click', () => executeImport('replace'));

    /* Generic close buttons & backdrop click */
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modalId = btn.getAttribute('data-close-modal');
        const modalEl = document.getElementById(modalId);
        if (modalEl) closeModal(modalEl);
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    /* Escape closes topmost visible modal */
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const openModals = Array.from(document.querySelectorAll('.modal-backdrop:not([hidden])'));
      if (openModals.length > 0) {
        closeModal(openModals[openModals.length - 1]);
      }
    });
  }

  /* =========================================================
     Initialize
     ========================================================= */
  function init() {
    loadFromStorage();

    const savedSessionKey = sessionStorage.getItem(SESSION_KEY_OWNER_PASS) || '';
    if (savedSessionKey) {
      if (!isSheetsEnabled() && savedSessionKey === LOCAL_DEFAULT_PASS) {
        state.isOwnerMode = true;
        state.ownerKey = savedSessionKey;
      } else if (isSheetsEnabled()) {
        state.isOwnerMode = true;
        state.ownerKey = savedSessionKey;
      }
    }

    bindEvents();
    renderRecords();
    refreshIdleSyncBadge();

    if (isSheetsEnabled()) {
      sheetsGetAll({ silent: true });
    }
  }

  init();
})();
