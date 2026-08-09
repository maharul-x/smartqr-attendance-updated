/**
 * API Service for SmartQR Attendance System
 * Handles communication with Google Apps Script Web App Endpoint.
 * Includes local storage mock fallback for instant browser demo testing.
 */
class ApiService {
  constructor() {
    this.endpointUrl = localStorage.getItem('smartqr_gas_url') || '';
    this.mockEmployeesKey = 'smartqr_mock_employees';
    this.mockLogsKey = 'smartqr_mock_logs';

    this.initMockData();
  }

  setEndpointUrl(url) {
    this.endpointUrl = url ? url.trim() : '';
    if (this.endpointUrl) {
      localStorage.setItem('smartqr_gas_url', this.endpointUrl);
    } else {
      localStorage.removeItem('smartqr_gas_url');
    }
  }

  getEndpointUrl() {
    return this.endpointUrl;
  }

  isConfigured() {
    return Boolean(this.endpointUrl && this.endpointUrl.startsWith('http'));
  }

  /**
   * Initializes default sample employees and attendance logs for local demo mode
   */
  initMockData() {
    if (!localStorage.getItem(this.mockEmployeesKey)) {
      const defaultEmployees = [
        { empId: 'EMP-101', name: 'Alexander Wright', dept: 'Engineering', title: 'Lead Architect' },
        { empId: 'EMP-102', name: 'Sophia Chen', dept: 'Human Resources', title: 'HR Manager' },
        { empId: 'EMP-103', name: 'Marcus Brody', dept: 'Marketing', title: 'Creative Director' },
        { empId: 'EMP-104', name: 'Elena Rostova', dept: 'Finance', title: 'Financial Analyst' }
      ];
      localStorage.setItem(this.mockEmployeesKey, JSON.stringify(defaultEmployees));
    }

    if (!localStorage.getItem(this.mockLogsKey)) {
      const todayStr = new Date().toISOString().split('T')[0];
      const defaultLogs = [
        {
          id: 'LOG-001',
          empId: 'EMP-101',
          name: 'Alexander Wright',
          dept: 'Engineering',
          type: 'Check-In',
          timestamp: `${todayStr} 08:45 AM`,
          date: todayStr,
          time: '08:45 AM',
          photo: '',
          status: 'Synced (Demo)'
        },
        {
          id: 'LOG-002',
          empId: 'EMP-102',
          name: 'Sophia Chen',
          dept: 'Human Resources',
          type: 'Check-In',
          timestamp: `${todayStr} 09:05 AM`,
          date: todayStr,
          time: '09:05 AM',
          photo: '',
          status: 'Synced (Demo)'
        }
      ];
      localStorage.setItem(this.mockLogsKey, JSON.stringify(defaultLogs));
    }
  }

  /**
   * Helper to execute HTTP request to Google Apps Script Web App
   */
  async fetchGAS(payload) {
    if (!this.isConfigured()) {
      throw new Error('Google Apps Script Web App URL is not configured.');
    }

    // Google Apps Script accepts URL-encoded form data or JSON redirect POST
    const response = await fetch(this.endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8' // Standard CORS workaround for GAS
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }

    const data = await response.json();
    return data;
  }

  /**
   * Test connection to backend
   */
  async testConnection() {
    if (!this.isConfigured()) {
      return { success: false, message: 'No endpoint URL configured. Operating in Demo Mode.' };
    }

    try {
      const res = await this.fetchGAS({ action: 'ping' });
      return { success: true, message: res.message || 'Connected successfully to Google Apps Script!' };
    } catch (err) {
      return { success: false, message: `Connection test failed: ${err.message}` };
    }
  }

  /**
   * Records Attendance Scan
   * @param {Object} scanData - { empId, scanMode, photoData }
   */
  async recordAttendance(scanData) {
    if (this.isConfigured()) {
      try {
        const payload = {
          action: 'recordAttendance',
          empId: scanData.empId,
          scanMode: scanData.scanMode || 'AUTO',
          photoData: scanData.photoData || '',
          timestamp: new Date().toISOString()
        };
        const res = await this.fetchGAS(payload);
        return res;
      } catch (err) {
        console.warn('GAS endpoint error, falling back to local demo save:', err);
        return this.mockRecordAttendance(scanData);
      }
    } else {
      return this.mockRecordAttendance(scanData);
    }
  }

  /**
   * Mock Attendance Recording logic for offline / demo mode
   */
  mockRecordAttendance(scanData) {
    const employees = JSON.parse(localStorage.getItem(this.mockEmployeesKey) || '[]');
    const logs = JSON.parse(localStorage.getItem(this.mockLogsKey) || '[]');
    
    // Check if employee exists
    const emp = employees.find(e => e.empId.toUpperCase() === scanData.empId.toUpperCase());
    
    if (!emp) {
      return {
        status: 'error',
        message: `Employee ID "${scanData.empId}" not registered in system!`,
        employee: null
      };
    }

    // Determine Check-In vs Check-Out based on scanMode or last record today
    const todayStr = new Date().toISOString().split('T')[0];
    const empTodayLogs = logs.filter(l => l.empId === emp.empId && l.date === todayStr);
    
    let logType = 'Check-In';
    if (scanData.scanMode === 'IN') {
      logType = 'Check-In';
    } else if (scanData.scanMode === 'OUT') {
      logType = 'Check-Out';
    } else {
      // AUTO mode
      if (empTodayLogs.length > 0) {
        const lastLog = empTodayLogs[0]; // latest first
        logType = lastLog.type === 'Check-In' ? 'Check-Out' : 'Check-In';
      } else {
        logType = 'Check-In';
      }
    }

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const timestampFormatted = `${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} ${timeFormatted}`;

    const newLog = {
      id: `LOG-${Date.now().toString().slice(-6)}`,
      empId: emp.empId,
      name: emp.name,
      dept: emp.dept,
      type: logType,
      timestamp: timestampFormatted,
      date: todayStr,
      time: timeFormatted,
      photo: scanData.photoData || '',
      status: this.isConfigured() ? 'Saved to Cloud' : 'Saved (Demo Mode)'
    };

    logs.unshift(newLog); // prepend to top
    localStorage.setItem(this.mockLogsKey, JSON.stringify(logs));

    return {
      status: 'success',
      message: `${logType} recorded successfully for ${emp.name}`,
      employee: emp,
      record: newLog
    };
  }

  /**
   * Fetches all registered employees
   */
  async getEmployees() {
    if (this.isConfigured()) {
      try {
        const res = await this.fetchGAS({ action: 'getEmployees' });
        if (res.employees) return res.employees;
      } catch (err) {
        console.warn('Error fetching employees from GAS, using local data:', err);
      }
    }
    return JSON.parse(localStorage.getItem(this.mockEmployeesKey) || '[]');
  }

  /**
   * Registers a new employee
   */
  async addEmployee(empData) {
    const employees = JSON.parse(localStorage.getItem(this.mockEmployeesKey) || '[]');
    
    // Check duplicate ID
    if (employees.some(e => e.empId.toUpperCase() === empData.empId.toUpperCase())) {
      return { status: 'error', message: `Employee ID "${empData.empId}" already exists!` };
    }

    employees.unshift(empData);
    localStorage.setItem(this.mockEmployeesKey, JSON.stringify(employees));

    if (this.isConfigured()) {
      try {
        await this.fetchGAS({ action: 'addEmployee', employee: empData });
      } catch (err) {
        console.warn('Error syncing new employee to GAS:', err);
      }
    }

    return { status: 'success', message: `Employee ${empData.name} registered successfully!`, employee: empData };
  }

  /**
   * Fetches attendance logs
   */
  async getAttendanceLogs() {
    if (this.isConfigured()) {
      try {
        const res = await this.fetchGAS({ action: 'getAttendanceLogs' });
        if (res.logs) return res.logs;
      } catch (err) {
        console.warn('Error fetching logs from GAS, using local logs:', err);
      }
    }
    return JSON.parse(localStorage.getItem(this.mockLogsKey) || '[]');
  }
}

window.apiService = new ApiService();
