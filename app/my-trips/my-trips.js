const API_BASE_URL = 'http://localhost:3000/api';
const fallbackImage = 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80';

let allTrips = [];
let revealObserver = null;

function getStoredUser() {
    const stored = localStorage.getItem('user') || localStorage.getItem('voyago_user');
    return stored ? JSON.parse(stored) : null;
}

function formatDateDisplay(dateStr) {
    if (!dateStr) {
        console.warn('[My Trips] Missing date string');
        return 'TBD';
    }
    
    try {
        // Handle both ISO format (2026-02-15) and potentially other formats
        let date;
        
        if (typeof dateStr === 'string') {
            // If it's ISO format YYYY-MM-DD, parse it safely
            if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
                const [year, month, day] = dateStr.split('-');
                date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
            } else {
                // Try parsing as-is (handles ISO datetime strings)
                date = new Date(dateStr);
            }
        } else if (dateStr instanceof Date) {
            date = dateStr;
        } else {
            console.warn('[My Trips] Invalid date type:', typeof dateStr, dateStr);
            return 'Date unavailable';
        }
        
        // Validate the date
        if (isNaN(date.getTime())) {
            console.warn('[My Trips] Invalid date parsed:', dateStr);
            return 'Date unavailable';
        }
        
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString('en-IN', options);
    } catch (error) {
        console.error('[My Trips] Date formatting error:', error, dateStr);
        return 'Date unavailable';
    }
}

function formatCurrency(amount) {
    const num = Number(amount || 0);
    return `₹${num.toLocaleString('en-IN')}`;
}

function isTripsActive(checkInDate, checkOutDate) {
    try {
        if (!checkInDate || !checkOutDate) {
            console.warn('[My Trips] Missing dates for active status check');
            return true; // Assume active if dates missing
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        let checkIn, checkOut;
        
        // Parse check-in date
        if (typeof checkInDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(checkInDate)) {
            const [year, month, day] = checkInDate.split('-');
            checkIn = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        } else {
            checkIn = new Date(checkInDate);
        }
        
        // Parse check-out date
        if (typeof checkOutDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(checkOutDate)) {
            const [year, month, day] = checkOutDate.split('-');
            checkOut = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        } else {
            checkOut = new Date(checkOutDate);
        }
        
        // Validate dates
        if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
            console.warn('[My Trips] Invalid dates for active check:', checkInDate, checkOutDate);
            return true; // Assume active if invalid
        }
        
        return checkOut > today;
    } catch (error) {
        console.error('[My Trips] Error checking trip active status:', error);
        return true; // Assume active on error
    }
}

function renderTripCard(trip) {
    const imageUrl = trip.destinationImage || trip.hotelImage || fallbackImage;
    const isActive = isTripsActive(trip.checkInDate, trip.checkOutDate);
    const statusBadge = isActive ? 'Upcoming' : 'Completed';
    const statusClass = isActive ? 'status-upcoming' : 'status-completed';
    
    // Validate and format data with fallbacks
    const checkInFormatted = formatDateDisplay(trip.checkInDate);
    const checkOutFormatted = formatDateDisplay(trip.checkOutDate);
    const nights = Number(trip.nights) || 0;
    const pricePerNight = Number(trip.pricePerNight) || 0;
    const totalPrice = Number(trip.totalPrice) || 0;
    
    // Calculate total if available
    const displayTotal = totalPrice > 0 ? totalPrice : (nights > 0 && pricePerNight > 0 ? nights * pricePerNight : 0);
    
    // Validate dates
    if (checkInFormatted === 'Date unavailable' || checkOutFormatted === 'Date unavailable') {
        console.warn('[My Trips] Invalid dates for trip:', {
            destinationName: trip.destinationName,
            checkInDate: trip.checkInDate,
            checkOutDate: trip.checkOutDate
        });
    }
    
    return `
        <article class="trip-card reveal">
            <div class="card-media">
                <img src="${imageUrl}" alt="${trip.destinationName || 'Trip'}">
                <span class="status-badge ${statusClass}">${statusBadge}</span>
            </div>
            <div class="trip-card-content">
                <h4 class="card-title">${trip.destinationName || 'Unknown Destination'}${trip.destinationCountry ? `, ${trip.destinationCountry}` : ''}</h4>
                <div class="trip-hotel">
                    <span class="hotel-name">${trip.hotelName || 'Hotel'}</span>
                    <span class="hotel-rating">${trip.hotelRating || '0'}★</span>
                </div>
                
                <div class="trip-dates">
                    <div class="date-group">
                        <span class="date-label">Check-in</span>
                        <span class="date-value">${checkInFormatted}</span>
                    </div>
                    <span class="date-separator">→</span>
                    <div class="date-group">
                        <span class="date-label">Check-out</span>
                        <span class="date-value">${checkOutFormatted}</span>
                    </div>
                </div>

                <div class="trip-meta">
                    <span class="nights">${nights} night${nights !== 1 ? 's' : ''}</span>
                    <span class="price-per-night">${formatCurrency(pricePerNight)} / night</span>
                </div>

                <div class="trip-total">
                    <span>Total</span>
                    <span class="total-amount">${formatCurrency(displayTotal)}</span>
                </div>

                <div class="trip-actions">
                    <a href="/app/explore/" class="app-button app-button--secondary">Explore more</a>
                </div>
            </div>
        </article>
    `;
}

function initRevealObserver() {
    if (revealObserver) return;
    revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });
}

function observeReveals(container) {
    if (!revealObserver) initRevealObserver();
    container.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}

function renderTrips() {
    const tripsList = document.getElementById('tripsList');
    const pastTripsList = document.getElementById('pastTripsList');
    const pastTripsSection = document.getElementById('pastTripsSection');
    const tripCount = document.getElementById('tripCount');

    if (!allTrips.length) {
        tripsList.innerHTML = `
            <div class="app-card" style="grid-column: 1 / -1; text-align: center; padding: 48px 24px;">
                <p style="color: var(--app-muted); margin-bottom: 16px;">No trips booked yet</p>
                <a href="/app/explore/" class="app-button app-button--primary" style="display: inline-block;">Start exploring</a>
            </div>
        `;
        tripCount.textContent = '0 trips';
        return;
    }

    const activeTrips = allTrips.filter(trip => isTripsActive(trip.checkInDate, trip.checkOutDate));
    const completedTrips = allTrips.filter(trip => !isTripsActive(trip.checkInDate, trip.checkOutDate));

    tripsList.innerHTML = activeTrips.map(trip => renderTripCard(trip)).join('');
    tripCount.textContent = `${activeTrips.length} upcoming trip${activeTrips.length !== 1 ? 's' : ''}`;

    observeReveals(tripsList);

    if (completedTrips.length > 0) {
        pastTripsSection.style.display = 'block';
        pastTripsList.innerHTML = completedTrips.map(trip => renderTripCard(trip)).join('');
        observeReveals(pastTripsList);
    } else {
        pastTripsSection.style.display = 'none';
    }
}

async function loadTrips() {
    const token = localStorage.getItem('token') || localStorage.getItem('voyago_token');
    const user = getStoredUser();

    if (!token || !user) {
        window.location.href = '/auth.html?mode=login';
        return;
    }

    try {
        console.log('[My Trips] Loading trips for user:', user.id);
        
        const response = await fetch(`${API_BASE_URL}/dashboard/my-trips/${user.id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.message || 'Failed to load trips');
        }

        console.log('[My Trips] Received data:', data);
        console.log(`[My Trips] Loaded ${data.count} trips`);
        
        // Validate and log trip data
        allTrips = (data.trips || []).map(trip => {
            console.log('[My Trips] Processing trip:', {
                destination: trip.destinationName,
                checkIn: trip.checkInDate,
                checkOut: trip.checkOutDate,
                nights: trip.nights,
                totalPrice: trip.totalPrice,
                pricePerNight: trip.pricePerNight
            });
            return trip;
        });
        
        renderTrips();
    } catch (error) {
        console.error('Error loading trips:', error);
        console.error('Error details:', error.message, error.stack);
        const tripsList = document.getElementById('tripsList');
        tripsList.innerHTML = `
            <div class="app-card" style="grid-column: 1 / -1; text-align: center; padding: 48px 24px;">
                <p style="color: #c33;">Unable to load trips. Please try again.</p>
            </div>
        `;
    }
}

// Initialize on page load
initRevealObserver();
loadTrips();
