// Create the map, centered so the whole world is visible
const map = L.map("map").setView([20, 0], 2);

// Background map images (tiles)
L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri",
}).addTo(map);

// ---------------- Earthquake data ----------------

// The USGS REST endpoint
const API_URL = "https://earthquake.usgs.gov/fdsnws/event/1/query";

// All earthquake circles go in this layer, so we can clear them easily
const quakeLayer = L.layerGroup().addTo(map);

const statusText = document.getElementById("status");

// Returns the date N days ago as "YYYY-MM-DD"
function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

// Pick a color based on the magnitude
function magnitudeColor(mag) {
  if (mag >= 6) return "#b91c1c"; // red: strong
  if (mag >= 4.5) return "#f97316"; // orange: moderate
  return "#eab308"; // yellow: light
}

// Draw one earthquake on the map
function addQuake(quake) {
  // GeoJSON coordinates are [longitude, latitude, depth]
  const [lon, lat] = quake.geometry.coordinates;
  const depth = quake.geometry.coordinates[2];
  const info = quake.properties;
  const mag = info.mag;

  // Details shown when the circle is clicked
  const details = `
    <b>${info.place}</b><br>
    Magnitude: ${mag}<br>
    Depth: ${depth.toFixed(1)} km<br>
    Time: ${new Date(info.time).toLocaleString()}<br>
    Tsunami alert: ${info.tsunami === 1 ? "Yes" : "No"}<br>
    <a href="${info.url}" target="_blank">More on USGS</a>
  `;

  L.circleMarker([lat, lon], {
    radius: mag * 2.5, // bigger quake = bigger circle
    color: magnitudeColor(mag),
    fillOpacity: 0.6,
  })
    .bindPopup(details)
    .addTo(quakeLayer);
}

// Ask the API for earthquakes and show them
async function loadEarthquakes() {
  statusText.textContent = "Loading earthquakes...";

  // Query parameters sent to the API
  const params = new URLSearchParams({
    format: "geojson",
    starttime: daysAgo(7),
    minmagnitude: 4.5,
  });

  try {
    const response = await fetch(`${API_URL}?${params}`);
    const data = await response.json();

    quakeLayer.clearLayers();
    data.features.forEach(addQuake);

    statusText.textContent = `Showing ${data.features.length} earthquakes`;
  } catch (error) {
    statusText.textContent = "Could not load earthquakes. Check your internet connection.";
  }
}

loadEarthquakes();
