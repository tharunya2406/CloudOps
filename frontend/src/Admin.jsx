
import { useMemo, useState } from 'react';
import './App.css';

const initialUsers = [
  {
    id: 1,
    name: 'Arun Kumar',
    email: 'arun@cloudops.com',
    role: 'ADMIN',
    status: 'Active'
  },
  {
    id: 2,
    name: 'Priya Sharma',
    email: 'priya@cloudops.com',
    role: 'SUPPORT_ENGINEER',
    status: 'Active'
  },
  {
    id: 3,
    name: 'Rahul Kumar',
    email: 'rahul@cloudops.com',
    role: 'USER',
    status: 'Active'
  },
  {
    id: 4,
    name: 'Sneha Raj',
    email: 'sneha@cloudops.com',
    role: 'SUPPORT_ENGINEER',
    status: 'Inactive'
  }
];

function Admin() {
  const [users, setUsers] = useState(initialUsers);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('USER');

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole =
        roleFilter === 'All' || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  const totalUsers = users.length;
  const activeUsers = users.filter(
    (user) => user.status === 'Active'
  ).length;
  const admins = users.filter(
    (user) => user.role === 'ADMIN'
  ).length;
  const engineers = users.filter(
    (user) => user.role === 'SUPPORT_ENGINEER'
  ).length;

  function handleAddUser(event) {
    event.preventDefault();

    if (!name.trim() || !email.trim()) {
      alert('Please enter all required details.');
      return;
    }

    const emailExists = users.some(
      (user) => user.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (emailExists) {
      alert('This email address already exists.');
      return;
    }

    const newUser = {
      id: Date.now(),
      name: name.trim(),
      email: email.trim(),
      role,
      status: 'Active'
    };

    setUsers((previousUsers) => [...previousUsers, newUser]);

    setName('');
    setEmail('');
    setRole('USER');
    setShowForm(false);

    alert('User added successfully in this demo.');
  }

  function handleRoleChange(userId, newRole) {
    setUsers((previousUsers) =>
      previousUsers.map((user) =>
        user.id === userId
          ? { ...user, role: newRole }
          : user
      )
    );
  }

  function handleStatusChange(userId) {
    setUsers((previousUsers) =>
      previousUsers.map((user) =>
        user.id === userId
          ? {
              ...user,
              status: user.status === 'Active' ? 'Inactive' : 'Active'
            }
          : user
      )
    );
  }

  function handleDelete(userId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this user?'
    );

    if (confirmed) {
      setUsers((previousUsers) =>
        previousUsers.filter((user) => user.id !== userId)
      );
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1>User Management</h1>
          <p>Manage CloudOps users, roles and account access.</p>
        </div>

        <button
          className="admin-add-button"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : '+ Add User'}
        </button>
      </div>

      <div className="admin-summary-grid">
        <div className="admin-summary-card">
          <span>Total Users</span>
          <h2>{totalUsers}</h2>
        </div>

        <div className="admin-summary-card">
          <span>Active Users</span>
          <h2>{activeUsers}</h2>
        </div>

        <div className="admin-summary-card">
          <span>Administrators</span>
          <h2>{admins}</h2>
        </div>

        <div className="admin-summary-card">
          <span>Support Engineers</span>
          <h2>{engineers}</h2>
        </div>
      </div>

      {showForm && (
        <form className="admin-form" onSubmit={handleAddUser}>
          <h2>Add New User</h2>

          <div className="admin-form-grid">
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />

            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              <option value="USER">USER</option>
              <option value="SUPPORT_ENGINEER">SUPPORT_ENGINEER</option>
              <option value="ADMIN">ADMIN</option>
            </select>

            <button type="submit" className="admin-add-button">
              Save User
            </button>
          </div>
        </form>
      )}

      <div className="admin-user-section">
        <h2>Registered Users</h2>

        <div className="admin-controls">
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="All">All Roles</option>
            <option value="ADMIN">ADMIN</option>
            <option value="SUPPORT_ENGINEER">SUPPORT_ENGINEER</option>
            <option value="USER">USER</option>
          </select>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>

                    <td>
                      <select
                        value={user.role}
                        onChange={(event) =>
                          handleRoleChange(user.id, event.target.value)
                        }
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPPORT_ENGINEER">
                          SUPPORT_ENGINEER
                        </option>
                        <option value="USER">USER</option>
                      </select>
                    </td>

                    <td>
                      <span
                        className={
                          user.status === 'Active'
                            ? 'admin-status active'
                            : 'admin-status inactive'
                        }
                      >
                        {user.status}
                      </span>
                    </td>

                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(user.id)}
                        >
                          {user.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </button>

                        <button
                          type="button"
                          className="admin-delete-button"
                          onClick={() => handleDelete(user.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5">No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Admin;
