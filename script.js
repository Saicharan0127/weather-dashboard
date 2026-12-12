/**
 * SkyPulse Real-Time Weather Dashboard
 * Demonstrates:
 *  - Asynchronous JavaScript (fetch, Promises, async/await, try/catch/finally)
 *  - RESTful API integration (Open-Meteo Geocoding + Forecast APIs)
 *  - Comprehensive HTTP, JSON, network, and empty/invalid city error handling
 *  - Dynamic DOM manipulation using textContent (no unsafe innerHTML)
 *  - LocalStorage persistence for recent cities, temperature unit, and theme
 */

"use strict";

const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_API = "https://api.open-meteo.com/v1/forecast";

const DEFAULT_CITY = "Hyderabad";
const MAX_RECENT_CITIES = 6;
const STORAGE_KEYS = {
  RECENT: "skypulse_recent_cities_v1",
  UNIT: "skypulse_temp_unit_v1",
  THEME: "skypulse_theme_v1",
};

/* ==========================================================================
   Application State
   ========================================================================== */
const state = {
  unit: "C", // "C" | "F"
  isLoading: false,
  lastCityQuery: DEFAULT_CITY,
  recentCities: [],
  currentWeatherData: null, // Holds raw API values in Celsius for instant unit toggle
};

/* ==========================================================================
   DOM References
   ========================================================================== */
const currentDateEl = document.getElementById("current-date");
const unitToggleBtn = document.getElementById("unit-toggle");
const unitLabelEl = document.getElementById("unit-label");
const themeToggleBtn = document.getElementById("theme-toggle");
const themeLabelEl = document.getElementById("theme-label");

const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const recentListEl = document.getElementById("recent-list");

const loadingStateEl = document.getElementById("loading-state");
const loadingMessageEl = document.getElementById("loading-message");
const errorStateEl = document.getElementById("error-state");
const errorMessageEl = document.getElementById("error-message");
const retryBtn = document.getElementById("retry-btn");
const dashboardEl = document.getElementById("weather-dashboard");

const weatherCodeBadgeEl = document.getElementById("weather-code-badge");
const cityNameEl = document.getElementById("city-name");
const countryNameEl = document.getElementById("country-name");
const observationDayEl = document.getElementById("observation-day");
const weatherIconEl = document.getElementById("weather-icon");
const temperatureValueEl = document.getElementById("temperature-value");
const temperatureUnitEl = document.getElementById("temperature-unit");
const weatherConditionEl = document.getElementById("weather-condition");
const feelsLikeInlineEl = document.getElementById("feels-like-inline");

const humidityValueEl = document.getElementById("humidity-value");
const windSpeedValueEl = document.getElementById("wind-speed-value");
const windDirectionValueEl = document.getElementById("wind-direction-value");
const apparentTempValueEl = document.getElementById("apparent-temp-value");

const locationCoordsEl = document.getElementById("location-coords");
const lastUpdatedEl = document.getElementById("last-updated");
const refreshBtn = document.getElementById("refresh-btn");

/* ==========================================================================
   WMO Weather Code Lookup Table
   ========================================================================== */
const WMO_WEATHER_MAP = {
  0: { label: "Clear Sky", icon: "clear.svg", theme: "clear" },
  1: { label: "Mainly Clear", icon: "mainly-clear.svg", theme: "mainly-clear" },
  2: { label: "Partly Cloudy", icon: "partly-cloudy.svg", theme: "partly-cloudy" },
  3: { label: "Overcast / Cloudy", icon: "cloudy.svg", theme: "cloudy" },
  45: { label: "Fog", icon: "fog.svg", theme: "fog" },
  48: { label: "Depositing Rime Fog", icon: "fog.svg", theme: "fog" },
  51: { label: "Light Drizzle", icon: "drizzle.svg", theme: "drizzle" },
  53: { label: "Moderate Drizzle", icon: "drizzle.svg", theme: "drizzle" },
  55: { label: "Dense Drizzle", icon: "drizzle.svg", theme: "drizzle" },
  56: { label: "Light Freezing Drizzle", icon: "drizzle.svg", theme: "drizzle" },
  57: { label: "Dense Freezing Drizzle", icon: "drizzle.svg", theme: "drizzle" },
  61: { label: "Slight Rain", icon: "rain.svg", theme: "rain" },
  63: { label: "Moderate Rain", icon: "rain.svg", theme: "rain" },
  65: { label: "Heavy Rain", icon: "rain.svg", theme: "rain" },
  66: { label: "Light Freezing Rain", icon: "rain.svg", theme: "rain" },
  67: { label: "Heavy Freezing Rain", icon: "rain.svg", theme: "rain" },
  71: { label: "Slight Snowfall", icon: "snow.svg", theme: "snow" },
  73: { label: "Moderate Snowfall", icon: "snow.svg", theme: "snow" },
  75: { label: "Heavy Snowfall", icon: "snow.svg", theme: "snow" },
  77: { label: "Snow Grains", icon: "snow.svg", theme: "snow" },
  80: { label: "Slight Rain Showers", icon: "rain.svg", theme: "rain" },
  81: { label: "Moderate Rain Showers", icon: "rain.svg", theme: "rain" },
  82: { label: "Violent Rain Showers", icon: "rain.svg", theme: "rain" },
  85: { label: "Slight Snow Showers", icon: "snow.svg", theme: "snow" },
  86: { label: "Heavy Snow Showers", icon: "snow.svg", theme: "snow" },
  95: { label: "Thunderstorm", icon: "thunderstorm.svg", theme: "thunderstorm" },
  96: { label: "Thunderstorm with Slight Hail", icon: "thunderstorm.svg", theme: "thunderstorm" },
  99: { label: "Thunderstorm with Heavy Hail", icon: "thunderstorm.svg", theme: "thunderstorm" },
};

function describeWeatherCode(code) {
  return (
    WMO_WEATHER_MAP[code] || {
      label: "Cloudy Conditions",
      icon: "cloudy.svg",
      theme: "cloudy",
    }
  );
}

/* ==========================================================================
   Helper Functions (Formatting, Unit & Direction Conversion)
   ========================================================================== */
function formatTemperature(celsiusValue, unit) {
  const numeric = Number(celsiusValue);
  if (unit === "F") {
    return ((numeric * 9) / 5 + 32).toFixed(1);
  }
  return numeric.toFixed(1);
}

function getCompassDirection(degrees) {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round((((Number(degrees) % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

function formatDayAndDate(dateObj = new Date()) {
  return dateObj.toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatTime(dateObj = new Date()) {
  return dateObj.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/* ==========================================================================
   UI State Helpers
   ========================================================================== */
function setLoadingState(loading, cityLabel = "") {
  state.isLoading = loading;
  searchBtn.disabled = loading;
  refreshBtn.disabled = loading;

  if (loading) {
    loadingMessageEl.textContent = cityLabel
      ? `Fetching live weather for ${cityLabel}...`
      : "Fetching real-time weather data...";
    loadingStateEl.hidden = false;
    errorStateEl.hidden = true;
    dashboardEl.hidden = true;
  } else {
    loadingStateEl.hidden = true;
  }
}

function showErrorState(message, allowRetry = true) {
  errorMessageEl.textContent = message;
  retryBtn.hidden = !allowRetry;
  errorStateEl.hidden = false;
  dashboardEl.hidden = true;
}

/* ==========================================================================
   LocalStorage Persistence (Recent Cities, Unit, Theme)
   ========================================================================== */
function loadRecentCities() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.RECENT);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((c) => typeof c === "string" && c.trim().length > 0)
      : [];
  } catch (err) {
    console.error("Failed to read recent cities:", err);
    return [];
  }
}

function saveRecentCity(cityName) {
  const cleaned = cityName.trim();
  const filtered = state.recentCities.filter(
    (item) => item.toLowerCase() !== cleaned.toLowerCase()
  );
  state.recentCities = [cleaned, ...filtered].slice(0, MAX_RECENT_CITIES);
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.RECENT,
      JSON.stringify(state.recentCities)
    );
  } catch (err) {
    console.error("Failed to save recent cities:", err);
  }
  renderRecentCities();
}

function renderRecentCities() {
  recentListEl.textContent = "";
  const citiesToShow = state.recentCities.length > 0
    ? state.recentCities
    : ["Hyderabad", "Vijayawada", "Delhi", "London"];

  citiesToShow.forEach((city) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "recent-chip";
    btn.dataset.city = city;
    btn.textContent = city;
    btn.setAttribute("aria-label", `Load weather for ${city}`);
    li.appendChild(btn);
    recentListEl.appendChild(li);
  });
}

function applyTemperatureUnit(unit) {
  state.unit = unit === "F" ? "F" : "C";
  const isFahrenheit = state.unit === "F";
  unitToggleBtn.setAttribute("aria-pressed", String(isFahrenheit));
  unitToggleBtn.setAttribute(
    "aria-label",
    isFahrenheit ? "Switch temperature unit to Celsius" : "Switch temperature unit to Fahrenheit"
  );
  unitLabelEl.textContent = isFahrenheit ? "Showing °F (Switch to °C)" : "Showing °C (Switch to °F)";

  try {
    window.localStorage.setItem(STORAGE_KEYS.UNIT, state.unit);
  } catch (err) {
    console.error("Unable to save temperature unit:", err);
  }

  if (state.currentWeatherData) {
    renderWeatherDashboard(state.currentWeatherData);
  }
}

function applyTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  const isDark = next === "dark";
  themeToggleBtn.setAttribute("aria-pressed", String(isDark));
  themeToggleBtn.setAttribute(
    "aria-label",
    isDark ? "Switch to light theme" : "Switch to dark theme"
  );
  themeLabelEl.textContent = isDark ? "Light Mode" : "Dark Mode";
  try {
    window.localStorage.setItem(STORAGE_KEYS.THEME, next);
  } catch (err) {
    console.error("Unable to save theme:", err);
  }
}

/* ==========================================================================
   REST API Functions (async / await + fetch + validation)
   ========================================================================== */

/**
 * Resolve a city name into geographic coordinates using Open-Meteo Geocoding API.
 * @param {string} city
 * @returns {Promise<{name: string, country: string, admin1: string, latitude: number, longitude: number, timezone: string}>}
 */
async function getCoordinates(city) {
  const url = `${GEOCODING_API}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  let response;

  try {
    response = await fetch(url);
  } catch (networkErr) {
    throw new Error(
      "Network connection failed while looking up the city. Please check your internet connection."
    );
  }

  if (!response.ok) {
    throw new Error(`Geocoding service error (HTTP ${response.status}). Please try again.`);
  }

  let data;
  try {
    data = await response.json();
  } catch (jsonErr) {
    throw new Error("Received invalid JSON from the geocoding service.");
  }

  if (!data || !Array.isArray(data.results) || data.results.length === 0) {
    throw new Error(`City "${city}" was not found. Please check the spelling and try another city.`);
  }

  const place = data.results[0];
  if (typeof place.latitude !== "number" || typeof place.longitude !== "number") {
    throw new Error("Location coordinates are missing from the geocoding response.");
  }

  return {
    name: place.name,
    country: place.country || place.country_code || "Unknown Country",
    admin1: place.admin1 || "",
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: place.timezone || "auto",
  };
}

/**
 * Fetch current weather conditions for given coordinates using Open-Meteo Forecast API.
 * @param {number} latitude
 * @param {number} longitude
 * @returns {Promise<object>}
 */
async function getWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m",
    timezone: "auto",
  });
  const url = `${FORECAST_API}?${params.toString()}`;
  let response;

  try {
    response = await fetch(url);
  } catch (networkErr) {
    throw new Error(
      "Network connection failed while fetching weather forecast. Please check your internet connection."
    );
  }

  if (!response.ok) {
    throw new Error(`Weather API returned HTTP ${response.status}. Please try again shortly.`);
  }

  let data;
  try {
    data = await response.json();
  } catch (jsonErr) {
    throw new Error("Received invalid JSON from the weather forecast service.");
  }

  if (!data || !data.current) {
    throw new Error("Current weather data is missing from the API response.");
  }

  const c = data.current;
  const requiredFields = [
    "temperature_2m",
    "apparent_temperature",
    "relative_humidity_2m",
    "wind_speed_10m",
    "wind_direction_10m",
    "weather_code",
  ];
  for (const field of requiredFields) {
    if (c[field] === undefined || c[field] === null) {
      throw new Error(`Incomplete weather data received (missing ${field}).`);
    }
  }

  return {
    temperatureC: c.temperature_2m,
    apparentTemperatureC: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    windSpeed: c.wind_speed_10m,
    windDirection: c.wind_direction_10m,
    weatherCode: c.weather_code,
    observationTime: c.time,
    timezone: data.timezone || "",
    timezoneAbbreviation: data.timezone_abbreviation || "",
  };
}

/**
 * Render fetched location + weather payload into the DOM safely using textContent.
 * @param {object} payload
 */
function renderWeatherDashboard(payload) {
  const { location, weather, fetchedAt } = payload;
  const descriptor = describeWeatherCode(weather.weatherCode);
  const unitSymbol = state.unit === "F" ? "°F" : "°C";

  document.body.setAttribute("data-weather-theme", descriptor.theme);

  weatherCodeBadgeEl.textContent = `WMO ${weather.weatherCode}`;
  cityNameEl.textContent = location.name;
  countryNameEl.textContent = location.admin1
    ? `${location.admin1}, ${location.country}`
    : location.country;

  observationDayEl.textContent = formatDayAndDate(fetchedAt);
  weatherIconEl.src = `assets/icons/${descriptor.icon}`;
  weatherIconEl.alt = `${descriptor.label} weather icon`;

  temperatureValueEl.textContent = formatTemperature(weather.temperatureC, state.unit);
  temperatureUnitEl.textContent = unitSymbol;
  weatherConditionEl.textContent = descriptor.label;

  const apparentFormatted = formatTemperature(weather.apparentTemperatureC, state.unit);
  feelsLikeInlineEl.textContent = `Feels like ${apparentFormatted}${unitSymbol}`;

  humidityValueEl.textContent = `${weather.humidity}%`;
  windSpeedValueEl.textContent = `${Number(weather.windSpeed).toFixed(1)} km/h`;
  windDirectionValueEl.textContent = `${Math.round(weather.windDirection)}° (${getCompassDirection(
    weather.windDirection
  )})`;
  apparentTempValueEl.textContent = `${apparentFormatted}${unitSymbol}`;

  const tzLabel = weather.timezoneAbbreviation ? ` (${weather.timezoneAbbreviation})` : "";
  locationCoordsEl.textContent = `${location.name}, ${location.country} — ${location.latitude.toFixed(
    2
  )}°, ${location.longitude.toFixed(2)}°${tzLabel}`;
  lastUpdatedEl.textContent = formatTime(fetchedAt);

  errorStateEl.hidden = true;
  dashboardEl.hidden = false;
}

/**
 * Orchestrate geocoding -> forecast fetch -> state update -> DOM rendering.
 * @param {string} rawCity
 */
async function searchWeather(rawCity) {
  const city = rawCity.trim();

  if (!city) {
    cityInput.setAttribute("aria-invalid", "true");
    showErrorState("Please enter a city name before searching.", false);
    cityInput.focus();
    return;
  }

  if (state.isLoading) {
    return;
  }

  cityInput.removeAttribute("aria-invalid");
  state.lastCityQuery = city;
  setLoadingState(true, city);

  try {
    const location = await getCoordinates(city);
    const weather = await getWeather(location.latitude, location.longitude);

    const payload = {
      location,
      weather,
      fetchedAt: new Date(),
    };

    state.currentWeatherData = payload;
    saveRecentCity(location.name);
    renderWeatherDashboard(payload);
  } catch (error) {
    console.error("Weather lookup error:", error);
    showErrorState(
      error.message || "An unexpected error occurred while loading weather data.",
      true
    );
  } finally {
    setLoadingState(false);
  }
}

/* ==========================================================================
   Event Binding & Initialization
   ========================================================================== */
function bindEvents() {
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    searchWeather(cityInput.value);
  });

  cityInput.addEventListener("input", () => {
    if (cityInput.getAttribute("aria-invalid") === "true" && cityInput.value.trim()) {
      cityInput.removeAttribute("aria-invalid");
    }
  });

  // Event delegation on recent searches list
  recentListEl.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-city]");
    if (!chip || state.isLoading) return;
    const city = chip.dataset.city;
    cityInput.value = city;
    searchWeather(city);
  });

  unitToggleBtn.addEventListener("click", () => {
    applyTemperatureUnit(state.unit === "C" ? "F" : "C");
  });

  themeToggleBtn.addEventListener("click", () => {
    const currentTheme =
      document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(currentTheme === "dark" ? "light" : "dark");
  });

  refreshBtn.addEventListener("click", () => {
    const cityToRefresh = state.currentWeatherData
      ? state.currentWeatherData.location.name
      : state.lastCityQuery;
    searchWeather(cityToRefresh);
  });

  retryBtn.addEventListener("click", () => {
    searchWeather(state.lastCityQuery || DEFAULT_CITY);
  });
}

/**
 * Initialize preferences, recent history, current date, and default city weather.
 */
async function initializeApp() {
  currentDateEl.textContent = formatDayAndDate(new Date());

  const savedTheme = window.localStorage.getItem(STORAGE_KEYS.THEME);
  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme);
  } else {
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }

  const savedUnit = window.localStorage.getItem(STORAGE_KEYS.UNIT);
  applyTemperatureUnit(savedUnit === "F" ? "F" : "C");

  state.recentCities = loadRecentCities();
  renderRecentCities();

  bindEvents();

  const initialCity = state.recentCities.length > 0 ? state.recentCities[0] : DEFAULT_CITY;
  await searchWeather(initialCity);
}

document.addEventListener("DOMContentLoaded", () => {
  initializeApp();
});
