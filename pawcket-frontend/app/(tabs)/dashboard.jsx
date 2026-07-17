// app/(tabs)/dashboard.jsx
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
  Linking,
  Alert,
  TextInput,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "../../contexts/AuthContext";
import { usePets } from "../../contexts/PetsContext";
import { useLikedPlaces } from "../../contexts/LikedPlacesContext";

// same key you used in MapScreen, so Dashboard can show google photo too
const GOOGLE_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

export default function Dashboard() {
  const { user, isLoading: isAuthLoading, logout } = useAuth();
  const {
    pets,
    isLoading: isPetsLoading,
    currentPet,
    currentPetIndex,
    hasPets,
    fetchPets,
    nextPet,
    previousPet,
    selectPet,
  } = usePets();

  // liked places from map (shared context)
  const { likedPlaces, removePlace } = useLikedPlaces();

  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const userName = user?.profile?.fullName || "Loading...";
  const userAvatar = user?.profile?.avatarUrl;

  // build google photo url if place has photos
  const getGooglePhoto = (place) => {
    const ref = place?.photos?.[0]?.photo_reference;
    if (!ref) return null;
    return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${ref}&key=${GOOGLE_API_KEY}`;
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/");
        },
      },
    ]);
  };

  const handleHealthRecords = () => {
    router.push("/healthRecord");
  };

  const handleAddPet = () => {
    router.push("/addPet");
  };

  const handleExplore = () => {
    router.push("/explore");
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      Alert.alert("Search Error", "Please enter a search term");
      return;
    }

    try {
      const encodedQuery = encodeURIComponent(searchQuery.trim());
      const gptSearchUrl = `https://chat.openai.com/?q=${encodedQuery}`;
      const supported = await Linking.canOpenURL(gptSearchUrl);

      if (supported) {
        await Linking.openURL(gptSearchUrl);
        setSearchQuery("");
      } else {
        Alert.alert("Error", "Unable to open browser");
      }
    } catch (error) {
      console.error("Search error:", error);
      Alert.alert("Search Error", "Failed to open search results");
    }
  };

  const handleSubmitEditing = () => {
    handleSearch();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPets();
    setRefreshing(false);
  };

  if (isAuthLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F4C430" />
        <Text style={styles.loadingText}>Loading your profile...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{
        flex: 1,
        paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 40,
        backgroundColor: "#F5F5F5",
      }}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#F4C430"]}
            tintColor="#F4C430"
          />
        }
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color="#F4C430" />
          </TouchableOpacity>

          <View style={styles.greetingContainer}>
            <Text style={styles.helloText}>Hello,</Text>
            <Text style={styles.nameText}>{userName}</Text>
          </View>

          <TouchableOpacity style={styles.profileButton}>
            {userAvatar ? (
              <Image source={{ uri: userAvatar }} style={styles.profileImage} />
            ) : (
              <Image
                source={require("../../assets/images/profile-avatar.png")}
                style={styles.profileImage}
              />
            )}
          </TouchableOpacity>
        </View>

        {/* PET CARD */}
        {isPetsLoading ? (
          <View style={[styles.petCard, styles.loadingPetCard]}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.loadingPetText}>Loading pets...</Text>
          </View>
        ) : !hasPets ? (
          <View style={[styles.petCard, styles.noPetsCard]}>
            <Ionicons
              name="paw-outline"
              size={48}
              color="#FFFFFF"
              style={{ marginBottom: 10 }}
            />
            <Text style={styles.noPetsText}>No pets yet!</Text>
            <Text style={styles.noPetsSubtext}>Add your first furry friend</Text>
            <TouchableOpacity style={styles.addPetButton} onPress={handleAddPet}>
              <Ionicons name="add-circle-outline" size={24} color="#F4C430" />
              <Text style={styles.addPetButtonText}>Add Pet</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.petCard, { backgroundColor: "#F4C430" }]}>
            {pets.length > 1 && (
              <TouchableOpacity
                style={[styles.navButton, { left: 10 }]}
                onPress={previousPet}
              >
                <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}

            <View style={styles.petInfo}>
              <Image source={currentPet.image} style={styles.petAvatar} />
              <View style={styles.petDetails}>
                <Text style={styles.petName}>{currentPet.name}</Text>
                <Text style={styles.petType}>{currentPet.type}</Text>
                {currentPet.breed && (
                  <Text style={styles.petBreed}>{currentPet.breed}</Text>
                )}
              </View>
            </View>

            {pets.length > 1 && (
              <TouchableOpacity
                style={[styles.navButton, { right: 10 }]}
                onPress={nextPet}
              >
                <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}

            <View style={styles.petBirthdayContainer}>
              <Ionicons name="calendar-outline" size={14} color="#FFFFFF" />
              <Text style={styles.petBirthday}>{currentPet.birthday}</Text>
              <Ionicons
                name="paw-outline"
                size={14}
                color="#FFFFFF"
                style={styles.pawIcon}
              />
            </View>

            {pets.length > 1 && (
              <View style={styles.petIndicatorContainer}>
                {pets.map((_, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.petIndicatorDot,
                      index === currentPetIndex && styles.petIndicatorDotActive,
                    ]}
                    onPress={() => selectPet(index)}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        {/* QUICK NAV */}
        <View style={styles.navigationContainer}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push("/activity")}
          >
            <View style={styles.navIconContainer}>
              <Ionicons name="star-outline" size={24} color="#F4C430" />
            </View>
            <Text style={styles.navText}>Activity</Text>
          </TouchableOpacity>

   <TouchableOpacity
  style={styles.navItem}
  onPress={() => router.push("/feedback/history")}
>
  <View style={styles.navIconContainer}>
    <Ionicons name="people-outline" size={24} color="#F4C430" />
  </View>
  <Text style={styles.navText}>Feedback</Text>
</TouchableOpacity>



          <TouchableOpacity style={styles.navItem} onPress={handleHealthRecords}>
            <View style={styles.navIconContainer}>
              <Ionicons name="medical-outline" size={24} color="#F4C430" />
            </View>
            <Text style={styles.navText}>Health Rec</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={handleExplore}>
            <View style={styles.navIconContainer}>
              <Ionicons name="search-outline" size={24} color="#F4C430" />
            </View>
            <Text style={styles.navText}>Explore</Text>
          </TouchableOpacity>
        </View>

        {/* SEARCH BAR */}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color="#A8B2C8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search any questions"
            placeholderTextColor="#A8B2C8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSubmitEditing}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity
            style={styles.searchButton}
            onPress={handleSearch}
            disabled={!searchQuery.trim()}
          >
            <Ionicons
              name="arrow-forward"
              size={20}
              color={searchQuery.trim() ? "#F4C430" : "#A8B2C8"}
            />
          </TouchableOpacity>
        </View>

        {/* FAVORITE PLACES */}
        <View style={styles.nearMeSection}>
          <Text style={styles.sectionTitle}>Favorite Places</Text>

          {likedPlaces.length === 0 ? (
            <Text style={{ color: "#A8B2C8" }}>
              You haven&apos;t liked any places yet.
            </Text>
          ) : (
            likedPlaces.map((place) => {
              const photoUrl = getGooglePhoto(place);
              return (
                <View key={place.place_id} style={styles.locationCard}>
                  <View style={styles.locationInfo}>
                    {/* google photo if exists */}
                    {photoUrl ? (
                      <Image source={{ uri: photoUrl }} style={styles.placeThumb} />
                    ) : (
                      <View style={styles.storeIconContainer}>
                        <Ionicons name="paw-outline" size={22} color="#F4C430" />
                      </View>
                    )}

                    <View style={styles.storeDetails}>
                      <Text style={styles.storeName}>{place.name}</Text>
                      <Text style={styles.storeType}>
                        {place.vicinity ||
                          place.formatted_address ||
                          "Pet place"}
                      </Text>
                    </View>
                  </View>

                  {/* just a heart to un-like */}
                  <TouchableOpacity
                    onPress={() => removePlace(place.place_id)}
                    style={styles.heartBtn}
                  >
                    <Ionicons name="heart" size={18} color="#F4C430" />
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------- STYLES ----------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingBottom: 120, // so list won't hide under tab bar
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 25,
  },
  logoutButton: {
    padding: 5,
  },
  greetingContainer: {
    flex: 1,
    marginLeft: 15,
  },
  helloText: {
    fontSize: 16,
    color: "#A8B2C8",
    marginBottom: 4,
  },
  nameText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  profileButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: "hidden",
  },
  profileImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "#4A90E2",
  },
  petCard: {
    backgroundColor: "#F4C430",
    borderRadius: 20,
    padding: 20,
    marginBottom: 30,
    position: "relative",
    minHeight: 120,
  },
  loadingPetCard: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingPetText: {
    marginTop: 10,
    color: "#FFFFFF",
    fontSize: 14,
  },
  noPetsCard: {
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 30,
  },
  noPetsText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 5,
  },
  noPetsSubtext: {
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.9,
    marginBottom: 15,
  },
  addPetButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 10,
  },
  addPetButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: "600",
    color: "#F4C430",
  },
  navButton: {
    position: "absolute",
    top: 20,
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  petInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  petAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FFFFFF",
    marginRight: 15,
  },
  petDetails: {
    alignItems: "center",
  },
  petName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  petType: {
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.9,
  },
  petBreed: {
    fontSize: 12,
    color: "#FFFFFF",
    opacity: 0.8,
    marginTop: 2,
  },
  petBirthdayContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  petBirthday: {
    fontSize: 12,
    color: "#FFFFFF",
    marginLeft: 6,
    marginRight: 8,
  },
  pawIcon: {
    marginLeft: 4,
  },
  petIndicatorContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 15,
  },
  petIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
    opacity: 0.5,
    marginHorizontal: 4,
  },
  petIndicatorDotActive: {
    opacity: 1,
  },
  navigationContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  navItem: {
    alignItems: "center",
    flex: 1,
  },
  navIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  navText: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginBottom: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#333",
    marginLeft: 10,
    marginRight: 10,
  },
  searchButton: {
    padding: 5,
  },
  nearMeSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 15,
  },
  locationCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  locationInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  storeIconContainer: {
    width: 40,
    height: 40,
    backgroundColor: "#FFF8E1",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  placeThumb: {
    width: 40,
    height: 40,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: "#eee",
  },
  storeDetails: {
    flex: 1,
  },
  storeName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  storeType: {
    fontSize: 14,
    color: "#A8B2C8",
  },
  heartBtn: {
    padding: 6,
  },
});
