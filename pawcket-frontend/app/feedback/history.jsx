// app/feedback/history.jsx
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import ApiService from "../../services/api";
import StorageService from "../../utils/storage";

const PRIMARY = "#F4C430";
const CARD_BG = "#FFF7DA";
const PLACEHOLDER_AVATAR = require("../../assets/images/profile-avatar.png");

export default function FeedbackHistoryScreen() {
  const router = useRouter();

  const [token, setToken] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const PAGE_SIZE = 10;

  useEffect(() => {
    const init = async () => {
      try {
        const t = await StorageService.getToken();
        setToken(t);
      } catch (err) {
        console.error("Error loading token:", err);
      }
    };
    init();
  }, []);

  const fetchFeedbacks = useCallback(
    async (pageToLoad = 1, isRefresh = false) => {
      if (!token) return;

      try {
        if (isRefresh) setRefreshing(true);
        else if (pageToLoad === 1) setLoading(true);

        const data = await ApiService.getMyFeedback(
          pageToLoad,
          PAGE_SIZE,
          token
        );
        const items = data.items || [];
        const pagination = data.pagination || {};

        if (isRefresh || pageToLoad === 1) {
          setFeedbacks(items);
        } else {
          setFeedbacks((prev) => [...prev, ...items]);
        }

        const totalPages = pagination.pages || 1;
        setHasMore(pageToLoad < totalPages);
      } catch (err) {
        console.error("Failed to load feedback history:", err);

        if (
          err.message?.includes("Not found") ||
          err.message?.includes("HTTP 404")
        ) {
          setFeedbacks([]);
          setHasMore(false);
          return;
        }

        Alert.alert(
          "Error",
          err.message || "Failed to load feedback history. Please try again."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (token) {
      fetchFeedbacks(1, true);
    }
  }, [token, fetchFeedbacks]);

  const onRefresh = () => {
    setPage(1);
    fetchFeedbacks(1, true);
  };

  const loadMore = () => {
    if (loading || !hasMore) return;
    const next = page + 1;
    setPage(next);
    fetchFeedbacks(next, false);
  };

  const renderItem = ({ item }) => {
    const provider = item.provider || {};
    const providerName = provider.displayName || "Unknown provider";
    const providerRating = provider.rating ?? item.rating;

    const avatarUrl =
      provider.avatarUrl ||
      provider.avatar ||
      provider.photoUrl ||
      provider.photo ||
      provider.profilePicture ||
      (provider.email
        ? `https://api.dicebear.com/7.x/avataaars/png?seed=${provider.email}`
        : null);

    const avatarSource = avatarUrl ? { uri: avatarUrl } : PLACEHOLDER_AVATAR;

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.avatarWrapper}>
            <Image source={avatarSource} style={styles.avatarImage} />
          </View>

          <View style={styles.infoWrapper}>
            <Text style={styles.providerName}>{providerName}</Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={16} color="#F5B000" />
              <Text style={styles.ratingText}>
                {providerRating?.toFixed?.(1) ?? providerRating}
              </Text>
            </View>
          </View>
        </View>

        {/* comment + button inline row */}
        <View style={styles.bottomRow}>
          <Text style={styles.commentText}>{item.comment}</Text>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() =>
              router.push({
                pathname: "/feedback",
                params: {
                  mode: "view",
                  providerId: provider._id,
                  serviceRequestId: item.serviceRequest?._id,
                  existingRating: String(item.rating ?? 0),
                  existingComment: item.comment || "",
                  providerName,
                  providerAvatar: avatarUrl || "",
                },
              })
            }
          >
            <Text style={styles.actionButtonText}>View feedback</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>Feedback History</Text>
          </View>
        </View>

        <View style={{ width: 36 }} />
      </View>

      {loading && feedbacks.length === 0 ? (
        <View style={styles.loadingMain}>
          <ActivityIndicator size="large" color={PRIMARY} />
        </View>
      ) : (
        <FlatList
          data={feedbacks}
          keyExtractor={(item) => item._id || item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onEndReached={loadMore}
          onEndReachedThreshold={0.2}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[PRIMARY]}
              tintColor={PRIMARY}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={40}
                color="#D1D5DB"
              />
              <Text style={styles.emptyTitle}>No feedback yet</Text>
              <Text style={styles.emptySubtitle}>
                Once you rate a service provider, your feedback will appear here.
              </Text>
            </View>
          }
          ListFooterComponent={
            hasMore && feedbacks.length > 0 ? (
              <View style={{ paddingVertical: 16, alignItems: "center" }}>
                <ActivityIndicator size="small" color={PRIMARY} />
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  headerCenter: { flex: 1, alignItems: "center" },
  pill: {
    backgroundColor: "rgba(244, 196, 48, 0.12)",
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  pillText: { fontSize: 15, fontWeight: "600", color: "#E4B01B" },

  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },

  card: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },

  topRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  avatarWrapper: { marginRight: 12 },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E5E7EB",
  },

  infoWrapper: { flex: 1 },
  providerName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  ratingRow: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  ratingText: { marginLeft: 4, fontSize: 13, color: "#4B5563" },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },

  commentText: {
    fontSize: 14,
    color: "#374151",
    lineHeight: 20,
    flex: 1,
    paddingRight: 8,
  },

  actionButton: {
    backgroundColor: PRIMARY,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginLeft: 8,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
  },

  emptyState: {
    marginTop: 80,
    alignItems: "center",
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 4,
  },

  loadingMain: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
