
var map = L.map("map").setView([49.694, -112.832], 12);

var osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);


var cisvUrl = "https://services.arcgis.com/txWDfZ2LIgzmw5Ts/arcgis/rest/services/CISV_Quintiles/FeatureServer/0";
var cisvField = "CISVQuint";


var overlays = {};
var controlAdded = false;


function cisvColor(q) {
  if (q === 1) return "#FD8D3C";
  if (q === 2) return "#FC4E2A";
  if (q === 3) return "#E31A1C";
  if (q === 4) return "#BD0026";
  if (q === 5) return "#800026";
  return "#CCCCCC";
}


function addLayerControlOnce() {
  if (controlAdded) return;

  L.control.layers(
    { "OpenStreetMap": osm },
    overlays,
    { collapsed: false }
  ).addTo(map);

  controlAdded = true;
}


fetch("data/lethbridge_boundary.geojson")
  .then(function (res) { return res.json(); })
  .then(function (boundaryData) {

    var boundaryLayer = L.geoJSON(boundaryData, {
      style: { color: "black", weight: 2, fill: false }
    }).addTo(map);

    overlays["Lethbridge Boundary"] = boundaryLayer;

    // zoom to city
    map.fitBounds(boundaryLayer.getBounds());

    // load the other layers after boundary is ready
    addCisvLayer(boundaryLayer);
    addClinicLayer();
    addLayerControlOnce();
  });


function addCisvLayer(boundaryLayer) {
  L.esri.query({ url: cisvUrl })
    .fields([cisvField])
    .intersects(boundaryLayer)
    .run(function (err, featureCollection) {

      var cisvLayer = L.geoJSON(featureCollection, {
        style: function (feature) {
          var q = parseInt(feature.properties[cisvField], 10);

          return {
            color: "#333",
            weight: 1,
            fillOpacity: 0.6,
            fillColor: cisvColor(q)
          };
        },
        onEachFeature: function (feature, layer) {
          layer.bindPopup(
            "<b>CISV Quintile:</b> " + feature.properties[cisvField]
          );
        }
      }).addTo(map);

      overlays["Social Vulnerability (CISV)"] = cisvLayer;


      boundaryLayer.bringToFront();
    });
}

function addClinicLayer() {
  fetch("data/Health_Care_Facility.geojson")
    .then(function (res) { return res.json(); })
    .then(function (clinicData) {

      var clinicLayer = L.geoJSON(clinicData, {
        pointToLayer: function (feature, latlng) {
          return L.circleMarker(latlng, {
            radius: 6,
            color: "black",
            weight: 1,
            fillOpacity: 0.9
          });
        },
        onEachFeature: function (feature, layer) {
          var p = feature.properties;

          var name = p.NAME || p.Name || p.Facility || "Clinic";
          var addr = p.ADDRESS || p.Address || p.ADDR || "";

          var popupText = "<b>Clinic:</b> " + name;
          if (addr) popupText += "<br><b>Address:</b> " + addr;

          layer.bindPopup(popupText);
        }
      }).addTo(map);

      overlays["Clinics"] = clinicLayer;

      clinicLayer.bringToFront();
    });
}

