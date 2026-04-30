import React, { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from 'recharts';

const COLORS = ['#feca57', '#1dd1a1', '#a29bfe']; // KW, KWH, PF

const ReportTab = ({ darkTheme, styles }) => {
  const [reports, setReports] = useState([]);
  const [machines, setMachines] = useState([]);
  const [filters, setFilters] = useState({
    from: '',
    to: '',
    machine: '',
    tag: ''
  });

  useEffect(() => {
    fetch('http://localhost:5000/api/machines')
      .then(res => res.json())
      .then(data => setMachines(data))
      .catch(err => console.error("Failed to fetch machines", err));
  }, []);

  const fetchReports = () => {
    const query = new URLSearchParams(filters).toString();
    fetch(`http://localhost:5000/api/report?${query}`)
      .then(res => res.json())
      .then(data => {
        // Normalize tag names to uppercase
        const normalized = data.map(r => ({
          ...r,
          TagName: r.TagName.toUpperCase()
        }));
        setReports(normalized);
      })
      .catch(err => console.error('Error fetching reports', err));
  };

  const handleChange = (e) => {
    setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleReset = () => {
    setFilters({ from: '', to: '', machine: '', tag: '' });
    setReports([]);
  };

  // Prepare Pie Chart Data
  const tagCounts = reports.reduce((acc, r) => {
    acc[r.TagName] = (acc[r.TagName] || 0) + 1;
    return acc;
  }, {});

  const total = reports.length;
  const pieData = Object.keys(tagCounts).map((tag, i) => ({
    name: tag,
    value: parseFloat(((tagCounts[tag] / total) * 100).toFixed(2)),
    color: COLORS[i % COLORS.length]
  }));

  // Prepare Line Chart Data
  const lineData = (() => {
    const grouped = {};
    reports.forEach(r => {
      const time = r.Date + 'T' + r.Time;
      const tag = r.TagName.toUpperCase();
      if (!grouped[time]) grouped[time] = { time };
      grouped[time][tag] = parseFloat(r.Value);
    });
    return Object.values(grouped);
  })();

  return (
    <div style={{ padding: '1rem' }}>
      <h2 style={{
        fontSize: '1.8rem',
        marginBottom: '1rem',
        background: 'linear-gradient(45deg, #feca57, #ff9ff3)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent'
      }}>
        📄 Energy Reports
      </h2>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <label>From: </label><br />
          <input type="date" name="from" value={filters.from} onChange={handleChange}
            style={{ padding: '0.5rem', borderRadius: '8px' }} />
        </div>
        <div>
          <label>To: </label><br />
          <input type="date" name="to" value={filters.to} onChange={handleChange}
            style={{ padding: '0.5rem', borderRadius: '8px' }} />
        </div>
        <div>
          <label>Machine: </label><br />
          <select name="machine" value={filters.machine} onChange={handleChange}
            style={{ padding: '0.5rem', borderRadius: '8px' }}>
            <option value="">All</option>
            {machines.map((m) => (
              <option key={m.id} value={m.asset_id}>{m.machine_name}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Tag: </label><br />
          <select name="tag" value={filters.tag} onChange={handleChange}
            style={{ padding: '0.5rem', borderRadius: '8px' }}>
            <option value="">All</option>
            <option value="KW">KW</option>
            <option value="KWH">KWH</option>
            <option value="PF">PF</option>
          </select>
        </div>
        <div style={{ alignSelf: 'end' }}>
          <button onClick={fetchReports} style={{
            padding: '0.6rem 1rem', background: '#00c6ff',
            color: 'white', border: 'none', borderRadius: '8px', marginRight: '0.5rem'
          }}>🔍 Search</button>
          <button onClick={handleReset} style={{
            padding: '0.6rem 1rem', background: '#ff6b6b',
            color: 'white', border: 'none', borderRadius: '8px'
          }}>🔄 Reset</button>
        </div>
      </div>

      {/* Summary */}
      {filters.from && filters.to && (
        <p style={{ marginBottom: '1rem' }}>
          Showing reports from <strong>{filters.from}</strong> to <strong>{filters.to}</strong>,
          Machine: <strong>{filters.machine || 'All'}</strong>,
          Tag: <strong>{filters.tag || 'All'}</strong>
        </p>
      )}

      {/* Charts */}
      {reports.length > 0 && (
        <>
          <h3 style={{ marginBottom: '1rem' }}>📊 Visual Summary</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', marginBottom: '2rem' }}>
            {/* Pie Chart */}
            <ResponsiveContainer width="30%" height={250}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={80} label>
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            {/* Line Chart */}
            <ResponsiveContainer width="65%" height={250}>
              <LineChart data={lineData}>
                <CartesianGrid stroke="#ccc" />
                <XAxis dataKey="time" stroke="#ffffff" />
                <YAxis stroke="#ffffff" />
                <Tooltip />
                <Legend />
                {['KW', 'KWH', 'PF'].map((tag, i) => (
                  <Line
                    key={tag}
                    type="monotone"
                    dataKey={tag}
                    stroke={COLORS[i % COLORS.length]}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          background: darkTheme ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.1)',
          borderRadius: '12px',
          overflow: 'hidden'
        }}>
          <thead>
            <tr style={{ background: darkTheme ? '#222' : '#eee' }}>
              <th style={tableHeaderCellStyle}>Date</th>
              <th style={tableHeaderCellStyle}>Time</th>
              <th style={tableHeaderCellStyle}>Machine</th>
              <th style={tableHeaderCellStyle}>Tag</th>
              <th style={tableHeaderCellStyle}>Value</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r, i) => (
              <tr key={i} style={{ textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <td style={tableCellStyle}>{r.Date}</td>
                <td style={tableCellStyle}>{r.Time}</td>
                <td style={tableCellStyle}>{r.machine_name}</td>
                <td style={tableCellStyle}>{r.TagName}</td>
                <td style={tableCellStyle}>{r.Value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {reports.length === 0 && (
        <p style={{ marginTop: '1rem', fontStyle: 'italic', opacity: 0.7 }}>
          No data found for selected filters.
        </p>
      )}
    </div>
  );
};

// Table cell styles
const tableHeaderCellStyle = {
  padding: '12px',
  fontWeight: 'bold',
  color: '#fff',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
};

const tableCellStyle = {
  padding: '10px',
  color: '#fff',
  background: 'rgba(255,255,255,0.05)'
};

export default ReportTab;
