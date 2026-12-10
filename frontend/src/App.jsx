
import { useEffect, useState } from 'react'
import { api } from './api.js'

const emptyPump = {
  pump_name: '',
  fuel_type: 'Diesel',
  price: '',
  status: 'available',
}

export default function App() {
  const [user, setUser] = useState(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [loggingIn, setLoggingIn] = useState(false)

  // Pump states
  const [pumps, setPumps] = useState([])
  const [pumpForm, setPumpForm] = useState(emptyPump)
  const [editingId, setEditingId] = useState(null)
  const [loadingPumps, setLoadingPumps] = useState(false)
  const [savingPump, setSavingPump] = useState(false)

  // Shift states
  const [shifts, setShifts] = useState([])
  const [loadingShifts, setLoadingShifts] = useState(false)
  const [savingShift, setSavingShift] = useState(false)
  const [updatingShift, setUpdatingShift] = useState(false)

  const [shiftForm, setShiftForm] = useState({
    shift_date: '',
    opening_time: '',
  })

  // Meter reading states
  const [readings, setReadings] = useState([])
  const [loadingReadings, setLoadingReadings] = useState(false)
  const [savingReading, setSavingReading] = useState(false)

  const [openingForm, setOpeningForm] = useState({
    shift_id: '',
    pump_id: '',
    opening_reading: '',
  })

  const [closingForm, setClosingForm] = useState({
    id: '',
    closing_reading: '',
    closing_time: '',
    cash_remitted: '',
  })

  // Check existing login session.
  useEffect(() => {
    api.get('users.php')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  // Load data when a user logs in.
  useEffect(() => {
    if (user) {
      loadPumps()
      loadShifts()
      loadReadings()
    }
  }, [user])

  // Load pumps.
  async function loadPumps() {
    setLoadingPumps(true)

    try {
      const data = await api.get('pumps.php')
      setPumps(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingPumps(false)
    }
  }

  // Load shifts.
  async function loadShifts() {
    setLoadingShifts(true)

    try {
      const data = await api.get('shifts.php')
      setShifts(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingShifts(false)
    }
  }

  // Load meter readings.
  async function loadReadings() {
    setLoadingReadings(true)

    try {
      const data = await api.get('meter_readings.php')
      setReadings(data.readings || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingReadings(false)
    }
  }

  // Login.
  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoggingIn(true)

    try {
      const data = await api.post('users.php', {
        username,
        password,
      })

      setUser(data.user)
      setPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoggingIn(false)
    }
  }

  // Logout.
  async function handleLogout() {
    try {
      await api.del('users.php')

      setUser(null)
      setUsername('')
      setPassword('')
      setPumps([])
      setShifts([])
      setReadings([])
      setError('')
      setSuccess('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Pump form changes.
  function handlePumpChange(e) {
    setPumpForm({
      ...pumpForm,
      [e.target.name]: e.target.value,
    })
  }

  // Start editing a pump.
  function startEdit(pump) {
    setEditingId(pump.id)

    setPumpForm({
      pump_name: pump.pump_name,
      fuel_type: pump.fuel_type,
      price: pump.price,
      status: pump.status,
    })

    setError('')
    setSuccess('')
  }

  // Cancel editing.
  function cancelEdit() {
    setEditingId(null)
    setPumpForm(emptyPump)
  }

  // Add or update pump.
  async function savePump(e) {
    e.preventDefault()

    setSavingPump(true)
    setError('')
    setSuccess('')

    const pumpData = {
      ...pumpForm,
      price: Number(pumpForm.price),
    }

    try {
      if (editingId) {
        await api.put(`pumps.php?id=${editingId}`, pumpData)
        setSuccess('Pump updated successfully!')
      } else {
        await api.post('pumps.php', pumpData)
        setSuccess('Pump added successfully!')
      }

      cancelEdit()
      await loadPumps()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingPump(false)
    }
  }

  // Delete pump.
  async function deletePump(id) {
    if (!window.confirm('Are you sure you want to delete this pump?')) {
      return
    }

    setError('')
    setSuccess('')

    try {
      await api.del(`pumps.php?id=${id}`)
      setSuccess('Pump deleted successfully!')
      await loadPumps()
    } catch (err) {
      setError(err.message)
    }
  }

  // Shift form changes.
  function handleShiftChange(e) {
    setShiftForm({
      ...shiftForm,
      [e.target.name]: e.target.value,
    })
  }

  // Create a shift.
  async function createShift(e) {
    e.preventDefault()

    setSavingShift(true)
    setError('')
    setSuccess('')

    try {
      await api.post('shifts.php', {
        shift_date: shiftForm.shift_date,
        opening_time: `${shiftForm.opening_time}:00`,
      })

      setSuccess('Shift created successfully!')

      setShiftForm({
        shift_date: '',
        opening_time: '',
      })

      await loadShifts()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingShift(false)
    }
  }

  // Manager approves or rejects a shift.
  async function updateShiftStatus(id, status) {
    const action = status === 'approved' ? 'approve' : 'reject'

    if (!window.confirm(`Are you sure you want to ${action} this shift?`)) {
      return
    }

    setUpdatingShift(true)
    setError('')
    setSuccess('')

    try {
      await api.put(`shifts.php?id=${id}`, { status })

      setSuccess(`Shift ${status} successfully!`)
      await loadShifts()
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdatingShift(false)
    }
  }

  // Opening reading form changes.
  function handleOpeningChange(e) {
    setOpeningForm({
      ...openingForm,
      [e.target.name]: e.target.value,
    })
  }

  // Save opening meter reading.
  async function saveOpeningReading(e) {
    e.preventDefault()

    setSavingReading(true)
    setError('')
    setSuccess('')

    try {
      await api.post('meter_readings.php', {
        shift_id: Number(openingForm.shift_id),
        pump_id: Number(openingForm.pump_id),
        opening_reading: Number(openingForm.opening_reading),
      })

      setSuccess('Opening meter reading saved successfully!')

      setOpeningForm({
        shift_id: '',
        pump_id: '',
        opening_reading: '',
      })

      await loadReadings()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingReading(false)
    }
  }

  // Closing reading form changes.
  function handleClosingChange(e) {
    setClosingForm({
      ...closingForm,
      [e.target.name]: e.target.value,
    })
  }

  // Save closing reading and shift cash.
  async function saveClosingReading(e) {
    e.preventDefault()

    setSavingReading(true)
    setError('')
    setSuccess('')

    try {
      const data = await api.put('meter_readings.php', {
        id: Number(closingForm.id),
        closing_reading: Number(closingForm.closing_reading),
        closing_time: `${closingForm.closing_time}:00`,
        cash_remitted: Number(closingForm.cash_remitted),
      })

      setSuccess(
        `Closing reading saved! Liters sold: ${data.sales.liters_sold}, Total expected sales: ₱${Number(data.sales.expected_sales).toFixed(2)}, Variance: ₱${Number(data.sales.variance).toFixed(2)}`
      )

      setClosingForm({
        id: '',
        closing_reading: '',
        closing_time: '',
        cash_remitted: '',
      })

      await loadReadings()
      await loadShifts()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingReading(false)
    }
  }

  // Login screen.
  if (loading) {
    return <main className="page-loading">Loading GasolinaLog...</main>
  }

  if (!user) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand">
            <div className="brand-icon">G</div>
            <h1>GasolinaLog</h1>
            <p>Gas Station Shift Sales Management</p>
          </div>

          <div className="login-heading">
            <h2>Welcome Back!</h2>
            <p>Sign in to access your account.</p>
          </div>

          <form onSubmit={handleLogin}>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            {error && <p className="error">{error}</p>}

            <button type="submit" disabled={loggingIn}>
              {loggingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div
            style={{
              marginTop: '24px',
              padding: '18px',
              border: '1px solid #dbe3ea',
              borderRadius: '12px',
              backgroundColor: '#f8fafc',
            }}
          >
            <h3 style={{ margin: '0 0 6px', color: '#0d3b66' }}>
              Demo Login Accounts
            </h3>
            <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: '13px' }}>
              Select an account below to fill in the login details.
            </p>

            <div style={{ display: 'grid', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  setUsername('manager')
                  setPassword('12345')
                  setError('')
                }}
                style={{
                  padding: '12px',
                  textAlign: 'left',
                  backgroundColor: '#ffffff',
                  color: '#0d3b66',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                <strong>Station Manager</strong>
                <br />
                <span style={{ fontSize: '13px' }}>Username: manager | Password: 12345</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUsername('attendant1')
                  setPassword('12345')
                  setError('')
                }}
                style={{
                  padding: '12px',
                  textAlign: 'left',
                  backgroundColor: '#ffffff',
                  color: '#0d3b66',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                <strong>Pump Attendant 1</strong>
                <br />
                <span style={{ fontSize: '13px' }}>Username: attendant1 | Password: 12345</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUsername('attendant2')
                  setPassword('12345')
                  setError('')
                }}
                style={{
                  padding: '12px',
                  textAlign: 'left',
                  backgroundColor: '#ffffff',
                  color: '#0d3b66',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                <strong>Pump Attendant 2</strong>
                <br />
                <span style={{ fontSize: '13px' }}>Username: attendant2 | Password: 12345</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    )
  }

  // Dashboard.
  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>GasolinaLog</h1>
          <p>Gas Station Shift Sales Management</p>
        </div>

        <button onClick={handleLogout}>Logout</button>
      </header>

      <section className="welcome-card">
        <p className="eyebrow">WELCOME BACK</p>
        <h2>{user.full_name}</h2>
        <p>
          Role: <strong>
            {user.role === 'manager'
              ? 'Station Manager'
              : 'Pump Attendant'}
          </strong>
        </p>
      </section>

      {user.role === 'manager' ? (
        <section className="dashboard-content">

          {/* PUMP MANAGEMENT */}
          <div className="section-heading">
            <div>
              <h2>Pump Management</h2>
              <p>Manage your station pumps and fuel prices.</p>
            </div>

            <span className="pump-count">
              {pumps.length} Pumps
            </span>
          </div>

          {error && <p className="error">{error}</p>}
          {success && <p className="success">{success}</p>}

          <h3>{editingId ? 'Edit Pump' : 'Add New Pump'}</h3>

          <form className="pump-form" onSubmit={savePump}>
            <label>
              Pump Name
              <input
                name="pump_name"
                value={pumpForm.pump_name}
                onChange={handlePumpChange}
                placeholder="Example: Pump 1"
                required
              />
            </label>

            <label>
              Fuel Type
              <select
                name="fuel_type"
                value={pumpForm.fuel_type}
                onChange={handlePumpChange}
              >
                <option value="Diesel">Diesel</option>
                <option value="Gasoline">Gasoline</option>
                <option value="Premium Gasoline">Premium Gasoline</option>
              </select>
            </label>

            <label>
              Price per Liter (₱)
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                value={pumpForm.price}
                onChange={handlePumpChange}
                placeholder="Enter price"
                required
              />
            </label>

            <label>
              Status
              <select
                name="status"
                value={pumpForm.status}
                onChange={handlePumpChange}
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </label>

            <div className="form-actions">
              <button type="submit" disabled={savingPump}>
                {savingPump
                  ? 'Saving...'
                  : editingId
                    ? 'Update Pump'
                    : 'Add Pump'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="pump-list-heading">
            <h3>Registered Pumps</h3>
            <button className="refresh-button" onClick={loadPumps}>
              Refresh
            </button>
          </div>

          {loadingPumps ? (
            <p>Loading pumps...</p>
          ) : pumps.length === 0 ? (
            <p className="muted">No pumps registered yet.</p>
          ) : (
            <div className="table-wrapper">
              <table className="pump-table">
                <thead>
                  <tr>
                    <th>Pump</th>
                    <th>Fuel Type</th>
                    <th>Price/Liter</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {pumps.map((pump) => (
                    <tr key={pump.id}>
                      <td>{pump.pump_name}</td>
                      <td>{pump.fuel_type}</td>
                      <td>₱{Number(pump.price).toFixed(2)}</td>
                      <td>
                        <span className={`status ${pump.status}`}>
                          {pump.status}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="edit-button"
                            onClick={() => startEdit(pump)}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-button"
                            onClick={() => deletePump(pump.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* MANAGER SHIFT MANAGEMENT */}
          <div className="pump-list-heading">
            <div>
              <h2>Shift Management</h2>
              <p>Review and manage attendant shifts.</p>
            </div>

            <button className="refresh-button" onClick={loadShifts}>
              Refresh
            </button>
          </div>

          {loadingShifts ? (
            <p>Loading shifts...</p>
          ) : shifts.length === 0 ? (
            <p className="muted">No shifts recorded yet.</p>
          ) : (
            <div className="table-wrapper">
              <table className="pump-table">
                <thead>
                  <tr>
                    <th>Attendant</th>
                    <th>Shift Date</th>
                    <th>Opening Time</th>
                    <th>Closing Time</th>
                    <th>Expected Sales</th>
                    <th>Cash Remitted</th>
                    <th>Variance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {shifts.map((shift) => (
                    <tr key={shift.id}>
                      <td>{shift.attendant_name || 'Unknown'}</td>
                      <td>{shift.shift_date}</td>
                      <td>{shift.opening_time}</td>
                      <td>{shift.closing_time || 'Not closed'}</td>

                      <td>
                        {shift.expected_sales == null
                          ? '—'
                          : `₱${Number(shift.expected_sales).toFixed(2)}`}
                      </td>

                      <td>
                        {shift.cash_remitted == null
                          ? '—'
                          : `₱${Number(shift.cash_remitted).toFixed(2)}`}
                      </td>

                      <td>
                        {shift.variance == null
                          ? '—'
                          : `₱${Number(shift.variance).toFixed(2)}`}
                      </td>

                      <td>
                        <span className={`status ${shift.status}`}>
                          {shift.status}
                        </span>
                      </td>

                      <td>
                        {shift.status === 'pending' ? (
                          <div className="table-actions">
                            <button
                              className="edit-button"
                              disabled={updatingShift}
                              onClick={() =>
                                updateShiftStatus(shift.id, 'approved')
                              }
                            >
                              Approve
                            </button>

                            <button
                              className="delete-button"
                              disabled={updatingShift}
                              onClick={() =>
                                updateShiftStatus(shift.id, 'rejected')
                              }
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="muted">No actions</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="dashboard-content">
          <h2>Attendant Dashboard</h2>
          <p>Manage your shifts and record pump meter readings.</p>

          {error && <p className="error">{error}</p>}
          {success && <p className="success">{success}</p>}

          {/* CREATE SHIFT */}
          <h3>Create New Shift</h3>

          <form className="pump-form" onSubmit={createShift}>
            <label>
              Shift Date
              <input
                type="date"
                name="shift_date"
                value={shiftForm.shift_date}
                onChange={handleShiftChange}
                required
              />
            </label>

            <label>
              Opening Time
              <input
                type="time"
                name="opening_time"
                value={shiftForm.opening_time}
                onChange={handleShiftChange}
                required
              />
            </label>

            <div className="form-actions">
              <button type="submit" disabled={savingShift}>
                {savingShift ? 'Saving...' : 'Create Shift'}
              </button>
            </div>
          </form>

          {/* MY SHIFTS */}
          <div className="pump-list-heading">
            <h3>My Shifts</h3>
            <button className="refresh-button" onClick={loadShifts}>
              Refresh
            </button>
          </div>

          {loadingShifts ? (
            <p>Loading shifts...</p>
          ) : shifts.length === 0 ? (
            <p className="muted">No shifts created yet.</p>
          ) : (
            <div className="table-wrapper">
              <table className="pump-table">
                <thead>
                  <tr>
                    <th>Shift Date</th>
                    <th>Opening Time</th>
                    <th>Closing Time</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {shifts.map((shift) => (
                    <tr key={shift.id}>
                      <td>{shift.shift_date}</td>
                      <td>{shift.opening_time}</td>
                      <td>{shift.closing_time || 'Not closed'}</td>
                      <td>
                        <span className={`status ${shift.status}`}>
                          {shift.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* OPENING METER READING */}
          <h3>Record Opening Meter Reading</h3>

          <form className="pump-form" onSubmit={saveOpeningReading}>
            <label>
              Select Shift
              <select
                name="shift_id"
                value={openingForm.shift_id}
                onChange={handleOpeningChange}
                required
              >
                <option value="">Select a pending shift</option>
                {shifts
                  .filter((shift) => shift.status === 'pending')
                  .map((shift) => (
                    <option key={shift.id} value={shift.id}>
                      Shift #{shift.id} - {shift.shift_date}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              Select Pump
              <select
                name="pump_id"
                value={openingForm.pump_id}
                onChange={handleOpeningChange}
                required
              >
                <option value="">Select a pump</option>
                {pumps.map((pump) => (
                  <option key={pump.id} value={pump.id}>
                    {pump.pump_name} - {pump.fuel_type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Opening Meter Reading
              <input
                type="number"
                name="opening_reading"
                min="0"
                step="0.01"
                value={openingForm.opening_reading}
                onChange={handleOpeningChange}
                placeholder="Enter opening reading"
                required
              />
            </label>

            <div className="form-actions">
              <button type="submit" disabled={savingReading}>
                {savingReading ? 'Saving...' : 'Save Opening Reading'}
              </button>
            </div>
          </form>

          {/* CLOSING METER READING */}
          <h3>Record Closing Meter Reading</h3>

          <form className="pump-form" onSubmit={saveClosingReading}>
            <label>
              Select Opening Reading
              <select
                name="id"
                value={closingForm.id}
                onChange={handleClosingChange}
                required
              >
                <option value="">Select a reading</option>
                {readings
                  .filter((reading) => reading.closing_reading === null)
                  .map((reading) => (
                    <option key={reading.id} value={reading.id}>
                      {reading.pump_name} - Shift #{reading.shift_id}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              Closing Meter Reading
              <input
                type="number"
                name="closing_reading"
                min="0"
                step="0.01"
                value={closingForm.closing_reading}
                onChange={handleClosingChange}
                placeholder="Enter closing reading"
                required
              />
            </label>

            <label>
              Closing Time
              <input
                type="time"
                name="closing_time"
                value={closingForm.closing_time}
                onChange={handleClosingChange}
                required
              />
            </label>

            <label>
              Total Shift Cash Remitted (₱)
              <input
                type="number"
                name="cash_remitted"
                min="0"
                step="0.01"
                value={closingForm.cash_remitted}
                onChange={handleClosingChange}
                placeholder="Enter total shift cash"
                required
              />
            </label>

            <div className="form-actions">
              <button type="submit" disabled={savingReading}>
                {savingReading ? 'Saving...' : 'Save Closing Reading'}
              </button>
            </div>
          </form>

          {/* MY METER READINGS */}
          <div className="pump-list-heading">
            <h3>My Meter Readings</h3>
            <button className="refresh-button" onClick={loadReadings}>
              Refresh
            </button>
          </div>

          {loadingReadings ? (
            <p>Loading readings...</p>
          ) : readings.length === 0 ? (
            <p className="muted">No meter readings recorded yet.</p>
          ) : (
            <div className="table-wrapper">
              <table className="pump-table">
                <thead>
                  <tr>
                    <th>Pump</th>
                    <th>Shift</th>
                    <th>Opening</th>
                    <th>Closing</th>
                    <th>Liters Sold</th>
                    <th>Expected Sales</th>
                    <th>Cash Remitted</th>
                    <th>Variance</th>
                  </tr>
                </thead>

                <tbody>
                  {readings.map((reading) => (
                    <tr key={reading.id}>
                      <td>{reading.pump_name}</td>
                      <td>#{reading.shift_id}</td>
                      <td>
                        {Number(reading.opening_reading).toFixed(2)}
                      </td>
                      <td>
                        {reading.closing_reading === null
                          ? 'Not closed'
                          : Number(reading.closing_reading).toFixed(2)}
                      </td>
                      <td>
                        {Number(reading.liters_sold).toFixed(2)}
                      </td>
                      <td>
                        {reading.expected_sales == null
                          ? '—'
                          : `₱${Number(reading.expected_sales).toFixed(2)}`}
                      </td>
                      <td>
                        {reading.cash_remitted == null
                          ? '—'
                          : `₱${Number(reading.cash_remitted).toFixed(2)}`}
                      </td>
                      <td>
                        {reading.variance == null
                          ? '—'
                          : `₱${Number(reading.variance).toFixed(2)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  )
}
