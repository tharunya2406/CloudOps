
import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from './api';
import './App.css';

function Reports() {
  const [period, setPeriod] = useState('30');
  const [servers, setServers] = useState([]);
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    setLoading(true);
    setError('');

    try {
      const [serverData, serviceData, incidentData, alertData] =
        await Promise.all([
          apiFetch('/api/servers'),
          apiFetch('/api/services'),
          apiFetch('/api/incidents'),
          apiFetch('/api/alerts')
        ]);

      setServers(Array.isArray(serverData) ? serverData : []);
      setServices(Array.isArray(serviceData) ? serviceData : []);
      setIncidents(Array.isArray(incidentData) ? incidentData : []);
      setAlerts(Array.isArray(alertData) ? alertData : []);
    } catch (err) {
      setError(err.message || 'Unable to load report data.');
    } finally {
      setLoading(false);
    }
  }

  function normalize(value) {
    return String(value || '').trim().toLowerCase();
  }

  function isStatus(value, ...expected) {
    return expected.includes(normalize(value));
  }

  function parseDate(value) {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  function isWithinPeriod(value) {
    const date = parseDate(value);

    if (!date) return false;
    if (period === 'all') return true;

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(period));
    cutoff.setHours(0, 0, 0, 0);

    return date >= cutoff && date <= new Date();
  }

  const filteredIncidents = useMemo(
    () => incidents.filter(item => isWithinPeriod(item.createdAt)),
    [incidents, period]
  );

  const filteredAlerts = useMemo(
    () => alerts.filter(item => isWithinPeriod(item.triggeredAt)),
    [alerts, period]
  );

  const undatedIncidents = incidents.filter(
    item => !parseDate(item.createdAt)
  ).length;

  const undatedAlerts = alerts.filter(
    item => !parseDate(item.triggeredAt)
  ).length;

  const healthyServers = servers.filter(item =>
    isStatus(item.status, 'healthy', 'up', 'running')
  ).length;

  const unhealthyServers = servers.filter(item =>
    isStatus(item.status, 'down', 'unhealthy', 'failed', 'critical')
  ).length;

  const pendingServers = servers.filter(item =>
    isStatus(item.status, 'pending')
  ).length;

  const resolvedIncidents = filteredIncidents.filter(item =>
    isStatus(item.status, 'resolved', 'closed')
  ).length;

  const openIncidents = filteredIncidents.filter(item =>
    isStatus(item.status, 'open', 'new')
  ).length;

  const investigatingIncidents = filteredIncidents.filter(item =>
    isStatus(item.status, 'investigating', 'in progress', 'in-progress')
  ).length;

  const criticalAlerts = filteredAlerts.filter(item =>
    isStatus(item.severity, 'critical')
  ).length;

  const highAlerts = filteredAlerts.filter(item =>
    isStatus(item.severity, 'high')
  ).length;

  const mediumAlerts = filteredAlerts.filter(item =>
    isStatus(item.severity, 'medium')
  ).length;

  const lowAlerts = filteredAlerts.filter(item =>
    isStatus(item.severity, 'low')
  ).length;

  const healthyServices = services.filter(item =>
    isStatus(item.status, 'healthy', 'up', 'running', 'operational')
  ).length;

  const downServices = services.filter(item =>
    isStatus(item.status, 'down', 'unhealthy', 'failed')
  ).length;

  const resolutionRate = filteredIncidents.length
    ? (resolvedIncidents / filteredIncidents.length) * 100
    : 0;

  const severityData = [
    { label: 'Critical', count: criticalAlerts, color: '#dc2626' },
    { label: 'High', count: highAlerts, color: '#ea580c' },
    { label: 'Medium', count: mediumAlerts, color: '#d97706' },
    { label: 'Low', count: lowAlerts, color: '#16a34a' }
  ];

  function exportCSV() {
    const rows = [
      ['Report Type', 'Record ID', 'Name', 'Status', 'Category', 'Date'],
      ...servers.map(item => [
        'Server', item.id, item.name, item.status,
        item.environment, ''
      ]),
      ...services.map(item => [
        'Service', item.id, item.name, item.status,
        item.environment, item.lastChecked || ''
      ]),
      ...filteredIncidents.map(item => [
        'Incident', item.id, item.title, item.status,
        item.priority, item.createdAt || ''
      ]),
      ...filteredAlerts.map(item => [
        'Alert', item.id, item.name, item.status,
        item.severity, item.triggeredAt || ''
      ])
    ];

    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value ?? '').replace(/"/g, '""')}"`
      ).join(',')
    ).join('\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'cloudops-report.csv';
    link.click();

    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="reports-page">
        <div className="report-loading">Loading CloudOps reports...</div>
      </div>
    );
  }

  return (
    <div className="reports-page">

      <div className="reports-header">
        <div>
          <h2>Infrastructure Reports</h2>
          <p>
            Analyze infrastructure health and operational performance
            using your CloudOps database.
          </p>
        </div>

        <div className="report-actions">
          <select
            value={period}
            onChange={e => setPeriod(e.target.value)}
          >
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>

          <button onClick={loadReports} className="report-refresh">
            Refresh
          </button>

          <button onClick={exportCSV} className="report-export">
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="report-error">
          <strong>Report loading failed:</strong> {error}
          <button onClick={loadReports}>Try Again</button>
        </div>
      )}

      {!error && (
        <>
          <div className="report-section-heading">
            <h3>Infrastructure Overview</h3>
            <span>Current database snapshot</span>
          </div>

          <div className="report-summary-grid">
            <div className="report-card report-blue">
              <span className="report-icon">▣</span>
              <h4>Total Servers</h4>
              <h2>{servers.length}</h2>
              <p>Registered infrastructure</p>
            </div>

            <div className="report-card report-green">
              <span className="report-icon">✓</span>
              <h4>Healthy Servers</h4>
              <h2>{healthyServers}</h2>
              <p>Healthy / Running / Up</p>
            </div>

            <div className="report-card report-red">
              <span className="report-icon">!</span>
              <h4>Unhealthy Servers</h4>
              <h2>{unhealthyServers}</h2>
              <p>Down / Failed / Unhealthy</p>
            </div>

            <div className="report-card report-orange">
              <span className="report-icon">◷</span>
              <h4>Pending Servers</h4>
              <h2>{pendingServers}</h2>
              <p>Awaiting activation</p>
            </div>
          </div>

          <div className="report-section-heading">
            <h3>Service Health</h3>
            <span>{services.length} registered services</span>
          </div>

          <div className="report-summary-grid">
            <div className="report-card">
              <h4>Total Services</h4>
              <h2>{services.length}</h2>
              <p>Registered services</p>
            </div>

            <div className="report-card report-green">
              <h4>Healthy Services</h4>
              <h2>{healthyServices}</h2>
              <p>Operational services</p>
            </div>

            <div className="report-card report-red">
              <h4>Down Services</h4>
              <h2>{downServices}</h2>
              <p>Failed services</p>
            </div>
          </div>

          <div className="report-section-heading">
            <h3>Incident Analytics</h3>
            <span>
              {period === 'all' ? 'All recorded incidents' :
                `Last ${period} days`}
            </span>
          </div>

          <div className="report-summary-grid">
            <div className="report-card">
              <h4>Total Incidents</h4>
              <h2>{filteredIncidents.length}</h2>
              <p>Date-filtered records</p>
            </div>

            <div className="report-card report-green">
              <h4>Resolved</h4>
              <h2>{resolvedIncidents}</h2>
              <p>Resolved / Closed</p>
            </div>

            <div className="report-card report-orange">
              <h4>Open</h4>
              <h2>{openIncidents}</h2>
              <p>Awaiting investigation</p>
            </div>

            <div className="report-card report-blue">
              <h4>Investigating</h4>
              <h2>{investigatingIncidents}</h2>
              <p>Currently in progress</p>
            </div>
          </div>

          <div className="report-section">
            <h3>Incident Resolution Summary</h3>

            <div className="resolution-summary">
              <div>
                <span>Resolved incidents</span>
                <strong>{resolvedIncidents}</strong>
              </div>

              <div>
                <span>Unresolved incidents</span>
                <strong>
                  {filteredIncidents.length - resolvedIncidents}
                </strong>
              </div>

              <div>
                <span>Resolution rate</span>
                <strong>{resolutionRate.toFixed(1)}%</strong>
              </div>
            </div>

            <div className="report-progress-track">
              <div
                className="report-progress-fill"
                style={{ width: `${resolutionRate}%` }}
              />
            </div>
          </div>

          <div className="report-section-heading">
            <h3>Alert Analytics</h3>
            <span>{filteredAlerts.length} dated alerts in selected period</span>
          </div>

          <div className="report-summary-grid">
            <div className="report-card report-red">
              <h4>Critical Alerts</h4>
              <h2>{criticalAlerts}</h2>
            </div>

            <div className="report-card report-orange">
              <h4>High Alerts</h4>
              <h2>{highAlerts}</h2>
            </div>

            <div className="report-card report-blue">
              <h4>Medium Alerts</h4>
              <h2>{mediumAlerts}</h2>
            </div>

            <div className="report-card report-green">
              <h4>Low Alerts</h4>
              <h2>{lowAlerts}</h2>
            </div>
          </div>

          <div className="report-section">
            <h3>Alert Severity Distribution</h3>

            {severityData.map(item => (
              <div className="severity-row" key={item.label}>
                <span>{item.label}</span>

                <div className="severity-track">
                  <div
                    className="severity-fill"
                    style={{
                      width: `${filteredAlerts.length
                        ? (item.count / filteredAlerts.length) * 100
                        : 0}%`,
                      backgroundColor: item.color
                    }}
                  />
                </div>

                <strong>{item.count}</strong>
              </div>
            ))}
          </div>

          <div className="report-section-heading">
            <h3>Operational Records</h3>
            <span>Actual records retrieved from backend APIs</span>
          </div>

          <div className="report-section report-table-section">
            <h3>Recent Incidents</h3>

            {filteredIncidents.length === 0 ? (
              <p className="report-empty">No dated incidents in this period.</p>
            ) : (
              <div className="report-table-wrapper">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Incident ID</th>
                      <th>Title</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIncidents.map(item => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td>{item.title}</td>
                        <td>{item.priority || '-'}</td>
                        <td>{item.status || '-'}</td>
                        <td>{item.createdAt || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="report-section report-table-section">
            <h3>Recent Alerts</h3>

            {filteredAlerts.length === 0 ? (
              <p className="report-empty">No dated alerts in this period.</p>
            ) : (
              <div className="report-table-wrapper">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Alert ID</th>
                      <th>Name</th>
                      <th>Server</th>
                      <th>Severity</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAlerts.map(item => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td>{item.name}</td>
                        <td>{item.server || '-'}</td>
                        <td>{item.severity || '-'}</td>
                        <td>{item.status || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="report-section">
            <h3>Data Quality Information</h3>

            <div className="report-data-quality">
              <p>
                <strong>Undated incidents:</strong> {undatedIncidents}
              </p>
              <p>
                <strong>Undated alerts:</strong> {undatedAlerts}
              </p>
              <p>
                <strong>Deployment reports:</strong> Not integrated yet.
              </p>
              <p>
                <strong>Historical availability:</strong> Not available.
                Current server status is not a historical uptime measurement.
              </p>
            </div>
          </div>

          <p className="report-note">
            Reports are calculated from the current records returned by
            the CloudOps backend. Date filters apply to incidents and
            alerts with valid timestamps. Server and service figures
            represent the current database snapshot.
          </p>
        </>
      )}
    </div>
  );
}

export default Reports;
