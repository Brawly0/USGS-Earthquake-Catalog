const WORLD = [[-90, -180], [90, 180]];

const map = L.map("map", {
  maxBounds: WORLD,
  maxBoundsViscosity: 1,
  zoomSnap: 0, // no rounding, so the zoom fits the world to the screen exactly
});

// Lets the map move past the edge while a popup is open, so popups at the edge are not cut off
map.on("popupopen", () => map.setMaxBounds(null));
map.on("popupclose", () => map.setMaxBounds(WORLD));

// Sets the minimum zoom so the world is never shown more than once
function updateMinZoom() {
  const size = map.getSize();
  map.setMinZoom(Math.log2(Math.max(size.x, size.y) / 256));
}

updateMinZoom();
map.on("resize", updateMinZoom);
map.setView([20, 0], 2);

L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri",
  noWrap: true,
  bounds: WORLD, // don't ask for tiles past the edge of the world
}).addTo(map);

const API_URL = "https://earthquake.usgs.gov/fdsnws/event/1/query";
const quakeLayer = L.layerGroup().addTo(map);

const statusText = document.getElementById("status");
const timeRange = document.getElementById("timeRange");
const minMagnitude = document.getElementById("minMagnitude");
const searchButton = document.getElementById("searchButton");
const nearPalestine = document.getElementById("nearPalestine");

const PALESTINE = { lat: 31.9, lon: 35.2, radiusKm: 500 };

const levels = [
  { name: "Strong", range: "6+", color: "#b91c1c" },
  { name: "Moderate", range: "4.5 – 6", color: "#f97316" },
  { name: "Light", range: "under 4.5", color: "#eab308" },
];

// Returns the date and time from the given number of days ago
function daysAgo(days) {
  const date = new Date();
  date.setTime(date.getTime() - days * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

// Returns the magnitude level of an earthquake
function magnitudeLevel(mag) {
  if (mag >= 6) return levels[0];
  if (mag >= 4.5) return levels[1];
  return levels[2];
}

// Draws one earthquake on the map with its tooltip and popup
function addQuake(quake) {
  const [lon, lat, depth] = quake.geometry.coordinates;
  const info = quake.properties;
  const mag = info.mag;
  const level = magnitudeLevel(mag);
  const tsunami = info.tsunami === 1 ? '<span class="tsunami-yes">Yes</span>' : "No";

  const details = `
    <h3>${info.place}</h3>
    <b>Magnitude:</b> ${mag.toFixed(1)} (${level.name})<br>
    <b>Depth:</b> ${depth.toFixed(1)} km<br>
    <b>Date/time:</b> ${new Date(info.time).toLocaleString()}<br>
    <b>Tsunami alert:</b> ${tsunami}<br>
    <a href="${info.url}" target="_blank">More on USGS</a>
  `;

  L.circleMarker([lat, lon], {
    radius: mag * 2.5,
    color: level.color,
    fillOpacity: 0.6,
  })
    .bindTooltip(`M ${mag.toFixed(1)} – ${info.place}`)
    .bindPopup(details)
    .addTo(quakeLayer);
}

const legend = L.control({ position: "bottomright" });

// Builds the legend box that explains the circle colors
legend.onAdd = function () {
  const box = L.DomUtil.create("div", "legend");
  box.innerHTML = "<b>Magnitude</b>";

  levels.forEach((level) => {
    box.innerHTML += `
      <div><span class="dot" style="background: ${level.color}"></span>${level.name} (${level.range})</div>
    `;
  });

  box.innerHTML += "<small>Bigger circle = stronger quake</small>";
  return box;
};

legend.addTo(map);

// Fetches earthquakes from the USGS API using the chosen filters and shows them
async function loadEarthquakes(moveMap = true) {
  statusText.textContent = "Loading earthquakes...";

  const params = new URLSearchParams({
    format: "geojson",
    starttime: daysAgo(Number(timeRange.value)),
    minmagnitude: minMagnitude.value,
  });

  if (nearPalestine.checked) {
    params.set("latitude", PALESTINE.lat);
    params.set("longitude", PALESTINE.lon);
    params.set("maxradiuskm", PALESTINE.radiusKm);
  }

  if (moveMap) {
    if (nearPalestine.checked) {
      map.setView([PALESTINE.lat, PALESTINE.lon], 6);
    } else {
      map.setView([20, 0], 2);
    }
  }

  try {
    const response = await fetch(`${API_URL}?${params}`);

    if (!response.ok) {
      throw new Error(`USGS request failed: ${response.status}`);
    }

    const data = await response.json();

    quakeLayer.clearLayers();

    data.features.sort((a, b) => b.properties.mag - a.properties.mag);
    data.features.forEach(addQuake);

    const count = data.features.length;
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const updated = `Last updated ${time}`;

    if (count === 0) {
      statusText.textContent = `No earthquakes found for these filters · ${updated}`;
    } else {
      const strongest = data.features[0].properties;
      const label = count === 1 ? "1 earthquake" : `${count} earthquakes`;
      statusText.textContent = `Showing ${label} · Strongest: M ${strongest.mag.toFixed(1)} – ${strongest.place} · ${updated}`;
    }
  } catch (error) {
    statusText.textContent = "Could not load earthquakes. Check your internet connection.";
  }
}

searchButton.addEventListener("click", () => loadEarthquakes());

setInterval(() => loadEarthquakes(false), 5 * 60 * 1000);

loadEarthquakes();
