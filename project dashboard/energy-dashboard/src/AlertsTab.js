import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';

const AlertsTab = () => {
  const [alerts, setAlerts] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [machineNames, setMachineNames] = useState([]); // all 9

  useEffect(() => {
    // Fetch latest alerts
    fetch('http://localhost:5000/api/alerts')
      .then(res => res.json())
      .then(data => {
        setAlerts(data);

        // Extract unique machine names from alerts to ensure all 9 display
        const uniqueNames = Array.from(new Set(data.map(a => a.machine_name)));
        setMachineNames(uniqueNames);
      })
      .catch(err => console.error('Failed to fetch alerts:', err));
  }, []);

  // Convert latest alert per machine
  const latestByMachine = {};
  alerts.forEach(alert => {
    const current = latestByMachine[alert.machine_name];
    if (!current || new Date(alert.timestamp) > new Date(current.timestamp)) {
      latestByMachine[alert.machine_name] = alert;
    }
  });

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'Critical': return '#ff6b6b';
      case 'Warning': return '#feca57';
      case 'Normal': return '#1dd1a1';
      default: return '#c8d6e5';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'Critical': return '🔴';
      case 'Warning': return '🟠';
      case 'Normal': return '🟢';
      default: return 'ℹ️';
    }
  };

  const displayedMachines = machineNames.map(name => {
    const alert = latestByMachine[name];
    return {
      machine_name: name,
      severity: alert?.severity || 'Normal',
      message: alert?.message || 'All parameters normal',
      timestamp: alert?.timestamp || '-'
    };
  }).filter(machine => {
    if (activeFilter === 'All') return true;
    return machine.severity === activeFilter;
  });

  return (
    <div style={{ padding: '1.5rem', color: '#fff' }}>
      <h2 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Bell size={24} /> Active Alerts
      </h2>

      {/* Filter Buttons */}
      <div style={{ margin: '1rem 0', display: 'flex', gap: '1rem' }}>
        {['All', 'Critical', 'Warning', 'Normal'].map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '20px',
              border: 'none',
              cursor: 'pointer',
              background: activeFilter === filter ? '#5f27cd' : '#576574',
              color: '#fff'
            }}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Alert Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '1rem'
      }}>
        {displayedMachines.map((machine, idx) => (
          <div
            key={idx}
            style={{
              background: 'rgba(255,255,255,0.06)',
              padding: '1rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              borderLeft: `6px solid ${getSeverityColor(machine.severity)}`
            }}
          >
            <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>
              {machine.machine_name}
            </div>
            <div style={{
              margin: '0.5rem 0',
              fontWeight: 'bold',
              color: getSeverityColor(machine.severity)
            }}>
              {getSeverityIcon(machine.severity)} {machine.severity}
            </div>
            <div style={{ fontSize: '0.95rem', marginBottom: '0.25rem' }}>
              {machine.message}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#ccc' }}>
              {machine.timestamp}
            </div>
          </div>
        ))}
      </div>

      {displayedMachines.length === 0 && (
        <p style={{ marginTop: '1rem', color: '#ccc', fontStyle: 'italic' }}>
          No alerts in this category.
        </p>
      )}
    </div>
  );
};

export default AlertsTab;
