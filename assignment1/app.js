// Create the map. maxBounds stops the user from dragging past the edge of the world.
const map = L.map("map", {
  maxBounds: [[-90, -180], [90, 180]],
  maxBoundsViscosity: 1, // 1 = the edge is solid, the map can't be pulled past it
  zoomSnap: 0.1, // allow in-between zoom levels (like 2.9) so the world fits the screen exactly
});

// Don't let the user zoom out so far that the world shows more than once.
// At zoom 0 the world is 256 px, and every zoom level doubles it,
// so this finds the zoom where one world is as big as the map box.
function updateMinZoom() {
  const size = map.getSize();
  map.setMinZoom(Math.log2(Math.max(size.x, size.y) / 256));
}
updateMinZoom();
map.on("resize", updateMinZoom); // the window size changed

// Start centered so the whole world is visible
map.setView([20, 0], 2);

// Background map images (tiles)
L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri",
  noWrap: true, // draw the world only once, not repeated left and right
}).addTo(map);

// ---------------- Earthquake data ----------------

// The USGS REST endpoint
const API_URL = "https://earthquake.usgs.gov/fdsnws/event/1/query";

// All earthquake circles go in this layer, so we can clear them easily
const quakeLayer = L.layerGroup().addTo(map);

const statusText = document.getElementById("status");
const timeRange = document.getElementById("timeRange");
const minMagnitude = document.getElementById("minMagnitude");
const searchButton = document.getElementById("searchButton");
const nearPalestine = document.getElementById("nearPalestine");

// Center of Palestine (near Ramallah) and the search radius
const PALESTINE = { lat: 31.9, lon: 35.2, radiusKm: 500 };

// Returns the exact date and time N days ago
function daysAgo(days) {
  const date = new Date();
  date.setTime(date.getTime() - days * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

// The 3 magnitude levels. The circles, the popup and the legend all use this list,
// so the colors always match.
const levels = [
  { name: "Strong", range: "6+", color: "#b91c1c" }, // red
  { name: "Moderate", range: "4.5 – 6", color: "#f97316" }, // orange
  { name: "Light", range: "under 4.5", color: "#eab308" }, // yellow
];

// Pick the level of an earthquake from its magnitude
function magnitudeLevel(mag) {
  if (mag >= 6) return levels[0]; // strong
  if (mag >= 4.5) return levels[1]; // moderate
  return levels[2]; // light
}

// Draw one earthquake on the map
function addQuake(quake) {
  // GeoJSON coordinates are [longitude, latitude, depth]
  const [lon, lat] = quake.geometry.coordinates;
  const depth = quake.geometry.coordinates[2];
  const info = quake.properties;
  const mag = info.mag;
  const level = magnitudeLevel(mag);

  // Tsunami alert: show "Yes" in red so it stands out
  const tsunami = info.tsunami === 1 ? '<span class="tsunami-yes">Yes</span>' : "No";

  // Details shown when the circle is clicked
  const details = `
    <h3>${info.place}</h3>
    <b>Magnitude:</b> ${mag.toFixed(1)} (${level.name})<br>
    <b>Depth:</b> ${depth.toFixed(1)} km<br>
    <b>Date/time:</b> ${new Date(info.time).toLocaleString()}<br>
    <b>Tsunami alert:</b> ${tsunami}<br>
    <a href="${info.url}" target="_blank">More on USGS</a>
  `;

  L.circleMarker([lat, lon], {
    radius: mag * 2.5, // bigger quake = bigger circle
    color: level.color,
    fillOpacity: 0.6,
  })
    .bindTooltip(`M ${mag.toFixed(1)} – ${info.place}`) // quick label on mouse hover
    .bindPopup(details) // full details on click
    .addTo(quakeLayer);
}

// ---------------- Legend ----------------

// A small box in the corner of the map that explains the colors
const legend = L.control({ position: "bottomright" });

legend.onAdd = function () {
  const box = L.DomUtil.create("div", "legend");
  box.innerHTML = "<b>Magnitude</b>";

  // One row per level: a colored dot, then the name and range
  levels.forEach((level) => {
    box.innerHTML += `
      <div><span class="dot" style="background: ${level.color}"></span>${level.name} (${level.range})</div>
    `;
  });

  box.innerHTML += "<small>Bigger circle = stronger quake</small>";
  return box;
};

legend.addTo(map);

// Ask the API for earthquakes and show them
async function loadEarthquakes() {
  statusText.textContent = "Loading earthquakes...";

  // Query parameters sent to the API
  const params = new URLSearchParams({
  format: "geojson",
  starttime: daysAgo(Number(timeRange.value)),
  minmagnitude: minMagnitude.value,
});

  // Near Palestine: the API only returns quakes within 500 km of this point
  if (nearPalestine.checked) {
    params.set("latitude", PALESTINE.lat);
    params.set("longitude", PALESTINE.lon);
    params.set("maxradiuskm", PALESTINE.radiusKm);
    map.setView([PALESTINE.lat, PALESTINE.lon], 6); // zoom in on the region
  } else {
    map.setView([20, 0], 2); // back to the whole world
  }

  try {
    const response = await fetch(`${API_URL}?${params}`);

if (!response.ok) {
  throw new Error(`USGS request failed: ${response.status}`);
}

const data = await response.json();

    quakeLayer.clearLayers();

    // Draw the strongest first, so smaller circles end up on top and can still be clicked
    data.features.sort((a, b) => b.properties.mag - a.properties.mag);
    data.features.forEach(addQuake);

    if (data.features.length === 0) {
  statusText.textContent = "No earthquakes found for these filters";
} else {
  statusText.textContent = `Showing ${data.features.length} earthquakes`;
}
  } catch (error) {
    statusText.textContent = "Could not load earthquakes. Check your internet connection.";
  }
}

searchButton.addEventListener("click", loadEarthquakes);

loadEarthquakes();
