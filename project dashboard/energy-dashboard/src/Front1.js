import React, { useState, useEffect, useRef } from 'react';
import { Chart } from 'chart.js/auto';
import AlertsTab from './AlertsTab'; 
import ReportTab from './ReportTab'; 
import { useNavigate } from 'react-router-dom';
import ChatbotWidget from './ChatbotWidget'; 

const EnergyDashboard = () => {
  // State management
  const [showChatbot, setShowChatbot] = useState(false); // State to control chatbot visibility
  const [darkTheme, setDarkTheme] = useState(false); //
  const [activeTab, setActiveTab] = useState('Dashboard'); //
  const [meters, setMeters] = useState([]); //
  const [isLoading, setIsLoading] = useState(true); //
  const [error, setError] = useState(null); //
  const [showUserMenu, setShowUserMenu] = useState(false); //
  const chartRefs = useRef({}); //
  const navigate = useNavigate(); //

  // Check authentication on mount
  useEffect(() => {
    const isAuthenticated = localStorage.getItem('isAuthenticated'); //
    if (!isAuthenticated || isAuthenticated !== 'true') { //
      navigate('/'); //
    }
  }, [navigate]); //

  // Base styles (truncated for brevity, as they were provided and seem fine)
  const styles = {
    global: {
      margin: 0,
      padding: 0,
      boxSizing: 'border-box',
      fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      color: 'white',
      height: '100vh',
      overflow: 'hidden'
    },
    body: {
      background: darkTheme
        ? 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)'
        : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column'
    },
    container: {
      display: 'flex',
      flex: 1,
      overflow: 'hidden'
    },
    sidebar: {
      width: '280px',
      background: darkTheme
        ? 'linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.6) 100%)'
        : 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.4) 100%)',
      backdropFilter: 'blur(20px)',
      borderRight: '1px solid rgba(255,255,255,0.1)',
      padding: '2rem 0',
      transition: 'all 0.3s ease',
      overflowY: 'auto'
    },
    logo: {
      padding: '0 2rem 2rem',
      display: 'flex',
      alignItems: 'center',
      fontSize: '1.5rem',
      fontWeight: '700',
      background: 'linear-gradient(45deg, #feca57, #ff9ff3)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text'
    },
    navItem: {
      display: 'flex',
      alignItems: 'center',
      padding: '1rem 2rem',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      position: 'relative',
      margin: '0.5rem 1rem',
      borderRadius: '12px'
    },
    navItemActive: {
      background: 'linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))',
      transform: 'translateX(8px)'
    },
    navItemActiveBefore: {
      content: '""',
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: '4px',
      background: 'linear-gradient(180deg, #feca57, #ff9ff3)',
      borderRadius: '2px'
    },
    navIcon: {
      marginRight: '1rem',
      fontSize: '1.2rem'
    },
    mainContent: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    },
    header: {
      background: 'linear-gradient(135deg, rgba(0,0,0,0.2), rgba(0,0,0,0.1))',
      backdropFilter: 'blur(20px)',
      padding: '1rem 2rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottom: '1px solid rgba(255,255,255,0.1)',
      flexShrink: 0
    },
    headerTitle: {
      fontSize: '1.8rem',
      fontWeight: '700',
      background: 'linear-gradient(45deg, #feca57, #ff9ff3)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text'
    },
    headerActions: {
      display: 'flex',
      gap: '1rem',
      alignItems: 'center'
    },
    headerBtn: {
      padding: '0.5rem',
      background: 'rgba(255,255,255,0.1)',
      border: 'none',
      borderRadius: '8px',
      color: 'white',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      backdropFilter: 'blur(10px)',
      ':hover': {
        background: 'rgba(255,255,255,0.2)',
        transform: 'translateY(-2px)'
      }
    },
    scrollableContent: {
      flex: 1,
      padding: '2rem',
      background: 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
      overflowY: 'auto'
    },
    dashboardGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
      gap: '2rem',
      marginTop: '2rem'
    },
    energyCard: {
      background: darkTheme
        ? 'linear-gradient(135deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.1) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
      backdropFilter: 'blur(20px)',
      border: darkTheme
        ? '1px solid rgba(255,255,255,0.3)'
        : '1px solid rgba(255,255,255,0.2)',
      borderRadius: '20px',
      padding: '2rem',
      transition: 'all 0.3s ease',
      position: 'relative',
      overflow: 'hidden',
      ':hover': {
        transform: 'translateY(-8px) scale(1.02)',
        boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
      }
    },
    energyCardBefore: {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '4px',
      borderRadius: '20px 20px 0 0'
    },
    cardHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '2rem'
    },
    cardInfo: {
      display: 'flex',
      alignItems: 'center'
    },
    cardIcon: {
      width: '60px',
      height: '60px',
      borderRadius: '16px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: '1rem',
      fontSize: '1.5rem',
      boxShadow: '0 8px 25px rgba(0,0,0,0.2)'
    },
    cardTitle: {
      fontSize: '1.1rem',
      fontWeight: '600',
      marginBottom: '0.2rem'
    },
    cardSubtitle: {
      fontSize: '0.8rem',
      opacity: '0.7'
    },
    statusBadge: {
      padding: '0.3rem 0.8rem',
      borderRadius: '20px',
      fontSize: '0.7rem',
      fontWeight: '600',
      textTransform: 'uppercase'
    },
    metricsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '1rem',
      marginBottom: '2rem'
    },
    metricBox: {
      background: 'rgba(255,255,255,0.1)',
      borderRadius: '12px',
      padding: '1rem',
      textAlign: 'center',
      border: '1px solid rgba(255,255,255,0.1)',
      transition: 'all 0.3s ease',
      ':hover': {
        background: 'rgba(255,255,255,0.15)',
        transform: 'translateY(-2px)'
      }
    },
    metricLabel: {
      fontSize: '0.7rem',
      opacity: '0.7',
      marginBottom: '0.5rem',
      textTransform: 'uppercase',
      letterSpacing: '1px'
    },
    metricValue: {
      fontSize: '1.5rem',
      fontWeight: '700',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'white',
      backgroundClip: 'initial'
    },
    chartContainer: {
      position: 'relative',
      height: '150px',
      width: '100%',
      marginBottom: '2rem',
      background: 'rgba(255,255,255,0.05)',
      borderRadius: '12px',
      padding: '1rem',
      border: '1px solid rgba(255,255,255,0.1)'
    },
    efficiencyBar: {
      width: '100%',
      height: '8px',
      background: 'rgba(255,255,255,0.2)',
      borderRadius: '4px',
      overflow: 'hidden',
      marginTop: '1rem'
    },
    efficiencyFill: {
      height: '100%',
      background: 'linear-gradient(90deg, #51cf66, #69db7c)',
      borderRadius: '4px',
      transition: 'width 2s ease'
    },
    loadingIndicator: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100px',
      fontSize: '1.2rem',
      color: 'rgba(255,255,255,0.7)'
    },
    errorMessage: {
      background: 'rgba(255,107,107,0.2)',
      padding: '1rem',
      borderRadius: '8px',
      border: '1px solid rgba(255,107,107,0.3)',
      marginBottom: '2rem',
      textAlign: 'center'
    },
    userMenu: {
      position: 'absolute',
      right: '20px',
      top: '70px',
      background: darkTheme ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.2)',
      backdropFilter: 'blur(20px)',
      borderRadius: '12px',
      padding: '1rem',
      border: '1px solid rgba(255,255,255,0.1)',
      boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
      zIndex: 1000,
      minWidth: '200px',
      animation: 'fadeInUp 0.3s ease forwards'
    },
    menuItem: {
      padding: '0.5rem 1rem',
      borderRadius: '8px',
      cursor: 'pointer',
      ':hover': {
        background: 'rgba(255,255,255,0.1)'
      }
    }
  }; //

  // Keyframes for animations
  useEffect(() => {
    const styleElement = document.createElement('style'); //
    styleElement.innerHTML = `
      @keyframes spin {
        0% { transform: translate(-50%, -50%) rotate(0deg); }
        100% { transform: translate(-50%, -50%) rotate(360deg); }
      }
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.5; }
        100% { opacity: 1; }
      }
      @keyframes fadeInUp {
        from {
          opacity: 0;
          transform: translateY(30px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `; //
    document.head.appendChild(styleElement); //
    return () => document.head.removeChild(styleElement); //
  }, []); //

  // Theme toggle function
  const toggleTheme = () => {
    setDarkTheme(!darkTheme); //
  }; //

  // Initialize data and set up auto-refresh
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true); //
        setError(null); //
        // Fetches data from your Node.js 
        const response = await fetch('http://localhost:5000/api/segregated'); //
        if (!response.ok) throw new Error('Network response was not ok'); //
        const data = await response.json(); //

        const formattedMeters = []; //
        const meterMap = new Map(); //

        data.forEach(entry => {
          if (!meterMap.has(entry.met_id)) { //
            meterMap.set(entry.met_id, {
              id: entry.met_id, //
              name: entry.machine_name, //
              kwh: 0, //
              kw: 0, //
              pf: 0, //
              status: 'online', // Assuming initial status
              efficiency: Math.floor(80 + Math.random() * 20), // Placeholder for efficiency
              cost: Math.floor(entry.value * 7), // Placeholder for cost calculation
              trend: 'stable', //
              icon: '⚡', //
              gradient: 'linear-gradient(45deg, #00c6ff, #0072ff)', //
              color: '#00c6ff', //
              usageData: Array.from({ length: 7 }, () => Math.floor(40 + Math.random() * 40)) // Placeholder usage data
            });
          }

          const meter = meterMap.get(entry.met_id); //
          if (entry.tagname === 'Kwh') meter.kwh = entry.value; //
          if (entry.tagname === 'Kw') meter.kw = entry.value; //
          if (entry.tagname === 'Pf') meter.pf = entry.value; //
        }); //

        meterMap.forEach(meter => formattedMeters.push(meter)); //
        setMeters(formattedMeters); //

      } catch (err) {
        console.error('Error fetching data:', err); //
        setError('Failed to load data. Retrying...'); //
      } finally {
        setIsLoading(false); //
      }
    }; //

    fetchData(); //
    const interval = setInterval(fetchData, 10000); // Refresh data every 10 seconds
    return () => clearInterval(interval); //
  }, []); //

  // Initialize charts when data changes
  useEffect(() => {
    if (meters.length > 0) { //
      const timer = setTimeout(() => { //
        renderCharts(); //
      }, 100); //

      return () => clearTimeout(timer); //
    }
  }, [meters]); //

  // Chart handling functions
    const renderCharts = () => {
    // Destroy old charts
    Object.values(chartRefs.current).forEach(chart => { //
      if (chart?.destroy) chart.destroy(); //
    }); //
    chartRefs.current = {}; //

    // Create new bar charts for segregated data
    meters.forEach(meter => {
      const canvasId = `chart-${meter.id}`; //
      const ctx = document.getElementById(canvasId); //

      if (ctx) { //
        chartRefs.current[meter.id] = new Chart(ctx, {
          type: 'bar', //
          data: {
            labels: ['kW', 'kWh', 'PF'], //
            datasets: [{
              data: [meter.kw, meter.kwh, meter.pf * 100], // PF scaled to 0-100
              backgroundColor: [
                '#FF6384', // kW (red)
                '#36A2EB', // kWh (blue)
                '#4BC0C0'  // PF (teal)
              ],
              borderColor: [
                '#FF6384', //
                '#36A2EB', //
                '#4BC0C0' //
              ],
              borderWidth: 1 //
            }]
          }, //
          options: {
            responsive: true, //
            maintainAspectRatio: false, //
            plugins: {
              legend: { display: false }, //
              tooltip: {
                callbacks: {
                  label: (ctx) => {
                    let label = ctx.dataset.label || ''; //
                    if (label) label += ': '; //
                    const value = ctx.label === 'PF'
                      ? `${ctx.parsed.y.toFixed(1)}%`
                      : ctx.parsed.y.toFixed(2);
                    return label + value;
                  }
                }
              }
            }, //
            scales: {
              y: {
                beginAtZero: true, //
                grid: { color: 'rgba(255,255,255,0.1)' }, //
                ticks: { color: 'rgba(255,255,255,0.8)' } //
              },
              x: {
                grid: { display: false }, //
                ticks: { color: 'rgba(255,255,255,0.8)' } //
              }
            }
          }
        });
      }
    });
  }; //

  // Alert functions (frontend-side checks)
  const checkAlerts = () => {
    if (!meters.length) return []; //

    const alerts = meters.filter(meter =>
      meter.status === 'online' && //
      (meter.kw > 50 || meter.pf < 0.8 || meter.efficiency < 80) //
    ); //

    return alerts.map(meter => {
      if (meter.kw > 50) return `${meter.name}: High power consumption (${meter.kw}kW)`; //
      if (meter.pf < 0.8) return `${meter.name}: Low power factor (${meter.pf})`; //
      if (meter.efficiency < 80) return `${meter.name}: Low efficiency (${meter.efficiency}%)`; //
      return ''; //
    }).filter(Boolean); // Filter out empty strings
  }; //

  const showAlerts = () => {
    const alerts = checkAlerts(); //
    if (alerts.length === 0) { //
      alert("No active alerts"); // Consider a custom modal for better UX
      return; //
    }

    const alertList = alerts.map(alert => `• ${alert}`).join('\n'); //
    alert(`Active Alerts:\n\n${alertList}`); // Consider a custom modal for better UX
  }; //

  // Data export
  const exportData = () => {
    if (!meters.length) return; //

    const data = {
      timestamp: new Date().toISOString(), //
      meters: meters.map(meter => ({
        id: meter.id, //
        name: meter.name, //
        kwh: meter.kwh, //
        kw: meter.kw, //
        pf: meter.pf, //
        status: meter.status, //
        cost: meter.cost, //
        efficiency: meter.efficiency //
      }))
    }; //

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); //
    const url = URL.createObjectURL(blob); //
    const a = document.createElement('a'); //
    a.href = url; //
    a.download = `energy-data-${new Date().toISOString().split('T')[0]}.json`; //
    document.body.appendChild(a); //
    a.click(); //
    document.body.removeChild(a); //
    URL.revokeObjectURL(url); //
  }; //

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showUserMenu && !event.target.closest('.user-menu-trigger')) { //
        setShowUserMenu(false); //
      }
    }; //
    document.addEventListener('mousedown', handleClickOutside); //
    return () => document.removeEventListener('mousedown', handleClickOutside); //
  }, [showUserMenu]); //

  // Create Energy Card component (rendered for each meter)
  const createEnergyCard = (meter) => {
    const statusBg = meter.status === 'online' ? 'rgba(81, 207, 102, 0.2)' : 'rgba(255, 107, 107, 0.2)'; //
    const statusColor = meter.status === 'online' ? '#51cf66' : '#ff6b6b'; //
    const statusBorder = meter.status === 'online' ? 'rgba(81, 207, 102, 0.3)' : 'rgba(255, 107, 107, 0.3)'; //

    return (
      <div
        key={meter.id} //
        style={{
          ...styles.energyCard, //
          '--card-gradient': meter.gradient, //
          '--status-bg': statusBg, //
          '--status-color': statusColor, //
          '--status-border': statusBorder, //
          animation: 'fadeInUp 0.8s ease forwards' //
        }}
      >
        <div style={{...styles.energyCardBefore, background: meter.gradient}}></div> {/* */}

        <div style={styles.cardHeader}>
          <div style={styles.cardInfo}>
            <div style={{...styles.cardIcon, background: meter.gradient}}>{meter.icon}</div> {/* */}
            <div>
              <div style={styles.cardTitle}>{meter.name}</div> {/* */}
              <div style={styles.cardSubtitle}>ID: {meter.id}</div> {/* */}
            </div>
          </div>
          <div style={{textAlign: 'right'}}>
            <div style={{...styles.statusBadge, background: statusBg, color: statusColor, borderColor: statusBorder}}>
              {meter.status}
            </div> {/* */}
            {meter.status === 'online' && (
              <div style={{fontSize: '0.7rem', marginTop: '0.5rem', opacity: 0.8}}>
                ⚡ {meter.efficiency}% Efficiency
              </div>
            )} {/* */}
          </div>
        </div>

        <div style={styles.metricsGrid}>
          <div style={styles.metricBox}>
            <div style={styles.metricLabel}>kWh</div>
            <div style={styles.metricValue}>{meter.kwh}</div>
          </div> {/* */}
          <div style={styles.metricBox}>
            <div style={styles.metricLabel}>kW</div>
            <div style={styles.metricValue}>{meter.kw}</div>
          </div> {/* */}
          <div style={styles.metricBox}>
            <div style={styles.metricLabel}>PF</div>
            <div style={styles.metricValue}>{meter.pf}</div>
          </div> {/* */}
        </div>

        {meter.status === 'online' && (
          <div style={{marginBottom: '1rem'}}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '0.5rem',
              fontSize: '0.8rem',
              opacity: 0.8
            }}>
              <span>Power Factor Efficiency</span>
              <span>{meter.efficiency}%</span>
            </div> {/* */}
            <div style={styles.efficiencyBar}>
              <div style={{...styles.efficiencyFill, width: `${meter.efficiency}%`}}></div>
            </div> {/* */}
          </div>
        )}

        <div style={styles.chartContainer}>
          <canvas id={`chart-${meter.id}`}></canvas>
        </div> {/* */}
      </div>
    );
  }; //

  return (
    <div style={{...styles.global, ...styles.body}}>
      <div style={styles.container}>
        <div style={styles.sidebar}>

          <div style={styles.logo}>
            <span style={styles.logoBefore}></span>
            EnergyWatch Pro
          </div> {/* */}
          <div
            style={{
              ...styles.navItem, //
              ...(activeTab === 'Dashboard' ? styles.navItemActive : {}), //
              '::before': activeTab === 'Dashboard' ? styles.navItemActiveBefore : {} //
            }}
            onClick={() => setActiveTab('Dashboard')}
          >
            <span style={styles.navIcon}>📊</span>
            <span>Dashboard</span>
          </div> {/* */}
          <div
            style={{
              ...styles.navItem, //
              ...(activeTab === 'Reports' ? styles.navItemActive : {}), //
              '::before': activeTab === 'Reports' ? styles.navItemActiveBefore : {} //
            }}
            onClick={() => setActiveTab('Reports')}
          >
            <span style={styles.navIcon}>📈</span>
            <span>Reports</span>
          </div> {/* */}
          <div
            style={{
              ...styles.navItem, //
              ...(activeTab === 'Alerts' ? styles.navItemActive : {}), //
              '::before': activeTab === 'Alerts' ? styles.navItemActiveBefore : {} //
            }}
            onClick={() => setActiveTab('Alerts')}
          >
            <span style={styles.navIcon}>🔔</span>
            <span>Alerts</span>
          </div> {/* */}

        </div>

        <div style={styles.mainContent}>
          <div style={styles.header}>
            <div style={styles.headerTitle}>Energy Dashboard</div> {/* */}
            <div style={styles.headerActions}>
              <button
                style={styles.headerBtn}
                onClick={toggleTheme}
                title="Toggle Theme"
              >
                {darkTheme ? '☀️' : '🌙'}
              </button> {/* */}
              <button
                style={styles.headerBtn}
                onClick={showAlerts}
                title="View Alerts"
              >
                🔔 <span style={{
                  background: '#ff6b6b',
                  borderRadius: '50%',
                  width: '20px',
                  height: '20px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.7rem',
                  marginLeft: '0.5rem'
                }}>
                  {checkAlerts().length}
                </span>
              </button> {/* */}
              <button
                style={styles.headerBtn}
                onClick={exportData}
                title="Export Data (Ctrl+E)"
              >
                📊
              </button> {/* */}
              <button
                style={styles.headerBtn}
                onClick={() => setShowUserMenu(!showUserMenu)}
                title="User Menu"
                className="user-menu-trigger"
              >
                👤
              </button> {/* */}
              {/* Chatbot Toggle Button added directly to headerActions */}
              <button
                style={styles.headerBtn}
                onClick={() => setShowChatbot(!showChatbot)}
                title="Open Chatbot"
              >
                💬 {showChatbot ? 'Close Chat' : 'Open Chat'}
              </button> {/* */}
            </div>
          </div>

          {showUserMenu && (
            <div style={styles.userMenu}>
             <div
              style={styles.menuItem}
              onClick={() => {
              alert("Profile settings would open here");  // Later navigate to profile page
              setShowUserMenu(false);
           }}
>
  👤 Profile
</div> {/* */}
<div
  style={styles.menuItem}
  onClick={() => {
    localStorage.removeItem('isAuthenticated'); //
    localStorage.removeItem('username'); //
    navigate('/'); // redirects to login page using React Router
    setShowUserMenu(false); //
  }}
>
  🚪 Logout
</div>
            </div>
          )}

         <div style={styles.scrollableContent}>
  {activeTab === 'Dashboard' && (
    <>
      {error && (
        <div style={styles.errorMessage}>
          {error} <span style={{fontSize: '0.9em'}}>🔄</span>
        </div>
      )} {/* */}
      {isLoading && !meters.length ? (
        <div style={styles.loadingIndicator}>Loading energy data...</div>
      ) : (
        <div style={styles.dashboardGrid}>
          {meters.map((meter, index) => (
            <div key={meter.id} style={{animationDelay: `${0.1 * index}s`}}>
              {createEnergyCard(meter)}
            </div>
          ))}
        </div>
      )}
    </>
  )}

  {activeTab === 'Alerts' && <AlertsTab darkTheme={darkTheme} styles={styles} />} {/* */}
  {activeTab === 'Reports' && <ReportTab darkTheme={darkTheme} styles={styles} />} {/* */}

</div>

        </div>
      </div>
      {/* ChatbotWidget rendered at the top level of the dashboard,
             so it can float correctly over other content. */}
      {showChatbot && <ChatbotWidget darkTheme={darkTheme} />} {/* */}
    </div>
  );
}; //

export default EnergyDashboard; //