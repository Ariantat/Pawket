// app/feedback/providerFeedback.jsx
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import ApiService from "../../services/api";
import StorageService from "../../utils/storage";

const PRIMARY = "#F4C430";
const CARD_BG = "#FFFBEB";
const PLACEHOLDER_AVATAR = require("../../assets/images/profile-avatar.png");

export default function ProviderFeedbackScreen() {
  const { providerId: providerIdFromParams } = useLocalSearchParams();

  const [token, setToken] = useState(null);
  const [providerId, setProviderId] = useState(null);
  const [providerMeta, setProviderMeta] = useState(null); // فقط برای عنوان/اسم

  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const PAGE_SIZE = 10;


  useEffect(() => {
    const init = async () => {
      try {
        if (providerIdFromParams) {
          const t = await StorageService.getToken(); // user token
          if (!t) {
            console.warn("No user token found");
            setLoading(false);
            return;
          }

          setToken(t);
          setProviderId(providerIdFromParams);
          try {
            const pub = await ApiService.getProviderById(providerIdFromParams);
            setProviderMeta(pub);
          } catch (e) {
            console.log("Failed to load provider public profile", e);
          }

          await fetchFeedbacks(providerIdFromParams, t, 1, true);
        } else {
          const t = await StorageService.getProviderToken();
          if (!t) {
            console.warn("No provider token found");
            setLoading(false);
            return;
          }

          setToken(t);

          const me = await ApiService.getProviderProfile(t);
          setProviderId(me._id);
          setProviderMeta(me);

          await fetchFeedbacks(me._id, t, 1, true);
        }
      } catch (err) {
        console.error("Error loading provider or feedback:", err);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [providerIdFromParams]);

  // -------- fetch feedbacks --------
  const fetchFeedbacks = useCallback(
    async (provId, tok, pageToLoad = 1, isRefresh = false) => {
      if (!provId || !tok) {
        console.warn("Missing providerId or token in fetchFeedbacks", provId, tok);
        return;
      }

      try {
        if (isRefresh) setRefreshing(true);
        else if (pageToLoad === 1) setLoading(true);

        const res = await ApiService.getFeedbackForProvider(
          provId,
          tok,
          pageToLoad,
          PAGE_SIZE
        );

        const items = res.items || [];
        const pagination = res.pagination || {};

        if (isRefresh || pageToLoad === 1) {
          setFeedbacks(items);
        } else {
          setFeedbacks((prev) => [...prev, ...items]);
        }

        const totalPages = pagination.pages || 1;
        setHasMore(pageToLoad < totalPages);
      } catch (err) {
        console.error("Failed to load provider feedback:", err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  const onRefresh = () => {
    if (!providerId || !token) return;
    setPage(1);
    fetchFeedbacks(providerId, token, 1, true);
  };

  const loadMore = () => {
    if (!providerId || !token || loading || !hasMore) return;
    const next = page + 1;
    setPage(next);
    fetchFeedbacks(providerId, token, next, false);
  };

  const renderItem = ({ item }) => {
    const user = item.user || {};
    const fullName = user.profile?.fullName || "Unknown user";
    const email = user.email || "";
    const avatarUrl = email
      ? `https://api.dicebear.com/7.x/avataaars/png?seed=${email}`
      : null;

    const avatarSource = avatarUrl ? { uri: avatarUrl } : PLACEHOLDER_AVATAR;

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.avatarWrapper}>
            <Image source={avatarSource} style={styles.avatarImage} />
          </View>

          <View style={styles.infoWrapper}>
            <Text style={styles.userName}>{fullName}</Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={16} color="#F5B000" />
              <Text style={styles.ratingText}>
                {item.rating?.toFixed?.(1) ?? item.rating}
              </Text>
            </View>
            {item.serviceRequest?.service_type && (
              <Text style={styles.serviceText}>
                Service: {item.serviceRequest.service_type}
              </Text>
            )}
          </View>
        </View>

        <Text style={styles.commentText}>{item.comment}</Text>
      </View>
    );
  };

  const headerTitle = providerIdFromParams
    ? providerMeta?.displayName
      ? `Feedback for ${providerMeta.displayName}`
      : "Provider Feedback"
    : "Your Feedback";

  if (loading && feedbacks.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={PRIMARY} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{headerTitle}</Text>
          </View>
        </View>

        <View style={{ width: 36 }} />
      </View>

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
              When pet owners rate this provider, their feedback will appear here.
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
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  avatarWrapper: { marginRight: 12 },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E5E7EB",
  },
  infoWrapper: { flex: 1 },
  userName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  ratingText: { marginLeft: 4, fontSize: 13, color: "#4B5563" },
  serviceText: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  commentText: {
    fontSize: 14,
    color: "#374151",
    marginTop: 8,
    lineHeight: 20,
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
});
