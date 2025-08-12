// map.js - Restaurant Seating Visualization
// Data-driven styling for NYC restaurant outdoor seating compliance

// Your Mapbox access token
mapboxgl.accessToken = 'pk.eyJ1Ijoic2g0NzcxIiwiYSI6ImNtZGNpNXV1czE2MXMyaW9meWozNGh1YmEifQ.THlvSfp7C1bY2ivHS5b6hA';

// Initialize map
const map = new mapboxgl.Map({
    container: 'map',
    style: 'mapbox://styles/mapbox/light-v11',
    center: [-73.9857, 40.7484], // NYC center
    zoom: 11
});

// User location tracking
let userLocation = null;
let userMarker = null;

// Variable chosen for visualization: SEATING_COMPLIANT
// This shows whether restaurant outdoor seating meets city compliance standards
// Combined with distance to show both compliance and accessibility

// Function to get compliance color
function getComplianceColor(compliance) {
    switch(compliance) {
        case 'Compliant': return '#27ae60';        // Green - fully compliant
        case 'Non-Compliant': return '#e74c3c';    // Red - violations found
        case 'Conditional': return '#f39c12';      // Orange - conditional approval
        default: return '#95a5a6';                 // Gray - unknown status
    }
}

// Function to get size based on distance (closer = larger)
function getDistanceSize(distance) {
    if (distance < 0.5) return 12;  // Close restaurants - large markers
    if (distance < 1.0) return 8;   // Medium distance - medium markers  
    return 6;                       // Far restaurants - small markers
}

// Function to calculate distance between two points (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// Supabase integration function
async function loadRestaurantData() {
    try {
        // Replace with your actual Supabase URL and API key
        const SUPABASE_URL = 'YOUR_SUPABASE_URL';
        const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
        
        const response = await fetch(`${SUPABASE_URL}/rest/v1/restaurants?select=*`, {
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const restaurants = await response.json();
        console.log(`Loaded ${restaurants.length} restaurants from Supabase`);
        
        // Convert to GeoJSON format with distance calculation
        const geojsonData = {
            type: 'FeatureCollection',
            features: restaurants.map(restaurant => {
                // Calculate distance from user location (if available)
                let distance = restaurant.distance || 0;
                if (userLocation && restaurant.latitude && restaurant.longitude) {
                    distance = calculateDistance(
                        userLocation[1], userLocation[0],
                        restaurant.latitude, restaurant.longitude
                    );
                }
                
                return {
                    type: 'Feature',
                    geometry: {
                        type: 'Point',
                        coordinates: [restaurant.longitude, restaurant.latitude]
                    },
                    properties: {
                        id: restaurant.id,
                        restaurant_name: restaurant.business_name,
                        seating_compliant: restaurant.seating_compliant,
                        sidewalk_seating: restaurant.sidewalk_seating,
                        roadway_seating: restaurant.roadway_seating,
                        distance_km: Math.round(distance * 100) / 100,
                        business_address: restaurant.business_address,
                        inspection_date: restaurant.inspection_date
                    }
                };
            })
        };
        
        return geojsonData;
        
    } catch (error) {
        console.error('Error loading restaurant data:', error);
        // Return sample data if Supabase fails
        return getSampleData();
    }
}

// Sample data for development/testing
function getSampleData() {
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [-73.9857, 40.7484]
                },
                "properties": {
                    "restaurant_name": "Central Park Cafe",
                    "seating_compliant": "Compliant",
                    "sidewalk_seating": "Yes",
                    "roadway_seating": "No",
                    "distance_km": 0.3,
                    "business_address": "123 Central Park West, NYC"
                }
            },
            {
                "type": "Feature", 
                "geometry": {
                    "type": "Point",
                    "coordinates": [-73.9827, 40.7505]
                },
                "properties": {
                    "restaurant_name": "Broadway Bistro",
                    "seating_compliant": "Non-Compliant",
                    "sidewalk_seating": "No",
                    "roadway_seating": "Yes", 
                    "distance_km": 0.8,
                    "business_address": "456 Broadway, NYC"
                }
            },
            {
                "type": "Feature",
                "geometry": {
                    "type": "Point", 
                    "coordinates": [-73.9897, 40.7456]
                },
                "properties": {
                    "restaurant_name": "Harbor View Restaurant",
                    "seating_compliant": "Conditional",
                    "sidewalk_seating": "Yes",
                    "roadway_seating": "Yes",
                    "distance_km": 1.2,
                    "business_address": "789 West Side Highway, NYC"
                }
            },
            {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [-73.9765, 40.7549]
                },
                "properties": {
                    "restaurant_name": "Times Square Diner",
                    "seating_compliant": "Compliant",
                    "sidewalk_seating": "Yes",
                    "roadway_seating": "No",
                    "distance_km": 0.6,
                    "business_address": "321 7th Avenue, NYC"
                }
            },
            {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [-73.9712, 40.7831]
                },
                "properties": {
                    "restaurant_name": "Upper West Side Eatery",
                    "seating_compliant": "Non-Compliant",
                    "sidewalk_seating": "Yes",
                    "roadway_seating": "Yes",
                    "distance_km": 0.4,
                    "business_address": "555 Amsterdam Avenue, NYC"
                }
            }
        ]
    };
}

// Map initialization and layer setup
map.on('load', async () => {
    console.log('Map loaded, fetching restaurant data...');
    
    // Load restaurant data
    const restaurantData = await loadRestaurantData();
    
    // Add restaurant data source
    map.addSource('restaurants', {
        type: 'geojson',
        data: restaurantData
    });

    // Add restaurant points layer with data-driven styling
    map.addLayer({
        id: 'restaurant-points',
        type: 'circle',
        source: 'restaurants',
        paint: {
            // Size based on distance (closer = larger)
            'circle-radius': [
                'case',
                ['<', ['get', 'distance_km'], 0.5], 12,   // Close: large markers
                ['<', ['get', 'distance_km'], 1.0], 8,    // Medium: medium markers
                6                                          // Far: small markers
            ],
            // Color based on compliance status
            'circle-color': [
                'case',
                ['==', ['get', 'seating_compliant'], 'Compliant'], '#27ae60',      // Green
                ['==', ['get', 'seating_compliant'], 'Non-Compliant'], '#e74c3c',  // Red
                ['==', ['get', 'seating_compliant'], 'Conditional'], '#f39c12',    // Orange
                '#95a5a6'                                                          // Gray (unknown)
            ],
            'circle-opacity': [
                'case',
                ['<', ['get', 'distance_km'], 0.5], 0.9,  // Close restaurants more visible
                ['<', ['get', 'distance_km'], 1.0], 0.7,  // Medium distance
                0.5                                        // Far restaurants less visible
            ],
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff',
            'circle-stroke-opacity': 1
        }
    });

    // Add click event for detailed popups
    map.on('click', 'restaurant-points', (e) => {
        const properties = e.features[0].properties;
        const coordinates = e.features[0].geometry.coordinates.slice();

        // Create popup content with rich styling
        const popupHTML = `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
                <div style="font-weight: bold; font-size: 1.1rem; margin-bottom: 10px; color: #fff;">
                    ${properties.restaurant_name}
                </div>
                <div style="margin: 5px 0; font-size: 0.9rem;">
                    <strong>📍 Address:</strong> ${properties.business_address}
                </div>
                <div style="margin: 5px 0; font-size: 0.9rem;">
                    <strong>📏 Distance:</strong> ${properties.distance_km} km from you
                </div>
                <div style="margin: 5px 0; font-size: 0.9rem;">
                    <strong>✅ Compliance:</strong> 
                    <span style="
                        display: inline-block;
                        padding: 3px 8px;
                        border-radius: 12px;
                        font-size: 0.8rem;
                        font-weight: bold;
                        margin-left: 5px;
                        background: ${getComplianceColor(properties.seating_compliant)};
                        color: white;
                    ">
                        ${properties.seating_compliant}
                    </span>
                </div>
                <div style="margin: 5px 0; font-size: 0.9rem;">
                    <strong>🪑 Seating Types:</strong><br>
                    <span style="margin-left: 10px;">
                        🚶 Sidewalk: ${properties.sidewalk_seating}<br>
                        🚗 Roadway: ${properties.roadway_seating}
                    </span>
                </div>
            </div>
        `;

        new mapboxgl.Popup({
            offset: 15,
            closeButton: true,
            closeOnClick: true
        })
        .setLngLat(coordinates)
        .setHTML(popupHTML)
        .addTo(map);
    });

    // Mouse interactions for better UX
    map.on('mouseenter', 'restaurant-points', () => {
        map.getCanvas().style.cursor = 'pointer';
    });

    map.on('mouseleave', 'restaurant-points', () => {
        map.getCanvas().style.cursor = '';
    });

    console.log('Map setup complete with data-driven styling!');
});

// Filter functions for interactive controls
function filterCompliance(type) {
    let filter;
    switch(type) {
        case 'compliant':
            filter = ['==', ['get', 'seating_compliant'], 'Compliant'];
            break;
        case 'non-compliant':
            filter = ['==', ['get', 'seating_compliant'], 'Non-Compliant'];
            break;
        case 'conditional':
            filter = ['==', ['get', 'seating_compliant'], 'Conditional'];
            break;
        default:
            filter = null; // Show all
    }

    map.setFilter('restaurant-points', filter);
    console.log(`Filtered to show: ${type === 'all' ? 'all restaurants' : type + ' restaurants'}`);
}

// Toggle user location and recalculate distances
function toggleUserLocation() {
    if (!userLocation) {
        // Get user location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(async (position) => {
                userLocation = [position.coords.longitude, position.coords.latitude];
                
                // Add user marker
                if (userMarker) userMarker.remove();
                userMarker = new mapboxgl.Marker({
                    color: '#3498db',
                    scale: 1.2
                })
                .setLngLat(userLocation)
                .setPopup(new mapboxgl.Popup().setHTML('<h4>📍 Your Location</h4><p>Distances calculated from here</p>'))
                .addTo(map);

                // Recalculate distances and update data
                const currentData = map.getSource('restaurants')._data;
                const updatedData = {
                    ...currentData,
                    features: currentData.features.map(feature => {
                        const coords = feature.geometry.coordinates;
                        const distance = calculateDistance(
                            userLocation[1], userLocation[0],
                            coords[1], coords[0]
                        );
                        
                        return {
                            ...feature,
                            properties: {
                                ...feature.properties,
                                distance_km: Math.round(distance * 100) / 100
                            }
                        };
                    })
                };
                
                // Update map data
                map.getSource('restaurants').setData(updatedData);

                // Fly to user location
                map.flyTo({
                    center: userLocation,
                    zoom: 13,
                    duration: 2000
                });

                console.log('User location set and distances recalculated');
            }, (error) => {
                console.error('Geolocation error:', error);
                alert('Could not get your location. Please check browser permissions.');
            });
        } else {
            alert('Geolocation is not supported by this browser.');
        }
    } else {
        // Fly back to user location
        map.flyTo({
            center: userLocation,
            zoom: 13,
            duration: 2000
        });
    }
}

// Add map controls
map.addControl(new mapboxgl.NavigationControl(), 'top-left');
map.addControl(new mapboxgl.FullscreenControl(), 'top-left');
map.addControl(new mapboxgl.ScaleControl({
    maxWidth: 100,
    unit: 'metric'
}), 'bottom-right');

// Export functions for global access (if needed)
window.filterCompliance = filterCompliance;
window.toggleUserLocation = toggleUserLocation;