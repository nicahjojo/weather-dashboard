// Weather App JavaScript with Advanced Features

// DOM Elements
const searchButton = document.getElementById('search-button');
const cityInput = document.getElementById('city-input');
const currentWeatherInfo = document.getElementById('current-weather-info');
const forecastInfo = document.getElementById('forecast-info');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const spinner = document.getElementById('loading-spinner');
const errorMessage = document.getElementById('error-message');
const errorText = document.getElementById('error-text');
const errorClose = document.getElementById('error-close');
const favoritesList = document.getElementById('favorites-list');
const favoritesSection = document.getElementById('favorites-section');
const tempToggle = document.getElementById('temp-toggle');
const locationBtn = document.getElementById('location-btn');
const recentSearchesList = document.getElementById('recent-searches-list');
const recentSearchesSection = document.getElementById('recent-searches-section');
const sunTimesSection = document.getElementById('sun-times-section');
const sunTimesInfo = document.getElementById('sun-times-info');
const chartSection = document.getElementById('chart-section');
const tempChart = document.getElementById('temp-chart');

// State
let favorites = [];
let recentSearches = [];
let currentCity = 'New York';
let isCelsius = false;
let currentWeatherData = null;
let chartInstance = null;

// ========== Temperature Unit Toggle ==========
function initTempUnit() {
    const savedUnit = localStorage.getItem('tempUnit') || 'fahrenheit';
    isCelsius = savedUnit === 'celsius';
    updateTempToggleDisplay();
}

function updateTempToggleDisplay() {
    tempToggle.textContent = isCelsius ? '°F' : '°C';
    tempToggle.title = `Switch to ${isCelsius ? 'Fahrenheit' : 'Celsius'}`;
}

tempToggle.addEventListener('click', () => {
    isCelsius = !isCelsius;
    localStorage.setItem('tempUnit', isCelsius ? 'celsius' : 'fahrenheit');
    updateTempToggleDisplay();
    // Refresh current weather if available
    if (currentWeatherData) {
        displayCurrentWeather(currentWeatherData.current, currentWeatherData.name, currentWeatherData.country, currentWeatherData.timezone);
        displayForecast(currentWeatherData.daily);
    }
});

function convertTemp(celsius) {
    return isCelsius ? celsius : (celsius * 9/5) + 32;
}

function getTempUnit() {
    return isCelsius ? '°C' : '°F';
}

// ========== Geolocation ==========
locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        showSpinner();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                getWeatherByCoordinates(latitude, longitude);
            },
            (error) => {
                hideSpinner();
                showError('Unable to access your location. Please enable location services.');
            }
        );
    } else {
        showError('Geolocation is not supported by your browser.');
    }
});

async function getWeatherByCoordinates(latitude, longitude) {
    try {
        // Get city name from coordinates using reverse geocoding
        const geoResponse = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
        );
        const geoData = await geoResponse.json();
        const cityName = geoData.address.city || geoData.address.town || geoData.address.county || 'Current Location';
        
        // Fetch weather data
        const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&temperature_unit=celsius&timezone=auto`
        );
        
        if (!weatherResponse.ok) throw new Error('Weather API error');
        
        const weatherData = await weatherResponse.json();
        
        displayCurrentWeather(weatherData.current, cityName, '', weatherData.timezone);
        displayForecast(weatherData.daily);
        displaySunTimes(weatherData.daily);
        displayTemperatureChart(weatherData.daily);
        addRecentSearch(cityName);
        hideSpinner();
        
    } catch (error) {
        console.error('Error:', error);
        hideSpinner();
        showError('Failed to fetch weather data. Please try again.');
    }
}

// ========== Recent Searches ==========
function loadRecentSearches() {
    const saved = localStorage.getItem('recentSearches');
    recentSearches = saved ? JSON.parse(saved) : [];
    displayRecentSearches();
}

function saveRecentSearches() {
    localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
}

function addRecentSearch(cityName) {
    // Remove duplicates and add to the beginning
    recentSearches = recentSearches.filter(city => city !== cityName);
    recentSearches.unshift(cityName);
    // Keep only last 5 searches
    recentSearches = recentSearches.slice(0, 5);
    saveRecentSearches();
    displayRecentSearches();
}

function displayRecentSearches() {
    recentSearchesList.innerHTML = '';
    
    if (recentSearches.length === 0) {
        recentSearchesSection.classList.add('hidden');
        return;
    }
    
    recentSearchesSection.classList.remove('hidden');
    
    recentSearches.forEach(city => {
        const btn = document.createElement('button');
        btn.className = 'recent-search-btn';
        btn.textContent = city;
        btn.addEventListener('click', () => {
            cityInput.value = city;
            getWeather(city);
        });
        recentSearchesList.appendChild(btn);
    });
}

// ========== Dark Mode ==========
function initDarkMode() {
    const isDarkMode = localStorage.getItem('darkMode') === 'true';
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        darkModeToggle.textContent = '☀️';
    }
}

darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDarkMode);
    darkModeToggle.textContent = isDarkMode ? '☀️' : '🌙';
});

// ========== Loading Spinner ==========
function showSpinner() {
    spinner.classList.remove('hidden');
}

function hideSpinner() {
    spinner.classList.add('hidden');
}

// ========== Error Handling ==========
function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove('hidden');
    hideSpinner();
}

function hideError() {
    errorMessage.classList.add('hidden');
}

errorClose.addEventListener('click', hideError);

// ========== Favorites ==========
function loadFavorites() {
    const saved = localStorage.getItem('weatherFavorites');
    favorites = saved ? JSON.parse(saved) : [];
    displayFavorites();
}

function saveFavorites() {
    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
}

function addFavorite(cityName) {
    if (!favorites.includes(cityName)) {
        favorites.push(cityName);
        saveFavorites();
        displayFavorites();
    }
}

function removeFavorite(cityName) {
    favorites = favorites.filter(city => city !== cityName);
    saveFavorites();
    displayFavorites();
}

function displayFavorites() {
    favoritesList.innerHTML = '';
    
    if (favorites.length === 0) {
        favoritesList.innerHTML = '<span class="empty-favorites">No favorite cities yet</span>';
        return;
    }
    
    favorites.forEach(city => {
        const btn = document.createElement('button');
        btn.className = 'favorite-btn';
        btn.innerHTML = `
            <span>${city}</span>
            <button class="favorite-btn-remove">✕</button>
        `;
        
        btn.addEventListener('click', (e) => {
            if (!e.target.classList.contains('favorite-btn-remove')) {
                cityInput.value = city;
                getWeather(city);
            }
        });
        
        btn.querySelector('.favorite-btn-remove').addEventListener('click', (e) => {
            e.stopPropagation();
            removeFavorite(city);
        });
        
        favoritesList.appendChild(btn);
    });
}

// ========== Weather Functions ==========
// Event listeners
searchButton.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        getWeather(city);
    } else {
        showError('Please enter a city name');
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchButton.click();
    }
});

// Fetch weather data
async function getWeather(city) {
    hideError();
    showSpinner();
    
    try {
        // Get coordinates from city name
        const geoResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`
        );
        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            showError(`City "${city}" not found. Please try another city.`);
            return;
        }

        const { latitude, longitude, name, country } = geoData.results[0];
        currentCity = name;

        // Fetch weather data with celsius (we'll convert if needed)
        const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&temperature_unit=celsius&timezone=auto`
        );
        
        if (!weatherResponse.ok) throw new Error('Weather API error');
        
        const weatherData = await weatherResponse.json();

        // Store data for future conversions
        currentWeatherData = {
            current: weatherData.current,
            daily: weatherData.daily,
            name: name,
            country: country,
            timezone: weatherData.timezone
        };

        displayCurrentWeather(weatherData.current, name, country, weatherData.timezone);
        displayForecast(weatherData.daily);
        displaySunTimes(weatherData.daily);
        displayTemperatureChart(weatherData.daily);
        addRecentSearch(name);
        cityInput.value = '';
        hideSpinner();

    } catch (error) {
        console.error('Error:', error);
        hideSpinner();
        showError('Failed to fetch weather data. Please check your connection and try again.');
    }
}

// Display current weather
function displayCurrentWeather(current, city, country, timezone = '') {
    const icon = getWeatherIcon(current.weather_code);
    const condition = getWeatherCondition(current.weather_code);
    const tempCelsius = current.temperature_2m;
    const temp = Math.round(convertTemp(tempCelsius));
    const windKmh = current.wind_speed_10m;
    const wind = Math.round(isCelsius ? windKmh : windKmh * 0.621371); // Convert km/h to mph
    const windUnit = isCelsius ? 'km/h' : 'mph';
    const humidity = current.relative_humidity_2m;
    
    const isFavorite = favorites.includes(city);
    
    currentWeatherInfo.innerHTML = `
        <div class="current-weather-container">
            <div class="weather-header">
                <div class="city-info">
                    <h2>${city}${country ? ', ' + country : ''}</h2>
                    <button 
                        class="favorite-star" 
                        onclick="toggleFavorite('${city}')"
                        style="background: none; border: none; font-size: 1.5em; cursor: pointer; margin-top: 5px;"
                    >
                        ${isFavorite ? '⭐' : '☆'}
                    </button>
                </div>
                <div class="weather-icon-large">${icon}</div>
            </div>
            
            <div class="weather-main">
                <div class="temp-section">
                    <div class="temperature">${temp}${getTempUnit()}</div>
                    <div class="condition-text">${condition}</div>
                </div>
            </div>
            
            <div class="weather-details">
                <div class="detail-item">
                    <span class="detail-label">💧 Humidity</span>
                    <span class="detail-value">${humidity}%</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">💨 Wind Speed</span>
                    <span class="detail-value">${wind} ${windUnit}</span>
                </div>
            </div>
        </div>
    `;
}

function toggleFavorite(cityName) {
    if (favorites.includes(cityName)) {
        removeFavorite(cityName);
    } else {
        addFavorite(cityName);
    }
    // Refresh current weather display
    const weatherContainer = document.querySelector('.current-weather-container .weather-header .favorite-star');
    if (weatherContainer) {
        weatherContainer.textContent = favorites.includes(cityName) ? '⭐' : '☆';
    }
}

// Display 5-day forecast
function displayForecast(daily) {
    forecastInfo.innerHTML = '';
    
    const forecastContainer = document.createElement('div');
    const isDarkMode = document.body.classList.contains('dark-mode');
    const bgColor = isDarkMode ? '#1a1a1a' : '#2d3748';
    const textColor = isDarkMode ? '#e0e0e0' : '#ffffff';
    
    forecastContainer.style.cssText = `
        background: ${bgColor}; 
        border-radius: 20px; 
        padding: 20px; 
        color: ${textColor};
        transition: background 0.3s ease;
    `;
    
    // Add heading
    const heading = document.createElement('h3');
    heading.textContent = '5-Day Forecast';
    heading.style.cssText = 'margin-bottom: 15px; font-size: 1.1em;';
    forecastContainer.appendChild(heading);
    
    for (let i = 0; i < 5; i++) {
        const date = new Date(daily.time[i]);
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        const condition = getWeatherCondition(daily.weather_code[i]);
        const icon = getWeatherIcon(daily.weather_code[i]);
        const tempCelsius = daily.temperature_2m_max[i];
        const temp = Math.round(convertTemp(tempCelsius));

        const row = document.createElement('div');
        row.style.cssText = `
            display: flex; 
            justify-content: space-between; 
            align-items: center; 
            padding: 12px 0; 
            border-bottom: 1px solid rgba(255,255,255,0.1);
        `;
        row.innerHTML = `
            <span style="font-size: 0.95em; min-width: 80px;">${day}</span>
            <span style="font-size: 1.3em;">${icon}</span>
            <span style="color: ${isDarkMode ? '#b0b0b0' : '#a0aec0'}; flex: 1;">${condition}</span>
            <span style="font-weight: bold; min-width: 50px; text-align: right;">${temp}${getTempUnit()}</span>
        `;
        forecastContainer.appendChild(row);
    }
    
    forecastInfo.appendChild(forecastContainer);
}

// Display Sunrise & Sunset Times
function displaySunTimes(daily) {
    const sunrise = new Date(daily.sunrise[0]);
    const sunset = new Date(daily.sunset[0]);
    
    const sunriseTime = sunrise.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const sunsetTime = sunset.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    sunTimesInfo.innerHTML = `
        <div class="sun-time-item">
            <div class="sun-time-icon">🌅</div>
            <div class="sun-time-details">
                <h4>Sunrise</h4>
                <p>${sunriseTime}</p>
            </div>
        </div>
        <div class="sun-time-item">
            <div class="sun-time-icon">🌇</div>
            <div class="sun-time-details">
                <h4>Sunset</h4>
                <p>${sunsetTime}</p>
            </div>
        </div>
    `;
    sunTimesSection.classList.remove('hidden');
}

// Display Temperature Chart
function displayTemperatureChart(daily) {
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js not loaded');
        chartSection.classList.add('hidden');
        return;
    }

    try {
        const temperatures = daily.temperature_2m_max.slice(0, 7).map(temp => Math.round(convertTemp(temp)));
        const labels = daily.time.slice(0, 7).map(date => {
            const d = new Date(date);
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        
        // Destroy existing chart if it exists
        if (chartInstance) {
            chartInstance.destroy();
        }
        
        const ctx = tempChart.getContext('2d');
        const isDarkMode = document.body.classList.contains('dark-mode');
        const textColor = isDarkMode ? '#f0f0f0' : '#333';
        
        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: `Temperature (${getTempUnit()})`,
                    data: temperatures,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointHoverRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        labels: {
                            color: textColor,
                            usePointStyle: true,
                            padding: 20
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        ticks: {
                            color: textColor,
                            callback: function(value) {
                                return value + getTempUnit();
                            }
                        },
                        grid: {
                            color: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    x: {
                        ticks: {
                            color: textColor
                        },
                        grid: {
                            color: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                }
            }
        });
        
        chartSection.classList.remove('hidden');
    } catch (error) {
        console.error('Error creating chart:', error);
        chartSection.classList.add('hidden');
    }
}
function getWeatherIcon(code) {
    const icons = {
        0: '☀️',
        1: '🌤️',
        2: '⛅',
        3: '☁️',
        45: '🌫️',
        48: '🌫️',
        51: '🌧️',
        53: '🌧️',
        55: '🌧️',
        61: '🌧️',
        63: '🌧️',
        65: '⛈️',
        71: '🌨️',
        73: '🌨️',
        75: '🌨️',
        77: '🌨️',
        80: '🌧️',
        81: '🌧️',
        82: '⛈️',
        85: '🌨️',
        86: '🌨️',
        95: '⛈️',
        96: '⛈️',
        99: '⛈️'
    };
    return icons[code] || '❓';
}

// Get weather condition text
function getWeatherCondition(code) {
    const conditions = {
        0: 'Clear Sky',
        1: 'Mainly Clear',
        2: 'Partly Cloudy',
        3: 'Overcast',
        45: 'Foggy',
        48: 'Foggy',
        51: 'Light Drizzle',
        53: 'Moderate Drizzle',
        55: 'Dense Drizzle',
        61: 'Slight Rain',
        63: 'Moderate Rain',
        65: 'Heavy Rain',
        71: 'Slight Snow',
        73: 'Moderate Snow',
        75: 'Heavy Snow',
        77: 'Snow Grains',
        80: 'Rain Showers',
        81: 'Rain Showers',
        82: 'Violent Rain Showers',
        85: 'Snow Showers',
        86: 'Heavy Snow Showers',
        95: 'Thunderstorm',
        96: 'Thunderstorm with Hail',
        99: 'Thunderstorm with Hail'
    };
    return conditions[code] || 'Unknown';
}

// Convert WMO weather codes to descriptions (for forecast)
function getWeatherDescription(code) {
    const icon = getWeatherIcon(code);
    const condition = getWeatherCondition(code);
    return `${icon} ${condition}`;
}

// ========== Initialization ==========
window.addEventListener('load', () => {
    initDarkMode();
    initTempUnit();
    loadFavorites();
    loadRecentSearches();
    getWeather('New York');
});
