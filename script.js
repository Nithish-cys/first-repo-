/* Strangers Pickup — Carpooling App */

const DEFAULT_CENTER = { lat: 11.0168, lng: 76.9558 };

const KNOWN_LOCATIONS = {
  "gandhipuram, coimbatore": { lat: 11.0168, lng: 76.9558 },
  "rs puram, coimbatore": { lat: 11.005, lng: 76.945 },
  "peelamedu, coimbatore": { lat: 11.028, lng: 77.021 },
  "saibaba colony, coimbatore": { lat: 11.023, lng: 76.936 },
  "new bus stand, tiruppur": { lat: 11.1085, lng: 77.3411 },
  "tiruppur bus stand": { lat: 11.1085, lng: 77.3411 },
  "avinashi road, tiruppur": { lat: 11.115, lng: 77.355 },
  "kangeyam road, tiruppur": { lat: 11.095, lng: 77.33 },
};

const STORAGE = {
  user: "poolit_user",
  booking: "poolit_booking",
  bookings: "poolit_bookings",
  published: "poolit_published",
  loggedIn: "poolit_logged_in",
  driverVerification: "poolit_driver_verification",
  emergencySettings: "poolit_emergency_settings",
};

const VEHICLE_TYPES = {
  car: { icon: "🚗", label: "Car", maxSeats: 5, models: ["Honda City", "Maruti Swift", "Hyundai i20", "Tata Nexon"] },
  twowheeler: { icon: "🏍️", label: "Two Wheeler", maxSeats: 1, models: ["TVS Jupiter", "Honda Activa", "Royal Enfield Classic", "Yamaha FZ"] },
  auto: { icon: "🛺", label: "Auto", maxSeats: 3, models: ["Bajaj RE", "Piaggio Ape", "Mahindra Alfa"] },
};

const MOCK_RIDES = [
  { id: "ride-1", driver: "Karthik Raja", vehicleType: "car", car: "Honda City", rating: 4.8, verified: true, pickup: "Gandhipuram, Coimbatore", dropoff: "New Bus Stand, Tiruppur", time: "07:30 AM", seats: 3, fare: 150 },
  { id: "ride-2", driver: "Priya Senthil", vehicleType: "car", car: "Maruti Swift", rating: 4.9, verified: true, pickup: "RS Puram, Coimbatore", dropoff: "Tiruppur Bus Stand", time: "08:00 AM", seats: 2, fare: 140 },
  { id: "ride-3", driver: "Arun Kumar", vehicleType: "car", car: "Hyundai i20", rating: 4.6, verified: true, pickup: "Gandhipuram, Coimbatore", dropoff: "Avinashi Road, Tiruppur", time: "06:45 AM", seats: 4, fare: 130 },
  { id: "ride-4", driver: "Meena Devi", vehicleType: "car", car: "Tata Nexon", rating: 4.7, verified: true, pickup: "Peelamedu, Coimbatore", dropoff: "New Bus Stand, Tiruppur", time: "09:15 AM", seats: 1, fare: 160 },
  { id: "ride-5", driver: "Suresh Babu", vehicleType: "twowheeler", car: "TVS Jupiter", rating: 4.5, verified: true, pickup: "Gandhipuram, Coimbatore", dropoff: "New Bus Stand, Tiruppur", time: "07:00 AM", seats: 1, fare: 80 },
  { id: "ride-6", driver: "Divya Rani", vehicleType: "twowheeler", car: "Honda Activa", rating: 4.8, verified: true, pickup: "RS Puram, Coimbatore", dropoff: "Tiruppur Bus Stand", time: "08:30 AM", seats: 1, fare: 75 },
  { id: "ride-7", driver: "Mohan Raj", vehicleType: "twowheeler", car: "Royal Enfield Classic", rating: 4.4, verified: true, pickup: "Peelamedu, Coimbatore", dropoff: "Avinashi Road, Tiruppur", time: "06:30 AM", seats: 1, fare: 90 },
  { id: "ride-8", driver: "Ravi Shankar", vehicleType: "auto", car: "Bajaj RE", rating: 4.6, verified: true, pickup: "Gandhipuram, Coimbatore", dropoff: "New Bus Stand, Tiruppur", time: "07:15 AM", seats: 3, fare: 100 },
  { id: "ride-9", driver: "Lakshmi Devi", vehicleType: "auto", car: "Piaggio Ape", rating: 4.7, verified: true, pickup: "Saibaba Colony, Coimbatore", dropoff: "Tiruppur Bus Stand", time: "08:45 AM", seats: 2, fare: 95 },
  { id: "ride-10", driver: "Senthil Kumar", vehicleType: "auto", car: "Mahindra Alfa", rating: 4.5, verified: true, pickup: "Gandhipuram, Coimbatore", dropoff: "Kangeyam Road, Tiruppur", time: "09:00 AM", seats: 3, fare: 110 },
];

const TRACKING_STEPS = [
  "● Driver is on the way",
  "● Driver is 5 min away",
  "● Driver has arrived",
  "● Ride in progress",
  "● Almost at destination",
];

let selectedDate = new Date(2026, 7, 15);
let selectedVehicleType = "all";
let currentRideFilter = "all";
let lastSearchResults = null;
let activeBooking = null;
let trackingInterval = null;
let trackingStep = 0;

let mapsLoadPromise = null;
let usingGoogleMaps = false;
let mainMap = null;
let trackingMapInstance = null;
let mainDirectionsRenderer = null;
let trackingDirectionsRenderer = null;
let geocoder = null;
let userLocationMarker = null;
let driverMarker = null;
let routeEndpoints = null;

function load(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getVehicleInfo(type) {
  return VEHICLE_TYPES[type] || VEHICLE_TYPES.car;
}

function getVehicleType(ride) {
  return ride.vehicleType || "car";
}

function getPublishedRides() {
  return load(STORAGE.published, []);
}

function getBookings() {
  return load(STORAGE.bookings, []);
}

function getAllRides() {
  return [...MOCK_RIDES, ...getPublishedRides()];
}

function getDriverVerification() {
  return load(STORAGE.driverVerification, {
    aadhaar: { verified: false, number: "" },
    license: { verified: false, number: "", fileName: "" },
  });
}

function saveDriverVerification(data) {
  save(STORAGE.driverVerification, data);
}

function isDriverVerified() {
  const v = getDriverVerification();
  return v.aadhaar.verified && v.license.verified;
}

function maskAadhaar(num) {
  const digits = num.replace(/\s/g, "");
  return digits.length >= 4 ? digits.slice(-4) : "****";
}

function formatAadhaarInput(value) {
  const digits = value.replace(/\D/g, "").slice(0, 12);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

function renderDriverVerification() {
  const container = document.getElementById("driverVerifyContent");
  if (!container) return;

  const v = getDriverVerification();
  const aadhaarDone = v.aadhaar.verified;
  const licenseDone = v.license.verified;
  const allDone = aadhaarDone && licenseDone;

  container.innerHTML = `
    <div class="verify-steps">
      <div class="verify-step ${aadhaarDone ? "done" : "active"}">1. Aadhaar</div>
      <div class="verify-step ${licenseDone ? "done" : aadhaarDone ? "active" : ""}">2. License</div>
    </div>

    ${allDone ? `<div class="verify-banner" style="background:#dcfce7;border-color:#86efac;margin-bottom:16px">
      <span>✅</span><div><strong>Verified Driver</strong><p>You can publish rides safely.</p></div>
    </div>` : ""}

    <div class="verify-card ${aadhaarDone ? "" : ""}">
      <div class="verify-card-header">
        <h3>🪪 Aadhaar Verification</h3>
        <span class="verify-status ${aadhaarDone ? "verified" : "pending"}">${aadhaarDone ? "Verified" : "Pending"}</span>
      </div>
      ${aadhaarDone
        ? `<p class="muted">Aadhaar ending **** ${maskAadhaar(v.aadhaar.number)} verified</p>`
        : `<label for="aadhaarNumber">Aadhaar Number</label>
           <input type="text" id="aadhaarNumber" placeholder="1234 5678 9012" maxlength="14" value="${v.aadhaar.number || ""}">
           <p class="form-hint">Demo: use any 12-digit number, OTP is 123456</p>
           <button type="button" class="primary-btn" onclick="sendAadhaarOtp()">Send OTP</button>`}
    </div>

    <div class="verify-card ${aadhaarDone ? "" : "locked"}">
      <div class="verify-card-header">
        <h3>🚗 Driving License</h3>
        <span class="verify-status ${licenseDone ? "verified" : aadhaarDone ? "pending" : "locked"}">${licenseDone ? "Verified" : aadhaarDone ? "Pending" : "Locked"}</span>
      </div>
      ${licenseDone
        ? `<p class="muted">License ${v.license.number} verified</p>`
        : aadhaarDone
          ? `<label for="dlNumber">License Number</label>
             <input type="text" id="dlNumber" placeholder="TN14 20190001234" value="${v.license.number || ""}">
             <label>Upload License Photo</label>
             <label class="upload-box ${v.license.fileName ? "has-file" : ""}" id="dlUploadBox">
               <span>📷</span>
               <strong id="dlFileLabel">${v.license.fileName || "Tap to upload front side"}</strong>
               <p>JPG or PNG (demo)</p>
               <input type="file" id="dlFile" accept="image/*" onchange="handleDlUpload(this)">
             </label>
             <p class="form-hint">Demo: enter license number and upload any image</p>
             <button type="button" class="primary-btn" onclick="verifyDrivingLicense()">Verify License</button>`
          : `<p class="muted">Complete Aadhaar verification first</p>`}
    </div>
  `;

  const aadhaarInput = document.getElementById("aadhaarNumber");
  if (aadhaarInput) {
    aadhaarInput.addEventListener("input", (e) => {
      e.target.value = formatAadhaarInput(e.target.value);
    });
  }
}

function sendAadhaarOtp() {
  const input = document.getElementById("aadhaarNumber");
  const raw = input?.value.replace(/\s/g, "") || "";

  if (raw.length !== 12) {
    toast("Enter a valid 12-digit Aadhaar number");
    return;
  }

  const v = getDriverVerification();
  v.aadhaar.number = input.value.trim();
  saveDriverVerification(v);

  document.getElementById("aadhaarMasked").textContent = maskAadhaar(raw);
  document.getElementById("aadhaarOtpModal").classList.remove("hidden");
  toast("OTP sent to linked mobile");
}

function closeAadhaarOtpModal() {
  document.getElementById("aadhaarOtpModal").classList.add("hidden");
}

function confirmAadhaarOtp() {
  const otp = document.getElementById("aadhaarOtpInput").value.trim();

  if (otp.length < 6) {
    toast("Enter 6-digit OTP");
    return;
  }

  const v = getDriverVerification();
  v.aadhaar.verified = true;
  saveDriverVerification(v);

  closeAadhaarOtpModal();
  renderDriverVerification();
  updateDriverStatusUI();
  toast("Aadhaar verified successfully");
}

function handleDlUpload(input) {
  const file = input.files?.[0];
  if (!file) return;

  const v = getDriverVerification();
  v.license.fileName = file.name;
  saveDriverVerification(v);

  const label = document.getElementById("dlFileLabel");
  const box = document.getElementById("dlUploadBox");
  if (label) label.textContent = file.name;
  if (box) box.classList.add("has-file");
  toast("License photo uploaded");
}

function verifyDrivingLicense() {
  if (!getDriverVerification().aadhaar.verified) {
    toast("Verify Aadhaar first");
    return;
  }

  const dlNumber = document.getElementById("dlNumber")?.value.trim() || "";
  const v = getDriverVerification();

  if (dlNumber.length < 8) {
    toast("Enter a valid driving license number");
    return;
  }

  if (!v.license.fileName) {
    toast("Upload your driving license photo");
    return;
  }

  v.license.number = dlNumber;
  v.license.verified = true;
  saveDriverVerification(v);

  renderDriverVerification();
  updateDriverStatusUI();
  toast("Driving license verified!");
}

function updateDriverStatusUI() {
  const verified = isDriverVerified();
  const badge = document.getElementById("driverStatusBadge");
  const banner = document.getElementById("publishLockedBanner");
  const form = document.getElementById("publishForm");
  const notice = document.getElementById("publishVerifyNotice");

  if (badge) {
    badge.textContent = verified ? "✓ Verified Driver" : "Driver not verified";
    badge.className = `driver-status ${verified ? "verified" : "pending"}`;
  }

  if (banner) banner.classList.toggle("hidden", verified);
  if (form) form.style.opacity = verified ? "1" : "0.5";
  if (notice) notice.textContent = verified
    ? "You are a verified driver"
    : "Drivers must verify Aadhaar & license to publish";
}

function formatDate(date) {
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}

function getInitials(name) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase();
}

function toast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("show"), 2800);
}

function getMapsApiKey() {
  return window.APP_CONFIG?.googleMapsApiKey || "";
}

function isGoogleMapsConfigured() {
  const key = getMapsApiKey();
  return Boolean(key && key !== "YOUR_GOOGLE_MAPS_API_KEY");
}

function loadGoogleMapsScript() {
  if (mapsLoadPromise) return mapsLoadPromise;

  mapsLoadPromise = new Promise((resolve, reject) => {
    if (typeof google !== "undefined" && google.maps) {
      usingGoogleMaps = true;
      resolve();
      return;
    }

    if (!isGoogleMapsConfigured()) {
      reject(new Error("Google Maps API key not configured"));
      return;
    }

    const callbackName = "__strangersPickupMapsReady";
    window[callbackName] = () => {
      delete window[callbackName];
      usingGoogleMaps = true;
      resolve();
    };

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(getMapsApiKey())}&libraries=places&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => {
      delete window[callbackName];
      reject(new Error("Failed to load Google Maps"));
    };
    document.head.appendChild(script);
  });

  return mapsLoadPromise;
}

function normalizeAddress(address) {
  return address.trim().toLowerCase();
}

function getKnownLocation(address) {
  return KNOWN_LOCATIONS[normalizeAddress(address)] || null;
}

function geocodeAddress(address) {
  return new Promise((resolve, reject) => {
    const known = getKnownLocation(address);
    if (known) {
      resolve(known);
      return;
    }

    if (!geocoder) {
      reject(new Error("Geocoder unavailable"));
      return;
    }

    geocoder.geocode({ address }, (results, status) => {
      if (status === "OK" && results[0]) {
        const loc = results[0].geometry.location;
        resolve({ lat: loc.lat(), lng: loc.lng() });
      } else {
        reject(new Error("Location not found"));
      }
    });
  });
}

function createMap(elementId, options = {}) {
  const el = document.getElementById(elementId);
  if (!el || !usingGoogleMaps) return null;

  el.innerHTML = "";

  return new google.maps.Map(el, {
    center: DEFAULT_CENTER,
    zoom: 12,
    disableDefaultUI: true,
    zoomControl: true,
    fullscreenControl: false,
    mapTypeControl: false,
    streetViewControl: false,
    ...options,
  });
}

function showMapFallbackBanner(containerId, message) {
  const el = document.getElementById(containerId);
  if (!el) return;

  if (!el.querySelector(".map-fallback-banner")) {
    const banner = document.createElement("div");
    banner.className = "map-fallback-banner";
    banner.innerHTML = message;
    el.appendChild(banner);
  }
}

function renderMockMap(containerId, animated, vehicleType) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const type = vehicleType || (activeBooking ? getVehicleType(activeBooking) : "car");
  const info = getVehicleInfo(type);
  const routeClass = animated ? "map-route animated-route" : "map-route";
  const marker = animated
    ? `<div class="map-car">${info.icon}</div>`
    : '<div class="map-pin you-pin">📍</div>';

  el.innerHTML = `
    <div class="map-grid"></div>
    <div class="${routeClass}"></div>
    <div class="map-pin pickup-pin">🟢</div>
    <div class="map-pin drop-pin">🔴</div>
    ${marker}
    <div class="map-label">Coimbatore → Tiruppur</div>
  `;

  if (!isGoogleMapsConfigured()) {
    showMapFallbackBanner(
      containerId,
      "<strong>Demo map</strong><br>Add your Google Maps API key in index.html to enable live maps."
    );
  }
}

function setupPlacesAutocomplete() {
  if (!usingGoogleMaps || !google.maps.places) return;

  const options = {
    componentRestrictions: { country: "in" },
    fields: ["formatted_address", "geometry", "name"],
  };

  const pickupInput = document.getElementById("pickup");
  const dropoffInput = document.getElementById("dropoff");

  if (pickupInput) {
    const pickupAuto = new google.maps.places.Autocomplete(pickupInput, options);
    pickupAuto.addListener("place_changed", () => updateSearchMapRoute());
  }

  if (dropoffInput) {
    const dropoffAuto = new google.maps.places.Autocomplete(dropoffInput, options);
    dropoffAuto.addListener("place_changed", () => updateSearchMapRoute());
  }
}

function bindLocationInputs() {
  ["pickup", "dropoff"].forEach((id) => {
    const input = document.getElementById(id);
    if (!input || input.dataset.bound) return;
    input.dataset.bound = "true";
    input.addEventListener("change", () => updateSearchMapRoute());
    input.addEventListener("blur", () => updateSearchMapRoute());
  });
}

async function drawRoute(map, renderer, origin, destination) {
  if (!map || !renderer || !usingGoogleMaps) return null;

  const service = new google.maps.DirectionsService();

  return new Promise((resolve) => {
    service.route(
      {
        origin,
        destination,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === "OK") {
          renderer.setMap(map);
          renderer.setDirections(result);
          resolve(result);
        } else {
          renderer.setMap(null);
          resolve(null);
        }
      }
    );
  });
}

async function updateSearchMapRoute() {
  if (!usingGoogleMaps || !mainMap) return;

  const pickup = document.getElementById("pickup")?.value.trim();
  const dropoff = document.getElementById("dropoff")?.value.trim();

  if (!pickup || !dropoff) return;

  try {
    const [origin, destination] = await Promise.all([
      geocodeAddress(pickup),
      geocodeAddress(dropoff),
    ]);

    routeEndpoints = { origin, destination };
    await drawRoute(mainMap, mainDirectionsRenderer, origin, destination);

    const bounds = new google.maps.LatLngBounds();
    bounds.extend(origin);
    bounds.extend(destination);
    mainMap.fitBounds(bounds, 60);
  } catch {
    toast("Could not plot route on map");
  }
}

function updateDriverMarker(progress) {
  if (!usingGoogleMaps || !trackingMapInstance || !routeEndpoints) return;

  const ratio = Math.min(Math.max(progress / 100, 0), 1);
  const lat = routeEndpoints.origin.lat + (routeEndpoints.destination.lat - routeEndpoints.origin.lat) * ratio;
  const lng = routeEndpoints.origin.lng + (routeEndpoints.destination.lng - routeEndpoints.origin.lng) * ratio;

  if (!driverMarker) {
    driverMarker = new google.maps.Marker({
      map: trackingMapInstance,
      position: { lat, lng },
      label: "D",
      title: "Driver",
    });
  } else {
    driverMarker.setPosition({ lat, lng });
  }
}

async function updateTrackingMapRoute(booking) {
  if (!booking) {
    if (trackingDirectionsRenderer) trackingDirectionsRenderer.setMap(null);
    if (driverMarker) driverMarker.setMap(null);
    return;
  }

  if (!usingGoogleMaps) {
    renderMockMap("trackingMap", true, getVehicleType(booking));
    return;
  }

  if (!trackingMapInstance) {
    trackingMapInstance = createMap("trackingMap");
    trackingDirectionsRenderer = new google.maps.DirectionsRenderer({
      suppressMarkers: false,
      polylineOptions: { strokeColor: "#1e3a8a", strokeWeight: 5 },
    });
    geocoder = geocoder || new google.maps.Geocoder();
  }

  google.maps.event.trigger(trackingMapInstance, "resize");

  try {
    const [origin, destination] = await Promise.all([
      geocodeAddress(booking.pickup),
      geocodeAddress(booking.dropoff),
    ]);

    routeEndpoints = { origin, destination };
    await drawRoute(trackingMapInstance, trackingDirectionsRenderer, origin, destination);
    updateDriverMarker(booking.progress || 10);

    const bounds = new google.maps.LatLngBounds();
    bounds.extend(origin);
    bounds.extend(destination);
    trackingMapInstance.fitBounds(bounds, 50);
  } catch {
    renderMockMap("trackingMap", true, getVehicleType(booking));
  }
}

async function initGoogleMaps() {
  await loadGoogleMapsScript();

  geocoder = new google.maps.Geocoder();
  mainMap = createMap("map");
  mainDirectionsRenderer = new google.maps.DirectionsRenderer({
    suppressMarkers: false,
    polylineOptions: { strokeColor: "#1e3a8a", strokeWeight: 5 },
  });

  setupPlacesAutocomplete();
  bindLocationInputs();
  await updateSearchMapRoute();
}

async function initMaps() {
  try {
    await initGoogleMaps();
  } catch {
    usingGoogleMaps = false;
    renderMockMap("map", false);
    renderMockMap("trackingMap", !!activeBooking, activeBooking ? getVehicleType(activeBooking) : "car");
  }
}

async function initTrackingMap() {
  if (activeBooking) {
    await updateTrackingMapRoute(activeBooking);
  } else if (!usingGoogleMaps) {
    renderMockMap("trackingMap", false);
  }
}

async function recenterMap() {
  if (!usingGoogleMaps || !mainMap) {
    renderMockMap("map", false);
    toast("Location updated");
    return;
  }

  if (!navigator.geolocation) {
    mainMap.setCenter(DEFAULT_CENTER);
    toast("Geolocation not supported");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      mainMap.setCenter(loc);
      mainMap.setZoom(18);

      if (!userLocationMarker) {
        userLocationMarker = new google.maps.Marker({
          map: mainMap,
          position: loc,
          title: "Your location",
        });
      } else {
        userLocationMarker.setPosition(loc);
      }

      toast("Location updated");
    },
    () => {
      mainMap.setCenter(DEFAULT_CENTER);
      toast("Could not get your location");
    }
  );
}

function setRoute(pickup, dropoff) {
  document.getElementById("pickup").value = pickup;
  document.getElementById("dropoff").value = dropoff;
  updateSearchMapRoute();
  toast("Route set");
}

function refreshMapDisplay(containerId, animated, vehicleType) {
  if (usingGoogleMaps) return;
  renderMockMap(containerId, animated, vehicleType);
}

function selectVehicleType(type, btn) {
  selectedVehicleType = type;
  document.querySelectorAll(".vehicle-chip").forEach((c) => c.classList.remove("active"));
  if (btn) btn.classList.add("active");
  updateSearchSeats(type);
}

function updateSearchSeats(type) {
  const seatsEl = document.getElementById("seats");
  if (!seatsEl) return;

  const max = type === "all" ? 5 : getVehicleInfo(type).maxSeats;
  const options = [];
  for (let i = 1; i <= max; i++) {
    options.push(`<option value="${i}">${i} Seat${i > 1 ? "s" : ""}</option>`);
  }
  seatsEl.innerHTML = options.join("");
}

function updatePublishSeats() {
  const type = document.getElementById("pubVehicle")?.value || "car";
  const seatsEl = document.getElementById("pubSeats");
  if (!seatsEl) return;

  const max = getVehicleInfo(type).maxSeats;
  const options = [];
  for (let i = 1; i <= max; i++) {
    options.push(`<option value="${i}">${i} Seat${i > 1 ? "s" : ""}</option>`);
  }
  seatsEl.innerHTML = options.join("");

  const fareEl = document.getElementById("pubFare");
  if (fareEl && !fareEl.dataset.touched) {
    fareEl.value = type === "twowheeler" ? 80 : type === "auto" ? 100 : 150;
  }
}

function login() {
  const phone = document.getElementById("loginPhone").value.trim();
  if (phone.length < 10) {
    toast("Enter a valid 10-digit number");
    return;
  }
  document.getElementById("otpPhone").textContent = phone;
  document.getElementById("otpModal").classList.remove("hidden");
}

function closeOtpModal() {
  document.getElementById("otpModal").classList.add("hidden");
}

function verifyOtp() {
  const otp = document.getElementById("otpInput").value.trim();
  if (otp.length < 4) {
    toast("Enter the 4-digit OTP");
    return;
  }

  const phone = document.getElementById("loginPhone").value.trim();
  save(STORAGE.user, { name: "Karthik Kumar", phone, trips: 12, savings: 2400 });
  localStorage.setItem(STORAGE.loggedIn, "true");

  closeOtpModal();
  document.getElementById("splashScreen").classList.add("hidden");
  document.getElementById("mainApp").classList.remove("hidden");

  updateProfile();
  initMaps();
  toast("Welcome to Strangers Pickup!");
}

function logout() {
  if (!confirm("Logout?")) return;
  localStorage.removeItem(STORAGE.loggedIn);
  stopTrackingAnimation();
  document.getElementById("mainApp").classList.add("hidden");
  document.getElementById("splashScreen").classList.remove("hidden");
  toast("Logged out");
}

function showScreen(screenId, navBtn) {
  closeSubScreen();

  document.querySelectorAll(".screen").forEach((s) => {
    if (!s.classList.contains("sub-screen")) {
      s.classList.remove("active");
    }
  });

  const screen = document.getElementById(screenId);
  if (screen) screen.classList.add("active");

  document.querySelectorAll(".nav-item").forEach((n) => n.classList.remove("active"));
  if (navBtn) navBtn.classList.add("active");

  if (screenId === "ridesScreen") renderRidesList(lastSearchResults);
  if (screenId === "publishScreen") updateDriverStatusUI();
  if (screenId === "trackingScreen") {
    initTrackingMap();
    updateTrackingCard();
    if (activeBooking) startTrackingAnimation();
    else stopTrackingAnimation();
  }
}

function openSubScreen(screenId) {
  const screen = document.getElementById(screenId);
  if (!screen) return;
  screen.classList.add("active");

  if (screenId === "bookingsScreen") renderBookingsList();
  if (screenId === "publishedScreen") renderPublishedList();
  if (screenId === "driverVerifyScreen") renderDriverVerification();
}

function closeSubScreen() {
  document.querySelectorAll(".sub-screen").forEach((s) => s.classList.remove("active"));
}

function selectDate() {
  const picker = document.getElementById("hiddenDatePicker");
  if (!picker) return;

  picker.value = [
    selectedDate.getFullYear(),
    String(selectedDate.getMonth() + 1).padStart(2, "0"),
    String(selectedDate.getDate()).padStart(2, "0"),
  ].join("-");

  const today = new Date();
  picker.min = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  picker.onchange = () => {
    const parts = picker.value.split("-");
    selectedDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    document.getElementById("travelDate").textContent = formatDate(selectedDate);
  };

  if (typeof picker.showPicker === "function") {
    picker.showPicker();
  } else {
    picker.click();
  }
}

function filterByVehicle(rides, type) {
  if (!type || type === "all") return rides;
  return rides.filter((r) => getVehicleType(r) === type);
}

function searchRides() {
  const pickup = document.getElementById("pickup").value.trim();
  const dropoff = document.getElementById("dropoff").value.trim();
  const seatsNeeded = parseInt(document.getElementById("seats").value, 10);

  if (!pickup || !dropoff) {
    toast("Enter pickup and drop-off");
    return;
  }

  const pickupKey = pickup.toLowerCase().split(",")[0].trim();
  const dropKey = dropoff.toLowerCase().split(",")[0].trim();

  let matches = getAllRides().filter((ride) => {
    return (
      ride.seats >= seatsNeeded &&
      ride.pickup.toLowerCase().includes(pickupKey) &&
      ride.dropoff.toLowerCase().includes(dropKey)
    );
  });

  matches = filterByVehicle(matches, selectedVehicleType);

  lastSearchResults = matches.length ? matches : filterByVehicle(getAllRides(), selectedVehicleType);
  currentRideFilter = selectedVehicleType === "all" ? "all" : selectedVehicleType;

  document.querySelectorAll("#ridesFilter .filter-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.filter === currentRideFilter);
  });

  renderRidesList(lastSearchResults);
  showScreen("ridesScreen", document.querySelectorAll(".nav-item")[1]);

  const typeLabel = selectedVehicleType === "all" ? "" : ` ${getVehicleInfo(selectedVehicleType).label}`;
  toast(matches.length
    ? `Found ${matches.length}${typeLabel} ride(s)`
    : `No exact match — showing available${typeLabel} rides`);
}

function filterRides(type, btn) {
  currentRideFilter = type;
  document.querySelectorAll("#ridesFilter .filter-chip").forEach((c) => c.classList.remove("active"));
  if (btn) btn.classList.add("active");

  const base = lastSearchResults || getAllRides();
  renderRidesList(filterByVehicle(base, type));
}

function renderRideCard(ride, showBook) {
  const type = getVehicleType(ride);
  const info = getVehicleInfo(type);
  const bookBtn = showBook
    ? `<button type="button" class="ride-btn" data-book="${ride.id}">Book This Ride</button>`
    : "";

  const verifiedBadge = ride.verified !== false
    ? `<span class="verified-badge">✓ Verified Driver</span>`
    : "";

  return `
    <div class="ride-card">
      <span class="vehicle-badge badge-${type}">${info.icon} ${info.label}</span>
      ${verifiedBadge}
      <div class="driver">
        <div class="driver-info">
          <div class="avatar-small">${getInitials(ride.driver)}</div>
          <div>
            <strong>${ride.driver}</strong>
            <div class="rating">⭐ ${ride.rating} · ${ride.car}</div>
          </div>
        </div>
        <div class="price">₹${ride.fare}</div>
      </div>
      <div class="route">
        🟢 ${ride.pickup}<br>
        🔴 ${ride.dropoff}<br>
        🕐 ${ride.time} · ${ride.seats} seat${ride.seats > 1 ? "s" : ""} left
      </div>
      ${bookBtn}
    </div>
  `;
}

function bindBookButtons(container) {
  container.querySelectorAll("[data-book]").forEach((btn) => {
    btn.addEventListener("click", () => bookRide(btn.getAttribute("data-book")));
  });
}

function renderRidesList(rides) {
  const list = document.getElementById("ridesList");
  if (!list) return;

  let data = rides || getAllRides();
  data = filterByVehicle(data, currentRideFilter);

  if (!data.length) {
    list.innerHTML = `<div class="empty-state"><span>🚗</span><h3>No rides found</h3><p>Try a different vehicle type or route</p></div>`;
    return;
  }

  list.innerHTML = data.map((r) => renderRideCard(r, true)).join("");
  bindBookButtons(list);
}

function bookRide(rideId) {
  const ride = getAllRides().find((r) => r.id === rideId);
  if (!ride) return;

  const info = getVehicleInfo(getVehicleType(ride));

  activeBooking = {
    ...ride,
    status: TRACKING_STEPS[0],
    progress: 10,
    bookedAt: new Date().toISOString(),
  };

  save(STORAGE.booking, activeBooking);

  const bookings = getBookings();
  bookings.unshift(activeBooking);
  save(STORAGE.bookings, bookings);

  updateTrackBadge();
  updateTrackingCard();
  toast(`Booked ${info.label} with ${ride.driver} — ₹${ride.fare}`);
  showScreen("trackingScreen", document.querySelectorAll(".nav-item")[3]);
}

function startTrackingAnimation() {
  stopTrackingAnimation();
  trackingStep = 0;

  trackingInterval = setInterval(() => {
    if (!activeBooking) return;
    trackingStep = (trackingStep + 1) % TRACKING_STEPS.length;
    activeBooking.status = TRACKING_STEPS[trackingStep];
    activeBooking.progress = Math.min(95, (trackingStep + 1) * 20);
    save(STORAGE.booking, activeBooking);
    updateTrackingCard();
    updateDriverMarker(activeBooking.progress);
  }, 4000);
}

function stopTrackingAnimation() {
  if (trackingInterval) {
    clearInterval(trackingInterval);
    trackingInterval = null;
  }
}

function updateTrackBadge() {
  const badge = document.getElementById("trackBadge");
  if (badge) badge.classList.toggle("hidden", !activeBooking);
}

function updateTrackingCard() {
  const card = document.getElementById("trackingCard");
  if (!card) return;

  const booking = activeBooking || load(STORAGE.booking, null);

  if (!booking) {
    card.innerHTML = `
      <div class="empty-state">
        <span>📍</span>
        <h3>No active ride</h3>
        <p>Book a ride to start live tracking</p>
        <button type="button" class="primary-btn" id="browseRidesBtn">Browse Rides</button>
      </div>`;
    document.getElementById("browseRidesBtn")?.addEventListener("click", () => {
      showScreen("ridesScreen", document.querySelectorAll(".nav-item")[1]);
    });
    return;
  }

  activeBooking = booking;
  const type = getVehicleType(booking);
  const info = getVehicleInfo(type);
  const progress = booking.progress || 10;

  card.innerHTML = `
    <span class="vehicle-badge badge-${type}">${info.icon} ${info.label}</span>
    <h3>Your Ride</h3>
    <p>${info.icon} ${booking.car}</p>
    <p>Driver: <strong>${booking.driver}</strong></p>
    <p>🟢 ${booking.pickup}</p>
    <p>🔴 ${booking.dropoff}</p>
    <p>🕐 ${booking.time} · Fare: ₹${booking.fare}</p>
    <div class="tracking-progress"><div class="tracking-progress-bar" style="width:${progress}%"></div></div>
    <p class="status">${booking.status || TRACKING_STEPS[0]}</p>
    <div class="tracking-actions">
      <button type="button" class="secondary-btn" id="callDriverBtn">📞 Call</button>
      <button type="button" class="danger-btn" id="cancelRideBtn">Cancel</button>
    </div>`;

  document.getElementById("callDriverBtn")?.addEventListener("click", () => toast("Calling driver (demo)"));
  document.getElementById("cancelRideBtn")?.addEventListener("click", cancelRide);
}

function cancelRide() {
  if (!confirm("Cancel this ride?")) return;
  activeBooking = null;
  localStorage.removeItem(STORAGE.booking);
  stopTrackingAnimation();
  updateTrackBadge();
  if (usingGoogleMaps) {
    if (trackingDirectionsRenderer) trackingDirectionsRenderer.setMap(null);
    if (driverMarker) driverMarker.setMap(null);
  } else {
    refreshMapDisplay("trackingMap", false);
  }
  updateTrackingCard();
  toast("Ride cancelled");
}

function publishRide() {
  if (!isDriverVerified()) {
    toast("Complete driver verification first");
    openSubScreen("driverVerifyScreen");
    return;
  }

  const pickup = document.getElementById("pubPickup").value.trim();
  const dropoff = document.getElementById("pubDrop").value.trim();
  const vehicleType = document.getElementById("pubVehicle").value;
  const time = document.getElementById("pubTime").value;
  const seats = parseInt(document.getElementById("pubSeats").value, 10);
  const fare = parseInt(document.getElementById("pubFare").value, 10);
  const info = getVehicleInfo(vehicleType);

  if (!pickup || !dropoff || !time || !fare || fare < 1) {
    toast("Fill in all fields correctly");
    return;
  }

  if (seats > info.maxSeats) {
    toast(`${info.label} allows max ${info.maxSeats} seat(s)`);
    return;
  }

  const [hours, minutes] = time.split(":");
  const h = parseInt(hours, 10);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  const user = load(STORAGE.user, { name: "Karthik Kumar" });

  const newRide = {
    id: "ride-" + Date.now(),
    driver: user.name,
    vehicleType,
    car: info.models[0],
    rating: 4.9,
    verified: true,
    pickup,
    dropoff,
    time: `${h12}:${minutes} ${ampm}`,
    seats,
    fare,
  };

  const published = getPublishedRides();
  published.unshift(newRide);
  save(STORAGE.published, published);

  document.getElementById("pubPickup").value = "";
  document.getElementById("pubDrop").value = "";

  toast(`${info.label} ride published!`);
  showScreen("ridesScreen", document.querySelectorAll(".nav-item")[1]);
}

function renderBookingsList() {
  const list = document.getElementById("bookingsList");
  if (!list) return;

  const bookings = getBookings();
  if (!bookings.length) {
    list.innerHTML = `<div class="empty-state"><span>📋</span><h3>No bookings</h3><p>Search and book a ride</p></div>`;
    return;
  }

  list.innerHTML = bookings.map((r) => renderRideCard(r, false)).join("");
}

function renderPublishedList() {
  const list = document.getElementById("publishedList");
  if (!list) return;

  const published = getPublishedRides();
  if (!published.length) {
    list.innerHTML = `<div class="empty-state"><span>🚗</span><h3>No published rides</h3><p>Publish your first ride</p></div>`;
    return;
  }

  list.innerHTML = published.map((r) => renderRideCard(r, false)).join("");
}

function updateProfile() {
  const user = load(STORAGE.user, { name: "Karthik Kumar", trips: 12, savings: 2400 });
  const nameEl = document.getElementById("profileName");
  const avatarEl = document.getElementById("profileAvatar");
  const tripsEl = document.getElementById("profileTrips");
  const savingsEl = document.getElementById("profileSavings");

  if (nameEl) nameEl.textContent = user.name;
  if (avatarEl) avatarEl.textContent = getInitials(user.name);
  if (tripsEl) tripsEl.textContent = user.trips || 12;
  if (savingsEl) savingsEl.textContent = `₹${(user.savings || 2400).toLocaleString("en-IN")}`;
  updateDriverStatusUI();
}

function toggleDarkMode() {
  const on = document.getElementById("darkModeToggle")?.checked;
  document.body.classList.toggle("dark-mode", !!on);
  toast(on ? "Dark mode on" : "Dark mode off");
}

function clearDemoData() {
  if (!confirm("Clear all demo data?")) return;
  localStorage.removeItem(STORAGE.booking);
  localStorage.removeItem(STORAGE.bookings);
  localStorage.removeItem(STORAGE.published);
  localStorage.removeItem(STORAGE.driverVerification);
  activeBooking = null;
  lastSearchResults = null;
  stopTrackingAnimation();
  updateTrackBadge();
  updateTrackingCard();
  if (usingGoogleMaps) {
    if (trackingDirectionsRenderer) trackingDirectionsRenderer.setMap(null);
    if (driverMarker) driverMarker.setMap(null);
  } else {
    refreshMapDisplay("trackingMap", false);
  }
  toast("Demo data cleared");
}

document.addEventListener("DOMContentLoaded", () => {
  const dateEl = document.getElementById("travelDate");
  if (dateEl) dateEl.textContent = formatDate(selectedDate);

  updateSearchSeats("all");
  updatePublishSeats();

  const fareEl = document.getElementById("pubFare");
  if (fareEl) {
    fareEl.addEventListener("input", () => { fareEl.dataset.touched = "true"; });
  }

  activeBooking = load(STORAGE.booking, null);
  if (activeBooking && !activeBooking.vehicleType) {
    activeBooking.vehicleType = "car";
  }
  updateTrackBadge();

  bindLocationInputs();

  if (localStorage.getItem(STORAGE.loggedIn) === "true") {
    document.getElementById("splashScreen")?.classList.add("hidden");
    document.getElementById("mainApp")?.classList.remove("hidden");
    updateProfile();
    updateDriverStatusUI();
    initMaps();
    if (activeBooking) updateTrackingCard();
  }
});


  let sosWatchId = null;
  let latestSOSLocation = null;
  let emergencyLocationSent = false;
  let sosCountdownTimer = null;
  let sosAudioContext = null;
  let sosSirenTimer = null;

  function getEmergencySettings() {
    return load(STORAGE.emergencySettings, {
      governmentNumber: "112",
      trustedNumber: "",
      
    });
  }

  function populateEmergencySettings() {
    const settings = getEmergencySettings();
    const governmentInput = document.getElementById("governmentEmergencyNumber");
    const trustedInput = document.getElementById("trustedEmergencyNumber");
    if (governmentInput) governmentInput.value = settings.governmentNumber || "112";
    if (trustedInput) trustedInput.value = settings.trustedNumber || "";
  }

  function saveEmergencySettings() {
    const governmentNumber = document.getElementById("governmentEmergencyNumber")?.value.replace(/[^0-9+]/g, "") || "";
    const trustedNumber = document.getElementById("trustedEmergencyNumber")?.value.replace(/\D/g, "").slice(0, 10) || "";
    if (!governmentNumber || trustedNumber.length !== 10) {
      toast("Enter a valid 10-digit emergency contact number");
      return false;
    }

    save(STORAGE.emergencySettings, { governmentNumber, trustedNumber });
    toast("Emergency details saved");
    return true;
  }

  function buildEmergencyMessage() {
    if (!latestSOSLocation) return "";
    return "Emergency! I need help. My live location is: " + latestSOSLocation.mapUrl;
  }

  function sendEmergencyLocation() {
    const settings = getEmergencySettings();
    const message = buildEmergencyMessage();
    if (message && settings.trustedNumber) {
      emergencyLocationSent = true;
      window.open("sms:" + settings.trustedNumber + "?body=" + encodeURIComponent(message), "_blank");
      window.setTimeout(callEmergency, 250);
    } else {
      callEmergency();
    }
    return true;
  }

  function playSiren() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    sosAudioContext = new AudioContext();
    const oscillator = sosAudioContext.createOscillator();
    const gain = sosAudioContext.createGain();
    oscillator.type = "square";
    gain.gain.value = 0.18;
    oscillator.connect(gain);
    gain.connect(sosAudioContext.destination);
    oscillator.start();
    let high = false;
    const changeTone = () => {
      if (!sosAudioContext) return;
      high = !high;
      oscillator.frequency.setValueAtTime(high ? 1250 : 750, sosAudioContext.currentTime);
    };
    changeTone();
    sosSirenTimer = window.setInterval(changeTone, 450);
    sosAudioContext._sosOscillator = oscillator;
  }

  function stopSiren() {
    if (sosSirenTimer !== null) window.clearInterval(sosSirenTimer);
    sosSirenTimer = null;
    if (sosAudioContext) {
      try { sosAudioContext._sosOscillator?.stop(); } catch (error) {}
      sosAudioContext.close();
    }
    sosAudioContext = null;
  }

  function cancelSOSCountdown() {
    if (sosCountdownTimer !== null) window.clearInterval(sosCountdownTimer);
    sosCountdownTimer = null;
    stopSiren();
    document.getElementById("sosButton")?.classList.remove("active", "pending");
    document.getElementById("sosCountdown").classList.remove("show");
    document.getElementById("sosCountdown").textContent = "";
    document.getElementById("sosLocation").textContent = "SOS cancelled. No call or location message was sent.";
  }

  function startSOSCountdown() {
    const countdown = document.getElementById("sosCountdown");
    const button = document.getElementById("sosButton");
    let secondsLeft = 5;
    button.classList.add("pending");
    countdown.classList.add("show");
    countdown.innerHTML = "SOS starts in " + secondsLeft + " seconds" +
      '<button class="sos-cancel" onclick="cancelSOSCountdown()">Cancel SOS</button>';
    sosCountdownTimer = window.setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        window.clearInterval(sosCountdownTimer);
        sosCountdownTimer = null;
        countdown.classList.remove("show");
        countdown.textContent = "";
        button.classList.remove("pending");
        activateSOS();
        return;
      }
      countdown.firstChild.textContent = "SOS starts in " + secondsLeft + " seconds";
    }, 1000);
  }

  function activateSOS() {
    const panel = document.getElementById("sosPanel");
    const button = document.getElementById("sosButton");
    if (sosWatchId !== null) return;

    if (!navigator.geolocation) {
      document.getElementById("sosLocation").textContent = "Live location is not supported. Calling emergency services.";
      playSiren();
      callEmergency();
      return;
    }

    button.classList.add("active");
    emergencyLocationSent = false;
    playSiren();

    document.getElementById("sosLocation").textContent =
      "Requesting your live GPS location...";

    sosWatchId = navigator.geolocation.watchPosition(
      function (position) {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const accuracy = Math.round(position.coords.accuracy);

        const mapUrl =
          "https://maps.google.com/?q=" + latitude + "," + longitude;

        latestSOSLocation = {
          latitude: latitude,
          longitude: longitude,
          accuracy: accuracy,
          mapUrl: mapUrl
        };

        if (!emergencyLocationSent && getEmergencySettings().trustedNumber) {
          sendEmergencyLocation();
        }

        document.getElementById("sosLocation").innerHTML =
          "Live location updated<br>" +
          "Accuracy: approximately " + accuracy + " metres<br>" +
          '<a href="' + mapUrl + '" target="_blank" rel="noopener">' +
          "Open location on map</a>";
      },
      function (error) {
        let message = "Unable to access your location.";

        if (error.code === error.PERMISSION_DENIED) {
          message =
            "Location permission was denied. Enable location access in browser settings.";
        } else if (error.code === error.TIMEOUT) {
          message = "Location request timed out. Please try again.";
        }

        document.getElementById("sosLocation").textContent = message;
        callEmergency();
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000
      }
    );
  }

  function toggleSOS() {
    const panel = document.getElementById("sosPanel");
    panel.classList.add("show");
    populateEmergencySettings();
    if (sosWatchId !== null || sosCountdownTimer !== null) return;
    document.getElementById("sosLocation").textContent = "Press cancel within 5 seconds to stop the emergency alert.";
    startSOSCountdown();
  }

  function shareLiveLocation() {
    if (!latestSOSLocation) {
      alert("Waiting for GPS location. Please try again shortly.");
      return;
    }

    const message = buildEmergencyMessage();

    if (navigator.share) {
      navigator.share({
        title: "Emergency Live Location",
        text: message,
        url: latestSOSLocation.mapUrl
      }).catch(function () {});
    } else {
      window.location.href =
        "sms:?body=" + encodeURIComponent(message);
    }
  }

  function callEmergency() {
    const settings = getEmergencySettings();
    window.location.href = "tel:" + (settings.governmentNumber || "112");
  }

  function stopSOS() {
    if (sosCountdownTimer !== null) cancelSOSCountdown();
    if (sosWatchId !== null) {
      navigator.geolocation.clearWatch(sosWatchId);
      sosWatchId = null;
    }

    document.getElementById("sosButton").classList.remove("active");
    stopSiren();
    document.getElementById("sosPanel").classList.remove("show");
    document.getElementById("sosLocation").textContent =
      "Live location sharing stopped.";

    latestSOSLocation = null;
  }
