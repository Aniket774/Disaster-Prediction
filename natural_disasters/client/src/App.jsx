import { useState } from "react";
import "./App.css";
import axios from "axios";
import Map from "./components/Map";
import UserInput from "./components/UserInput";
import BarChart from "./components/BarChart";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import { Paper, IconButton, Tooltip, Typography, Chip } from "@mui/material";
import { Brightness4, Brightness7 } from "@mui/icons-material";
import logo from './logo.png';

import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

function App() {
  const URL = "http://localhost:5000/api/v2/";
  const [year, setYear] = useState(new Date().getFullYear());
  const [view, setView] = useState("Severe Storm");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setisLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const theme = createTheme({
    palette: {
      mode: darkMode ? 'dark' : 'light',
      primary: {
        main: darkMode ? '#90caf9' : '#1976d2',
      },
      secondary: {
        main: darkMode ? '#f48fb1' : '#dc004e',
      },
      background: {
        default: darkMode ? '#121212' : '#fafafa',
        paper: darkMode ? '#1e1e1e' : '#ffffff',
      },
    },
    typography: {
      allVariants: {
        fontFamily: 'Poppins',
        textTransform: 'none',
        fontSize: 16,
      },
    },
  });

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  // Transform new API format to component-compatible format
  const transformApiData = (apiData) => {
    return apiData.map(state => {
      const transformedPredictions = {};

      // Convert new format {probability: X, risk_category: Y} back to simple numbers
      Object.keys(state.predictions).forEach(key => {
        if (key === "Overall") {
          transformedPredictions["Avg"] = state.predictions[key].average_probability;
        } else if (typeof state.predictions[key] === 'object') {
          transformedPredictions[key] = state.predictions[key].probability;
        } else {
          transformedPredictions[key] = state.predictions[key];
        }
      });

      return {
        state: state.state,
        state_full: state.state_full,
        predictions: transformedPredictions,
        insights: state.insights || {}
      };
    });
  };

  const fetchData = async (inputYear) => {
    try {
      setisLoading(true);
      const response = await axios.get(
        `${URL}predictions?year=${inputYear}`
      );
      setisLoading(false);
      setYear(inputYear);

      // Transform the new API format to be compatible with existing components
      const transformedData = transformApiData(response.data.predictions);
      setData(transformedData);
      setError(null); // Reset error state if data is fetched successfully
    } catch (error) {
      console.error("API Error:", error);
      console.error("Error details:", error.response?.data || error.message);
      setError(true); // Set error message
      setisLoading(false);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div id="app" className={darkMode ? 'dark-theme' : 'light-theme'}>
        <div className="header-section">
          <div className="logo-container">
            <h1 className="app-title">🌪️ U.S. Natural Disaster Predictions</h1>
          </div>
          <div className="theme-toggle">
            <Tooltip title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}>
              <IconButton onClick={toggleDarkMode} color="inherit">
                {darkMode ? <Brightness7 /> : <Brightness4 />}
              </IconButton>
            </Tooltip>
          </div>
        </div>

        {/* Dashboard Layout */}
        <div className="dashboard-container">
          {/* Control Panel - Top */}
          <Paper className="control-panel" elevation={2}>
            <UserInput
              view={view}
              setView={setView}
              setYear={setYear}
              fetchData={fetchData}
              isLoading={isLoading}
            />
          </Paper>

          {/* Error Display */}
          {error && (
            <Paper className="error-panel" elevation={2}>
              <Alert severity="error" className="error_message">
                <AlertTitle>Connection Error</AlertTitle>
                <p>Unable to fetch predictions. Please check your connection and try again.</p>
              </Alert>
            </Paper>
          )}

          {/* Main Dashboard Content */}
          {data ? (
            <div className="dashboard-main">
              {/* Left Column - Map and Statistics */}
              <div className="dashboard-left">
                {/* Map Panel */}
                <Paper id="section-map" className="map-panel" elevation={3}>
                  <div className="panel-header">
                    <Typography variant="h6" className="panel-title">
                      🗺️ Risk Distribution Map
                    </Typography>
                    <Typography variant="body2" className="panel-subtitle">
                      {year} {view} Predictions Across US States
                    </Typography>
                  </div>
                  <div className="panel-content">
                    <Map data={data} view={view} year={year} />
                  </div>
                </Paper>

                {/* Statistics Panel */}
                <Paper className="stats-panel" elevation={3}>
                  <div className="panel-header">
                    <Typography variant="h6" className="panel-title">
                      📊 Risk Statistics
                    </Typography>
                    <Typography variant="body2" className="panel-subtitle">
                      Key insights for {year}
                    </Typography>
                  </div>
                  <div className="panel-content">
                    <div className="stats-grid">
                      {(() => {
                        const predictions = data.map(d => d.predictions[view]).filter(p => p != null);
                        const avgRisk = (predictions.reduce((a, b) => a + b, 0) / predictions.length).toFixed(1);
                        const maxRisk = Math.max(...predictions).toFixed(1);
                        const highRiskStates = predictions.filter(p => p >= 70).length;
                        const lowRiskStates = predictions.filter(p => p <= 30).length;

                        return (
                          <>
                            <div className="stat-item">
                              <div className="stat-value">{avgRisk}%</div>
                              <div className="stat-label">National Average</div>
                            </div>
                            <div className="stat-item">
                              <div className="stat-value">{maxRisk}%</div>
                              <div className="stat-label">Highest Risk</div>
                            </div>
                            <div className="stat-item">
                              <div className="stat-value">{highRiskStates}</div>
                              <div className="stat-label">High Risk States</div>
                            </div>
                            <div className="stat-item">
                              <div className="stat-value">{lowRiskStates}</div>
                              <div className="stat-label">Low Risk States</div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </Paper>

                {/* Top States Panel */}
                <Paper className="top-states-panel" elevation={3}>
                  <div className="panel-header">
                    <Typography variant="h6" className="panel-title">
                      🏆 Highest Risk States
                    </Typography>
                    <Typography variant="body2" className="panel-subtitle">
                      Top 5 states for {view}
                    </Typography>
                  </div>
                  <div className="panel-content">
                    <div className="top-states-list">
                      {data
                        .sort((a, b) => (b.predictions[view] || 0) - (a.predictions[view] || 0))
                        .slice(0, 5)
                        .map((state, index) => (
                          <div key={state.state} className="top-state-item">
                            <div className="state-rank">#{index + 1}</div>
                            <div className="state-info">
                              <div className="state-name">{state.state_full}</div>
                              <div className="state-risk">{(state.predictions[view] || 0).toFixed(1)}%</div>
                            </div>
                            <div className="risk-bar">
                              <div
                                className="risk-fill"
                                style={{ width: `${(state.predictions[view] || 0)}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </Paper>
              </div>

              {/* Right Column - Chart Only */}
              <div className="dashboard-right">
                <Paper id="section-bar" className="chart-panel" elevation={3}>
                  <div className="panel-header">
                    <Typography variant="h6" className="panel-title">
                      📈 Detailed Analysis
                    </Typography>
                    <Typography variant="body2" className="panel-subtitle">
                      State-by-state breakdown
                    </Typography>
                  </div>
                  <div className="panel-content">
                    <BarChart data={data} view={view} year={year} />
                  </div>
                </Paper>
              </div>
            </div>
          ) : (
            /* Welcome Panel */
            <Paper className="welcome-panel" elevation={2}>
              <div className="welcome-content">
                <Typography variant="h4" className="welcome-title">
                  Welcome to Disaster Predictions Dashboard
                </Typography>
                <Typography variant="body1" className="welcome-description">
                  This professional dashboard predicts natural disaster risks across US states.
                </Typography>

                <div className="disaster-types">
                  <Typography variant="h6" className="disaster-types-title">
                    Supported Disaster Types:
                  </Typography>
                  <div className="disaster-chips">
                    {["Severe Storm", "Hurricane", "Flood", "Fire", "Tornado"].map((disaster) => (
                      <Chip
                        key={disaster}
                        label={disaster}
                        variant="outlined"
                        className="disaster-chip"
                      />
                    ))}
                  </div>
                </div>

                <Alert severity="info" className="welcome-alert">
                  <AlertTitle>Get Started</AlertTitle>
                  Select a year and disaster type above to generate predictions and view the interactive dashboard.
                </Alert>

                <div className="data-source">
                  <Typography variant="caption" color="textSecondary">
                    Data Source: <a href="https://www.kaggle.com/datasets/headsortails/us-natural-disaster-declarations">
                      US Natural Disaster Declarations (Kaggle)
                    </a>
                  </Typography>
                </div>
              </div>
            </Paper>
          )}
        </div>

        {isLoading && (
          <div className="loader">
            <CircularProgress />
            <span className="loading-text">
              Loading predictions...
            </span>
          </div>
        )}
      </div>
    </ThemeProvider>
  );
}

export default App;