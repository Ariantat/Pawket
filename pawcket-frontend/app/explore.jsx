// app/explore.jsx
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";

export default function ExplorePage() {
  const router = useRouter();
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchPets = async (pageNum = 1, refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else if (pageNum === 1) {
        setLoading(true);
      }

      const response = await api.getAllPets(pageNum, 10);

      if (refresh || pageNum === 1) {
        setPets(response.pets || []);
      } else {
        setPets((prev) => [...prev, ...(response.pets || [])]);
      }

      setTotalPages(response.pagination?.totalPages || 1);
    } catch (error) {
      console.error("Failed to fetch pets:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPets(1);
  }, []);

  useEffect(() => {
    if (page > 1) {
      fetchPets(page);
    }
  }, [page]);

  const onRefresh = useCallback(() => {
    setPage(1);
    fetchPets(1, true);
  }, []);

  const loadMorePets = useCallback(() => {
    if (page < totalPages && !loading) {
      setPage((prev) => prev + 1);
    }
  }, [page, totalPages, loading]);

  const calculateAge = (birthday) => {
    if (!birthday) return "Unknown age";

    const birthDate = new Date(birthday);
    const now = new Date();
    let years = now.getFullYear() - birthDate.getFullYear();
    const monthDiff = now.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && now.getDate() < birthDate.getDate())
    ) {
      years--;
    }

    return years > 0 ? `${years} years old` : "Less than 1 year";
  };

  const PetCard = ({ pet }) => (
    <View style={styles.petCard}>
      {/* Pet Header with Image and Basic Info */}
      <View style={styles.petHeader}>
        <View style={styles.petImageContainer}>
          <Image
            source={{
              uri: pet.profilePicture || "https://via.placeholder.com/48",
            }}
            style={styles.petImage}
          />
        </View>
        <View style={styles.petInfo}>
          <Text style={styles.petName}>{pet.name}</Text>
          <Text style={styles.petGender}>{pet.gender}</Text>
          <Text style={styles.petBreed}>{pet.breed || pet.type}</Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Pet Details */}
      <View style={styles.petDetails}>
        <View style={styles.detailRowContainer}>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={16} color="#666666" />
            <Text style={styles.detailText}>{calculateAge(pet.birthday)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={16} color="#666666" />
            <Text style={styles.detailText}>
              Owner: {pet.owner?.profile?.fullName || "Unknown"}
            </Text>
          </View>
        </View>
      </View>

      {/* Details Button */}
      <TouchableOpacity style={styles.detailButton}>
        <Text style={styles.detailButtonText}>Details</Text>
      </TouchableOpacity>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No Pets Available</Text>
    </View>
  );

  const renderFooter = () => {
    if (!loading || page === 1) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#F7D060" />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Main Content Container */}
      <View style={styles.mainContainer}>
        {/* Header with Back Button and Explore Title */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <View style={styles.exploreHeader}>
              <Text style={styles.exploreTitle}>Explore</Text>
            </View>
          </View>

          {/* Placeholder to balance the back button */}
          <View style={styles.placeholderButton} />
        </View>

        {/* Pet Cards Container */}
        <View style={styles.cardsContainer}>
          {loading && page === 1 ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#F7D060" />
              <Text style={styles.loadingText}>Loading pets...</Text>
            </View>
          ) : (
            <FlatList
              data={pets}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => <PetCard pet={item} />}
              contentContainerStyle={styles.listContainer}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={["#F7D060"]}
                  tintColor="#F7D060"
                />
              }
              onEndReached={loadMorePets}
              onEndReachedThreshold={0.1}
              ListFooterComponent={renderFooter}
              ListEmptyComponent={renderEmptyState}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  mainContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  placeholderButton: {
    padding: 8,
    marginLeft: 16,
    width: 40, // same width as back button area
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  exploreHeader: {
    backgroundColor: "rgba(247, 208, 96, 0.1)",
    borderRadius: 100,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  exploreTitle: {
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 18,
    color: "#E4B01B",
  },
  cardsContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#666",
  },
  listContainer: {
    paddingBottom: 20,
  },
  petCard: {
    backgroundColor: "#CAC4D0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    marginHorizontal: 0,
    shadowColor: "rgba(90, 117, 167, 0.04)",
    shadowOffset: { width: 2, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 4,
  },
  petHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  petImageContainer: {
    width: 48,
    height: 48,
    borderRadius: 1000,
    overflow: "hidden",
    marginRight: 10,
    backgroundColor: "#FAFAFA",
  },
  petImage: {
    width: 48,
    height: 48,
    backgroundColor: "#C4C4C4",
    borderRadius: 1000,
  },
  petInfo: {
    flex: 1,
  },
  petName: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 18,
    color: "#5B4636",
    marginBottom: 8,
  },
  petGender: {
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 21,
    color: "#0D1B34",
  },
  petBreed: {
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 21,
    color: "#0D1B34",
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "#F5F5F5",
    marginBottom: 20,
    alignSelf: "stretch",
  },
  petDetails: {
    marginBottom: 20,
  },
  detailRowContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  detailText: {
    fontSize: 12,
    fontWeight: "400",
    lineHeight: 18,
    color: "#0D1B34",
    marginLeft: 8,
  },
  detailButton: {
    backgroundColor: "rgba(250, 250, 250, 0.68)",
    borderRadius: 100,
    paddingVertical: 12,
    paddingHorizontal: 32,
    alignItems: "center",
    alignSelf: "stretch",
  },
  detailButtonText: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 15,
    color: "#E4B01B",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 18,
    color: "#666",
    textAlign: "center",
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: "center",
  },
});
