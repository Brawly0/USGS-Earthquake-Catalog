# Assignment 1 – Consuming RESTful Web Service APIs

COM4381: Web Services Technologies – Birzeit University – 1st Semester 2026/2027

All project code is in the [`assignment1`](assignment1/) folder.

## Group Members

| Name | Student ID |
|------|------------|
| Mohammad Humaidan | 1231747 |
| Mahdi Al-Sheikh | 1230328 |
| Ahmad Taweel | 1230806 |

## Project Description

**API used:** [USGS Earthquake Catalog API](https://earthquake.usgs.gov/fdsnws/event/1/) – provided by the U.S. Geological Survey, listed under *Science & Math* in [public-apis](https://github.com/public-apis/public-apis). No API key required.

**Live Earthquake Map** is a web app that shows recent earthquakes around the world on an interactive map, using live data from the USGS REST API.

### Features

- Every earthquake is plotted on a world map, sized and colored by magnitude
- Filter by time range and minimum magnitude
- Click an earthquake to see its location, magnitude, depth, time and tsunami alert
- **Near Palestine** view: earthquakes within a chosen radius of Palestine, along the Dead Sea Transform fault

### Real-World Scenario

Palestine sits on the Dead Sea Transform fault, one of the most active fault lines in the region. The app lets residents, students and emergency teams quickly check recent seismic activity nearby and around the world, using official real-time data.

### API Endpoint

```
GET https://earthquake.usgs.gov/fdsnws/event/1/query
```

| Parameter | Example | Meaning |
|-----------|---------|---------|
| `format` | `geojson` | Response format (`geojson`, `csv`, `xml`, `kml`, `text`) |
| `starttime` / `endtime` | `2026-11-01` | Date range |
| `minmagnitude` | `4.5` | Minimum magnitude |
| `latitude` / `longitude` | `31.9` / `35.2` | Center point for a radius search |
| `maxradiuskm` | `500` | Search radius in km |

Example request:

```
https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=2026-11-01&minmagnitude=3&latitude=31.9&longitude=35.2&maxradiuskm=500
```

## Technologies

- HTML, CSS and plain JavaScript
- [Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API) for calling the REST service
- [Leaflet](https://leafletjs.com/) for the interactive map (loaded from a CDN, no install)

## How to Run

No installation is required.

1. Clone the repository:
   ```
   git clone https://github.com/Brawly0/COM4381-Web-Services.git
   ```
2. Open `assignment1/index.html` in any modern browser (Chrome, Edge, Firefox).

An internet connection is required, since the app loads live data from the API.
