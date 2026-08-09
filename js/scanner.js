/**
 * Camera & QR Scanner Controller Module
 * Powered by Html5Qrcode library with Offscreen Canvas Snapshot Capture
 */
class CameraScannerController {
  constructor() {
    this.html5QrCode = null;
    this.isScanning = false;
    this.currentCameraId = null;
    this.cameras = [];
    this.lastScannedId = null;
    this.lastScanTime = 0;
    this.scanCooldownMs = 60000; // Default 60s cooldown

    // UI Elements
    this.readerElem = document.getElementById('reader');
    this.cameraSelect = document.getElementById('camera-select');
    this.btnToggle = document.getElementById('btn-toggle-camera');
    this.btnSwitch = document.getElementById('btn-switch-camera');
    this.modeSelect = document.getElementById('scan-mode-select');
    this.snapshotCanvas = document.getElementById('snapshot-canvas');

    // Feedback UI Elements
    this.placeholderState = document.getElementById('feedback-placeholder');
    this.resultState = document.getElementById('feedback-result');
    this.resBanner = document.getElementById('res-status-banner');
    this.resIcon = document.getElementById('res-status-icon');
    this.resStatusText = document.getElementById('res-status-text');
    this.resPhoto = document.getElementById('res-photo');
    this.resEmpName = document.getElementById('res-emp-name');
    this.resEmpId = document.getElementById('res-emp-id');
    this.resEmpDept = document.getElementById('res-emp-dept');
    this.resType = document.getElementById('res-type');
    this.resTimestamp = document.getElementById('res-timestamp');
    this.resSyncStatus = document.getElementById('res-sync-status');

    this.bindEvents();
  }

  bindEvents() {
    if (this.btnToggle) {
      this.btnToggle.addEventListener('click', () => this.toggleScanner());
    }

    if (this.btnSwitch) {
      this.btnSwitch.addEventListener('click', () => this.switchCamera());
    }

    if (this.cameraSelect) {
      this.cameraSelect.addEventListener('change', (e) => {
        if (e.target.value) {
          this.currentCameraId = e.target.value;
          if (this.isScanning) {
            this.restartScanner();
          }
        }
      });
    }
  }

  setCooldownSeconds(seconds) {
    this.scanCooldownMs = (parseInt(seconds, 10) || 60) * 1000;
  }

  /**
   * Initializes available camera devices list
   */
  async loadCameras() {
    try {
      if (!window.Html5Qrcode) {
        console.warn('Html5Qrcode library not loaded');
        return;
      }

      this.cameras = await Html5Qrcode.getCameras();
      this.cameraSelect.innerHTML = '<option value="">Select Camera Source...</option>';

      if (this.cameras && this.cameras.length > 0) {
        this.cameras.forEach((cam, index) => {
          const option = document.createElement('option');
          option.value = cam.id;
          option.textContent = cam.label || `Camera ${index + 1}`;
          this.cameraSelect.appendChild(option);
        });

        // Default to environment/back camera if available, else first camera
        const backCam = this.cameras.find(c => c.label.toLowerCase().includes('back') || c.label.toLowerCase().includes('rear'));
        this.currentCameraId = backCam ? backCam.id : this.cameras[0].id;
        this.cameraSelect.value = this.currentCameraId;

        this.btnSwitch.disabled = this.cameras.length <= 1;
      } else {
        this.cameraSelect.innerHTML = '<option value="">No cameras detected</option>';
        this.btnToggle.disabled = true;
      }
    } catch (err) {
      console.warn('Could not enumerate cameras:', err);
      this.cameraSelect.innerHTML = '<option value="">Camera permission needed</option>';
    }
  }

  /**
   * Start or Stop camera scanner toggle
   */
  async toggleScanner() {
    if (this.isScanning) {
      await this.stopScanner();
    } else {
      await this.startScanner();
    }
  }

  /**
   * Starts camera scanner instance
   */
  async startScanner() {
    if (this.isScanning) return;

    if (!this.html5QrCode) {
      this.html5QrCode = new Html5Qrcode('reader');
    }

    const cameraId = this.cameraSelect.value || this.currentCameraId;
    const cameraConfig = cameraId ? { deviceId: { exact: cameraId } } : { facingMode: 'environment' };

    const config = {
      fps: 15,
      qrbox: { width: 220, height: 220 },
      aspectRatio: 1.0
    };

    try {
      this.btnToggle.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Initializing...';
      this.btnToggle.disabled = true;

      await this.html5QrCode.start(
        cameraConfig,
        config,
        (decodedText, decodedResult) => this.onQrCodeSuccess(decodedText, decodedResult),
        (errorMessage) => {
          // Ignore transient frame read errors
        }
      );

      this.isScanning = true;
      this.btnToggle.innerHTML = '<i class="fa-solid fa-stop"></i> Stop Scanner';
      this.btnToggle.classList.replace('btn-primary', 'btn-secondary');
      this.btnToggle.disabled = false;
      document.getElementById('scanner-overlay').style.display = 'flex';

      window.app.showToast('Camera scanner started. Ready for QR codes!', 'info');
    } catch (err) {
      console.error('Error starting scanner:', err);
      this.btnToggle.innerHTML = '<i class="fa-solid fa-power-off"></i> Start Scanner';
      this.btnToggle.disabled = false;
      window.app.showToast(`Camera Access Failed: ${err.message || 'Please check webcam permissions.'}`, 'error');
    }
  }

  /**
   * Stops live camera scanner
   */
  async stopScanner() {
    if (!this.isScanning || !this.html5QrCode) return;

    try {
      await this.html5QrCode.stop();
      this.isScanning = false;
      this.btnToggle.innerHTML = '<i class="fa-solid fa-power-off"></i> Start Scanner';
      this.btnToggle.classList.replace('btn-secondary', 'btn-primary');
      document.getElementById('scanner-overlay').style.display = 'none';

      window.app.showToast('Camera scanner stopped.', 'info');
    } catch (err) {
      console.error('Error stopping scanner:', err);
    }
  }

  /**
   * Switch between available cameras (webcam / rear / front)
   */
  async switchCamera() {
    if (!this.cameras || this.cameras.length <= 1) return;

    const currentIndex = this.cameras.findIndex(c => c.id === this.currentCameraId);
    const nextIndex = (currentIndex + 1) % this.cameras.length;
    this.currentCameraId = this.cameras[nextIndex].id;
    this.cameraSelect.value = this.currentCameraId;

    if (this.isScanning) {
      await this.restartScanner();
    }
  }

  async restartScanner() {
    await this.stopScanner();
    await this.startScanner();
  }

  /**
   * Captures lightweight JPEG snapshot frame from live HTML5 video element
   */
  captureSnapshot() {
    try {
      const videoElem = this.readerElem ? this.readerElem.querySelector('video') : null;
      if (!videoElem || !videoElem.videoWidth) {
        return '';
      }

      const canvas = this.snapshotCanvas;
      const ctx = canvas.getContext('2d');

      // Set target snapshot resolution (300x300 for fast cloud storage & crisp view)
      canvas.width = 300;
      canvas.height = 300;

      // Center crop square frame from camera stream
      const minDim = Math.min(videoElem.videoWidth, videoElem.videoHeight);
      const sx = (videoElem.videoWidth - minDim) / 2;
      const sy = (videoElem.videoHeight - minDim) / 2;

      ctx.drawImage(videoElem, sx, sy, minDim, minDim, 0, 0, 300, 300);

      // Return compressed JPEG data URL (~15-25 KB)
      return canvas.toDataURL('image/jpeg', 0.6);
    } catch (e) {
      console.warn('Snapshot capture failed:', e);
      return '';
    }
  }

  /**
   * Triggered when a QR code is detected
   */
  async onQrCodeSuccess(decodedText, decodedResult) {
    const now = Date.now();
    const cleanEmpId = decodedText.trim();

    // Check duplicate scan cooldown
    if (this.lastScannedId === cleanEmpId && (now - this.lastScanTime) < this.scanCooldownMs) {
      const remainSec = Math.ceil((this.scanCooldownMs - (now - this.lastScanTime)) / 1000);
      window.soundSynth.playWarning();
      window.app.showToast(`Cooldown active: Please wait ${remainSec}s before scanning ID ${cleanEmpId} again.`, 'warning');
      return;
    }

    this.lastScannedId = cleanEmpId;
    this.lastScanTime = now;

    // Capture instant snapshot photo frame
    const photoData = this.captureSnapshot();
    const mode = this.modeSelect ? this.modeSelect.value : 'AUTO';

    // Show processing UI state
    this.placeholderState.classList.add('hidden');
    this.resultState.classList.remove('hidden');
    
    this.resBanner.className = 'status-banner warning';
    this.resIcon.className = 'fa-solid fa-spinner fa-spin';
    this.resStatusText.textContent = 'VERIFYING ATTENDANCE...';

    if (photoData) {
      this.resPhoto.src = photoData;
    } else {
      this.resPhoto.src = 'https://via.placeholder.com/120x120/1e293b/94a3b8?text=No+Photo';
    }

    try {
      const response = await window.apiService.recordAttendance({
        empId: cleanEmpId,
        scanMode: mode,
        photoData: photoData
      });

      if (response.status === 'success') {
        window.soundSynth.playSuccess();

        this.resBanner.className = 'status-banner success';
        this.resIcon.className = 'fa-solid fa-circle-check';
        this.resStatusText.textContent = `${response.record.type.toUpperCase()} RECORDED!`;

        this.resEmpName.textContent = response.employee ? response.employee.name : cleanEmpId;
        this.resEmpId.textContent = cleanEmpId;
        this.resEmpDept.textContent = response.employee ? response.employee.dept : 'General';
        this.resType.textContent = response.record.type;
        this.resTimestamp.textContent = response.record.timestamp;
        this.resSyncStatus.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i> ${response.record.status}`;

        window.app.showToast(`✔ Attendance ${response.record.type} confirmed for ${response.employee ? response.employee.name : cleanEmpId}!`, 'success');

        // Update dashboard table & stats if visible
        if (window.dashboardController) {
          window.dashboardController.loadLogs();
        }
      } else {
        window.soundSynth.playError();

        this.resBanner.className = 'status-banner error';
        this.resIcon.className = 'fa-solid fa-circle-xmark';
        this.resStatusText.textContent = 'VERIFICATION FAILED';

        this.resEmpName.textContent = 'Unrecognized QR';
        this.resEmpId.textContent = cleanEmpId;
        this.resEmpDept.textContent = 'N/A';
        this.resType.textContent = 'N/A';
        this.resTimestamp.textContent = new Date().toLocaleTimeString();
        this.resSyncStatus.innerHTML = `<span class="text-rose"><i class="fa-solid fa-circle-exclamation"></i> ${response.message}</span>`;

        window.app.showToast(`❌ Scan Failed: ${response.message}`, 'error');
      }
    } catch (err) {
      window.soundSynth.playError();
      console.error('Scan recording exception:', err);
      window.app.showToast(`System Error: ${err.message}`, 'error');
    }
  }
}

window.cameraScanner = new CameraScannerController();
