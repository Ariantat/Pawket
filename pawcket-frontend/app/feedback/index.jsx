// app/feedback/index.jsx
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import ApiService from "../../services/api";
import StorageService from "../../utils/storage";

const PRIMARY = "#F4C430";
const PRIMARY_FADE = "rgba(244, 196, 48, 0.12)";
const PLACEHOLDER_AVATAR = require("../../assets/images/profile-avatar.png");

export default function FeedbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  // providerId, serviceRequestId, existingRating, existingComment, providerName, providerAvatar, mode

  const isViewOnly =
    typeof params.mode === "string" &&
    params.mode.toLowerCase() === "view";

  const initialRating = params.existingRating
    ? Number(params.existingRating)
    : 0;
  const initialComment =
    typeof params.existingComment === "string" ? params.existingComment : "";

  const providerName =
    typeof params.providerName === "string" ? params.providerName : "";
  const providerAvatarUrl =
    typeof params.providerAvatar === "string" ? params.providerAvatar : "";

  const [token, setToken] = useState(null);
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadToken = async () => {
      const t = await StorageService.getToken();
      setToken(t);
    };
    loadToken();
  }, []);

  const handleSubmit = async () => {
    if (isViewOnly) return;

    const trimmedComment = comment.trim();

    if (!token) {
      Alert.alert("Error", "User token not found. Please login again.");
      return;
    }
    if (rating === 0) {
      Alert.alert("Missing rating", "Please select a star rating.");
      return;
    }
    if (trimmedComment.length === 0) {
      Alert.alert(
        "Missing comment",
        "Please write at least one sentence about your experience."
      );
      return;
    }
    if (!params.providerId) {
      Alert.alert(
        "Error",
        "Provider information is missing. Please start feedback from a service request."
      );
      return;
    }
    if (!params.serviceRequestId) {
      Alert.alert(
        "Error",
        "Service request information is missing. Feedback must be linked to a request."
      );
      return;
    }

    try {
      setSubmitting(true);

      const serviceRequestId = params.serviceRequestId;

      // Only send feedback – request should already be completed
      const payload = {
        providerId: params.providerId,
        serviceRequestId,
        rating,
        comment: trimmedComment,
      };

      await ApiService.createFeedback(payload, token);
      setSubmitted(true);
    } catch (err) {
      console.error("Failed to submit feedback:", err);

      let message =
        err?.message || "Failed to submit feedback. Please try again.";

      if (
        typeof err?.message === "string" &&
        err.message.toLowerCase().includes("only leave feedback")
      ) {
        message =
          "You can only leave feedback after this request is completed.";
      }

      Alert.alert("Error", message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setSubmitted(false);
    router.back();
  };

  const isSubmitDisabled =
    rating === 0 || comment.trim().length === 0 || submitting;

  const avatarSource = providerAvatarUrl
    ? { uri: providerAvatarUrl }
    : PLACEHOLDER_AVATAR;

  const handleStarPress = (star) => {
    if (isViewOnly) return;
    setRating(star);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#111827" />
          </Pressable>
          <View style={styles.headerTextGroup}>
            <Text style={styles.title}>
              {isViewOnly ? "Your Feedback" : "Your Feedback Matters"}
            </Text>
            <Text style={styles.subtitle}>
              {isViewOnly
                ? "Here is what you shared about this provider."
                : "It takes less than 60 seconds to complete."}
            </Text>
          </View>
        </View>

        {/* Provider avatar + name  */}
        {(providerName || providerAvatarUrl) && (
          <View style={styles.providerCard}>
            <View style={styles.providerAvatarWrapper}>
              <Image
                source={avatarSource}
                style={styles.providerAvatar}
                defaultSource={PLACEHOLDER_AVATAR}
              />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerLabel}>Service Provider</Text>
              <Text style={styles.providerName}>{providerName}</Text>
            </View>
          </View>
        )}

        {/* Rating */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            How was your overall experience?
          </Text>
          <View style={styles.starsContainer}>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  style={styles.starWrapper}
                  onPress={() => handleStarPress(star)}
                >
                  <Text
                    style={[styles.star, rating >= star && styles.starActive]}
                  >
                    ★
                  </Text>
                </Pressable>
              ))}
            </View>
            {rating > 0 && (
              <Text style={styles.ratingLabel}>
                {rating === 1 && "Very bad"}
                {rating === 2 && "Bad"}
                {rating === 3 && "Okay"}
                {rating === 4 && "Good"}
                {rating === 5 && "Excellent"}
              </Text>
            )}
          </View>
        </View>

        {/* Comment */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Tell us a bit more about this rating
          </Text>
          <TextInput
            value={comment}
            onChangeText={isViewOnly ? undefined : setComment}
            style={[
              styles.textArea,
              isViewOnly && { backgroundColor: "#F3F4F6" },
            ]}
            placeholder="For example: Very friendly provider, but arrived a bit late."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            editable={!isViewOnly}
          />
          {!isViewOnly && (
            <Text style={styles.helperText}>
              Please share at least one sentence so providers understand your
              rating.
            </Text>
          )}
        </View>

        {!isViewOnly && (
          <Text style={styles.note}>
            Submit feedback for a chance to win a free hamper!
          </Text>
        )}

        {/* Buttons */}
        {isViewOnly ? (
          <Pressable style={styles.skipButton} onPress={() => router.back()}>
            <Text style={styles.skipText}>Close</Text>
          </Pressable>
        ) : (
          <>
            <Pressable
              style={[
                styles.submitButton,
                isSubmitDisabled && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={isSubmitDisabled}
            >
              {submitting ? (
                <ActivityIndicator color="#111827" />
              ) : (
                <Text style={styles.submitText}>Submit Feedback</Text>
              )}
            </Pressable>

            <Pressable style={styles.skipButton} onPress={() => router.back()}>
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          </>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Thank you overlay */}
      {!isViewOnly && submitted && (
        <View style={styles.thankYouOverlay}>
          <View style={styles.thankYouCard}>
            <View style={styles.thankYouIconWrapper}>
              <Ionicons name="checkmark-circle" size={40} color={PRIMARY} />
            </View>
            <Text style={styles.thankYouTitle}>Thank you!</Text>
            <Text style={styles.thankYouText}>
              Your feedback helps us improve your future experiences.
            </Text>

            <Pressable style={styles.thankYouButton} onPress={resetAndClose}>
              <Text style={styles.thankYouButtonText}>
                You can close this page.
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    marginRight: 12,
  },
  headerTextGroup: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  subtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },

  providerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFBEB",
    borderRadius: 16,
    padding: 12,
    marginBottom: 20,
  },
  providerAvatarWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
    marginRight: 12,
    backgroundColor: "#F3F4F6",
  },
  providerAvatar: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  providerInfo: {
    flex: 1,
  },
  providerLabel: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  providerName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginTop: 2,
  },

  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 10,
  },
  starsContainer: {
    alignItems: "center",
    marginTop: 4,
  },
  starsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  starWrapper: {
    marginHorizontal: 4,
  },
  star: {
    fontSize: 32,
    color: "#E5E7EB",
  },
  starActive: {
    color: PRIMARY,
  },
  ratingLabel: {
    marginTop: 8,
    fontSize: 13,
    color: "#6B7280",
  },
  textArea: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 14,
    minHeight: 110,
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#F9FAFB",
  },
  helperText: {
    marginTop: 6,
    fontSize: 11,
    color: "#9CA3AF",
  },
  note: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 16,
  },
  submitButton: {
    backgroundColor: PRIMARY,
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "700",
  },
  skipButton: {
    alignItems: "center",
    paddingVertical: 8,
  },
  skipText: {
    color: "#6B7280",
    fontSize: 13,
  },
  thankYouOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15, 23, 42, 0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  thankYouCard: {
    width: "80%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  thankYouIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: PRIMARY_FADE,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  thankYouTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },
  thankYouText: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 20,
  },
  thankYouButton: {
    backgroundColor: PRIMARY,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  thankYouButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
});
