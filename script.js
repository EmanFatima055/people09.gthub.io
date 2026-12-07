// PEOPLEPULSE — Dynamic Random User Generator
// Real profile data is requested from RandomUser.me API.

const API_URL = "https://randomuser.me/api/";
const STORAGE_KEY = "peoplepulse-favorites-v1";

const elements = {
  image: document.getElementById("userImage"),
  name: document.getElementById("userName"),
  email: document.getElementById("userEmail"),
  location: document.getElementById("userLocation"),
  locationLine: document.getElementById("userLocationLine"),
  ageGender: document.getElementById("userAgeGender"),
  phone: document.getElementById("userPhone"),
  nationality: document.getElementById("userNationality"),
  loading: document.getElementById("loadingState"),
  content: document.getElementById("profileContent"),
  error: document.getElementById("errorState"),
  errorText: document.getElementById("errorText"),
  load: document.getElementById("loadButton"),
  retry: document.getElementById("retryButton"),
  previous: document.getElementById("previousButton"),
  next: document.getElementById("nextButton"),
  favorite: document.getElementById("favoriteButton"),
  favoriteCount: document.getElementById("favoriteCount"),
  sessionCount: document.getElementById("sessionCount"),
  historyText: document.getElementById("historyText"),
  copy: document.getElementById("copyEmail"),
  favoritesToggle: document.getElementById("favoritesToggle"),
  savedSection: document.getElementById("savedSection"),
  savedGrid: document.getElementById("savedGrid"),
  emptySaved: document.getElementById("emptySaved"),
  closeFavorites: document.getElementById("closeFavorites"),
  toast: document.getElementById("toast")
};

let profileHistory = [];
let historyIndex = -1;
let discoveryCount = 0;
let favorites = readFavorites();
let isLoading = false;
let toastTimer;

// Read saved favourites safely from localStorage.
function readFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function saveFavorites() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  renderFavorites();
  updateFavoriteCount();
}

function updateFavoriteCount() {
  elements.favoriteCount.textContent = favorites.length;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2200);
}

function setLoading(active) {
  isLoading = active;
  elements.loading.hidden = !active;
  elements.content.hidden = active;
  elements.error.hidden = true;
  elements.load.disabled = active;
  elements.previous.disabled = active || historyIndex <= 0;
  elements.next.disabled = active || historyIndex >= profileHistory.length - 1;
  elements.load.querySelector(".button-label").textContent =
    active ? "Finding a connection..." : "Discover another";
}

function showError(message) {
  elements.loading.hidden = true;
  elements.content.hidden = true;
  elements.error.hidden = false;
  elements.errorText.textContent = message;
}

// Convert the API result into a clean profile object used by the interface.
function normalizeUser(user) {
  return {
    id: user.login.uuid,
    firstName: user.name.first,
    lastName: user.name.last,
    fullName: `${user.name.first} ${user.name.last}`,
    email: user.email,
    picture: user.picture.large,
    thumbnail: user.picture.thumbnail,
    city: user.location.city,
    state: user.location.state,
    country: user.location.country,
    street: `${user.location.street.number} ${user.location.street.name}`,
    age: user.dob.age,
    gender: user.gender,
    phone: user.phone,
    nationality: user.nat
  };
}

// Fetch one new user from the live API.
async function fetchRandomUser() {
  if (isLoading) return;
  setLoading(true);

  try {
    const url = `${API_URL}?results=1&nat=us,gb,ca,au,nz,fr,de,es,br,in&inc=login,name,email,picture,location,dob,gender,phone,nat&noinfo&seed=${crypto.randomUUID()}`;
    const response = await fetch(url, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`The API returned an error (${response.status}).`);
    }

    const data = await response.json();
    if (!data.results || !data.results.length) {
      throw new Error("The API did not return a user. Please try again.");
    }

    const user = data.results[0];
    const profile = {
      id: user.login.uuid,
      fullName: `${user.name.first} ${user.name.last}`,
      email: user.email,
      picture: user.picture.large,
      thumbnail: user.picture.thumbnail,
      city: user.location.city,
      state: user.location.state,
      country: user.location.country,
      street: `${user.location.street.number} ${user.location.street.name}`,
      age: user.dob.age,
      gender: user.gender,
      phone: user.phone,
      nationality: user.nat
    };

    // Add the newly fetched profile to browsing history.
    profileHistory = profileHistory.slice(0, historyIndex + 1);
    profileHistory.push(profile);
    historyIndex = profileHistory.length - 1;
    discoveryCount += 1;

    renderProfile(profile);
    elements.sessionCount.textContent = discoveryCount;
    updateNavigation();
    elements.historyText.textContent =
      `Profile ${historyIndex + 1} of ${profileHistory.length} in this session`;
  } catch (error) {
    console.error("PeoplePulse API error:", error);
    showError("We couldn't reach RandomUser.me. Check your internet connection and try again.");
  } finally {
    isLoading = false;
    elements.load.disabled = false;
    elements.load.querySelector(".button-label").textContent = "Discover another";
    updateNavigation();
  }
}

function renderProfile(profile) {
  elements.image.src = profile.picture;
  elements.image.alt = `Portrait of ${profile.fullName}`;
  elements.name.textContent = profile.fullName;
  elements.email.textContent = profile.email;
  elements.location.textContent = `${profile.city}, ${profile.country}`;
  elements.locationLine.textContent = `${profile.city}, ${profile.country}`;
  elements.ageGender.textContent =
    `${profile.age} years · ${profile.gender.charAt(0).toUpperCase()}${profile.gender.slice(1)}`;
  elements.phone.textContent = profile.phone;
  elements.nationality.textContent = `NATIONALITY: ${profile.nationality}`;
  elements.content.hidden = false;
  elements.loading.hidden = true;
  elements.error.hidden = true;
  updateFavoriteButton(profile);
}

function updateNavigation() {
  elements.previous.disabled = isLoading || historyIndex <= 0;
  elements.next.disabled = isLoading || historyIndex < 0 || historyIndex >= profileHistory.length - 1;
}

function showHistoryProfile(direction) {
  if (isLoading) return;
  const target = historyIndex + direction;
  if (target < 0 || target >= profileHistory.length) return;

  historyIndex = target;
  const profile = profileHistory[historyIndex];
  renderProfile(profile);
  elements.historyText.textContent =
    `Profile ${historyIndex + 1} of ${profileHistory.length} in this session`;
  updateNavigation();
}

function isFavorite(profileId) {
  return favorites.some(item => item.id === profileId);
}

function updateFavoriteButton(profile = profileHistory[historyIndex]) {
  if (!profile) return;
  const saved = isFavorite(profile.id);
  elements.favorite.classList.toggle("is-favorite", saved);
  elements.favorite.textContent = saved ? "♥" : "♡";
  elements.favorite.setAttribute("aria-label", saved ? "Remove from saved profiles" : "Save this profile");
  elements.favorite.title = saved ? "Remove from saved profiles" : "Save profile";
}

function toggleFavorite() {
  const profile = profileHistory[historyIndex];
  if (!profile) return;

  if (isFavorite(profile.id)) {
    favorites = favorites.filter(item => item.id !== profile.id);
    showToast("Removed from your saved connections");
  } else {
    favorites.unshift(profile);
    showToast("Profile saved to your connections");
  }
  saveFavorites();
  updateFavoriteButton(profile);
}

function renderFavorites() {
  elements.savedGrid.replaceChildren();
  elements.emptySaved.hidden = favorites.length > 0;

  favorites.forEach(profile => {
    const card = document.createElement("article");
    card.className = "saved-card";

    const image = document.createElement("img");
    image.src = profile.thumbnail || profile.picture;
    image.alt = "";
    image.loading = "lazy";

    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = profile.fullName;
    const location = document.createElement("span");
    location.textContent = `${profile.city}, ${profile.country}`;
    info.append(name, location);

    const remove = document.createElement("button");
    remove.className = "remove-saved";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${profile.fullName}`);
    remove.addEventListener("click", () => {
      favorites = favorites.filter(item => item.id !== profile.id);
      saveFavorites();
      updateFavoriteButton();
      showToast("Saved profile removed");
    });

    card.append(image, info, remove);
    elements.savedGrid.append(card);
  });
}

async function copyEmail() {
  const profile = profileHistory[historyIndex];
  if (!profile) return;

  try {
    await navigator.clipboard.writeText(profile.email);
    showToast("Email address copied");
  } catch {
    showToast("Copy is unavailable in this browser");
  }
}

function toggleSavedSection() {
  elements.savedSection.hidden = !elements.savedSection.hidden;
  if (!elements.savedSection.hidden) {
    elements.savedSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// Event listeners
elements.load.addEventListener("click", fetchRandomUser);
elements.retry.addEventListener("click", fetchRandomUser);
elements.previous.addEventListener("click", () => showHistoryProfile(-1));
elements.next.addEventListener("click", () => showHistoryProfile(1));
elements.favorite.addEventListener("click", toggleFavorite);
elements.copy.addEventListener("click", copyEmail);
elements.favoritesToggle.addEventListener("click", toggleSavedSection);
elements.closeFavorites.addEventListener("click", () => {
  elements.savedSection.hidden = true;
});

// Initial setup and first live profile.
updateFavoriteCount();
renderFavorites();
fetchRandomUser();
