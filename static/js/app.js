const TMDB_API_KEY = '1cf50e6248dc270629e802686245c2c8';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const IMG_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const ORIGINAL_IMG_BASE_URL = 'https://image.tmdb.org/t/p/original';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.querySelector('.search-btn');
const trendingRow = document.getElementById('trending-movies');
const searchResultsRow = document.getElementById('search-results');
const searchResultsSection = document.getElementById('search-results-section');
const recommendedRow = document.getElementById('recommended-movies');
const recommendationsSection = document.getElementById('recommendations-section');
const listMoviesRow = document.getElementById('list-movies');
const myListSection = document.getElementById('my-list-section');
const recommendedQuery = document.getElementById('recommended-query');
const loader = document.getElementById('loader');

const movieModal = document.getElementById('movieModal');
const modalDetails = document.getElementById('modal-details');
const modalSimilarMovies = document.getElementById('modal-similar-movies');
const trailerModal = document.getElementById('trailerModal');
const trailerContainer = document.getElementById('trailer-container');

// State
let myMovieList = JSON.parse(localStorage.getItem('netflex_list')) || [];
let currentHeroMovie = null;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Navbar scroll effect
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            document.querySelector('.navbar').classList.add('scrolled');
        } else {
            document.querySelector('.navbar').classList.remove('scrolled');
        }
    });

    // Close Modals
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if(e.target.classList.contains('trailer-close')){
                trailerModal.style.display = 'none';
                trailerContainer.innerHTML = '';
            } else {
                movieModal.style.display = 'none';
            }
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target == movieModal) {
            movieModal.style.display = 'none';
        }
        if (e.target == trailerModal) {
            trailerModal.style.display = 'none';
            trailerContainer.innerHTML = '';
        }
    });

    // Search Action (Live typing & Enter)
    let searchTimeout;
    const performSearch = () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            handleSearch();
        }, 300); // 300ms debounce
    }
    
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('input', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });

    // Load initial data
    loadTrending();
    renderMyList();

    // Slider controls
    document.querySelectorAll('.movie-row-container').forEach(container => {
        const row = container.querySelector('.movie-row');
        const leftBtn = container.querySelector('.slider-left');
        const rightBtn = container.querySelector('.slider-right');

        leftBtn.addEventListener('click', () => {
            row.scrollBy({ left: -row.offsetWidth / 1.5, behavior: 'smooth' });
        });

        rightBtn.addEventListener('click', () => {
            row.scrollBy({ left: row.offsetWidth / 1.5, behavior: 'smooth' });
        });
    });
});

// TMDB Fetch Help
async function fetchTMDBData(title) {
    try {
        const res = await fetch(`${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(title)}`);
        const data = await res.json();
        if (data.results && data.results.length > 0) {
            return data.results[0]; // Return top match
        }
    } catch (e) {
        console.error('TMDB API Error:', e);
    }
    return null;
}

// Set Hero Movie
async function setHero(movieData) {
    currentHeroMovie = movieData;
    const tmdbData = await fetchTMDBData(movieData.Movie_Title);
    
    document.getElementById('hero-title').innerText = movieData.Movie_Title;
    document.getElementById('hero-overview').innerText = movieData.Movie_Overview || (tmdbData ? tmdbData.overview : 'An amazing movie you must watch.');
    
    let year = movieData.Movie_Release_Date ? movieData.Movie_Release_Date.split('-')[0] : 'N/A';
    document.getElementById('hero-year').innerText = year;
    
    // Fallback ratings and genres for UI realism based on image
    let rating = tmdbData ? tmdbData.vote_average.toFixed(1) : '9.0';
    document.getElementById('hero-rating').innerText = rating;
    
    let genresStr = movieData.Movie_Genre ? movieData.Movie_Genre.split(' ').slice(0,3).join(' • ') : 'Action • Crime • Drama';
    document.getElementById('hero-genres').innerText = genresStr;

    if (tmdbData && tmdbData.backdrop_path) {
        document.getElementById('hero-section').style.backgroundImage = `url(${ORIGINAL_IMG_BASE_URL}${tmdbData.backdrop_path})`;
    } else {
        document.getElementById('hero-section').style.backgroundImage = 'url(https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070)';
    }

    const heroPlayBtn = document.getElementById('hero-play-btn');
    const heroListBtn = document.getElementById('hero-list-btn');

    heroPlayBtn.onclick = () => playTrailer(tmdbData ? tmdbData.id : null, movieData.Movie_Title);
    
    // Attach More Info to an openModal using exposed window function
    window.openHeroModal = () => openModal(movieData, tmdbData);

    // Toggle List
    updateListButton(heroListBtn, movieData);
    heroListBtn.onclick = () => {
        toggleMyList(movieData);
        updateListButton(heroListBtn, movieData);
        renderMyList();
    };
}

// Generate Movie Card UI
async function createMovieCard(movieData, containerItem) {
    const tmdbData = await fetchTMDBData(movieData.Movie_Title);
    
    const card = document.createElement('div');
    card.className = 'movie-card';
    
    let posterPath = 'https://via.placeholder.com/500x750/1a1a1a/ffffff?text=' + encodeURIComponent(movieData.Movie_Title);
    if (tmdbData && tmdbData.poster_path) {
        posterPath = `${IMG_BASE_URL}${tmdbData.poster_path}`;
    }

    card.innerHTML = `
        <img src="${posterPath}" alt="${movieData.Movie_Title}" loading="lazy">
        <div class="card-info">
            <div class="card-title">${movieData.Movie_Title}</div>
            <div class="card-meta">Match • ${movieData.Movie_Release_Date ? movieData.Movie_Release_Date.split('-')[0] : 'N/A'}</div>
        </div>
    `;

    card.addEventListener('click', () => openModal(movieData, tmdbData));
    containerItem.appendChild(card);
}

// API Calls
async function loadTrending() {
    try {
        const res = await fetch('/api/movies');
        const movies = await res.json();
        if (movies.length > 0) {
            setHero(movies[Math.floor(Math.random() * 10)]);
            movies.forEach(movie => createMovieCard(movie, trendingRow));
        }
    } catch (e) {
        console.error(e);
        trendingRow.innerHTML = '<p style="color:red; padding: 20px;">Could not load movies.</p>';
    }
}

async function handleSearch() {
    const query = searchInput.value.trim();
    const heroSection = document.getElementById('hero-section');
    const trendingSection = document.getElementById('trending');
    const myListSectionDOM = document.getElementById('my-list-section');

    if (!query) {
        // Restore default view if search is empty
        searchResultsSection.style.display = 'none';
        recommendationsSection.style.display = 'none';
        heroSection.style.display = 'flex';
        trendingSection.style.display = 'block';
        if (myMovieList.length > 0) myListSectionDOM.style.display = 'block';
        
        // Remove padding-top from main content
        document.getElementById('main-content').style.marginTop = '-80px';
        return;
    }

    // Hide everything else and setup search grid
    heroSection.style.display = 'none';
    trendingSection.style.display = 'none';
    myListSectionDOM.style.display = 'none';
    document.getElementById('main-content').style.marginTop = '0';
    
    searchResultsSection.style.display = 'block';
    
    // Check if the old query span exists (from updated index.html)
    const queryDisplay = document.getElementById('search-query-display');
    if (queryDisplay) queryDisplay.innerText = query;

    searchResultsRow.innerHTML = '<div class="spinner"></div>';
    recommendationsSection.style.display = 'none';

    try {
        const res = await fetch(`/api/search?query=${encodeURIComponent(query)}`);
        const movies = await res.json();
        
        searchResultsRow.innerHTML = '';
        if (movies.length > 0) {
            movies.forEach(movie => createMovieCard(movie, searchResultsRow));
        } else {
            searchResultsRow.innerHTML = '<p style="padding: 20px;">No movies found.</p>';
        }
    } catch (e) {
        console.error(e);
    }
}

async function loadRecommendations(movieTitle) {
    loader.style.display = 'block';
    recommendedRow.innerHTML = '';
    
    try {
        const res = await fetch(`/api/recommend?movie=${encodeURIComponent(movieTitle)}`);
        const data = await res.json();
        
        loader.style.display = 'none';
        
        if (data.error) {
            console.error(data.error);
            return;
        }

        recommendationsSection.style.display = 'block';
        recommendedQuery.innerText = movieTitle;
        
        data.forEach(movie => createMovieCard(movie, recommendedRow));
    } catch (e) {
        loader.style.display = 'none';
        console.error(e);
    }
}

// Modal Logic
function openModal(movieData, tmdbData) {
    let backdropStr = tmdbData && tmdbData.backdrop_path 
        ? `<img src="${ORIGINAL_IMG_BASE_URL}${tmdbData.backdrop_path}" class="modal-header-img">`
        : `<div class="modal-header-img" style="background:#333; display:flex; align-items:center; justify-content:center;"><h1>${movieData.Movie_Title}</h1></div>`;

    const isListed = myMovieList.some(m => m.Movie_ID === movieData.Movie_ID);
    const listBtnText = isListed ? '<i class="fas fa-check"></i> Remove from List' : '<i class="fas fa-plus"></i> Add to My List';

    modalDetails.innerHTML = `
        ${backdropStr}
        <div class="modal-info-container">
            <h2 class="modal-title">${movieData.Movie_Title}</h2>
            <div class="modal-meta">
                <span class="match">99% Match</span>
                <span>${movieData.Movie_Release_Date ? movieData.Movie_Release_Date.split('-')[0] : 'N/A'}</span>
                <span>${movieData.Movie_Genre || 'Various'}</span>
            </div>
            <div class="hero-buttons" style="margin-bottom: 20px;">
                <button class="btn btn-primary" onclick="playTrailer(${tmdbData ? tmdbData.id : null}, '${movieData.Movie_Title.replace(/'/g, "\\'")}')"><i class="fas fa-play"></i> Play Trailer</button>
                <button class="btn btn-secondary" onclick="toggleMyListFromModal(this, '${encodeURIComponent(JSON.stringify(movieData))}')">${listBtnText}</button>
            </div>
            <p class="modal-desc">${movieData.Movie_Overview || (tmdbData ? tmdbData.overview : 'No overview available for this title.')}</p>
        </div>
    `;

    movieModal.style.display = 'block';

    // Load recommendations in modal
    modalSimilarMovies.innerHTML = '<div class="spinner"></div>';
    fetch(`/api/recommend?movie=${encodeURIComponent(movieData.Movie_Title)}`)
        .then(res => res.json())
        .then(data => {
            modalSimilarMovies.innerHTML = '';
            if (data.error) {
                modalSimilarMovies.innerHTML = '<p>No similar titles found.</p>';
            } else {
                data.slice(0, 8).forEach(movie => createMovieCard(movie, modalSimilarMovies));
            }
        });
}

// YouTube Trailer
async function playTrailer(tmdbId, title) {
    let youtubeKey = null;
    
    if (tmdbId) {
        try {
            const res = await fetch(`${TMDB_BASE_URL}/movie/${tmdbId}/videos?api_key=${TMDB_API_KEY}`);
            const data = await res.json();
            if (data.results && data.results.length > 0) {
                const trailer = data.results.find(v => v.type === 'Trailer' && v.site === 'YouTube') || data.results[0];
                youtubeKey = trailer.key;
            }
        } catch (e) { console.error(e); }
    }

    if (youtubeKey) {
        trailerContainer.innerHTML = `<iframe src="https://www.youtube.com/embed/${youtubeKey}?autoplay=1" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    } else {
        trailerContainer.innerHTML = `<div style="padding: 50px; text-align: center; color: white;"><h2>Trailer not available for ${title}</h2></div>`;
    }
    
    trailerModal.style.display = 'block';
}

// My List LocalStorage
function toggleMyList(movieData) {
    const index = myMovieList.findIndex(m => m.Movie_ID === movieData.Movie_ID);
    if (index === -1) {
        myMovieList.push(movieData);
    } else {
        myMovieList.splice(index, 1);
    }
    localStorage.setItem('netflex_list', JSON.stringify(myMovieList));
}

// Exposed to global so onclick in modal string works
window.toggleMyListFromModal = function(btn, movieDataStr) {
    const movieData = JSON.parse(decodeURIComponent(movieDataStr));
    toggleMyList(movieData);
    
    const isListed = myMovieList.some(m => m.Movie_ID === movieData.Movie_ID);
    btn.innerHTML = isListed ? '<i class="fas fa-check"></i> Remove from List' : '<i class="fas fa-plus"></i> Add to My List';
    
    if (currentHeroMovie && currentHeroMovie.Movie_ID === movieData.Movie_ID) {
        updateListButton(document.getElementById('hero-list-btn'), currentHeroMovie);
    }
    renderMyList();
}

function updateListButton(btn, movieData) {
    if (!btn || !movieData) return;
    const isListed = myMovieList.some(m => m.Movie_ID === movieData.Movie_ID);
    btn.innerHTML = isListed ? '<i class="fas fa-check"></i> Remove from List' : '<i class="fas fa-plus"></i> Add to My List';
}

function renderMyList() {
    listMoviesRow.innerHTML = '';
    if (myMovieList.length > 0) {
        myListSection.style.display = 'block';
        myMovieList.forEach(movie => createMovieCard(movie, listMoviesRow));
    } else {
        myListSection.style.display = 'none';
    }
}

window.handleCategory = function(category) { 
    searchInput.value = category; 
    handleSearch(); 
};

window.goHome = function() {
    searchInput.value = '';
    handleSearch();
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.showMyListOnly = function() { const heroSection = document.getElementById('hero-section'); const trendingSection = document.getElementById('trending'); const recommendationsSection = document.getElementById('recommendations-section'); const searchResultsSection = document.getElementById('search-results-section'); searchInput.value = ''; heroSection.style.display = 'none'; trendingSection.style.display = 'none'; recommendationsSection.style.display = 'none'; searchResultsSection.style.display = 'block'; document.getElementById('main-content').style.marginTop = '0'; const queryDisplay = document.getElementById('search-query-display'); if (queryDisplay) queryDisplay.innerText = 'My List'; searchResultsRow.innerHTML = ''; if (myMovieList.length > 0) { myMovieList.forEach(movie => createMovieCard(movie, searchResultsRow)); } else { searchResultsRow.innerHTML = '<p style="padding: 20px;">You have not added anything to your list yet.</p>'; } myListSection.style.display = 'none'; };

// Splash Screen Intro
document.addEventListener('DOMContentLoaded', () => { setTimeout(() => { const splash = document.getElementById('splash-screen'); if(splash) { splash.classList.add('fade-out'); setTimeout(() => splash.style.display = 'none', 1000); } }, 5000); });

// Auth Logic
const authModal = document.getElementById('authModal'); let isSignUpMode = false; window.openAuthModal = () => { authModal.style.display = 'block'; }; document.querySelectorAll('.auth-close').forEach(btn => btn.addEventListener('click', () => authModal.style.display = 'none')); window.addEventListener('click', (e) => { if (e.target === authModal) authModal.style.display = 'none'; }); window.toggleAuthMode = () => { isSignUpMode = !isSignUpMode; document.getElementById('auth-title').innerText = isSignUpMode ? 'Sign Up' : 'Sign In'; document.getElementById('auth-submit-btn').innerText = isSignUpMode ? 'Sign Up' : 'Sign In'; document.getElementById('name-group').style.display = isSignUpMode ? 'block' : 'none'; document.getElementById('auth-toggle-text').innerHTML = isSignUpMode ? 'Already have an account? <a href="#" onclick="toggleAuthMode()">Sign in now.</a>' : 'New to MovieFlix? <a href="#" onclick="toggleAuthMode()">Sign up now.</a>'; }; window.handleAuth = (e) => { e.preventDefault(); const email = document.getElementById('auth-email').value; localStorage.setItem('movieflix_user', email); alert(isSignUpMode ? 'Account created successfully! Welcome ' + email : 'Successfully signed in as ' + email); authModal.style.display = 'none'; const signinBtn = document.querySelector('.btn-signin'); if(signinBtn) { signinBtn.innerText = 'Sign Out'; signinBtn.onclick = () => { localStorage.removeItem('movieflix_user'); location.reload(); }; } }; // Check active session on load
document.addEventListener('DOMContentLoaded', () => { const user = localStorage.getItem('movieflix_user'); if(user) { const signinBtn = document.querySelector('.btn-signin'); if(signinBtn) { signinBtn.innerText = 'Sign Out'; signinBtn.onclick = () => { localStorage.removeItem('movieflix_user'); location.reload(); }; } } });

window.scrollToTrending = function(e) { if(e) e.preventDefault(); searchInput.value = ''; handleSearch(); setTimeout(() => { const trendingElem = document.getElementById('trending'); if(trendingElem) { const topOffset = trendingElem.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo({ top: topOffset, behavior: 'smooth' }); } }, 100); };
