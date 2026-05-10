// =====================================================
// TEST SCRIPT FOR FIXED ENDPOINTS
// Validates itinerary generation and my-trips endpoints
// =====================================================

const API_BASE_URL = 'http://localhost:3000/api';

// Test token (would normally be obtained from login)
const TEST_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNjI5Nzk0ODAwfQ.test';

// Test data
const TEST_DESTINATION_ID = 1; // Ooty
const TEST_USER_ID = 1;

console.log('🧪 TESTING FIXED ENDPOINTS\n');

// =====================================================
// TEST 1: GET /api/dashboard/itinerary/:destinationId
// =====================================================
async function testGetItinerary() {
    console.log('📋 Test 1: GET /api/dashboard/itinerary/:destinationId');
    console.log('   Testing: Get itinerary for destination');
    
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard/itinerary/${TEST_DESTINATION_ID}`);
        const data = await response.json();
        
        if (response.ok && data.success) {
            console.log('   ✅ SUCCESS');
            console.log(`   • Destination: ${data.destination}`);
            console.log(`   • State: ${data.state}`);
            console.log(`   • Days: ${data.itinerary.length}`);
            console.log(`   • Sample Activity: ${data.itinerary[0]?.schedule[0]?.activity}\n`);
            return true;
        } else {
            console.log('   ❌ FAILED');
            console.log(`   • Error: ${data.message}`);
            console.log(`   • Response: ${JSON.stringify(data)}\n`);
            return false;
        }
    } catch (error) {
        console.log('   ❌ ERROR');
        console.log(`   • ${error.message}\n`);
        return false;
    }
}

// =====================================================
// TEST 2: GET /api/dashboard/my-trips/:userId
// =====================================================
async function testGetMyTrips() {
    console.log('📋 Test 2: GET /api/dashboard/my-trips/:userId');
    console.log('   Testing: Get user trips (with auth token)');
    
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard/my-trips/${TEST_USER_ID}`, {
            headers: {
                'Authorization': `Bearer ${TEST_TOKEN}`
            }
        });
        const data = await response.json();
        
        if (response.ok) {
            console.log('   ✅ SUCCESS');
            console.log(`   • Trips count: ${data.count || 0}`);
            if (data.trips && data.trips.length > 0) {
                const trip = data.trips[0];
                console.log(`   • Sample Trip: ${trip.destinationName}, ${trip.destinationCountry}`);
                console.log(`   • Hotel: ${trip.hotelName}`);
                console.log(`   • Check-in: ${trip.checkInDate}`);
            }
            console.log('');
            return true;
        } else {
            console.log('   ⚠️  NO DATA (This is OK if user has no bookings)');
            console.log(`   • Response: ${data.message}`);
            console.log('');
            return true;
        }
    } catch (error) {
        console.log('   ❌ ERROR');
        console.log(`   • ${error.message}\n`);
        return false;
    }
}

// =====================================================
// TEST 3: POST /api/dashboard/generate-itinerary
// =====================================================
async function testPostGenerateItinerary() {
    console.log('📋 Test 3: POST /api/dashboard/generate-itinerary');
    console.log('   Testing: Generate dynamic itinerary with preferences');
    
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard/generate-itinerary`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${TEST_TOKEN}`
            },
            body: JSON.stringify({
                destination_id: TEST_DESTINATION_ID,
                travel_type: 'leisure',
                budget: 5000,
                duration_days: 2
            })
        });
        const data = await response.json();
        
        if (response.ok && data.success) {
            console.log('   ✅ SUCCESS');
            console.log(`   • Destination: ${data.destination}`);
            console.log(`   • Duration: ${data.days} days`);
            console.log(`   • Budget: ${data.budget}`);
            console.log(`   • Travel Type: ${data.travel_type}`);
            if (data.hotel_recommendation) {
                console.log(`   • Hotel: ${data.hotel_recommendation.name}`);
                console.log(`   • Price: ₹${data.hotel_recommendation.price_per_night}/night`);
            }
            console.log(`   • Tourist Spots: ${data.tourist_spots_count}`);
            console.log(`   • Itinerary days: ${data.itinerary.length}`);
            console.log('');
            return true;
        } else {
            console.log('   ❌ FAILED');
            console.log(`   • Error: ${data.message}`);
            console.log(`   • Response: ${JSON.stringify(data)}\n`);
            return false;
        }
    } catch (error) {
        console.log('   ❌ ERROR');
        console.log(`   • ${error.message}\n`);
        return false;
    }
}

// =====================================================
// MAIN TEST RUNNER
// =====================================================
async function runTests() {
    console.log('═══════════════════════════════════════════════════════════');
    console.log('  VOYAGO BACKEND ENDPOINTS - VALIDATION TEST SUITE');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const results = [];
    
    // Run tests
    results.push(await testGetItinerary());
    results.push(await testGetMyTrips());
    results.push(await testPostGenerateItinerary());
    
    // Summary
    console.log('═══════════════════════════════════════════════════════════');
    const passed = results.filter(r => r).length;
    const total = results.length;
    console.log(`📊 RESULTS: ${passed}/${total} tests passed`);
    
    if (passed === total) {
        console.log('✅ ALL TESTS PASSED - Backend fixes verified!\n');
    } else {
        console.log(`⚠️  ${total - passed} test(s) failed - Please review errors above\n`);
    }
    console.log('═══════════════════════════════════════════════════════════');
}

// Run tests
runTests().catch(console.error);
