/**
 * Employee QR Badge Generator & Roster Module
 */
class BadgeGenerator {
  constructor() {
    this.badgesGrid = document.getElementById('badges-grid');
    this.addEmpForm = document.getElementById('add-employee-form');
    this.btnPrintBadges = document.getElementById('btn-print-badges');

    this.bindEvents();
  }

  bindEvents() {
    if (this.addEmpForm) {
      this.addEmpForm.addEventListener('submit', (e) => this.handleSaveEmployee(e));
    }

    if (this.btnPrintBadges) {
      this.btnPrintBadges.addEventListener('click', () => this.printAllBadges());
    }
  }

  /**
   * Render all employee QR badge cards in the roster grid
   */
  async renderRoster() {
    if (!this.badgesGrid) return;
    this.badgesGrid.innerHTML = '<div class="empty-state"><i class="fa-solid fa-spinner fa-spin"></i><p>Loading employee roster...</p></div>';

    const employees = await window.apiService.getEmployees();

    if (!employees || employees.length === 0) {
      this.badgesGrid.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-users-slash"></i>
          <p>No employees registered yet. Use the form on the left to add employees!</p>
        </div>
      `;
      return;
    }

    this.badgesGrid.innerHTML = '';

    employees.forEach(emp => {
      const card = document.createElement('div');
      card.className = 'emp-badge-card';
      card.id = `badge-card-${emp.empId}`;

      const qrContainerId = `qr-box-${emp.empId.replace(/[^a-zA-Z0-9]/g, '_')}`;

      card.innerHTML = `
        <div class="badge-company-header">
          <i class="fa-solid fa-building text-cyan"></i> SmartQR Badge
        </div>
        <div class="badge-qr-box" id="${qrContainerId}"></div>
        <div class="badge-name">${this.escapeHtml(emp.name)}</div>
        <div class="badge-title-sub">${this.escapeHtml(emp.title || emp.dept)}</div>
        <div class="badge-emp-id"><i class="fa-solid fa-id-badge"></i> ${this.escapeHtml(emp.empId)}</div>
        <div class="badge-card-actions">
          <button class="btn btn-ghost btn-sm btn-block" onclick="window.badgeGenerator.downloadBadge('${emp.empId}', '${this.escapeHtml(emp.name)}')">
            <i class="fa-solid fa-download"></i> Download QR
          </button>
        </div>
      `;

      this.badgesGrid.appendChild(card);

      // Generate QR Code using QRCode library
      setTimeout(() => {
        const elem = document.getElementById(qrContainerId);
        if (elem && window.QRCode) {
          elem.innerHTML = '';
          new QRCode(elem, {
            text: emp.empId,
            width: 124,
            height: 124,
            colorDark: '#0b0f19',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
          });
        }
      }, 50);
    });
  }

  /**
   * Handles Form submission to register new employee
   */
  async handleSaveEmployee(e) {
    e.preventDefault();

    const empId = document.getElementById('emp-id-input').value.trim();
    const name = document.getElementById('emp-name-input').value.trim();
    const dept = document.getElementById('emp-dept-input').value.trim();
    const title = document.getElementById('emp-title-input').value.trim();

    if (!empId || !name || !dept) {
      window.app.showToast('Please fill in all required fields.', 'warning');
      return;
    }

    const btnSubmit = document.getElementById('btn-save-employee');
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

    try {
      const res = await window.apiService.addEmployee({ empId, name, dept, title });
      if (res.status === 'success') {
        window.app.showToast(res.message, 'success');
        this.addEmpForm.reset();
        await this.renderRoster();
      } else {
        window.app.showToast(res.message, 'error');
      }
    } catch (err) {
      window.app.showToast(`Error saving employee: ${err.message}`, 'error');
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = '<i class="fa-solid fa-plus-circle"></i> Add Employee & Generate QR Badge';
    }
  }

  /**
   * Downloads individual QR code as image file
   */
  downloadBadge(empId, name) {
    const qrContainer = document.getElementById(`qr-box-${empId.replace(/[^a-zA-Z0-9]/g, '_')}`);
    if (!qrContainer) return;

    const img = qrContainer.querySelector('img') || qrContainer.querySelector('canvas');
    if (!img) {
      window.app.showToast('QR Code image not ready yet.', 'warning');
      return;
    }

    let imgSrc = img.src;
    if (img.tagName.toLowerCase() === 'canvas') {
      imgSrc = img.toDataURL('image/png');
    }

    const link = document.createElement('a');
    link.download = `QR_Badge_${empId}_${name.replace(/\s+/g, '_')}.png`;
    link.href = imgSrc;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.app.showToast(`Downloaded QR Code badge for ${name}`, 'info');
  }

  /**
   * Trigger browser printing view for all badges
   */
  async printAllBadges() {
    const employees = await window.apiService.getEmployees();
    if (!employees || employees.length === 0) {
      window.app.showToast('No employees available to print.', 'warning');
      return;
    }

    const printArea = document.getElementById('print-area');
    printArea.innerHTML = '';

    employees.forEach(emp => {
      const printCard = document.createElement('div');
      printCard.className = 'print-badge-card';
      const qrId = `print-qr-${emp.empId.replace(/[^a-zA-Z0-9]/g, '_')}`;

      printCard.innerHTML = `
        <h3 style="margin:0; font-size:14px; text-transform:uppercase;">SmartQR Attendance Badge</h3>
        <div id="${qrId}" style="display:flex; justify-content:center; margin:10px 0;"></div>
        <h2 style="margin:5px 0 0 0; font-size:18px;">${this.escapeHtml(emp.name)}</h2>
        <p style="margin:2px 0; font-size:12px; color:#555;">${this.escapeHtml(emp.dept)} ${emp.title ? '• ' + this.escapeHtml(emp.title) : ''}</p>
        <p style="margin:4px 0 0 0; font-weight:bold; font-size:14px; color:#0b0f19;">ID: ${this.escapeHtml(emp.empId)}</p>
      `;

      printArea.appendChild(printCard);

      setTimeout(() => {
        const elem = document.getElementById(qrId);
        if (elem && window.QRCode) {
          new QRCode(elem, {
            text: emp.empId,
            width: 120,
            height: 120,
            colorDark: '#000000',
            colorLight: '#ffffff'
          });
        }
      }, 50);
    });

    setTimeout(() => {
      window.print();
    }, 400);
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

window.badgeGenerator = new BadgeGenerator();
