
import { useEffect, useState } from 'react';
import { apiFetch } from './api';

const API_URL = '/api/services';

function Services({
  serviceList = [],
  setServiceList = () => {},
  userRole
}) {
  const normalizedRole = userRole?.toUpperCase().replace('ROLE_', '');
  const isAdmin = normalizedRole === 'ADMIN';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [environmentFilter, setEnvironmentFilter] = useState('All');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const emptyForm = {
    name: '',
    endpoint: '',
    environment: 'Production',
    status: 'Pending',
    responseTime: 0,
    uptime: 100
  };

  const [formData, setFormData] = useState({ ...emptyForm });

  function formatService(service) {
    return {
      ...service,
      responseTime: Number(service.responseTime ?? 0),
      uptime: Number(service.uptime ?? 100),
      lastChecked: service.lastChecked || 'Not checked'
    };
  }

  async function fetchServices() {
    try {
      setLoading(true);
      setError('');

      // apiFetch automatically attaches the JWT token.
      const data = await apiFetch(API_URL);

      if (!Array.isArray(data)) {
        throw new Error('Invalid services data received from backend.');
      }

      setServiceList(data.map(formatService));
    } catch (err) {
      setError(err.message || 'Unable to load services from backend.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchServices();
  }, []);

  const totalServices = serviceList.length;

  const onlineServices = serviceList.filter(
    service => service.status === 'Online'
  ).length;

  const offlineServices = serviceList.filter(
    service => service.status === 'Offline'
  ).length;

  const degradedServices = serviceList.filter(
    service => service.status === 'Degraded'
  ).length;

  const pendingServices = serviceList.filter(
    service => service.status === 'Pending'
  ).length;

  const filteredServices = serviceList.filter(service => {
    const matchesSearch =
      (service.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (service.endpoint || '').toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'All' || service.status === statusFilter;

    const matchesEnvironment =
      environmentFilter === 'All' ||
      service.environment === environmentFilter;

    return matchesSearch && matchesStatus && matchesEnvironment;
  });

  function handleAdd() {
    if (!isAdmin) return;

    setEditingId(null);
    setFormData({ ...emptyForm });
    setShowForm(true);
    setError('');
  }

  function handleEdit(service) {
    if (!isAdmin) return;

    setEditingId(service.id);

    setFormData({
      name: service.name || '',
      endpoint: service.endpoint || '',
      environment: service.environment || 'Production',
      status: service.status || 'Pending',
      responseTime: service.responseTime ?? 0,
      uptime: service.uptime ?? 100
    });

    setShowForm(true);
    setError('');
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData(previous => ({
      ...previous,
      [name]: value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!isAdmin) return;

    const responseTime = Number(formData.responseTime);
    const uptime = Number(formData.uptime);

    if (!formData.name.trim() || !formData.endpoint.trim()) {
      alert('Please enter the service name and endpoint.');
      return;
    }

    if (!Number.isFinite(responseTime) || responseTime < 0) {
      alert('Response time must be zero or greater.');
      return;
    }

    if (!Number.isFinite(uptime) || uptime < 0 || uptime > 100) {
      alert('Uptime must be between 0 and 100.');
      return;
    }

    const serviceDetails = {
      name: formData.name.trim(),
      endpoint: formData.endpoint.trim(),
      environment: formData.environment,
      status: formData.status,
      responseTime,
      uptime,
      lastChecked: 'Not checked'
    };

    try {
      setSaving(true);
      setError('');

      const isEditing = editingId !== null;

      await apiFetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          body: JSON.stringify(serviceDetails)
        }
      );

      await fetchServices();
      handleCancel();

    } catch (err) {
      setError(err.message);
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!isAdmin) return;

    const confirmDelete = window.confirm(
      'Are you sure you want to delete this service?'
    );

    if (!confirmDelete) return;

    try {
      setError('');

      await apiFetch(`${API_URL}/${id}`, {
        method: 'DELETE'
      });

      await fetchServices();

      if (editingId === id) {
        handleCancel();
      }

    } catch (err) {
      setError(err.message);
      alert(err.message);
    }
  }

  function handleCancel() {
    setShowForm(false);
    setEditingId(null);
    setFormData({ ...emptyForm });
  }

  return (
    <div className="services-page">

      <div className="services-heading">
        <div>
          <h1>Service Monitoring</h1>
          <p>
            Monitor application availability and service performance.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="add-service-btn"
            onClick={handleAdd}
          >
            + Add Service
          </button>
        )}
      </div>

      {error && (
        <div className="service-error">
          {error}
          <button type="button" onClick={fetchServices}>
            Retry
          </button>
        </div>
      )}

      <div className="service-summary">

        <div className="service-card">
          <h3>Total Services</h3>
          <h2>{totalServices}</h2>
          <p>Registered services</p>
        </div>

        <div className="service-card">
          <h3>Online</h3>
          <h2 className="online-text">{onlineServices}</h2>
          <p>Operating normally</p>
        </div>

        <div className="service-card">
          <h3>Offline</h3>
          <h2 className="offline-text">{offlineServices}</h2>
          <p>Unavailable services</p>
        </div>

        <div className="service-card">
          <h3>Degraded</h3>
          <h2 className="degraded-text">{degradedServices}</h2>
          <p>Performance issues</p>
        </div>

        <div className="service-card">
          <h3>Pending</h3>
          <h2>{pendingServices}</h2>
          <p>Awaiting health checks</p>
        </div>

      </div>

      {isAdmin && showForm && (
        <form className="service-form" onSubmit={handleSubmit}>

          <h2>
            {editingId !== null ? 'Edit Service' : 'Register New Service'}
          </h2>

          <div className="service-form-grid">

            <div>
              <label>Service Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Example: Nginx"
                required
              />
            </div>

            <div>
              <label>Endpoint URL / Address</label>
              <input
                type="text"
                name="endpoint"
                value={formData.endpoint}
                onChange={handleChange}
                placeholder="Example: http://localhost:8080"
                required
              />
            </div>

            <div>
              <label>Environment</label>
              <select
                name="environment"
                value={formData.environment}
                onChange={handleChange}
              >
                <option value="Production">Production</option>
                <option value="Development">Development</option>
                <option value="Testing">Testing</option>
              </select>
            </div>

            <div>
              <label>Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Pending">Pending</option>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
                <option value="Degraded">Degraded</option>
              </select>
            </div>

            <div>
              <label>Response Time (ms)</label>
              <input
                type="number"
                min="0"
                name="responseTime"
                value={formData.responseTime}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Uptime (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                name="uptime"
                value={formData.uptime}
                onChange={handleChange}
                required
              />
            </div>

          </div>

          <div className="service-form-actions">
            <button
              type="submit"
              className="save-service-btn"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editingId !== null
                  ? 'Update Service'
                  : 'Save Service'}
            </button>

            <button
              type="button"
              className="cancel-service-btn"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>
          </div>

        </form>
      )}

      <div className="service-filters">

        <input
          type="text"
          placeholder="Search service name or endpoint..."
          value={search}
          onChange={event => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Online">Online</option>
          <option value="Offline">Offline</option>
          <option value="Degraded">Degraded</option>
          <option value="Pending">Pending</option>
        </select>

        <select
          value={environmentFilter}
          onChange={event => setEnvironmentFilter(event.target.value)}
        >
          <option value="All">All Environments</option>
          <option value="Production">Production</option>
          <option value="Development">Development</option>
          <option value="Testing">Testing</option>
        </select>

      </div>

      <div className="services-table-wrapper">

        <h2>Registered Services</h2>

        {loading ? (
          <p>Loading services...</p>
        ) : (
          <table className="services-table">

            <thead>
              <tr>
                <th>Service</th>
                <th>Environment</th>
                <th>Status</th>
                <th>Response Time</th>
                <th>Uptime</th>
                <th>Last Checked</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {filteredServices.length > 0 ? (
                filteredServices.map(service => (
                  <tr key={service.id}>

                    <td>
                      <strong>{service.name}</strong>
                      <small>{service.endpoint}</small>
                    </td>

                    <td>{service.environment}</td>

                    <td>
                      <span
                        className={`service-status ${(service.status || 'Pending').toLowerCase()}`}
                      >
                        {service.status || 'Pending'}
                      </span>
                    </td>

                    <td>
                      {service.status === 'Offline'
                        ? '--'
                        : `${service.responseTime} ms`}
                    </td>

                    <td>{service.uptime.toFixed(2)}%</td>

                    <td>{service.lastChecked}</td>

                    {isAdmin && (
                      <td>
                        <div className="service-actions">
                          <button
                            type="button"
                            className="edit-service-btn"
                            onClick={() => handleEdit(service)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="delete-service-btn"
                            onClick={() => handleDelete(service.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    )}

                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 6}
                    className="no-services"
                  >
                    {search || statusFilter !== 'All' ||
                    environmentFilter !== 'All'
                      ? 'No matching services found.'
                      : 'No services registered yet.'}
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        )}

      </div>

      <p className="service-note">
        Service records are loaded from the backend. Health status,
        response time and uptime are not yet collected from real monitoring
        agents; live monitoring will be integrated later.
      </p>

    </div>
  );
}

export default Services;