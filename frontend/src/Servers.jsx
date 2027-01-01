
import { useState, useEffect } from 'react';
import { apiFetch } from './api';

function Servers({ serverList, setServerList, userRole }) {

  const isAdmin = userRole === 'ADMIN';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Add Server form
  const [showForm, setShowForm] = useState(false);
  const [serverName, setServerName] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [environment, setEnvironment] = useState('Development');

  // Search and filters
  const [searchTerm, setSearchTerm] = useState('');
  const [environmentFilter, setEnvironmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Edit Server form
  const [editingServerId, setEditingServerId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editIp, setEditIp] = useState('');
  const [editEnvironment, setEditEnvironment] = useState('Development');

  // Format backend server data
  function formatServer(server) {
    return {
      ...server,
      ip: server.ipAddress ?? server.ip ?? '',
      status: server.status || 'Pending',
    };
  }

  // Load servers from PostgreSQL
  useEffect(() => {
    async function fetchServers() {
      try {
        setLoading(true);
        setError('');

        const data = await apiFetch('/api/servers');

        setServerList(
          (data || []).map(formatServer)
        );

      } catch (err) {
        console.error('Error loading servers:', err);
        setError(err.message || 'Unable to load servers.');

      } finally {
        setLoading(false);
      }
    }

    fetchServers();
  }, [setServerList]);

  // Server statistics
  const totalServers = serverList.length;

  const healthyServers = serverList.filter(
    server => server.status === 'Healthy'
  ).length;

  const unhealthyServers = serverList.filter(
    server => server.status === 'Down'
  ).length;

  const pendingServers = serverList.filter(
    server => server.status === 'Pending'
  ).length;

  // Open Add Server form
  function handleOpenAddForm() {
    if (!isAdmin) return;

    setEditingServerId(null);
    setError('');
    setShowForm(previous => !previous);
  }

  // Add Server
  async function handleAddServer(event) {
    event.preventDefault();

    if (!isAdmin) {
      setError('Only administrators can register servers.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const newServer = {
        name: serverName.trim(),
        ipAddress: ipAddress.trim(),
        environment,
        status: 'Pending',
      };

      const savedServer = await apiFetch('/api/servers', {
        method: 'POST',
        body: JSON.stringify(newServer),
      });

      setServerList(previousServers => [
        ...previousServers,
        formatServer(savedServer),
      ]);

      setServerName('');
      setIpAddress('');
      setEnvironment('Development');
      setShowForm(false);

      alert('Server registered successfully!');

    } catch (err) {
      console.error('Error adding server:', err);

      if (err.message?.includes('already exists')) {
        setError('A server with this IP address already exists. Please enter a different IP address.');
      } else {
        setError(err.message || 'Unable to register server.');
      }

    } finally {
      setSaving(false);
    }
  }

  // Delete Server
  async function handleDeleteServer(serverId) {
    if (!isAdmin) return;

    const confirmDelete = window.confirm(
      'Are you sure you want to delete this server?'
    );

    if (!confirmDelete) return;

    try {
      setError('');

      await apiFetch(`/api/servers/${serverId}`, {
        method: 'DELETE',
      });

      setServerList(previousServers =>
        previousServers.filter(server => server.id !== serverId)
      );

      if (editingServerId === serverId) {
        setEditingServerId(null);
      }

      alert('Server deleted successfully!');

    } catch (err) {
      console.error('Error deleting server:', err);
      setError(err.message || 'Unable to delete server.');
    }
  }

  // Open Edit form
  function handleEditServer(server) {
    if (!isAdmin) return;

    setShowForm(false);
    setError('');

    setEditingServerId(server.id);
    setEditName(server.name);
    setEditIp(server.ipAddress ?? server.ip ?? '');
    setEditEnvironment(server.environment || 'Development');
  }

  // Update Server
  async function handleUpdateServer(event) {
    event.preventDefault();

    if (!isAdmin) return;

    try {
      setSaving(true);
      setError('');

      const existingServer = serverList.find(
        server => server.id === editingServerId
      );

      if (!existingServer) {
        throw new Error('Server not found.');
      }

      const updatedServer = {
        name: editName.trim(),
        ipAddress: editIp.trim(),
        environment: editEnvironment,
        status: existingServer.status || 'Pending',
      };

      const savedServer = await apiFetch(
        `/api/servers/${editingServerId}`,
        {
          method: 'PUT',
          body: JSON.stringify(updatedServer),
        }
      );

      setServerList(previousServers =>
        previousServers.map(server =>
          server.id === editingServerId
            ? formatServer(savedServer)
            : server
        )
      );

      setEditingServerId(null);

      alert('Server details updated successfully!');

    } catch (err) {
      console.error('Error updating server:', err);

      if (err.message?.includes('already uses this IP')) {
        setError('Another server already uses this IP address. Please enter a different IP address.');
      } else {
        setError(err.message || 'Unable to update server.');
      }

    } finally {
      setSaving(false);
    }
  }

  // Cancel editing
  function handleCancelEdit() {
    setEditingServerId(null);
    setError('');
  }

  // Search and filter servers
  const filteredServers = serverList.filter(server => {

    const matchesSearch = (server.name || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesEnvironment =
      environmentFilter === 'All' ||
      server.environment === environmentFilter;

    const matchesStatus =
      statusFilter === 'All' ||
      server.status === statusFilter;

    return (
      matchesSearch &&
      matchesEnvironment &&
      matchesStatus
    );
  });

  return (
    <div className="servers-page">

      {/* Page Heading */}
      <div className="servers-heading">
        <div>
          <h1>Server Monitoring</h1>
          <p>Manage and monitor your infrastructure servers.</p>
          <small>Logged in as: {userRole}</small>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="add-server-btn"
            onClick={handleOpenAddForm}
          >
            + Add Server
          </button>
        )}
      </div>

      {loading && (
        <p>Loading servers from database...</p>
      )}

      {/* General errors when no form is open */}
      {error && !showForm && editingServerId === null && (
        <div className="server-error" role="alert">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Add Server Form */}
      {isAdmin && showForm && (
        <form className="server-form" onSubmit={handleAddServer}>

          <h3>Register New Server</h3>

          {/* Duplicate IP and registration errors */}
          {error && (
            <div className="server-error" role="alert">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <label>Server Name</label>

          <input
            type="text"
            placeholder="Example: Web-Server-02"
            value={serverName}
            onChange={e => {
              setServerName(e.target.value);
              setError('');
            }}
            required
          />

          <label>IP Address</label>

          <input
            type="text"
            placeholder="Example: 192.168.1.20"
            value={ipAddress}
            onChange={e => {
              setIpAddress(e.target.value);
              setError('');
            }}
            required
            pattern="^((25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])$"
            title="Enter a valid IPv4 address"
          />

          <label>Environment</label>

          <select
            value={environment}
            onChange={e => setEnvironment(e.target.value)}
            required
          >
            <option value="Development">Development</option>
            <option value="Testing">Testing</option>
            <option value="Production">Production</option>
          </select>

          <button
            type="submit"
            className="save-server-btn"
            disabled={saving}
          >
            {saving ? 'Registering...' : 'Register Server'}
          </button>

        </form>
      )}

      {/* Edit Server Form */}
      {isAdmin && editingServerId !== null && (
        <form className="server-form" onSubmit={handleUpdateServer}>

          <h3>Edit Server Details</h3>

          {error && (
            <div className="server-error" role="alert">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <label>Server Name</label>

          <input
            type="text"
            value={editName}
            onChange={e => {
              setEditName(e.target.value);
              setError('');
            }}
            required
          />

          <label>IP Address</label>

          <input
            type="text"
            value={editIp}
            onChange={e => {
              setEditIp(e.target.value);
              setError('');
            }}
            required
            pattern="^((25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])$"
            title="Enter a valid IPv4 address"
          />

          <label>Environment</label>

          <select
            value={editEnvironment}
            onChange={e => setEditEnvironment(e.target.value)}
          >
            <option value="Development">Development</option>
            <option value="Testing">Testing</option>
            <option value="Production">Production</option>
          </select>

          <button
            type="submit"
            className="save-server-btn"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>

          <button
            type="button"
            onClick={handleCancelEdit}
            disabled={saving}
          >
            Cancel
          </button>

        </form>
      )}

      {/* Server Statistics */}
      <div className="server-summary">

        <div className="server-summary-card">
          <h3>Total Servers</h3>
          <h2>{totalServers}</h2>
        </div>

        <div className="server-summary-card">
          <h3>Healthy Servers</h3>
          <h2>{healthyServers}</h2>
        </div>

        <div className="server-summary-card">
          <h3>Unhealthy Servers</h3>
          <h2>{unhealthyServers}</h2>
        </div>

        <div className="server-summary-card">
          <h3>Pending Servers</h3>
          <h2>{pendingServers}</h2>
        </div>

      </div>

      {/* Search and Filters */}
      <div className="server-filters">

        <input
          type="text"
          placeholder="Search servers by name..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />

        <select
          value={environmentFilter}
          onChange={e => setEnvironmentFilter(e.target.value)}
        >
          <option value="All">All Environments</option>
          <option value="Development">Development</option>
          <option value="Testing">Testing</option>
          <option value="Production">Production</option>
        </select>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Healthy">Healthy</option>
          <option value="Down">Down</option>
          <option value="Pending">Pending</option>
        </select>

      </div>

      {/* Server Table */}
      <div className="servers-table-wrapper">

        <table>
          <thead>
            <tr>
              <th>Server Name</th>
              <th>IP Address</th>
              <th>Environment</th>
              <th>Status</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>

          <tbody>
            {!loading && filteredServers.length > 0 ? (

              filteredServers.map(server => (
                <tr key={server.id}>

                  <td>{server.name}</td>

                  <td>{server.ipAddress ?? server.ip}</td>

                  <td>{server.environment}</td>

                  <td>
                    <span
                      className={`server-status ${(server.status || 'Pending').toLowerCase()}`}
                    >
                      {server.status || 'Pending'}
                    </span>
                  </td>

                  {isAdmin && (
                    <td>

                      <button
                        type="button"
                        onClick={() => handleEditServer(server)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="delete-server-btn"
                        onClick={() => handleDeleteServer(server.id)}
                      >
                        Delete
                      </button>

                    </td>
                  )}

                </tr>
              ))

            ) : (

              !loading && (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4}>
                    No matching servers found.
                  </td>
                </tr>
              )

            )}
          </tbody>
        </table>

      </div>

    </div>
  );
}

export default Servers;