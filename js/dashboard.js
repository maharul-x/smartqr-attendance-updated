/**
 * Attendance Activity Logs & Dashboard Controller Module
 */
class DashboardController {
  constructor() {
    this.logsTbody = document.getElementById('logs-tbody');
    this.emptyState = document.getElementById('logs-empty-state');
    this.searchInput = document.getElementById('log-search-input');
    this.typeFilter = document.getElementById('log-type-filter');
    this.dateFilter = document.getElementById('log-date-filter');
    this.btnRefresh = document.getElementById('btn-refresh-logs');
    this.btnExportCsv = document.getElementById('btn-export-csv');
    this.btnClearFilters = document.getElementById('btn-clear-filters');

    // Quick Stats Elements
    this.statTodayIn = document.getElementById('stat-today-in');
    this.statTodayOut = document.getElementById('stat-today-out');
    this.statTodayTotal = document.getElementById('stat-today-total');

    // Modal Elements
    this.photoModal = document.getElementById('photo-modal');
    this.modalImg = document.getElementById('modal-img');
    this.modalTitle = document.getElementById('modal-title');
    this.modalMeta = document.getElementById('modal-meta');
    this.btnCloseModal = document.getElementById('btn-close-modal');

    this.allLogs = [];
    this.bindEvents();
  }

  bindEvents() {
    if (this.btnRefresh) {
      this.btnRefresh.addEventListener('click', () => this.loadLogs());
    }

    if (this.btnExportCsv) {
      this.btnExportCsv.addEventListener('click', () => this.exportCsv());
    }

    if (this.searchInput) {
      this.searchInput.addEventListener('input', () => this.applyFilters());
    }

    if (this.typeFilter) {
      this.typeFilter.addEventListener('change', () => this.applyFilters());
    }

    if (this.dateFilter) {
      this.dateFilter.addEventListener('change', () => this.applyFilters());
    }

    if (this.btnClearFilters) {
      this.btnClearFilters.addEventListener('click', () => {
        if (this.searchInput) this.searchInput.value = '';
        if (this.typeFilter) this.typeFilter.value = 'ALL';
        if (this.dateFilter) this.dateFilter.value = '';
        this.applyFilters();
      });
    }

    if (this.btnCloseModal) {
      this.btnCloseModal.addEventListener('click', () => this.closePhotoModal());
    }

    if (this.photoModal) {
      this.photoModal.addEventListener('click', (e) => {
        if (e.target === this.photoModal) this.closePhotoModal();
      });
    }
  }

  /**
   * Load attendance logs from API service
   */
  async loadLogs() {
    if (!this.logsTbody) return;

    this.logsTbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center" style="padding: 2rem;">
          <i class="fa-solid fa-spinner fa-spin text-cyan"></i> Loading attendance activity logs...
        </td>
      </tr>
    `;

    try {
      this.allLogs = await window.apiService.getAttendanceLogs();
      this.updateQuickStats();
      this.applyFilters();
    } catch (err) {
      console.error('Failed to load logs:', err);
      this.logsTbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center text-rose" style="padding: 2rem;">
            <i class="fa-solid fa-circle-exclamation"></i> Error loading logs: ${err.message}
          </td>
        </tr>
      `;
    }
  }

  /**
   * Updates Quick Stat counters on the terminal layout
   */
  updateQuickStats() {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogs = this.allLogs.filter(l => l.date === todayStr);

    const checkIns = todayLogs.filter(l => l.type === 'Check-In').length;
    const checkOuts = todayLogs.filter(l => l.type === 'Check-Out').length;

    if (this.statTodayIn) this.statTodayIn.textContent = checkIns;
    if (this.statTodayOut) this.statTodayOut.textContent = checkOuts;
    if (this.statTodayTotal) this.statTodayTotal.textContent = todayLogs.length;
  }

  /**
   * Applies client-side filters for instant search
   */
  applyFilters() {
    if (!this.allLogs) return;

    const searchTerm = (this.searchInput ? this.searchInput.value : '').toLowerCase().trim();
    const typeValue = this.typeFilter ? this.typeFilter.value : 'ALL';
    const dateValue = this.dateFilter ? this.dateFilter.value : '';

    const filtered = this.allLogs.filter(log => {
      // Search term check
      const matchesSearch = !searchTerm || 
        (log.name && log.name.toLowerCase().includes(searchTerm)) ||
        (log.empId && log.empId.toLowerCase().includes(searchTerm)) ||
        (log.dept && log.dept.toLowerCase().includes(searchTerm));

      // Log type check
      const matchesType = typeValue === 'ALL' || log.type === typeValue;

      // Date check
      const matchesDate = !dateValue || log.date === dateValue;

      return matchesSearch && matchesType && matchesDate;
    });

    this.renderLogsTable(filtered);
  }

  /**
   * Renders rows into data table
   */
  renderLogsTable(logs) {
    if (!this.logsTbody) return;

    if (!logs || logs.length === 0) {
      this.logsTbody.innerHTML = '';
      if (this.emptyState) this.emptyState.classList.remove('hidden');
      return;
    }

    if (this.emptyState) this.emptyState.classList.add('hidden');
    this.logsTbody.innerHTML = '';

    logs.forEach(log => {
      const tr = document.createElement('tr');

      const photoHtml = log.photo ? 
        `<img src="${log.photo}" class="table-photo-thumb" alt="Scan photo" title="Click to view enlarged photo" onclick="window.dashboardController.openPhotoModal('${log.id}')">` : 
        `<span class="text-dim" style="font-size:0.8rem;"><i class="fa-solid fa-user-slash"></i> No Photo</span>`;

      const typeClass = log.type === 'Check-In' ? 'in' : 'out';
      const typeIcon = log.type === 'Check-In' ? 'fa-arrow-right-to-bracket' : 'fa-arrow-right-from-bracket';

      tr.innerHTML = `
        <td>${photoHtml}</td>
        <td><strong>${this.escapeHtml(log.empId)}</strong></td>
        <td>${this.escapeHtml(log.name || 'N/A')}</td>
        <td><span class="pill pill-dept">${this.escapeHtml(log.dept || 'General')}</span></td>
        <td>
          <span class="type-badge ${typeClass}">
            <i class="fa-solid ${typeIcon}"></i> ${log.type}
          </span>
        </td>
        <td>${this.escapeHtml(log.timestamp || `${log.date} ${log.time}`)}</td>
        <td><span class="text-emerald" style="font-size:0.85rem;"><i class="fa-solid fa-check-double"></i> ${this.escapeHtml(log.status || 'Synced')}</span></td>
      `;

      this.logsTbody.appendChild(tr);
    });
  }

  /**
   * Open Lightbox Photo Modal
   */
  openPhotoModal(logId) {
    const log = this.allLogs.find(l => l.id === logId);
    if (!log || !log.photo) return;

    if (this.modalImg) this.modalImg.src = log.photo;
    if (this.modalTitle) this.modalTitle.textContent = `Photo Verification: ${log.name} (${log.empId})`;
    if (this.modalMeta) {
      this.modalMeta.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-top:8px;">
          <span><strong>Type:</strong> ${log.type}</span>
          <span><strong>Timestamp:</strong> ${log.timestamp}</span>
        </div>
      `;
    }

    if (this.photoModal) this.photoModal.classList.remove('hidden');
  }

  closePhotoModal() {
    if (this.photoModal) this.photoModal.classList.add('hidden');
  }

  /**
   * Export currently loaded logs to downloadable CSV file
   */
  exportCsv() {
    if (!this.allLogs || this.allLogs.length === 0) {
      window.app.showToast('No logs available to export.', 'warning');
      return;
    }

    const headers = ['Log ID', 'Employee ID', 'Employee Name', 'Department', 'Type', 'Date', 'Time', 'Timestamp', 'Sync Status'];
    const csvRows = [headers.join(',')];

    this.allLogs.forEach(log => {
      const row = [
        `"${log.id || ''}"`,
        `"${log.empId || ''}"`,
        `"${(log.name || '').replace(/"/g, '""')}"`,
        `"${(log.dept || '').replace(/"/g, '""')}"`,
        `"${log.type || ''}"`,
        `"${log.date || ''}"`,
        `"${log.time || ''}"`,
        `"${log.timestamp || ''}"`,
        `"${log.status || ''}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);

    const link = document.createElement('a');
    const filename = `Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.app.showToast(`Exported ${this.allLogs.length} attendance records to ${filename}`, 'success');
  }

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

window.dashboardController = new DashboardController();
