
import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:61108/api/incidents';

const ENGINEERS = [
  {
    name: 'Arun',
    email: 'arun@cloudops.com'
  }
];

function getAuthHeaders() {
  const savedUser = sessionStorage.getItem('cloudopsUser');

  if (!savedUser) {
    throw new Error('Please log in again.');
  }

  let user;

  try {
    user = JSON.parse(savedUser);
  } catch {
    throw new Error('Invalid login session. Please log in again.');
  }

  if (!user.token) {
    throw new Error('Authentication token missing. Please log in again.');
  }

  return {
    Authorization: `Bearer ${user.token}`,
    'Content-Type': 'application/json'
  };
}

function getDisplayStatus(status) {
  return status === 'Investigating' ? 'In Progress' : status;
}

function Incidents({
  incidentList = [],
  setIncidentList,
  userRole
}) {
  const normalizedRole = userRole?.toUpperCase().replace('ROLE_', '');

  const isAdmin = normalizedRole === 'ADMIN';
  const isEngineer = normalizedRole === 'ENGINEER';

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Engineer investigation state
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [workStatus, setWorkStatus] = useState('Investigating');
  const [workNote, setWorkNote] = useState('');
  const [savingWork, setSavingWork] = useState(false);

  const emptyForm = {
    title: '',
    description: '',
    service: '',
    priority: 'Medium',
    status: 'Open',
    assignedTo: '',
    assignedToEmail: ''
  };

  const [formData, setFormData] = useState({ ...emptyForm });

  // Fetch incidents from the backend.
  async function fetchIncidents(showLoader = true) {
    try {
      if (showLoader) {
        setLoading(true);
      }

      setError('');

      const response = await fetch(API_URL, {
        method: 'GET',
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? 'Session expired. Please log in again.'
            : `Unable to fetch incidents. HTTP ${response.status}`
        );
      }

      const data = await response.json();

      setIncidentList(Array.isArray(data) ? data : []);

      return Array.isArray(data) ? data : [];

    } catch (err) {
      setError(err.message || 'Unable to fetch incidents.');
      throw err;

    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    fetchIncidents().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Incident statistics
  const total = incidentList.length;

  const open = incidentList.filter(
    item => item.status === 'Open'
  ).length;

  const inProgress = incidentList.filter(
    item =>
      item.status === 'Investigating' ||
      item.status === 'In Progress'
  ).length;

  const resolved = incidentList.filter(
    item => item.status === 'Resolved'
  ).length;

  const unassigned = incidentList.filter(
    item => !item.assignedToEmail
  ).length;

  // Search and filters
  const filteredIncidents = incidentList.filter(incident => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      String(incident.id || '').toLowerCase().includes(searchText) ||
      String(incident.title || '').toLowerCase().includes(searchText) ||
      String(incident.service || '').toLowerCase().includes(searchText) ||
      String(incident.assignedTo || '').toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === 'All' ||
      getDisplayStatus(incident.status) === statusFilter;

    const matchesPriority =
      priorityFilter === 'All' ||
      incident.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Admin form changes
  function handleChange(event) {
    const { name, value } = event.target;

    if (name === 'assignedTo') {
      const engineer = ENGINEERS.find(
        item => item.name === value
      );

      setFormData(previous => ({
        ...previous,
        assignedTo: engineer?.name || '',
        assignedToEmail: engineer?.email || ''
      }));

      return;
    }

    setFormData(previous => ({
      ...previous,
      [name]: value
    }));
  }

  function handleAdd() {
    setEditingId(null);
    setFormData({ ...emptyForm });
    setError('');
    setShowForm(true);
  }

  function handleEdit(incident) {
    setEditingId(incident.id);

    setFormData({
      title: incident.title || '',
      description: incident.description || '',
      service: incident.service || '',
      priority: incident.priority || 'Medium',
      status: incident.status || 'Open',
      assignedTo: incident.assignedTo || '',
      assignedToEmail: incident.assignedToEmail || ''
    });

    setError('');
    setShowForm(true);
  }

  // Create or edit incident (Admin).
  async function handleSubmit(event) {
    event.preventDefault();

    if (!isAdmin || saving) return;

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      service: formData.service.trim(),
      priority: formData.priority,
      status: formData.status,
      assignedTo: formData.assignedTo,
      assignedToEmail: formData.assignedToEmail
    };

    if (!payload.title || !payload.description || !payload.service) {
      setError('Please fill in all required fields.');
      return;
    }

    if (payload.assignedTo && !payload.assignedToEmail) {
      setError('Please select a registered engineer.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const isEditing = editingId !== null;

      const existing = incidentList.find(
        item => item.id === editingId
      );

      if (isEditing && existing?.createdAt) {
        payload.createdAt = existing.createdAt;
      }

      const response = await fetch(
        isEditing
          ? `${API_URL}/${encodeURIComponent(editingId)}`
          : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Unable to save incident. HTTP ${response.status}`);
      }

      setShowForm(false);
      setEditingId(null);
      setFormData({ ...emptyForm });

      await fetchIncidents();

    } catch (err) {
      setError(err.message || 'Unable to save incident.');

    } finally {
      setSaving(false);
    }
  }

  // Delete incident (Admin).
  async function handleDelete(id) {
    if (!isAdmin) return;

    if (!window.confirm('Are you sure you want to delete this incident?')) {
      return;
    }

    try {
      setError('');

      const response = await fetch(
        `${API_URL}/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders()
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Unable to delete incident. HTTP ${response.status}`);
      }

      await fetchIncidents();

    } catch (err) {
      setError(err.message || 'Unable to delete incident.');
    }
  }

  // Open Engineer investigation panel.
  function openInvestigation(incident) {
    setSelectedIncident(incident);

    setWorkStatus(
      incident.status === 'Resolved'
        ? 'Resolved'
        : 'Investigating'
    );

    setWorkNote('');
    setError('');
  }

  // Save Engineer investigation progress.
  async function handleSaveWork(event) {
    event.preventDefault();

    if (!isEngineer || !selectedIncident || savingWork) {
      return;
    }

    const note = workNote.trim();

    if (!note) {
      setError('Please enter investigation or resolution notes.');
      return;
    }

    if (!['Investigating', 'Resolved'].includes(workStatus)) {
      setError('Please select a valid incident status.');
      return;
    }

    try {
      setSavingWork(true);
      setError('');

      const response = await fetch(
        `${API_URL}/${encodeURIComponent(selectedIncident.id)}/work`,
        {
          method: 'PATCH',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            status: workStatus,
            note: note
          })
        }
      );

      if (!response.ok) {
        const message = await response.text();

        throw new Error(
          message || `Unable to update incident. HTTP ${response.status}`
        );
      }

      const updatedIncident = await response.json();

      // Update selected incident immediately.
      setSelectedIncident(updatedIncident);

      // Update incident table and statistics immediately.
      setIncidentList(previous =>
        previous.map(item =>
          item.id === updatedIncident.id
            ? updatedIncident
            : item
        )
      );

      setWorkNote('');

      alert(
        updatedIncident.status === 'Resolved'
          ? 'Incident successfully marked as Resolved.'
          : 'Investigation progress saved successfully.'
      );

    } catch (err) {
      console.error('Save Progress error:', err);

      setError(
        err.message || 'Unable to save investigation progress.'
      );

    } finally {
      setSavingWork(false);
    }
  }

  function closeInvestigation() {
    setSelectedIncident(null);
    setWorkNote('');
    setError('');
  }

  function handleCancel() {
    setShowForm(false);
    setEditingId(null);
    setFormData({ ...emptyForm });
    setError('');
  }

  return (
    <div className="incidents-page">

      <div className="incidents-heading">
        <div>
          <h1>Incident Management</h1>
          <p>Report, investigate and track infrastructure problems.</p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="add-incident-btn"
            onClick={handleAdd}
          >
            + Report Incident
          </button>
        )}
      </div>

      {error && (
        <div className="incident-error" role="alert">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="incident-summary">

        <div className="incident-card">
          <h3>Total Incidents</h3>
          <h2>{total}</h2>
        </div>

        <div className="incident-card">
          <h3>Open</h3>
          <h2 className="incident-open">{open}</h2>
        </div>

        <div className="incident-card">
          <h3>In Progress</h3>
          <h2 className="incident-progress">{inProgress}</h2>
        </div>

        <div className="incident-card">
          <h3>Resolved</h3>
          <h2 className="incident-resolved">{resolved}</h2>
        </div>

        <div className="incident-card">
          <h3>Unassigned</h3>
          <h2>{unassigned}</h2>
        </div>

      </div>

      {/* Admin create/edit form */}
      {isAdmin && showForm && (
        <form className="incident-form" onSubmit={handleSubmit}>

          <h2>
            {editingId ? 'Edit Incident' : 'Report New Incident'}
          </h2>

          <div className="incident-form-grid">

            <div>
              <label>Incident Title</label>
              <input
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Related Service</label>
              <input
                name="service"
                value={formData.service}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Priority</label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>

            <div>
              <label>Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option>Open</option>
                <option>Investigating</option>
                <option>Resolved</option>
              </select>
            </div>

            <div>
              <label>Assign Engineer</label>
              <select
                name="assignedTo"
                value={formData.assignedTo}
                onChange={handleChange}
              >
                <option value="">Unassigned</option>

                {ENGINEERS.map(engineer => (
                  <option
                    key={engineer.email}
                    value={engineer.name}
                  >
                    {engineer.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
              />
            </div>

          </div>

          <div className="incident-form-actions">

            <button
              type="submit"
              className="save-incident-btn"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Incident'
                  : 'Create Incident'}
            </button>

            <button
              type="button"
              className="cancel-incident-btn"
              onClick={handleCancel}
            >
              Cancel
            </button>

          </div>

        </form>
      )}

      {/* Engineer investigation panel */}
      {isEngineer && selectedIncident && (
        <div className="incident-form">

          <h2>Investigate Incident</h2>

          <p>
            <strong>Incident ID:</strong> {selectedIncident.id}
          </p>

          <p>
            <strong>Title:</strong> {selectedIncident.title}
          </p>

          <p>
            <strong>Service:</strong> {selectedIncident.service}
          </p>

          <p>
            <strong>Priority:</strong> {selectedIncident.priority}
          </p>

          <p>
            <strong>Current Status:</strong>{' '}
            {getDisplayStatus(selectedIncident.status)}
          </p>

          <div className="incident-work-history">
            <h3>Previous Investigation Notes</h3>

            <pre>
              {selectedIncident.workNotes ||
                'No investigation notes yet.'}
            </pre>
          </div>

          {selectedIncident.status !== 'Resolved' ? (

            <form onSubmit={handleSaveWork}>

              <div>
                <label>Update Status</label>

                <select
                  value={workStatus}
                  onChange={event => setWorkStatus(event.target.value)}
                  disabled={savingWork}
                >
                  <option value="Investigating">
                    Investigating
                  </option>

                  <option value="Resolved">
                    Resolved
                  </option>
                </select>
              </div>

              <div>
                <label>Investigation / Resolution Notes</label>

                <textarea
                  value={workNote}
                  onChange={event => setWorkNote(event.target.value)}
                  placeholder="Explain what you investigated, what you found, and how you fixed the issue..."
                  rows={5}
                  required
                  disabled={savingWork}
                />
              </div>

              <div className="incident-form-actions">

                <button
                  type="submit"
                  className="save-incident-btn"
                  disabled={savingWork || !workNote.trim()}
                >
                  {savingWork ? 'Saving...' : 'Save Progress'}
                </button>

                <button
                  type="button"
                  className="cancel-incident-btn"
                  onClick={closeInvestigation}
                  disabled={savingWork}
                >
                  Close
                </button>

              </div>

            </form>

          ) : (

            <div>
              <p>This incident has been resolved.</p>

              <button
                type="button"
                className="cancel-incident-btn"
                onClick={closeInvestigation}
              >
                Close
              </button>
            </div>

          )}

        </div>
      )}

      {/* Search and filters */}
      <div className="incident-filters">

        <input
          placeholder="Search ID, title, service or engineer..."
          value={search}
          onChange={event => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>

        <select
          value={priorityFilter}
          onChange={event => setPriorityFilter(event.target.value)}
        >
          <option value="All">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

      </div>

      {/* Incident records */}
      <div className="incidents-table-wrapper">

        <h2>Incident Records</h2>

        {loading ? (

          <p>Loading incidents from database...</p>

        ) : (

          <table className="incidents-table">

            <thead>
              <tr>
                <th>Incident ID</th>
                <th>Title / Service</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assigned Engineer</th>
                <th>Created Date</th>

                {isAdmin && <th>Actions</th>}
                {isEngineer && <th>Engineer Actions</th>}
              </tr>
            </thead>

            <tbody>

              {filteredIncidents.length > 0 ? (

                filteredIncidents.map(incident => (

                  <tr key={incident.id}>

                    <td>
                      <strong>{incident.id}</strong>
                    </td>

                    <td>
                      <strong>{incident.title}</strong>
                      <small>{incident.service}</small>
                    </td>

                    <td>
                      <span
                        className={`incident-priority ${(incident.priority || 'Medium').toLowerCase()}`}
                      >
                        {incident.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`incident-status ${(getDisplayStatus(incident.status) || 'Open').toLowerCase().replace(' ', '-')}`}
                      >
                        {getDisplayStatus(incident.status)}
                      </span>
                    </td>

                    <td>
                      {incident.assignedTo || 'Unassigned'}
                    </td>

                    <td>
                      {incident.createdAt || 'Not available'}
                    </td>

                    {isAdmin && (
                      <td>
                        <div className="incident-actions">

                          <button
                            type="button"
                            className="edit-incident-btn"
                            onClick={() => handleEdit(incident)}
                          >
                            Edit / Assign
                          </button>

                          <button
                            type="button"
                            className="delete-incident-btn"
                            onClick={() => handleDelete(incident.id)}
                          >
                            Delete
                          </button>

                        </div>
                      </td>
                    )}

                    {isEngineer && (
                      <td>
                        <button
                          type="button"
                          className="edit-incident-btn"
                          onClick={() => openInvestigation(incident)}
                          disabled={incident.status === 'Resolved'}
                        >
                          {incident.status === 'Resolved'
                            ? 'Resolved'
                            : 'Investigate'}
                        </button>
                      </td>
                    )}

                  </tr>

                ))

              ) : (

                <tr>
                  <td
                    colSpan={isAdmin || isEngineer ? 7 : 6}
                    className="no-incidents"
                  >
                    No incidents found.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        )}

      </div>

      <p className="incident-note">
        Incident records are stored in PostgreSQL through the Spring Boot backend.
        Engineer investigation updates are saved with timestamps.
      </p>

    </div>
  );
}

export default Incidents;
