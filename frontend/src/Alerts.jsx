
import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from './api';
import './App.css';

const API_URL = '/api/alerts';
const INCIDENT_API_URL = '/api/incidents';

function getCurrentDateTime() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function Alerts({ userRole }) {
  const normalizedRole = userRole?.toUpperCase().replace('ROLE_', '');
  const isAdmin = normalizedRole === 'ADMIN';

  const emptyForm = {
    name: '',
    description: '',
    source: 'Prometheus',
    server: '',
    service: '',
    metric: 'CPU Usage',
    metricValue: '',
    threshold: '',
    unit: '%',
    severity: 'Warning',
    status: 'Firing',
    triggeredAt: getCurrentDateTime()
  };

  const [alertList, setAlertList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');

  const [selectedAlert, setSelectedAlert] = useState(null);

  // Add/Edit form states
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ ...emptyForm });

  // Fetch alerts from PostgreSQL
  async function fetchAlerts() {
    try {
      setLoading(true);
      setError('');

      const data = await apiFetch(API_URL);

      if (!Array.isArray(data)) {
        throw new Error('Invalid alerts data received from backend.');
      }

      setAlertList(data);
    } catch (err) {
      setError(err.message || 'Unable to load alerts.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAlerts();
  }, []);

  // Summary calculations
  const totalAlerts = alertList.length;

  const firingAlerts = alertList.filter(
    alert => alert.status === 'Firing'
  ).length;

  const acknowledgedAlerts = alertList.filter(
    alert => alert.status === 'Acknowledged'
  ).length;

  const criticalAlerts = alertList.filter(
    alert =>
      alert.severity === 'Critical' &&
      alert.status !== 'Resolved'
  ).length;

  const resolvedAlerts = alertList.filter(
    alert => alert.status === 'Resolved'
  ).length;

  // Search and filter
  const filteredAlerts = useMemo(() => {
    return alertList.filter(alert => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        String(alert.name || '').toLowerCase().includes(search) ||
        String(alert.server || '').toLowerCase().includes(search) ||
        String(alert.service || '').toLowerCase().includes(search);

      const matchesSeverity =
        severityFilter === 'All' ||
        alert.severity === severityFilter;

      const matchesStatus =
        statusFilter === 'All' ||
        alert.status === statusFilter;

      const matchesSource =
        sourceFilter === 'All' ||
        alert.source === sourceFilter;

      return (
        matchesSearch &&
        matchesSeverity &&
        matchesStatus &&
        matchesSource
      );
    });
  }, [
    alertList,
    searchTerm,
    severityFilter,
    statusFilter,
    sourceFilter
  ]);

  // Open Add Alert form
  function handleAdd() {
    if (!isAdmin) return;

    setEditingId(null);
    setFormData({ ...emptyForm, triggeredAt: getCurrentDateTime() });
    setError('');
    setShowForm(true);
    setSelectedAlert(null);
  }

  // Open Edit Alert form
  function handleEdit(alert) {
    if (!isAdmin) return;

    setEditingId(alert.id);

    setFormData({
      name: alert.name || '',
      description: alert.description || '',
      source: alert.source || 'Prometheus',
      server: alert.server || '',
      service: alert.service || '',
      metric: alert.metric || '',
      metricValue: alert.metricValue ?? '',
      threshold: alert.threshold ?? '',
      unit: alert.unit || '%',
      severity: alert.severity || 'Warning',
      status: alert.status || 'Firing',
      triggeredAt: alert.triggeredAt || getCurrentDateTime()
    });

    setError('');
    setShowForm(true);
    setSelectedAlert(null);
  }

  // Form input changes
  function handleFormChange(event) {
    const { name, value } = event.target;

    setFormData(previous => ({
      ...previous,
      [name]: value
    }));
  }

  // Cancel Add/Edit form
  function handleCancel() {
    setShowForm(false);
    setEditingId(null);
    setFormData({ ...emptyForm });
  }

  // Save new or edited alert
  async function handleSubmit(event) {
    event.preventDefault();

    if (!isAdmin || saving) return;

    try {
      setSaving(true);
      setError('');

      const alertDetails = {
        ...formData,
        metricValue: String(formData.metricValue),
        threshold: String(formData.threshold),
        triggeredAt: formData.triggeredAt,
        acknowledgedBy: editingId
          ? alertList.find(item => item.id === editingId)?.acknowledgedBy || ''
          : '',
        incidentCreated: editingId
          ? alertList.find(item => item.id === editingId)?.incidentCreated || false
          : false
      };

      const isEditing = editingId !== null;

      await apiFetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          body: JSON.stringify(alertDetails)
        }
      );

      await fetchAlerts();
      handleCancel();

      window.alert(
        isEditing
          ? 'Alert updated successfully!'
          : 'New alert added successfully!'
      );

    } catch (err) {
      setError(err.message || 'Unable to save alert.');
    } finally {
      setSaving(false);
    }
  }

  // Update alert in PostgreSQL
  async function updateAlert(updatedAlert) {
    return await apiFetch(`${API_URL}/${updatedAlert.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        ...updatedAlert,
        metricValue: String(updatedAlert.metricValue ?? ''),
        threshold: String(updatedAlert.threshold ?? '')
      })
    });
  }

  // Delete alert
  async function handleDelete(id) {
    if (!isAdmin || saving) return;

    const alert = alertList.find(item => item.id === id);

    if (!alert) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${alert.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError('');

      await apiFetch(`${API_URL}/${id}`, {
        method: 'DELETE'
      });

      setAlertList(previous =>
        previous.filter(item => item.id !== id)
      );

      if (selectedAlert?.id === id) {
        setSelectedAlert(null);
      }

      window.alert('Alert deleted successfully!');

    } catch (err) {
      setError(err.message || 'Unable to delete alert.');
    } finally {
      setSaving(false);
    }
  }

  // Acknowledge alert
  async function acknowledgeAlert(id) {
    if (!isAdmin || saving) return;

    const alert = alertList.find(item => item.id === id);

    if (!alert || alert.status !== 'Firing') return;

    try {
      setSaving(true);
      setError('');

      const updatedAlert = {
        ...alert,
        status: 'Acknowledged',
        acknowledgedBy: 'Admin'
      };

      const savedAlert = await updateAlert(updatedAlert);

      setAlertList(previous =>
        previous.map(item =>
          item.id === id ? savedAlert : item
        )
      );

      setSelectedAlert(null);

    } catch (err) {
      setError(err.message || 'Failed to acknowledge alert.');
    } finally {
      setSaving(false);
    }
  }

  // Create an actual incident in PostgreSQL
  async function createIncident(id) {
    if (!isAdmin || saving) return;

    const alert = alertList.find(item => item.id === id);

    if (!alert || alert.incidentCreated) return;

    const confirmed = window.confirm(
      `Create an incident for "${alert.name}"?`
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError('');

      let priority = 'Low';

      if (alert.severity === 'Critical') {
        priority = 'Critical';
      } else if (alert.severity === 'Warning') {
        priority = 'Medium';
      }

      // Create incident
      await apiFetch(INCIDENT_API_URL, {
        method: 'POST',
        body: JSON.stringify({
          title: alert.name,
          description: alert.description,
          service: alert.service,
          priority: priority,
          status: 'Open',
          assignedTo: '',
          createdAt: new Date().toISOString().slice(0, 10)
        })
      });

      // Mark alert as incident created
      const updatedAlert = {
        ...alert,
        incidentCreated: true
      };

      const savedAlert = await updateAlert(updatedAlert);

      setAlertList(previous =>
        previous.map(item =>
          item.id === id ? savedAlert : item
        )
      );

      setSelectedAlert(null);

      window.alert(
        'Incident created successfully and saved in PostgreSQL!'
      );

    } catch (err) {
      setError(err.message || 'Failed to create incident.');
    } finally {
      setSaving(false);
    }
  }

  // Sample trend data - not connected to live monitoring
  const weeklyTrend = [
    { day: 'Mon', count: 4 },
    { day: 'Tue', count: 7 },
    { day: 'Wed', count: 5 },
    { day: 'Thu', count: 9 },
    { day: 'Fri', count: 6 },
    { day: 'Sat', count: 3 },
    { day: 'Sun', count: 8 }
  ];

  const maxTrend = Math.max(
    ...weeklyTrend.map(item => item.count)
  );

  return (
    <div className="alerts-page">

      {/* Page Header */}
      <div className="alerts-header">
        <div>
          <h1>Alert Management</h1>
          <p>
            Monitor infrastructure events, investigate alerts
            and manage operational issues.
          </p>
        </div>

        <div className="alerts-header-actions">
          <div className="alerts-live-label">
            <span className="live-dot"></span>
            Database Alerts
          </div>

          {isAdmin && (
            <button
              type="button"
              className="add-alert-btn"
              onClick={handleAdd}
              disabled={saving}
            >
              + Add Alert
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          {error}

          <button
            type="button"
            onClick={fetchAlerts}
            disabled={loading || saving}
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <p>Loading alerts from PostgreSQL...</p>
      )}

      {/* Add/Edit Alert Form */}
      {showForm && isAdmin && (
        <div className="alert-form-section">
          <div className="alert-section-heading">
            <div>
              <h2>
                {editingId !== null ? 'Edit Alert' : 'Add New Alert'}
              </h2>
              <p>
                Enter alert information to save it in PostgreSQL.
              </p>
            </div>
          </div>

          <form className="alert-form" onSubmit={handleSubmit}>

            <div className="alert-form-grid">

              <div className="alert-form-field">
                <label>Alert Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="Example: High CPU Usage"
                  required
                />
              </div>

              <div className="alert-form-field">
                <label>Source</label>
                <select
                  name="source"
                  value={formData.source}
                  onChange={handleFormChange}
                  required
                >
                  <option value="Prometheus">Prometheus</option>
                  <option value="Node Exporter">Node Exporter</option>
                  <option value="Spring Boot Actuator">
                    Spring Boot Actuator
                  </option>
                  <option value="Manual">Manual</option>
                </select>
              </div>

              <div className="alert-form-field">
                <label>Server</label>
                <input
                  type="text"
                  name="server"
                  value={formData.server}
                  onChange={handleFormChange}
                  placeholder="Example: Web-Server-01"
                  required
                />
              </div>

              <div className="alert-form-field">
                <label>Service</label>
                <input
                  type="text"
                  name="service"
                  value={formData.service}
                  onChange={handleFormChange}
                  placeholder="Example: Nginx"
                  required
                />
              </div>

              <div className="alert-form-field">
                <label>Metric</label>
                <input
                  type="text"
                  name="metric"
                  value={formData.metric}
                  onChange={handleFormChange}
                  placeholder="Example: CPU Usage"
                  required
                />
              </div>

              <div className="alert-form-field">
                <label>Current Value</label>
                <input
                  type="text"
                  name="metricValue"
                  value={formData.metricValue}
                  onChange={handleFormChange}
                  placeholder="Example: 95"
                  required
                />
              </div>

              <div className="alert-form-field">
                <label>Threshold</label>
                <input
                  type="text"
                  name="threshold"
                  value={formData.threshold}
                  onChange={handleFormChange}
                  placeholder="Example: 80"
                  required
                />
              </div>

              <div className="alert-form-field">
                <label>Unit</label>
                <select
                  name="unit"
                  value={formData.unit}
                  onChange={handleFormChange}
                >
                  <option value="%">Percentage (%)</option>
                  <option value="ms">Milliseconds (ms)</option>
                  <option value="MB">Megabytes (MB)</option>
                  <option value="GB">Gigabytes (GB)</option>
                  <option value="count">Count</option>
                </select>
              </div>

              <div className="alert-form-field">
                <label>Severity</label>
                <select
                  name="severity"
                  value={formData.severity}
                  onChange={handleFormChange}
                  required
                >
                  <option value="Critical">Critical</option>
                  <option value="Warning">Warning</option>
                  <option value="Info">Info</option>
                </select>
              </div>

              <div className="alert-form-field">
                <label>Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleFormChange}
                  required
                >
                  <option value="Firing">Firing</option>
                  <option value="Acknowledged">Acknowledged</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              <div className="alert-form-field">
                <label>Triggered At</label>
                <input
                  type="datetime-local"
                  name="triggeredAt"
                  value={formData.triggeredAt}
                  onChange={handleFormChange}
                  required
                />
              </div>

            </div>

            <div className="alert-form-field alert-description-field">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleFormChange}
                placeholder="Describe the alert condition..."
                rows="3"
                required
              />
            </div>

            <div className="alert-form-actions">
              <button
                type="submit"
                className="save-alert-btn"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Update Alert'
                    : 'Save Alert'}
              </button>

              <button
                type="button"
                className="cancel-alert-btn"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Summary Cards */}
      <div className="alerts-summary-grid">

        <div className="alert-summary-card blue-card">
          <div className="alert-card-top">
            <span>Total Alerts</span>
            <span className="alert-icon">!</span>
          </div>
          <h2>{totalAlerts}</h2>
          <p>All recorded alerts</p>
        </div>

        <div className="alert-summary-card red-card">
          <div className="alert-card-top">
            <span>Firing Alerts</span>
            <span className="alert-icon">⚠</span>
          </div>
          <h2>{firingAlerts}</h2>
          <p>Currently active conditions</p>
        </div>

        <div className="alert-summary-card orange-card">
          <div className="alert-card-top">
            <span>Critical Alerts</span>
            <span className="alert-icon">!</span>
          </div>
          <h2>{criticalAlerts}</h2>
          <p>Require immediate attention</p>
        </div>

        <div className="alert-summary-card purple-card">
          <div className="alert-card-top">
            <span>Acknowledged</span>
            <span className="alert-icon">✓</span>
          </div>
          <h2>{acknowledgedAlerts}</h2>
          <p>Being handled by engineers</p>
        </div>

        <div className="alert-summary-card green-card">
          <div className="alert-card-top">
            <span>Resolved</span>
            <span className="alert-icon">✓</span>
          </div>
          <h2>{resolvedAlerts}</h2>
          <p>Resolved alert conditions</p>
        </div>

      </div>

      {/* Alert Trends */}
      <div className="alert-trend-section">
        <div className="alert-section-heading">
          <div>
            <h2>Alert Trends</h2>
            <p>Sample alert activity over the last seven days</p>
          </div>
          <span className="trend-label">Last 7 Days</span>
        </div>

        <div className="alert-chart">
          {weeklyTrend.map(item => (
            <div className="trend-column" key={item.day}>
              <span className="trend-count">{item.count}</span>

              <div className="trend-bar-area">
                <div
                  className="trend-bar"
                  style={{
                    height: `${(item.count / maxTrend) * 100}%`
                  }}
                ></div>
              </div>

              <span className="trend-day">{item.day}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Alert History */}
      <div className="alert-management-section">

        <div className="alert-section-heading">
          <div>
            <h2>Alert History</h2>
            <p>Search, filter and manage infrastructure alerts.</p>
          </div>

          <span className="alert-record-count">
            {filteredAlerts.length} Records
          </span>
        </div>

        {/* Search and Filters */}
        <div className="alert-filter-bar">

          <input
            type="text"
            placeholder="Search alert, server or service..."
            value={searchTerm}
            onChange={event => setSearchTerm(event.target.value)}
          />

          <select
            value={severityFilter}
            onChange={event => setSeverityFilter(event.target.value)}
          >
            <option value="All">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="Warning">Warning</option>
            <option value="Info">Info</option>
          </select>

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Firing">Firing</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            value={sourceFilter}
            onChange={event => setSourceFilter(event.target.value)}
          >
            <option value="All">All Sources</option>
            <option value="Prometheus">Prometheus</option>
            <option value="Node Exporter">Node Exporter</option>
            <option value="Spring Boot Actuator">
              Spring Boot Actuator
            </option>
            <option value="Manual">Manual</option>
          </select>

        </div>

        {/* Alerts Table */}
        <div className="alert-table-wrapper">
          <table className="alert-table">

            <thead>
              <tr>
                <th>Alert Name</th>
                <th>Source</th>
                <th>Server</th>
                <th>Metric</th>
                <th>Current Value</th>
                <th>Threshold</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Triggered At</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {!loading && filteredAlerts.length > 0 ? (
                filteredAlerts.map(alert => (
                  <tr key={alert.id}>

                    <td>
                      <strong>{alert.name}</strong>
                      <small>{alert.service}</small>
                    </td>

                    <td>{alert.source}</td>
                    <td>{alert.server}</td>
                    <td>{alert.metric}</td>

                    <td>
                      <strong>
                        {alert.metricValue}
                        {alert.unit ? ` ${alert.unit}` : ''}
                      </strong>
                    </td>

                    <td>
                      {alert.threshold}
                      {alert.unit ? ` ${alert.unit}` : ''}
                    </td>

                    <td>
                      <span
                        className={`alert-badge severity-${String(
                          alert.severity || ''
                        ).toLowerCase()}`}
                      >
                        {alert.severity}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`alert-badge status-${String(
                          alert.status || ''
                        ).toLowerCase()}`}
                      >
                        {alert.status}
                      </span>
                    </td>

                    <td>{alert.triggeredAt}</td>

                    <td>
                      <div className="alert-action-buttons">

                        <button
                          type="button"
                          className="view-alert-btn"
                          onClick={() => setSelectedAlert(alert)}
                        >
                          View
                        </button>

                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              className="edit-alert-btn"
                              disabled={saving}
                              onClick={() => handleEdit(alert)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="delete-alert-btn"
                              disabled={saving}
                              onClick={() => handleDelete(alert.id)}
                            >
                              Delete
                            </button>
                          </>
                        )}

                        {isAdmin && alert.status === 'Firing' && (
                          <button
                            type="button"
                            className="acknowledge-btn"
                            disabled={saving}
                            onClick={() => acknowledgeAlert(alert.id)}
                          >
                            Acknowledge
                          </button>
                        )}

                        {isAdmin &&
                          !alert.incidentCreated &&
                          alert.status !== 'Resolved' && (
                            <button
                              type="button"
                              className="create-incident-btn"
                              disabled={saving}
                              onClick={() => createIncident(alert.id)}
                            >
                              Create Incident
                            </button>
                          )}

                        {alert.incidentCreated && (
                          <span className="incident-created-label">
                            Incident Created
                          </span>
                        )}

                      </div>
                    </td>

                  </tr>
                ))
              ) : !loading ? (
                <tr>
                  <td colSpan="10" className="no-alerts">
                    No alerts found. Try changing your search or filters.
                  </td>
                </tr>
              ) : null}
            </tbody>

          </table>
        </div>
      </div>

      {/* Alert Details Modal */}
      {selectedAlert && (
        <div className="alert-modal-overlay">

          <div className="alert-details-modal">

            <div className="alert-modal-header">
              <div>
                <h2>Alert Details</h2>
                <p>Detailed monitoring information</p>
              </div>

              <button
                type="button"
                className="close-alert-modal"
                onClick={() => setSelectedAlert(null)}
              >
                ×
              </button>
            </div>

            <div className="alert-details-content">
              <h3>{selectedAlert.name}</h3>
              <p>{selectedAlert.description}</p>

              <div className="alert-detail-grid">

                <div>
                  <span>Severity</span>
                  <strong>{selectedAlert.severity}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>{selectedAlert.status}</strong>
                </div>

                <div>
                  <span>Source</span>
                  <strong>{selectedAlert.source}</strong>
                </div>

                <div>
                  <span>Server</span>
                  <strong>{selectedAlert.server}</strong>
                </div>

                <div>
                  <span>Service</span>
                  <strong>{selectedAlert.service}</strong>
                </div>

                <div>
                  <span>Metric</span>
                  <strong>{selectedAlert.metric}</strong>
                </div>

                <div>
                  <span>Current Value</span>
                  <strong>
                    {selectedAlert.metricValue}
                    {selectedAlert.unit ? ` ${selectedAlert.unit}` : ''}
                  </strong>
                </div>

                <div>
                  <span>Threshold</span>
                  <strong>
                    {selectedAlert.threshold}
                    {selectedAlert.unit ? ` ${selectedAlert.unit}` : ''}
                  </strong>
                </div>

                <div>
                  <span>Triggered At</span>
                  <strong>{selectedAlert.triggeredAt}</strong>
                </div>

                <div>
                  <span>Acknowledged By</span>
                  <strong>
                    {selectedAlert.acknowledgedBy || 'Not acknowledged'}
                  </strong>
                </div>

              </div>
            </div>

            <div className="alert-modal-actions">

              {isAdmin && (
                <button
                  type="button"
                  className="edit-alert-btn"
                  onClick={() => handleEdit(selectedAlert)}
                  disabled={saving}
                >
                  Edit Alert
                </button>
              )}

              {isAdmin && selectedAlert.status === 'Firing' && (
                <button
                  type="button"
                  className="acknowledge-btn"
                  disabled={saving}
                  onClick={() => acknowledgeAlert(selectedAlert.id)}
                >
                  Acknowledge Alert
                </button>
              )}

              {isAdmin &&
                !selectedAlert.incidentCreated &&
                selectedAlert.status !== 'Resolved' && (
                  <button
                    type="button"
                    className="create-incident-btn"
                    disabled={saving}
                    onClick={() => createIncident(selectedAlert.id)}
                  >
                    Create Incident
                  </button>
                )}

              <button
                type="button"
                className="close-details-btn"
                onClick={() => setSelectedAlert(null)}
              >
                Close
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Alerts;
