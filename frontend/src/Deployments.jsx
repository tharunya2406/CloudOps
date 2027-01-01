
import { useEffect, useMemo, useState } from 'react';
import './App.css';
import { apiFetch } from './api';

function Deployments() {

  const [deploymentList, setDeploymentList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [environmentFilter, setEnvironmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedDeployment, setSelectedDeployment] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch real deployment records from Spring Boot.
  const fetchDeployments = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await apiFetch('/api/deployments');

      setDeploymentList(Array.isArray(data) ? data : []);

    } catch (err) {
      console.error('Deployment loading error:', err);
      setError(err.message || 'Unable to load deployments.');

    } finally {
      setLoading(false);
    }
  };

  // Fetch deployments when the page opens.
  useEffect(() => {
    fetchDeployments();
  }, []);

  // Deployment summary.
  const total = deploymentList.length;

  const successful = deploymentList.filter(
    d => d.status === 'Success'
  ).length;

  const failed = deploymentList.filter(
    d => d.status === 'Failed'
  ).length;

  const inProgress = deploymentList.filter(
    d => d.status === 'In Progress'
  ).length;

  // Search and filter.
  const filteredDeployments = useMemo(() => {

    return deploymentList.filter(deployment => {

      const matchesSearch =
        (deployment.application || '')
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||

        (deployment.version || '')
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||

        (deployment.developer || '')
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      const matchesEnvironment =
        environmentFilter === 'All' ||
        deployment.environment === environmentFilter;

      const matchesStatus =
        statusFilter === 'All' ||
        deployment.status === statusFilter;

      return (
        matchesSearch &&
        matchesEnvironment &&
        matchesStatus
      );

    });

  }, [
    deploymentList,
    searchTerm,
    environmentFilter,
    statusFilter
  ]);

  // Format deployment date.
  const formatDate = (date) => {

    if (!date) return 'Not available';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleString();

  };

  return (
    <div className="deployments-page">

      <div className="deployments-header">

        <div>
          <h2>Deployment History</h2>

          <p>
            Track application releases and deployment activities.
          </p>
        </div>

        <button
          className="deployment-view-btn"
          onClick={fetchDeployments}
          disabled={loading}
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>

      </div>

      {/* Deployment summary */}

      <div className="deployment-summary-grid">

        <div className="deployment-summary-card">
          <h4>Total Deployments</h4>
          <h2>{total}</h2>
        </div>

        <div className="deployment-summary-card success">
          <h4>Successful</h4>
          <h2>{successful}</h2>
        </div>

        <div className="deployment-summary-card failed">
          <h4>Failed</h4>
          <h2>{failed}</h2>
        </div>

        <div className="deployment-summary-card progress">
          <h4>In Progress</h4>
          <h2>{inProgress}</h2>
        </div>

      </div>

      {/* Search and filters */}

      <div className="deployment-controls">

        <input
          type="text"
          placeholder="Search application, version or developer..."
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
          <option value="Success">Success</option>
          <option value="Failed">Failed</option>
          <option value="In Progress">In Progress</option>

        </select>

      </div>

      {/* Loading and error messages */}

      {loading && (
        <p>Loading deployment records...</p>
      )}

      {error && (
        <p style={{ color: 'red' }}>
          {error}
        </p>
      )}

      {/* Deployment table */}

      {!loading && !error && (

        <div className="deployment-table-wrapper">

          <table className="deployment-table">

            <thead>
              <tr>
                <th>ID</th>
                <th>Version</th>
                <th>Application</th>
                <th>Environment</th>
                <th>Status</th>
                <th>Developer</th>
                <th>Deployment Date</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {filteredDeployments.length > 0 ? (

                filteredDeployments.map(deployment => (

                  <tr key={deployment.id}>

                    <td>{deployment.id}</td>

                    <td>{deployment.version}</td>

                    <td>{deployment.application}</td>

                    <td>{deployment.environment}</td>

                    <td>
                      <span
                        className={`deployment-status ${
                          (deployment.status || '')
                            .toLowerCase()
                            .replace(' ', '-')
                        }`}
                      >
                        {deployment.status}
                      </span>
                    </td>

                    <td>{deployment.developer}</td>

                    <td>{formatDate(deployment.date)}</td>

                    <td>
                      <button
                        className="deployment-view-btn"
                        onClick={() =>
                          setSelectedDeployment(deployment)
                        }
                      >
                        View
                      </button>
                    </td>

                  </tr>

                ))

              ) : (

                <tr>
                  <td colSpan="8">
                    No deployments found.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

      )}

      {/* Deployment details popup */}

      {selectedDeployment && (

        <div className="deployment-modal-overlay">

          <div className="deployment-modal">

            <h3>Deployment Details</h3>

            <p>
              <strong>ID:</strong> {selectedDeployment.id}
            </p>

            <p>
              <strong>Version:</strong> {selectedDeployment.version}
            </p>

            <p>
              <strong>Application:</strong> {selectedDeployment.application}
            </p>

            <p>
              <strong>Environment:</strong> {selectedDeployment.environment}
            </p>

            <p>
              <strong>Status:</strong> {selectedDeployment.status}
            </p>

            <p>
              <strong>Developer:</strong> {selectedDeployment.developer}
            </p>

            <p>
              <strong>Date:</strong> {formatDate(selectedDeployment.date)}
            </p>

            <p>
              <strong>Duration:</strong> {selectedDeployment.duration || 'Not available'}
            </p>

            <p>
              <strong>Docker Image:</strong> {selectedDeployment.image || 'Not available'}
            </p>

            <p>
              <strong>Jenkins Build Number:</strong> {selectedDeployment.buildNumber ?? 'Not available'}
            </p>

            <p>
              <strong>Jenkins Build URL:</strong>{' '}
              {selectedDeployment.buildUrl ? (
                <a
                  href={selectedDeployment.buildUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Build
                </a>
              ) : 'Not available'}
            </p>

            <button
              className="deployment-close-btn"
              onClick={() => setSelectedDeployment(null)}
            >
              Close
            </button>

          </div>

        </div>

      )}

    </div>
  );
}

export default Deployments;
