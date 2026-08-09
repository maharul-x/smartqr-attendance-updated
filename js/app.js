/**
 * SmartQR Attendance System - Main Application Orchestrator
 * Includes Admin Security & Password Protection for Management Features
 */
class App {
  constructor() {
    this.currentTab = 'tab-scanner';
    this.liveClock = document.getElementById('live-clock');
    this.statusDot = document.querySelector('.status-dot');
    this.statusText = document.getElementById('status-text');

    // Admin Security State
    this.isAdminUnlocked = false;
    this.adminPassword = localStorage.getItem('smartqr_admin_pass') || 'admin123';
    this.pendingTab = null;

    // Admin UI Elements
    this.btnAdminLock = document.getElementById('btn-admin-lock');
    this.adminLockIcon = document.getElementById('admin-lock-icon');
    this.adminLockText = document.getElementById('admin-lock-text');
    this.adminAuthModal = document.getElementById('admin-auth-modal');
    this.adminAuthForm = document.getElementById('admin-auth-form');
    this.adminPassInput = document.getElementById('admin-pass-input');
    this.btnCloseAuthModal = document.getElementById('btn-close-auth-modal');
    this.btnTogglePass = document.getElementById('btn-toggle-pass');
    this.changePassForm = document.getElementById('change-pass-form');
    this.newPassInput = document.getElementById('new-pass-input');

    // Settings UI
    this.gasUrlInput = document.getElementById('gas-url-input');
    this.btnSaveSettings = document.getElementById('btn-save-settings');
    this.btnTestConn = document.getElementById('btn-test-connection');
    this.btnResetDemo = document.getElementById('btn-reset-demo');
    this.chkAudio = document.getElementById('chk-audio-feedback');
    this.cooldownInput = document.getElementById('cooldown-sec');
    this.btnCopyGasCode = document.getElementById('btn-copy-gas-code');

    this.init();
  }

  async init() {
    this.setupNavigation();
    this.setupAdminSecurity();
    this.setupSettings();
    this.startLiveClock();
    this.updateBackendStatusBadge();

    // Initialize Camera list
    if (window.cameraScanner) {
      await window.cameraScanner.loadCameras();
    }

    // Render Employee Roster
    if (window.badgeGenerator) {
      await window.badgeGenerator.renderRoster();
    }

    // Load Initial Logs
    if (window.dashboardController) {
      await window.dashboardController.loadLogs();
    }

    // Warm up Web Audio Context on first click anywhere
    document.body.addEventListener('click', () => {
      if (window.soundSynth) window.soundSynth.init();
    }, { once: true });
  }

  /**
   * Setup Header Navigation & Tab Interception
   */
  setupNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.getAttribute('data-tab');
        
        // Intercept restricted management tabs if admin is locked
        if (targetTab !== 'tab-scanner' && !this.isAdminUnlocked) {
          this.promptAdminAuth(targetTab);
        } else {
          this.switchTab(targetTab);
        }
      });
    });
  }

  switchTab(tabId) {
    this.currentTab = tabId;

    // Toggle Nav Button highlight
    document.querySelectorAll('.nav-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
    });

    // Toggle Tab Content Visibility
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.id === tabId);
    });

    // Lazy reload on tab switch
    if (tabId === 'tab-dashboard' && window.dashboardController) {
      window.dashboardController.loadLogs();
    } else if (tabId === 'tab-generator' && window.badgeGenerator) {
      window.badgeGenerator.renderRoster();
    }
  }

  /**
   * Setup Admin Security & Modal logic
   */
  setupAdminSecurity() {
    // Header Lock/Unlock toggle button
    if (this.btnAdminLock) {
      this.btnAdminLock.addEventListener('click', () => {
        if (this.isAdminUnlocked) {
          this.lockAdminSession();
        } else {
          this.promptAdminAuth('tab-dashboard');
        }
      });
    }

    // Admin Auth Form submission
    if (this.adminAuthForm) {
      this.adminAuthForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inputPass = this.adminPassInput.value.trim();

        if (inputPass === this.adminPassword) {
          this.unlockAdminSession();
          if (this.pendingTab) {
            this.switchTab(this.pendingTab);
            this.pendingTab = null;
          }
        } else {
          if (window.soundSynth) window.soundSynth.playError();
          this.showToast('Invalid Admin Password. Please try again.', 'error');
          this.adminPassInput.value = '';
          this.adminPassInput.focus();
        }
      });
    }

    // Close Auth Modal
    if (this.btnCloseAuthModal) {
      this.btnCloseAuthModal.addEventListener('click', () => this.hideAdminAuthModal());
    }

    if (this.adminAuthModal) {
      this.adminAuthModal.addEventListener('click', (e) => {
        if (e.target === this.adminAuthModal) this.hideAdminAuthModal();
      });
    }

    // Toggle Show/Hide Password Eye Button
    if (this.btnTogglePass) {
      this.btnTogglePass.addEventListener('click', () => {
        const isPass = this.adminPassInput.type === 'password';
        this.adminPassInput.type = isPass ? 'text' : 'password';
        this.btnTogglePass.innerHTML = isPass ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
      });
    }

    // Change Admin Password Form
    if (this.changePassForm) {
      this.changePassForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newPass = this.newPassInput.value.trim();
        if (newPass.length < 4) {
          this.showToast('Password must be at least 4 characters long.', 'warning');
          return;
        }

        this.adminPassword = newPass;
        localStorage.setItem('smartqr_admin_pass', newPass);
        this.showToast('Admin password updated successfully!', 'success');
        this.newPassInput.value = '';
      });
    }
  }

  promptAdminAuth(targetTab = null) {
    this.pendingTab = targetTab;
    if (this.adminAuthModal) {
      this.adminAuthModal.classList.remove('hidden');
      if (this.adminPassInput) {
        this.adminPassInput.value = '';
        setTimeout(() => this.adminPassInput.focus(), 100);
      }
    }
  }

  hideAdminAuthModal() {
    if (this.adminAuthModal) {
      this.adminAuthModal.classList.add('hidden');
    }
  }

  unlockAdminSession() {
    this.isAdminUnlocked = true;
    this.hideAdminAuthModal();

    if (this.btnAdminLock) {
      this.btnAdminLock.className = 'admin-lock-btn unlocked';
      if (this.adminLockIcon) this.adminLockIcon.className = 'fa-solid fa-unlock';
      if (this.adminLockText) this.adminLockText.textContent = 'Admin Unlocked';
    }

    // Update restricted tab lock icons
    document.querySelectorAll('.tab-lock-icon').forEach(icon => {
      icon.className = 'fa-solid fa-unlock tab-lock-icon';
    });

    if (window.soundSynth) window.soundSynth.playSuccess();
    this.showToast('Admin access unlocked!', 'success');
  }

  lockAdminSession() {
    this.isAdminUnlocked = false;
    this.switchTab('tab-scanner');

    if (this.btnAdminLock) {
      this.btnAdminLock.className = 'admin-lock-btn locked';
      if (this.adminLockIcon) this.adminLockIcon.className = 'fa-solid fa-lock';
      if (this.adminLockText) this.adminLockText.textContent = 'Admin Locked';
    }

    // Update restricted tab lock icons
    document.querySelectorAll('.tab-lock-icon').forEach(icon => {
      icon.className = 'fa-solid fa-lock tab-lock-icon';
    });

    this.showToast('Admin session locked. Restricted tabs protected.', 'info');
  }

  /**
   * Setup Settings Page handlers
   */
  setupSettings() {
    const savedUrl = window.apiService.getEndpointUrl();
    if (this.gasUrlInput && savedUrl) {
      this.gasUrlInput.value = savedUrl;
    }

    if (this.btnSaveSettings) {
      this.btnSaveSettings.addEventListener('click', () => {
        const url = this.gasUrlInput ? this.gasUrlInput.value.trim() : '';
        window.apiService.setEndpointUrl(url);
        this.updateBackendStatusBadge();
        this.showToast('Backend settings updated!', 'success');
      });
    }

    if (this.btnTestConn) {
      this.btnTestConn.addEventListener('click', async () => {
        this.btnTestConn.disabled = true;
        this.btnTestConn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing...';

        const res = await window.apiService.testConnection();
        if (res.success) {
          this.showToast(`Success: ${res.message}`, 'success');
        } else {
          this.showToast(res.message, 'warning');
        }

        this.btnTestConn.disabled = false;
        this.btnTestConn.innerHTML = '<i class="fa-solid fa-network-wired"></i> Test Connection';
      });
    }

    if (this.btnResetDemo) {
      this.btnResetDemo.addEventListener('click', () => {
        window.apiService.setEndpointUrl('');
        if (this.gasUrlInput) this.gasUrlInput.value = '';
        this.updateBackendStatusBadge();
        this.showToast('Reset to Demo Mode (Local Storage)', 'info');
      });
    }

    if (this.chkAudio) {
      this.chkAudio.addEventListener('change', (e) => {
        if (window.soundSynth) {
          window.soundSynth.enabled = e.target.checked;
        }
      });
    }

    if (this.cooldownInput) {
      this.cooldownInput.addEventListener('change', (e) => {
        if (window.cameraScanner) {
          window.cameraScanner.setCooldownSeconds(e.target.value);
        }
      });
    }

    if (this.btnCopyGasCode) {
      this.btnCopyGasCode.addEventListener('click', async () => {
        try {
          const res = await fetch('backend/Code.gs');
          const codeText = await res.text();
          await navigator.clipboard.writeText(codeText);
          this.showToast('Google Apps Script code copied to clipboard!', 'success');
        } catch (e) {
          this.showToast('Please copy Code.gs directly from backend/Code.gs file.', 'info');
        }
      });
    }
  }

  updateBackendStatusBadge() {
    if (window.apiService.isConfigured()) {
      if (this.statusDot) this.statusDot.className = 'status-dot online';
      if (this.statusText) this.statusText.textContent = 'Google Apps Script Connected';
    } else {
      if (this.statusDot) this.statusDot.className = 'status-dot offline';
      if (this.statusText) this.statusText.textContent = 'Demo Mode (Offline)';
    }
  }

  /**
   * Live Digital Clock for Scanner Terminal
   */
  startLiveClock() {
    const update = () => {
      if (this.liveClock) {
        const now = new Date();
        this.liveClock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
    };
    update();
    setInterval(update, 1000);
  }

  /**
   * Toast Feedback Popup Notification
   */
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-circle-check';
    else if (type === 'error') iconClass = 'fa-circle-xmark';
    else if (type === 'warning') iconClass = 'fa-triangle-exclamation';

    toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(50px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
