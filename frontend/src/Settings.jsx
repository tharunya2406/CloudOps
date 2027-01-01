
import { useState } from 'react';
import './App.css';

function Settings() {
  const [settings, setSettings] = useState({
    name: 'CloudOps Admin',
    email: 'admin@cloudops.com',
    organization: 'CloudOps Organization',
    timezone: 'Asia/Kolkata',
    emailNotifications: true,
    alertNotifications: true,
    incidentNotifications: true,
    cpuThreshold: 90,
    memoryThreshold: 85,
    diskThreshold: 80
  });

  const [message, setMessage] = useState('');

  const updateSetting = (field, value) => {
    setSettings(previous => ({
      ...previous,
      [field]: value
    }));

    setMessage('');
  };

  const handleSave = () => {
    setMessage('Settings saved successfully in this demo session.');
  };

  return (
    <div className="settings-page">

      <div className="settings-header">
        <h2>Settings</h2>
        <p>Manage your CloudOps account and platform preferences.</p>
      </div>

      {/* Profile Settings */}
      <section className="settings-section">
        <h3>Profile Settings</h3>

        <div className="settings-form-grid">
          <div className="settings-field">
            <label>Full Name</label>
            <input
              value={settings.name}
              onChange={e => updateSetting('name', e.target.value)}
            />
          </div>

          <div className="settings-field">
            <label>Email Address</label>
            <input
              type="email"
              value={settings.email}
              onChange={e => updateSetting('email', e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Organization Settings */}
      <section className="settings-section">
        <h3>Organization Settings</h3>

        <div className="settings-form-grid">
          <div className="settings-field">
            <label>Organization Name</label>
            <input
              value={settings.organization}
              onChange={e => updateSetting('organization', e.target.value)}
            />
          </div>

          <div className="settings-field">
            <label>Timezone</label>
            <select
              value={settings.timezone}
              onChange={e => updateSetting('timezone', e.target.value)}
            >
              <option value="Asia/Kolkata">Asia/Kolkata</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York</option>
              <option value="Europe/London">Europe/London</option>
            </select>
          </div>
        </div>
      </section>

      {/* Notification Settings */}
      <section className="settings-section">
        <h3>Notification Preferences</h3>

        {[
          ['emailNotifications', 'Email Notifications'],
          ['alertNotifications', 'Infrastructure Alert Notifications'],
          ['incidentNotifications', 'Incident Update Notifications']
        ].map(([field, label]) => (
          <label className="settings-toggle" key={field}>
            <span>{label}</span>
            <input
              type="checkbox"
              checked={settings[field]}
              onChange={e => updateSetting(field, e.target.checked)}
            />
          </label>
        ))}
      </section>

      {/* Monitoring Settings */}
      <section className="settings-section">
        <h3>Monitoring Thresholds</h3>
        <p className="settings-description">
          Configure the sample thresholds used to identify infrastructure warnings.
        </p>

        <div className="settings-form-grid">
          {[
            ['cpuThreshold', 'CPU Usage Threshold (%)'],
            ['memoryThreshold', 'Memory Usage Threshold (%)'],
            ['diskThreshold', 'Disk Usage Threshold (%)']
          ].map(([field, label]) => (
            <div className="settings-field" key={field}>
              <label>{label}</label>
              <input
                type="number"
                min="1"
                max="100"
                value={settings[field]}
                onChange={e => updateSetting(field, Number(e.target.value))}
              />
            </div>
          ))}
        </div>
      </section>

      <div className="settings-footer">
        <button onClick={handleSave}>
          Save Settings
        </button>

        {message && (
          <p className="settings-success">{message}</p>
        )}
      </div>

    </div>
  );
}

export default Settings;
