import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import { useState } from 'react';
import { Paper, Chip, Slider, Typography, Box, Divider, IconButton, Tooltip } from '@mui/material';
import { PlayArrow, TrendingUp, Schedule, Info } from '@mui/icons-material';
import '../App.css'

const UserInput = ({view, setView, fetchData, isLoading}) => {
    const currentYear = new Date().getFullYear();
    const [input, setInput] = useState("");
    const [sliderYear, setSliderYear] = useState(currentYear + 5);
    const [errorMessage, setErrorMessage] = useState("");
    const [validationStatus, setValidationStatus] = useState(""); // "valid", "invalid", ""
    
    // Quick year options
    const quickYears = [
        { year: currentYear + 1, label: "Next Year" },
        { year: currentYear + 5, label: "2030" },
        { year: currentYear + 10, label: "2035" },
        { year: currentYear + 25, label: "2050" }
    ];

    const validateYear = (yearValue) => {
        const year = parseInt(yearValue);
        if (!yearValue || yearValue === "") {
            setValidationStatus("");
            setErrorMessage("");
            return false;
        }
        
        if (!/^\d{4}$/.test(yearValue)) {
            setValidationStatus("invalid");
            setErrorMessage("Please enter a 4-digit year");
            return false;
        }
        
        if (year < currentYear || year > 2200) {
            setValidationStatus("invalid");
            setErrorMessage(`Year must be between ${currentYear} and 2200`);
            return false;
        }
        
        setValidationStatus("valid");
        setErrorMessage("");
        return true;
    };

    const handleUserInput = (event) => {
        const value = event.target.value;
        setInput(value);
        validateYear(value);
    }

    const handleSliderChange = (event, newValue) => {
        setSliderYear(newValue);
        setInput(newValue.toString());
        validateYear(newValue.toString());
    };

    const handleQuickYear = (year) => {
        setInput(year.toString());
        setSliderYear(year);
        validateYear(year.toString());
    };

    const handleView = (event) => {
        setView(event.target.value);
    }

    const handlePredict = () => {
        if (validateYear(input)) {
            fetchData(parseInt(input));
            // Keep the input value for reference
        }
    }

    const handleSliderPredict = () => {
        setInput(sliderYear.toString());
        if (validateYear(sliderYear.toString())) {
            fetchData(sliderYear);
        }
    };

    return (
        <Paper className="enhanced-user-input" elevation={3}>
            {/* Header Section */}
            <Box className="input-header">
                <Typography variant="h6" className="input-title">
                    🔮 Disaster Prediction Settings
                </Typography>
                <Tooltip title="Configure your prediction parameters">
                    <IconButton size="small">
                        <Info fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Box>
            
            <Divider sx={{ margin: "16px 0" }} />
            
            {/* Main Input Section */}
            <Box className="input-main">
                {/* Year Input Methods */}
                <Box className="year-section">
                    <Typography variant="subtitle2" className="section-label">
                        📅 Select Prediction Year
                    </Typography>
                    
                    {/* Quick Year Buttons */}
                    <Box className="quick-years">
                        {quickYears.map((item) => (
                            <Chip
                                key={item.year}
                                label={item.label}
                                variant={input == item.year ? "filled" : "outlined"}
                                color={input == item.year ? "primary" : "default"}
                                onClick={() => handleQuickYear(item.year)}
                                icon={<Schedule />}
                                className="quick-year-chip"
                            />
                        ))}
                    </Box>
                    
                    {/* Year Slider */}
                    <Box className="year-slider-section">
                        <Typography variant="body2" className="slider-label">
                            Year Slider: {sliderYear}
                        </Typography>
                        <Box className="slider-container">
                            <Slider
                                value={sliderYear}
                                onChange={handleSliderChange}
                                min={currentYear}
                                max={2100}
                                step={1}
                                marks={[
                                    { value: currentYear, label: currentYear.toString() },
                                    { value: currentYear + 25, label: (currentYear + 25).toString() },
                                    { value: currentYear + 50, label: (currentYear + 50).toString() },
                                    { value: 2100, label: "2100" }
                                ]}
                                valueLabelDisplay="auto"
                                className="year-slider"
                            />
                            <Button
                                size="small"
                                variant="outlined"
                                onClick={handleSliderPredict}
                                disabled={isLoading}
                                startIcon={<TrendingUp />}
                                className="slider-predict-btn"
                            >
                                Use {sliderYear}
                            </Button>
                        </Box>
                    </Box>
                    
                    {/* Manual Year Input */}
                    <Box className="manual-input">
                        <TextField 
                            size='small'
                            label="Or Enter Year Manually"
                            value={input}
                            error={validationStatus === "invalid"}
                            onChange={handleUserInput}
                            helperText={errorMessage || `Range: ${currentYear} - 2200`}
                            className="year-input-field"
                            color={validationStatus === "valid" ? "success" : "primary"}
                        />
                    </Box>
                </Box>
                
                <Divider orientation="vertical" flexItem sx={{ margin: "0 24px" }} />
                
                {/* Disaster Selection */}
                <Box className="disaster-section">
                    <Typography variant="subtitle2" className="section-label">
                        🌪️ Disaster Type
                    </Typography>
                    
                    <FormControl className='disaster-select' size='small' fullWidth>
                        <InputLabel>Select Disaster Type</InputLabel>
                        <Select
                            value={view}
                            label="Select Disaster Type"
                            onChange={handleView}
                        >
                            <MenuItem value={"Severe Storm"}>⛈️ Severe Storm</MenuItem>
                            <MenuItem value={"Hurricane"}>🌀 Hurricane</MenuItem>
                            <MenuItem value={"Flood"}>🌊 Flood</MenuItem>
                            <MenuItem value={"Fire"}>🔥 Fire</MenuItem>
                            <MenuItem value={"Tornado"}>🌪️ Tornado</MenuItem>
                        </Select>
                    </FormControl>
                    
                    {/* Current Selection Display */}
                    <Box className="current-selection">
                        <Typography variant="body2" color="textSecondary">
                            Current Selection:
                        </Typography>
                        <Chip 
                            label={view} 
                            color="secondary" 
                            size="small"
                            className="selection-chip"
                        />
                    </Box>
                </Box>
            </Box>
            
            <Divider sx={{ margin: "16px 0" }} />
            
            {/* Action Section */}
            <Box className="action-section">
                <Button 
                    disabled={isLoading || validationStatus !== "valid"}
                    variant="contained" 
                    size="large"
                    onClick={handlePredict}
                    startIcon={<PlayArrow />}
                    className="predict-button"
                >
                    {isLoading ? "Generating Predictions..." : "Generate Predictions"}
                </Button>
                
                <Box className="navigation-buttons">
                    <Button href="#section-map" variant="text" size="small">
                        📍 View Map
                    </Button>
                    <Button href="#section-bar" variant="text" size="small">
                        📊 View Chart
                    </Button>
                </Box>
            </Box>
        </Paper>
    )
}

export default UserInput;