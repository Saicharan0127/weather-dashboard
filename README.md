# SkyPulse — Real-Time Weather Dashboard

A responsive, accessible Real-Time Weather Dashboard built with **HTML5**, **CSS3**, and **Vanilla JavaScript**. Demonstrates asynchronous JavaScript (`fetch`, Promises, `async/await`, `try/catch/finally`) and two-step RESTful API integration with the **Open-Meteo Geocoding** and **Weather Forecast** APIs.

---

## Folder Structure

```text
weather-dashboard/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    └── icons/
        ├── favicon.svg
        ├── clear.svg
        ├── mainly-clear.svg
        ├── partly-cloudy.svg
        ├── cloudy.svg
        ├── fog.svg
        ├── drizzle.svg
        ├── rain.svg
        ├── snow.svg
        └── thunderstorm.svg
```

---

## Asynchronous JavaScript & REST API Architecture

1. **`getCoordinates(city)`**: Sends an asynchronous `fetch()` request to `https://geocoding-api.open-meteo.com/v1/search`, validates `response.ok`, parses JSON via `await response.json()`, and returns `{ name, country, admin1, latitude, longitude, timezone }`.
2. **`getWeather(latitude, longitude)`**: Calls `https://api.open-meteo.com/v1/forecast` with current metric parameters (`temperature_2m`, `relative_humidity_2m`, `apparent_temperature`, `is_day`, `weather_code`, `wind_speed_10m`, `wind_direction_10m`) and validates required response fields.
3. **`searchWeather(city)`**: Guards against empty input and concurrent overlapping fetches, coordinates `await getCoordinates(city)` → `await getWeather(lat, lon)` inside `try / catch / finally`, updates recent history in `localStorage`, and renders the dashboard safely using `textContent`.
4. **`initializeApp()`**: Restores theme, Celsius/Fahrenheit preference, and recent search history from `localStorage`, displays the current date, binds events, and loads default city weather (`Hyderabad` or the most recent searched city).

---

## Features Implemented

- Live weather search by city (Enter key or Search button)
- Main weather card: City, Region/Country, Day & Date, Large Temperature, Weather Condition, WMO code badge, Dynamic SVG Weather Icon, and Feels-Like Temperature
- Four detail cards: Humidity (`%`), Wind Speed (`km/h`), Wind Direction (`°` + compass bearing), and Apparent Temperature
- Metadata & Refresh bar: Coordinates/Timezone, Last Updated time, and **Refresh Weather** button
- Dynamic weather-reactive backgrounds (`data-weather-theme`) plus **Dark / Light Mode** toggle
- Instant **°C / °F** unit conversion without redundant API requests
- Recent searched cities persisted in `window.localStorage`
- Loading spinner, inline error card with **Retry** button, and WCAG-friendly ARIA attributes

---

## How to Run in VS Code (Live Server)

1. Open `d:\FSD-2\weather-dashboard` in **Visual Studio Code**.
2. Install the **Live Server** extension (by Ritwick Dey) if not already installed.
3. Right-click `index.html` and choose **Open with Live Server** (or click **Go Live**).
4. Open `http://127.0.0.1:5500/index.html` in your browser.

### Alternative Local Server (Python)

```powershell
python -m http.server 5503 --bind 127.0.0.1 --directory d:\FSD-2\weather-dashboard
```

Then visit `http://127.0.0.1:5503/index.html`.
