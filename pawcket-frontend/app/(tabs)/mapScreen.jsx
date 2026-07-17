// app/(tabs)/mapScreen.jsx
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Image,
  TextInput,
  FlatList,
  TouchableOpacity,
  Keyboard,
  Platform,
  StatusBar,
} from "react-native";
import * as Location from "expo-location";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import MapViewStyle from "../../utils/MapViewStyle.json";
import { useLikedPlaces } from "../../contexts/LikedPlacesContext"; // <-- added
import "react-native-get-random-values";
const GOOGLE_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

export default function MapScreen() {
  // ---------- STATE ----------
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [loading, setLoading] = useState(true);

  const [petPlaces, setPetPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [selectedPlaceData, setSelectedPlaceData] = useState(null);

  const [searchText, setSearchText] = useState("");
  const [predictions, setPredictions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [isFromSelection, setIsFromSelection] = useState(false);

  // filter: all | pet | vet
  const [filter, setFilter] = useState("all");
  const [showFilter, setShowFilter] = useState(false);

  const mapRef = useRef(null);
  const searchInputRef = useRef(null);

  // liked places context
  const { likedPlaces, addPlace, removePlace } = useLikedPlaces();

  // figure out if current card is liked
  const isCurrentLiked =
    selectedPlaceData &&
    likedPlaces.some((p) => p.place_id === selectedPlaceData.place_id);

  // ---------- EFFECTS ----------
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Location permission was not granted.");
        setLoading(false);
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation(currentLocation);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!location) return;
    const { latitude, longitude } = location.coords;
    fetchAllPetPlaces(latitude, longitude, { allowEmpty: false });
  }, [location]);

  // ---------- API HELPERS ----------
  const fetchAllPetPlaces = async (lat, lng, { allowEmpty = false } = {}) => {
    try {
      const radius = 20000;
      const petStoreUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&type=pet_store&key=${GOOGLE_API_KEY}`;
      const vetUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&type=veterinary_care&key=${GOOGLE_API_KEY}`;

      const [petRes, vetRes] = await Promise.all([fetch(petStoreUrl), fetch(vetUrl)]);
      const petJson = await petRes.json();
      const vetJson = await vetRes.json();

      console.log("pet status:", petJson.status, petJson.error_message);
      console.log("vet status:", vetJson.status, vetJson.error_message);

      const petResults = petJson.status === "OK" ? petJson.results || [] : [];
      const vetResults = vetJson.status === "OK" ? vetJson.results || [] : [];
      const combined = [...petResults, ...vetResults];

      // dedupe
      const uniqueMap = new Map();
      combined.forEach((p) => {
        const id =
          p.place_id ??
          `${p.geometry?.location?.lat || 0},${p.geometry?.location?.lng || 0}`;
        if (!uniqueMap.has(id)) {
          uniqueMap.set(id, p);
        }
      });

      const uniqueList = Array.from(uniqueMap.values());

      if (uniqueList.length === 0) {
        if (allowEmpty) {
          setPetPlaces([]);
        } else {
          console.log("⚠️ no places found here, keeping previous markers");
        }
        return;
      }

      setPetPlaces(uniqueList);
      console.log("✅ fetched nearby pet/vet:", uniqueList.length);
    } catch (err) {
      console.log("nearby fetch error:", err);
    }
  };

  const fetchPredictions = async (input) => {
    if (!location || !input.trim()) {
      setPredictions([]);
      return;
    }
    try {
      setSearching(true);
      const { latitude, longitude } = location.coords;
      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
        input
      )}&location=${latitude},${longitude}&radius=5000&key=${GOOGLE_API_KEY}`;
      const res = await fetch(url);
      const json = await res.json();
      setPredictions(json.predictions || []);
    } catch (e) {
      console.log("autocomplete error:", e);
    } finally {
      setSearching(false);
    }
  };

  const fetchPlaceDetails = async (placeId) => {
    try {
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${GOOGLE_API_KEY}`;
      const res = await fetch(url);
      const json = await res.json();
      return json.result;
    } catch (e) {
      console.log("place details error:", e);
      return null;
    }
  };

  // ---------- SEARCH DEBOUNCE ----------
  useEffect(() => {
    if (isFromSelection) {
      setIsFromSelection(false);
      return;
    }

    const t = setTimeout(() => {
      if (!searchText.trim()) {
        setPredictions([]);
        return;
      }
      if (searchText.length >= 2) {
        fetchPredictions(searchText);
      } else {
        setPredictions([]);
      }
    }, 400);

    return () => clearTimeout(t);
  }, [searchText, isFromSelection]);

  // ---------- HANDLERS ----------
  const handleSelectPrediction = async (item) => {
    const details = await fetchPlaceDetails(item.place_id);
    if (!details?.geometry?.location) return;

    const lat = details.geometry.location.lat;
    const lng = details.geometry.location.lng;

    setIsFromSelection(true);
    setSelectedPlace({ latitude: lat, longitude: lng });

    mapRef.current?.animateToRegion(
      {
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      },
      300
    );

    await fetchAllPetPlaces(lat, lng, { allowEmpty: false });

    setSelectedPlaceData(details);

    setSearchText("");
    setPredictions([]);
    Keyboard.dismiss();
    searchInputRef.current?.blur();
  };

  const handlePressMyMarker = () => {
    if (!location) return;
    const { latitude, longitude } = location.coords;

    mapRef.current?.animateToRegion(
      {
        latitude,
        longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      },
      400
    );

    setSelectedPlace({ latitude, longitude });
    setSelectedPlaceData({
      name: "You are here 🐾",
      formatted_address: "Your current location",
    });

    fetchAllPetPlaces(latitude, longitude, { allowEmpty: false });
  };

  const handlePressPlaceMarker = async (place) => {
    setSelectedPlace({
      latitude: place.geometry.location.lat,
      longitude: place.geometry.location.lng,
    });

    if (place.place_id) {
      const details = await fetchPlaceDetails(place.place_id);
      if (details) {
        setSelectedPlaceData(details);
      } else {
        setSelectedPlaceData(place);
      }
    } else {
      setSelectedPlaceData(place);
    }
  };

  const handleCloseCard = () => {
    setSelectedPlaceData(null);
  };

  const getPhotoUrl = (place) => {
    const photoRef = place?.photos?.[0]?.photo_reference;
    if (photoRef) {
      return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${photoRef}&key=${GOOGLE_API_KEY}`;
    }
    return null;
  };

  const filteredPlaces = petPlaces.filter((place) => {
    const types = place.types || [];
    const hasVet = types.some((t) => t.includes("veterinar"));
    const hasPet = types.some((t) => t.includes("pet"));
    if (filter === "pet") return hasPet;
    if (filter === "vet") return hasVet;
    return true;
  });

  // ---------- UI STATES ----------
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 10 }}>Getting your location...</Text>
      </View>
    );
  }

  if (errorMsg) {
    return (
      <View style={styles.center}>
        <Text>{errorMsg}</Text>
      </View>
    );
  }

  const { latitude, longitude } = location.coords;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFillObject}
        initialRegion={{
          latitude,
          longitude,
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        }}
        customMapStyle={MapViewStyle}
      >
        {/* USER MARKER */}
        <Marker
          coordinate={{ latitude, longitude }}
          anchor={{ x: 0.5, y: 0.5 }}
          onPress={handlePressMyMarker}
        >
          <Image
            source={require("../../assets/icons/footprint.png")}
            style={{ width: 44, height: 44 }}
            resizeMode="contain"
          />
        </Marker>

        {/* PET/VET MARKERS */}
        {filteredPlaces.map((place, index) => {
          const types = place.types || [];
          const isVet = types.some((t) => t.includes("veterinar"));
          const iconSource = isVet
            ? require("../../assets/icons/vet.png")
            : require("../../assets/icons/pet_store.png");

          return (
            <Marker
              key={`${place.place_id ?? "no-id"}-${index}`}
              coordinate={{
                latitude: place.geometry.location.lat,
                longitude: place.geometry.location.lng,
              }}
              title={place.name}
              description={place.vicinity}
              onPress={() => handlePressPlaceMarker(place)}
            >
              <Image
                source={iconSource}
                style={{ width: 36, height: 36 }}
                resizeMode="contain"
              />
            </Marker>
          );
        })}

        {/* SELECTED PLACE MARKER */}
        {selectedPlace && <Marker coordinate={selectedPlace} title="Selected place" />}
      </MapView>

      {/* SEARCH + FILTER BAR */}
      <View style={styles.topBar}>
        {/* search box */}
        <View style={{ flex: 1 }}>
          <View style={styles.searchWrapper}>
            <TextInput
              ref={searchInputRef}
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Search location..."
              style={styles.searchInput}
            />
          </View>

          {predictions.length > 0 && (
            <View style={styles.suggestionsBox}>
              <FlatList
                data={predictions}
                keyExtractor={(item, index) => `${item.place_id}-${index}`}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => handleSelectPrediction(item)}
                    style={styles.suggestionItem}
                  >
                    <Text style={styles.suggestionText}>{item.description}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}
        </View>

        {/* FILTER BUTTON */}
        <View>
          <TouchableOpacity
            style={styles.filterIconWrapper}
            onPress={() => setShowFilter((prev) => !prev)}
          >
            <Image
              source={
                filter === "vet"
                  ? require("../../assets/icons/vet.png")
                  : filter === "pet"
                  ? require("../../assets/icons/pet_store.png")
                  : require("../../assets/icons/filter.png")
              }
              style={styles.filterIcon}
            />
          </TouchableOpacity>

          {showFilter && (
            <View style={styles.dropdown}>
              <TouchableOpacity
                style={styles.dropdownItem}
                onPress={() => {
                  setFilter("all");
                  setShowFilter(false);
                }}
              >
                <Text>All</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dropdownItem}
                onPress={() => {
                  setFilter("pet");
                  setShowFilter(false);
                }}
              >
                <Image
                  source={require("../../assets/icons/pet_store.png")}
                  style={styles.dropdownImg}
                />
                <Text>Pet Stores</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dropdownItem}
                onPress={() => {
                  setFilter("vet");
                  setShowFilter(false);
                }}
              >
                <Image
                  source={require("../../assets/icons/vet.png")}
                  style={styles.dropdownImg}
                />
                <Text>Vet Clinics</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* small loader for search */}
      {searching && (
        <ActivityIndicator
          style={{ position: "absolute", top: 60, right: 70 }}
          size="small"
        />
      )}

      {/* BOTTOM CARD */}
      {selectedPlaceData && (
        <View style={styles.bottomCard}>
          {/* close button */}
          <TouchableOpacity onPress={handleCloseCard} style={styles.closeBtn}>
            <Text style={{ fontSize: 16 }}>×</Text>
          </TouchableOpacity>

          <View style={styles.cardRow}>
            {/* image (google or fallback) */}
            {getPhotoUrl(selectedPlaceData) ? (
              <Image
                source={{ uri: getPhotoUrl(selectedPlaceData) }}
                style={styles.placeImage}
              />
            ) : (
              <Image
                source={require("../../assets/images/login.png")}
                style={styles.placeImage}
              />
            )}

            {/* text */}
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.placeName}>
                {selectedPlaceData.name || "Pet / Vet"}
              </Text>
              <Text style={styles.placeAddress} numberOfLines={2}>
                {selectedPlaceData.vicinity ||
                  selectedPlaceData.formatted_address ||
                  "No address"}
              </Text>

              {/* ⭐ rating only */}
              {selectedPlaceData.rating && (
                <Text style={styles.ratingText}>
                  ⭐ {selectedPlaceData.rating} / 5
                </Text>
              )}
            </View>

            {/* like (now using context) */}
            <TouchableOpacity
              onPress={() => {
                if (!selectedPlaceData?.place_id) return;
                if (isCurrentLiked) {
                  removePlace(selectedPlaceData.place_id);
                } else {
                  addPlace(selectedPlaceData);
                }
              }}
              style={styles.likeBtn}
            >
              <Text style={{ fontSize: 18 }}>
                {isCurrentLiked ? "❤️" : "🤍"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

// ---------- STYLES ----------
const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  topBar: {
  position: "absolute",
  top: Platform.OS === "android" ? (StatusBar.currentHeight || 0) + 10 : 50,
  left: 10,
  right: 10,
  flexDirection: "row",
  zIndex: 9999,
  elevation: 9999,
},

  searchWrapper: {
    position: "relative",
    justifyContent: "center",
    width: "100%",
  },
  searchInput: {
    height: 44,
    borderRadius: 8,
    paddingHorizontal: 10,
    backgroundColor: "#fff",
    fontSize: 14,
  },
  suggestionsBox: {
    marginTop: 4,
    backgroundColor: "#fff",
    borderRadius: 8,
    maxHeight: 240,
    elevation: 5,
    zIndex: 9999,
  },
  suggestionItem: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#eee",
  },
  suggestionText: {
    fontSize: 14,
  },

  filterIconWrapper: {
    marginLeft: 8,
    backgroundColor: "#fff",
    borderRadius: 8,
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
  },
  filterIcon: {
    width: 26,
    height: 26,
    resizeMode: "contain",
  },
  dropdown: {
    position: "absolute",
    top: 52,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 8,
    elevation: 6,
    paddingVertical: 6,
    minWidth: 150,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  dropdownImg: {
    width: 20,
    height: 20,
    marginRight: 6,
    resizeMode: "contain",
  },

  bottomCard: {
    position: "absolute",
    bottom: 150,
    left: 10,
    right: 10,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 10,
    flexDirection: "column",
    elevation: 6,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  placeImage: {
    width: 70,
    height: 70,
    borderRadius: 10,
    backgroundColor: "#ddd",
  },
  placeName: {
    fontSize: 15,
    fontWeight: "600",
  },
  placeAddress: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  ratingText: {
    fontSize: 12,
    color: "#333",
    marginTop: 4,
  },
  likeBtn: {
    marginLeft: 8,
    padding: 6,
  },
  closeBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#eee",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
});
