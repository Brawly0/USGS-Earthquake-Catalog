// Create the map, centered so the whole world is visible
const map = L.map("map").setView([20, 0], 2);

// Background map images (tiles)
L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
  attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
}).addTo(map);
