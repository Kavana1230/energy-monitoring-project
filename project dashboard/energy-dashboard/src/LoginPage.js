import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'; // Mail, Lock, Eye, and EyeOff icons needed

const Login = () => {
  // State for form data
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false); // Reintroduced showPassword state

  // No other dynamic states or effects needed for this specific design
  useEffect(() => {
    return () => {};
  }, []);

  // Handle input changes for form fields
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Reintroduced togglePasswordVisibility function
  const togglePasswordVisibility = () => {
    setShowPassword(prev => !prev);
  };

  // Handle login submission (using fetch API)
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (!formData.email || !formData.password) {
      setError('Please fill in all fields.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: formData.email, password: formData.password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('username', data.username || formData.email);
        window.location.href = '/Front1'; // Navigate using direct URL change
      } else {
        setError(data.message || 'Login failed. Please check your credentials.');
      }
    } catch (err) {
      console.error('Login API error:', err);
      setError('Could not connect to the server. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  // Inline styles object based on the provided image
  const styles = {
    container: {
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: '#f0f2f5', // Light background for the overall page
      fontFamily: '"Inter", sans-serif',
      overflow: 'hidden',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px',
    },
    mainCard: {
      display: 'flex',
      width: '100%',
      maxWidth: '900px', // Adjusted max width
      height: '550px', // Adjusted height
      borderRadius: '20px',
      overflow: 'hidden',
      boxShadow: '0 15px 40px rgba(0, 0, 0, 0.15)',
      backgroundColor: '#fff',
    },
    leftPanel: {
      flex: 1,
      backgroundColor: '#fff',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px',
      position: 'relative',
      zIndex: 1,
      // Curved shape on the right side of the white panel
      clipPath: 'polygon(0 0, 100% 0, 85% 100%, 0% 100%)', // Adjust values for curve
      marginRight: '-15%', // Overlap with right panel
    },
    logoContainer: {
      position: 'absolute',
      top: '40px',
      left: '40px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
    },
    logoIcon: {
      width: '40px',
      height: '40px',
      borderRadius: '50%',
      backgroundColor: '#8A2BE2', // Purple color for logo
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff',
      fontWeight: 'bold',
      fontSize: '1.2rem',
    },
    logoText: {
      fontSize: '1.5rem',
      fontWeight: '600',
      color: '#333',
    },
    loginFormBox: {
      width: '100%',
      maxWidth: '300px', // Max width for the form itself
      textAlign: 'left',
      padding: '20px', // Reduced padding as it's inside the panel
      position: 'relative', // For form elements
      zIndex: 2,
    },
    loginTitle: {
      fontSize: '1.2rem',
      fontWeight: '600',
      marginBottom: '1.5rem',
      color: '#333',
    },
    inputGroup: {
      marginBottom: '1rem',
      position: 'relative',
    },
    inputLabel: {
      display: 'block',
      fontSize: '0.85rem',
      color: '#555',
      marginBottom: '5px',
    },
    // Separated styles for email and password inputs
    inputFieldEmail: {
      width: '97%',
      padding: '0.75rem 1rem 0.75rem 2.5rem', // Left padding for icon
      border: '1px solid #ddd',
      borderRadius: '5px',
      backgroundColor: '#fefefe',
      color: '#333',
      fontSize: '1rem',
      transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
    },
    inputFieldPassword: {
      width: '95%',
      padding: '0.75rem 1rem 0.75rem 3rem', // Left padding for icon, Right padding for toggle
      border: '1px solid #ddd',
      borderRadius: '5px',
      backgroundColor: '#fefefe',
      color: '#333',
      fontSize: '1rem',
      transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
    },
    inputFieldFocus: {
      borderColor: '#8A2BE2', // Purple focus border
      outline: 'none',
      boxShadow: '0 0 0 2px rgba(138, 43, 226, 0.2)',
    },
    inputIcon: {
      position: 'absolute',
      left: '0.8rem',
      top: '65%',
      transform: 'translateY(-50%)',
      color: '#888',
      zIndex: 2,
    },
    passwordToggle: { // Style for the eye icon button
      position: 'absolute',
      right: '0.2rem',
      top: '50%',
      transform: 'translateY(-50%)',
      color: '#888',
      cursor: 'pointer',
      background: 'none',
      border: 'none',
      padding: 0,
      zIndex: 2,
    },
    passwordToggleHover: {
      color: '#333',
    },
    loginButton: {
      width: '100%',
      padding: '0.8rem',
      backgroundColor: '#8A2BE2', // Purple button
      border: 'none',
      borderRadius: '5px',
      color: '#fff',
      fontSize: '1.1rem',
      fontWeight: '700',
      cursor: 'pointer',
      transition: 'background-color 0.3s ease, transform 0.2s ease',
      boxShadow: '0 4px 10px rgba(138, 43, 226, 0.2)',
      marginTop: '1.5rem',
    },
    loginButtonHover: {
      backgroundColor: '#6A00B8', // Darker purple on hover
      transform: 'translateY(-1px)',
    },
    loginButtonActive: {
      transform: 'translateY(0)',
    },
    loginButtonDisabled: {
      opacity: 0.6,
      cursor: 'not-allowed',
      transform: 'none',
      boxShadow: 'none',
    },
    loadingSpinner: {
      animation: 'spin 1s linear infinite',
      borderRadius: '50%',
      height: '1.25rem',
      width: '1.25rem',
      border: '2px solid rgba(255, 255, 255, 0.3)',
      borderTopColor: '#fff',
      marginRight: '0.5rem',
      display: 'inline-block',
    },
    forgotPasswordLink: {
      fontSize: '0.85rem',
      color: '#8A2BE2',
      textDecoration: 'none',
      transition: 'text-decoration 0.3s ease',
      display: 'block',
      textAlign: 'right',
      marginTop: '1rem',
    },
    rightPanel: {
      flex: 1,
      backgroundColor: '#8A2BE2', // Purple background for right panel
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px',
      color: '#fff',
      textAlign: 'center',
      position: 'relative',
      zIndex: 0,
    },
    marketingImageContainer: {
      width: '80%',
      maxWidth: '400px',
      height: 'auto',
      marginBottom: '30px',
    },
    marketingImage: {
      width: '100%',
      height: 'auto',
      display: 'block',
    },
    illustration: {
      width: '100%', // Adjusted width for better fit
      maxWidth: '800px', // Max width for the illustration
      height: 'auto', // Maintain aspect ratio
      marginBottom: '30px',
    },
    // Media queries for responsiveness
    '@media (max-width: 768px)': {
      container: {
        padding: '10px',
      },
      mainCard: {
        flexDirection: 'column',
        height: 'auto',
        maxWidth: '400px',
      },
      leftPanel: {
        clipPath: 'none', // Remove clip path on mobile
        marginRight: '0',
        padding: '30px',
        minHeight: '250px', // Ensure some height for content
      },
      rightPanel: {
        width: '100%',
        padding: '20px',
        minHeight: '250px', // Ensure some height for the right panel
      },
      loginFormBox: {
        maxWidth: '100%',
        padding: '0', // No extra padding inside the panel
      },
      logoContainer: {
        position: 'relative',
        top: 'auto',
        left: 'auto',
        marginBottom: '20px',
      },
      logoText: {
        fontSize: '1.8rem',
      },
      marketingText: {
        fontSize: '1.5rem',
      },
      illustration: {
        width: '90%',
        marginBottom: '20px',
      },
      socialButtonContainer: {
        flexDirection: 'column',
        gap: '0.5rem',
      },
      socialButton: {
        width: '100%',
      },
    },
  };

  return (
    <div style={styles.container}>
      <div style={styles.mainCard}>
        {/* Left Panel - Login Form */}
        <div style={styles.leftPanel}>
          {/* Logo */}
          <div style={styles.logoContainer}>
            <div style={styles.logoIcon}>ED</div> {/* Placeholder for logo icon */}
            <span style={styles.logoText}>Energy Management Dashboard</span>
          </div>

          <div style={styles.loginFormBox}>
            <h2 style={styles.loginTitle}>Log in to your account.</h2>

            <form onSubmit={handleLogin}>
              {/* Email Input */}
              <div style={styles.inputGroup}>
                <label htmlFor="User" style={styles.inputLabel}>Email</label>
                <Mail size={20} style={styles.inputIcon} />
                <input
                  type="text"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  onFocus={(e) => { e.target.style.borderColor = styles.inputFieldFocus.borderColor; e.target.style.boxShadow = styles.inputFieldFocus.boxShadow; e.target.style.outline = styles.inputFieldFocus.outline; }}
                  onBlur={(e) => { e.target.style.borderColor = styles.inputFieldEmail.border; e.target.style.boxShadow = 'none'; e.target.style.outline = 'none'; }}
                  style={styles.inputFieldEmail} // Applied specific style
                  placeholder="chris.huxley@gmail.com"
                  required
                />
              </div>

              {/* Password Input */}
              <div style={styles.inputGroup}>
                <label htmlFor="password" style={styles.inputLabel}>Password</label>
                <Lock size={20} style={styles.inputIcon} />
                <div style={{ ...styles.passwordInputContainer, position: 'relative' }}>
                  <input
                    type={showPassword ? "text" : "password"} // Dynamic type
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    onFocus={(e) => { e.target.style.borderColor = styles.inputFieldFocus.borderColor; e.target.style.boxShadow = styles.inputFieldFocus.boxShadow; e.target.style.outline = styles.inputFieldFocus.outline; }}
                    onBlur={(e) => { e.target.style.borderColor = styles.inputFieldPassword.border; e.target.style.boxShadow = 'none'; e.target.style.outline = 'none'; }}
                    style={styles.inputFieldPassword} // Applied specific style
                    placeholder="********"
                    required
                  />
                  <button
                    type="button"
                    onClick={togglePasswordVisibility}
                    style={styles.passwordToggle}
                    onMouseEnter={(e) => e.currentTarget.style.color = styles.passwordToggleHover.color}
                    onMouseLeave={(e) => e.currentTarget.style.color = styles.passwordToggle.color}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              {/* Error Message Display */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  style={styles.errorDisplay}
                >
                  ⚠️ {error}
                </motion.div>
              )}

              {/* Login Button */}
              <motion.button
                type="submit"
                disabled={isLoading}
                style={isLoading ? { ...styles.loginButton, ...styles.loginButtonDisabled } : styles.loginButton}
                whileHover={styles.loginButtonHover}
                whileTap={styles.loginButtonActive}
              >
                {isLoading ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                    <div style={styles.loadingSpinner}></div>
                    Logging in...
                  </div>
                ) : (
                  'Login'
                )}
              </motion.button>
            </form>

            {/* Forgot Password Link */}
            <motion.a
              href="#"
              style={styles.forgotPasswordLink}
              whileHover={{ textDecoration: 'underline' }}
              onClick={(e) => e.preventDefault()}
            >
              Forgot Password?
            </motion.a>
          </div>
        </div>

        {/* Right Panel - Illustration & Marketing Image */}
        <div style={styles.rightPanel}>
          {/* Replaced text with image */}
          {/* <div style={styles.marketingImageContainer}>
            <img
              src="https://placehold.co/400x150/8A2BE2/FFFFFF?text=It's+not+about+what+you+make.%0AIt's+about+what+you+make+possible.%0AWelcome+to+Thrive!" // Placeholder for marketing slogan image
              alt="Marketing Slogan"
              style={styles.marketingImage}
              onError={(e) => { e.target.onerror = null; e.target.src="https://placehold.co/400x150/8A2BE2/FFFFFF?text=Fallback+Slogan"; }}
            />
          </div> */}
          {/* Existing illustration */}
          <img
            src="https://i.pinimg.com/736x/61/7c/e2/617ce20b95c238bd8afca6b8ce8cb2bd.jpg" // Provided illustration URL
            alt="Custom Illustration"
            style={styles.illustration}
            onError={(e) => { e.target.onerror = null; e.target.src="https://placehold.co/400x300/8A2BE2/FFFFFF?text=Fallback+Illustration"; }}
          />
        </div>
      </div>
    </div>
  );
};

export default Login;
