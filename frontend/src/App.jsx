
import { useState } from 'react';
import './App.css';

import Servers from './Servers';
import Services from './Services';
import Incidents from './Incidents';
import Alerts from './Alerts';
import Deployments from './Deployments';
import Reports from './Reports';
import Settings from './Settings';
import Login from './Login';
import Registration from './Registration';
import Admin from './Admin';

// Initial server data
const initialServers = [
  {
    id: 1,
    name: 'Web-Server-01',
    ip: '10.0.1.10',
    environment: 'Production',
    status: 'Healthy'
  },
  {
    id: 2,
    name: 'DB-Server-01',
    ip: '10.0.1.20',
    environment: 'Production',
    status: 'Healthy'
  },
  {
    id: 3,
    name: 'App-Server-01',
    ip: '10.0.1.30',
    environment: 'Development',
    status: 'Down'
  }
];

// Initial incident data
const initialIncidents = [
  {
    id: 'INC-101',
    title: 'High CPU Usage',
    description: 'Production server CPU usage exceeded 90%.',
    service: 'Backend API',
    priority: 'High',
    status: 'Open',
    assignedTo: 'Arun',
    createdAt: '2026-12-24'
  },
  {
    id: 'INC-102',
    title: 'Database Connection Failed',
    description: 'Application cannot connect to PostgreSQL.',
    service: 'PostgreSQL Database',
    priority: 'Critical',
    status: 'In Progress',
    assignedTo: 'Priya',
    createdAt: '2026-12-24'
  },
  {
    id: 'INC-103',
    title: 'Slow API Response',
    description: 'API response time is higher than expected.',
    service: 'Backend API',
    priority: 'Medium',
    status: 'Resolved',
    assignedTo: 'Karthik',
    createdAt: '2026-12-23'
  }
];

// Sample resource data
const resources = [
  { name: 'CPU Usage', value: 68, color: 'blue' },
  { name: 'Memory Usage', value: 74, color: 'purple' },
  { name: 'Disk Usage', value: 42, color: 'green' }
];

function getSavedUser() {
  try {
    const savedUser = sessionStorage.getItem('cloudopsUser');

    if (!savedUser) {
      return null;
    }

    const user = JSON.parse(savedUser);

    // A valid session needs a token and role.
    if (!user?.token || !user?.role) {
      sessionStorage.removeItem('cloudopsUser');
      return null;
    }

    return user;
  } catch (error) {
    console.error('Unable to restore login session:', error);
    sessionStorage.removeItem('cloudopsUser');
    return null;
  }
}

function App() {

  // Restore authenticated user from the current browser session.
  const [currentUser, setCurrentUser] = useState(getSavedUser);

  const isLoggedIn = currentUser !== null;
  const userRole = currentUser?.role;

  const [isRegistering, setIsRegistering] = useState(false);

  // Currently selected page
  const [activePage, setActivePage] = useState('Dashboard');

  // Shared server data
  const [serverList, setServerList] = useState(initialServers);

  // Services are loaded from the backend by Services.jsx
  const [serviceList, setServiceList] = useState([]);

  // Shared incident data
  const [incidentList, setIncidentList] = useState(initialIncidents);

  // Calculate server statistics
  const totalServers = serverList.length;

  const healthyServers = serverList.filter(
    server => server.status === 'Healthy'
  ).length;

  const unhealthyServers = serverList.filter(
    server => server.status === 'Down'
  ).length;

  const healthyPercentage = totalServers === 0
    ? 0
    : Math.round((healthyServers / totalServers) * 100);

  // Calculate service statistics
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

  // Calculate incident statistics
  const totalIncidents = incidentList.length;

  const activeIncidents = incidentList.filter(
    incident =>
      incident.status === 'Open' ||
      incident.status === 'In Progress'
  ).length;

  const resolvedIncidents = incidentList.filter(
    incident => incident.status === 'Resolved'
  ).length;

  // Show latest incidents first
  const recentIncidents = [...incidentList].slice(0, 5);

  // Sidebar menu items
  const menu = [
    { name: 'Dashboard', icon: '⌂' },
    { name: 'Servers', icon: '▣' },
    { name: 'Services', icon: '◈' },
    { name: 'Incidents', icon: '⚠' },
    { name: 'Alerts', icon: '◉' },
    { name: 'Deployments', icon: '⇧' },
    { name: 'Reports', icon: '▤' },

    ...(userRole === 'ADMIN'
      ? [{ name: 'Admin', icon: '♙' }]
      : []),

    { name: 'Settings', icon: '⚙' }
  ];

  // Handle successful backend login
  function handleLogin(user) {

    if (!user?.token || !user?.role) {
      alert('Login response is missing authentication details.');
      return;
    }

    sessionStorage.setItem(
      'cloudopsUser',
      JSON.stringify(user)
    );

    setCurrentUser(user);
    setActivePage('Dashboard');
    setIsRegistering(false);
  }

  // Handle logout
  function handleLogout() {
    sessionStorage.removeItem('cloudopsUser');

    setCurrentUser(null);
    setActivePage('Dashboard');
    setIsRegistering(false);
  }

  // Show login or registration before Dashboard
  if (!isLoggedIn) {

    if (isRegistering) {
      return (
        <Registration
          onBackToLogin={() => setIsRegistering(false)}
        />
      );
    }

    return (
      <Login
        onLogin={handleLogin}
        onShowRegister={() => setIsRegistering(true)}
      />
    );
  }

  return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <span className="brand-icon">C</span>
          <span>CloudOps</span>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <nav>
          {menu.map(item => (
            <button
              key={item.name}
              type="button"
              className={
                activePage === item.name
                  ? 'nav-item active'
                  : 'nav-item'
              }
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        {/* SIDEBAR PROFILE */}
        <div className="sidebar-bottom">

          <div className="profile">

            <div className="avatar">
              {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
            </div>

            <div>
              <strong>
                {currentUser?.name || 'User'}
              </strong>

              <small>{userRole}</small>
            </div>

          </div>

          <button
            type="button"
            className="logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-area">

        {/* TOPBAR */}
        <header className="topbar">

          <div>
            <h2>Cloud Infrastructure</h2>
            <p>Monitor and manage your cloud environment</p>
          </div>

          <div className="topbar-right">

            <span className="live-status">
              <span className="live-dot"></span>
              Monitoring Active
            </span>

            <div className="avatar">
              {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
            </div>

          </div>

        </header>

        {/* DASHBOARD PAGE */}
        {activePage === 'Dashboard' && (

          <section className="page-content">

            <div className="page-heading">
              <div>
                <h1>Dashboard Overview</h1>
                <p>
                  Welcome, {currentUser?.name || 'User'}.
                  Here is what's happening with your infrastructure.
                </p>
              </div>

              <span className="date-label">
                Infrastructure Overview
              </span>
            </div>

            {/* SERVER STATISTICS */}
            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Servers</span>
                  <span className="stat-icon blue-bg">▣</span>
                </div>
                <h2>{totalServers}</h2>
                <small>Registered infrastructure</small>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Healthy Servers</span>
                  <span className="stat-icon green-bg">✓</span>
                </div>
                <h2>{healthyServers}</h2>
                <small className="success-text">
                  {healthyPercentage}% operational
                </small>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Unhealthy Servers</span>
                  <span className="stat-icon red-bg">!</span>
                </div>
                <h2>{unhealthyServers}</h2>
                <small className="danger-text">
                  Requires attention
                </small>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Active Incidents</span>
                  <span className="stat-icon orange-bg">⚠</span>
                </div>
                <h2>{activeIncidents}</h2>
                <small className="warning-text">
                  Pending resolution
                </small>
              </div>

            </div>

            {/* SERVICE STATISTICS */}
            <div className="page-heading">
              <div>
                <h2>Service Overview</h2>
                <p>
                  Current status of registered application services.
                </p>
              </div>
            </div>

            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Services</span>
                  <span className="stat-icon blue-bg">◈</span>
                </div>
                <h2>{totalServices}</h2>
                <small>Registered services</small>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Online Services</span>
                  <span className="stat-icon green-bg">✓</span>
                </div>
                <h2>{onlineServices}</h2>
                <small className="success-text">
                  Operating normally
                </small>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Offline Services</span>
                  <span className="stat-icon red-bg">!</span>
                </div>
                <h2>{offlineServices}</h2>
                <small className="danger-text">
                  Requires attention
                </small>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Degraded Services</span>
                  <span className="stat-icon orange-bg">⚠</span>
                </div>
                <h2>{degradedServices}</h2>
                <small className="warning-text">
                  Performance affected
                </small>
              </div>

            </div>

            {pendingServices > 0 && (
              <p>
                Pending service checks: {pendingServices}
              </p>
            )}

            {/* INCIDENT STATISTICS */}
            <div className="page-heading">
              <div>
                <h2>Incident Overview</h2>
                <p>
                  Current status of reported infrastructure problems.
                </p>
              </div>
            </div>

            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Incidents</span>
                  <span className="stat-icon blue-bg">▤</span>
                </div>
                <h2>{totalIncidents}</h2>
                <small>All reported incidents</small>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Active Incidents</span>
                  <span className="stat-icon orange-bg">⚠</span>
                </div>
                <h2>{activeIncidents}</h2>
                <small className="warning-text">
                  Requires attention
                </small>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Resolved Incidents</span>
                  <span className="stat-icon green-bg">✓</span>
                </div>
                <h2>{resolvedIncidents}</h2>
                <small className="success-text">
                  Successfully resolved
                </small>
              </div>

            </div>

            {/* RESOURCE AND HEALTH PANELS */}
            <div className="dashboard-grid">

              <div className="panel resource-panel">

                <div className="panel-heading">
                  <div>
                    <h3>Resource Utilization</h3>
                    <p>Sample infrastructure metrics</p>
                  </div>
                  <span className="panel-tag">Overview</span>
                </div>

                {resources.map(resource => (
                  <div
                    className="resource-item"
                    key={resource.name}
                  >
                    <div className="resource-info">
                      <span>{resource.name}</span>
                      <strong>{resource.value}%</strong>
                    </div>

                    <div className="progress-track">
                      <div
                        className={`progress-fill ${resource.color}`}
                        style={{ width: `${resource.value}%` }}
                      ></div>
                    </div>
                  </div>
                ))}

              </div>

              <div className="panel health-panel">

                <div className="panel-heading">
                  <div>
                    <h3>Server Health</h3>
                    <p>Registered server status</p>
                  </div>
                </div>

                <div className="health-number">
                  <strong>{healthyPercentage}%</strong>
                  <span>Healthy</span>
                </div>

                <div className="health-track">
                  <div
                    className="health-healthy"
                    style={{ width: `${healthyPercentage}%` }}
                  ></div>

                  <div
                    className="health-unhealthy"
                    style={{ width: `${100 - healthyPercentage}%` }}
                  ></div>
                </div>

                <div className="health-legend">
                  <span>
                    <i className="green-dot"></i>
                    Healthy: {healthyServers}
                  </span>

                  <span>
                    <i className="red-dot"></i>
                    Unhealthy: {unhealthyServers}
                  </span>
                </div>

              </div>

            </div>

            {/* RECENT INCIDENTS */}
            <div className="panel incidents-panel">

              <div className="panel-heading">
                <div>
                  <h3>Recent Incidents</h3>
                  <p>Latest infrastructure issues</p>
                </div>

                <button
                  type="button"
                  className="view-button"
                  onClick={() => setActivePage('Incidents')}
                >
                  View all
                </button>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Incident ID</th>
                      <th>Issue</th>
                      <th>Related Service</th>
                      <th>Priority</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentIncidents.length > 0 ? (
                      recentIncidents.map(incident => (
                        <tr key={incident.id}>
                          <td>{incident.id}</td>
                          <td>{incident.title}</td>
                          <td>{incident.service}</td>

                          <td>
                            <span
                              className={`priority ${incident.priority.toLowerCase()}`}
                            >
                              {incident.priority}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`incident-status ${incident.status.toLowerCase().replace(' ', '-')}`}
                            >
                              {incident.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5">
                          No incidents reported.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            </div>

          </section>
        )}

        {/* SERVER MONITORING PAGE */}
        {activePage === 'Servers' && (
          <Servers
            serverList={serverList}
            setServerList={setServerList}
            userRole={userRole}
          />
        )}

        {/* SERVICE MONITORING PAGE */}
        {activePage === 'Services' && (
          <Services
            serviceList={serviceList}
            setServiceList={setServiceList}
            userRole={userRole}
          />
        )}

        {/* INCIDENT MANAGEMENT PAGE */}
        {activePage === 'Incidents' && (
          <Incidents
            incidentList={incidentList}
            setIncidentList={setIncidentList}
            userRole={userRole}
          />
        )}

        {/* ALERT MANAGEMENT PAGE */}
        {activePage === 'Alerts' && (
          <Alerts userRole={userRole} />
        )}

        {/* DEPLOYMENT HISTORY PAGE */}
        {activePage === 'Deployments' && (
          <Deployments userRole={userRole} />
        )}

        {/* REPORTS PAGE */}
        {activePage === 'Reports' && (
          <Reports userRole={userRole} />
        )}

        {/* ADMIN PAGE - ADMIN ONLY */}
        {activePage === 'Admin' && userRole === 'ADMIN' && (
          <Admin />
        )}

        {/* SETTINGS PAGE */}
        {activePage === 'Settings' && (
          <Settings userRole={userRole} />
        )}

      </main>

    </div>
  );
}

export default App;
