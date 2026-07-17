// components/activity/ActivityCard.jsx
// Presentational, resilient card with safe fallbacks.
// CURRENT: fully local (no network). Icons & category meta are constant-driven.
// LATER: you can feed richer props (e.g. formatted date/time, pet avatar) from container.

// NOTE for teammates:
// - onToggle / onEdit / onDelete are passed from parent (ActivityList). Keep this dumb/presentational.
// - Category icon/color are chosen via getCategoryIcon(). If backend adds new categories,
//   extend the switch or switch to a server-provided "iconName"/"color".
// - Dates/times are displayed as plain strings. If you add timezone-logic, prefer formatting in parent/container.

import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getCategoryMeta } from "../../constants/activityCategories";

// Map a category to an Icon + color.
// TODO(icons): If categories become dynamic from API, return these from the server
//   (e.g., item.icon = "medkit-outline", item.color = "#8B5CF6") and stop hardcoding here.
function getCategoryIcon(category) {
  switch (category) {
    case "Feeding":
      return { name: "fast-food-outline", color: "#F59E0B" };   // orange
    case "Walking":
      return { name: "walk-outline",       color: "#3B82F6" };   // blue
    case "Medication":
      return { name: "bandage-outline",    color: "#EF4444" };   // red
    case "Vet":
      return { name: "medkit-outline",     color: "#8B5CF6" };   // purple
    case "Grooming":
      return { name: "sparkles-outline",   color: "#14B8A6" };   // teal
    case "Training":
      return { name: "school-outline",     color: "#10B981" };   // green
    default:
      return { name: "paw-outline",        color: "#8B5CF6" };   // fallback
  }
}

// Map category to the correct backend type field
function getActivityType(activity) {
  switch (activity.category) {
    case "Feeding":
      return activity.feedingType || "";
    case "Walking":
      return activity.walkingType || "";
    case "Medication":
      return activity.medicationType || "";
    case "Vet Visit":
      return activity.vetVisitType || "";
    case "Grooming":
      return activity.groomingType || "";
    case "Training":
      return activity.trainingType || "";
    default:
      return "";
  }
}


export default function ActivityCard({ activity = {}, onEdit, onDelete, onToggle }) {
  const {
    title,
    type,
    pet,
    date,
    time,
    notes,
    location,
    category,
    completed,
  } = activity;

  // Title fallback: prefer title → type → generic
  // TODO(copy): If backend guarantees a 'displayTitle', consume that directly.
  const displayTitle =  category || "Activity";

  // Category pill text (label/color) from constants.
  // TODO(meta): If meta moves to server, replace getCategoryMeta with server-provided fields.
  const catMeta = getCategoryMeta(category);
  const catTypeLabel = getActivityType(activity); // e.g., "Feeding", "Vet Visit"

  // helper for a middle dot only when both sides exist
  const catIcon = getCategoryIcon(category);

  // TODO(i18n): date/time formatting can be done in parent for locale. Keep this component dumb.
  return (
    <View style={[styles.card, completed && styles.cardCompleted]}>
      {/* Left category icon circle */}
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: `${catIcon.color}1A` }
        ]}
      >
        <Ionicons name={catIcon.name} size={18} color={catIcon.color} />
      </View>

      {/* Middle content */}
      <View style={{ flex: 1 }}>
        {/* Title + (optional) category label as small pill */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text
            style={[
              styles.title,
              completed && { color: "#98A2B3", textDecorationLine: "line-through" },
            ]}
            numberOfLines={1}
          >
            {displayTitle}
          </Text>

          {/* small pill with category label */}
          {catTypeLabel ? (
            <View style={styles.catPill}>
              <Text style={styles.catPillText}>{catTypeLabel}</Text>
            </View>
          ) : null}
        </View>

        {/* Row: pet • date • time */}
        <View style={styles.metaRow}>
          {/* pet */}
          {pet ? (
            <View style={styles.metaItem}>
              <Ionicons name="person-circle-outline" size={14} color="#98A2B3" />
              <Text style={styles.metaText}>{pet.name || "Pet"}</Text>
            </View>
          ) : null}

          {/* date */}
          {pet && date ? <Text style={styles.dot}>•</Text> : null}
          {date ? (
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={14} color="#98A2B3" />
              <Text style={styles.metaText}>
                {(() => {
                  const d = new Date(date);
                  const day = String(d.getDate()).padStart(2, '0');
                  const month = String(d.getMonth() + 1).padStart(2, '0'); // months are 0-indexed
                  const year = d.getFullYear();
                  return `${day}-${month}-${year}`;
                })()}
              </Text>
            </View>
          ) : null}

          {/* time */}
          {date && time ? <Text style={styles.dot}>•</Text> : null}
          {time ? (
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color="#98A2B3" />
              <Text style={styles.metaText}>{time}</Text>
            </View>
          ) : null}
        </View>

        {/* Notes (optional) */}
        {notes ? <Text style={styles.notes}>{notes}</Text> : null}

        {/* Location (optional) */}
        {location ? (
          <View style={[styles.metaItem, { marginTop: 2 }]}>
            <Ionicons name="location-outline" size={14} color="#98A2B3" />
            <Text style={styles.metaText}>{location}</Text>
          </View>
        ) : null}
      </View>

      {/* Right actions */}
      <View style={styles.rightCol}>
        {/* complete toggle on top-right */}
        <TouchableOpacity onPress={() => onToggle?.(activity)} style={styles.actionHit}>
          <Ionicons
            name={completed ? "checkmark-circle" : "checkmark-circle-outline"}
            size={20}
            color={completed ? "#10B981" : "#98A2B3"}
          />
        </TouchableOpacity>

        {/* edit + delete bottom-right packed */}
        <View style={styles.bottomActions}>
          <TouchableOpacity onPress={() => onEdit?.(activity)} style={styles.actionHit}>
            <Ionicons name="pencil-outline" size={20} color="#98A2B3" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete?.(activity)} style={[styles.actionHit, { marginLeft: 8 }]}>
            <Ionicons name="trash-outline" size={20} color="#98A2B3" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#EEE",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardCompleted: {
    opacity: 0.85,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    //backgroundColor: "#F8F5FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1F2937",
  },
  catPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FAFAFA",
  },
  catPillText: {
    fontSize: 11,
    color: "#475569",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    flexWrap: "wrap",
    gap: 6,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: "#667085",
  },
  dot: { color: "#9CA3AF", marginHorizontal: 2 },
  notes: {
    fontSize: 12,
    color: "#98A2B3",
    marginTop: 6,
  },
  rightCol: {
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginLeft: 12,
  },
  actionHit: { padding: 6 },
  bottomActions: {
    flexDirection: "row",
    alignItems: "center",
  },
});