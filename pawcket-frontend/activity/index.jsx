// app/activity/index.jsx
// Activity List screen: Live Search + Category Filter + Completed/Uncompleted tabs.
// CURRENT: reads/writes from ActivityContext (in-memory).
// LATER (API): replace context reads/writes with your backend calls where marked.


// IMPORTS
import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Alert,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import EmptyState from "../components/activity/EmptyState";
import ActivityCard from "../components/activity/ActivityCard";
import SwitchTabs from "../components/ui/SwitchTabs";
import { CATEGORIES } from "../constants/activityCategories";

import StorageService from "../utils/storage.js";

import api from "../services/api";


// COMPONENT
export default function ActivityList() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [token, setToken] = useState(null);

  useEffect(() => {
    const loadToken = async () => {
      const t = await StorageService.getToken();
      setToken(t);
    };
    loadToken();
  }, []);

  // CURRENT store (mock): activities + mutations from Context
  // TODO(API): Replace with server state (GET /activities) and mutators (PATCH/DELETE)
  const [activities, setActivities] = useState([]);

  // --- UI state ---
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("uncompleted"); // "uncompleted" | "completed"
  const [filterOpen, setFilterOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("ALL"); // "ALL" or one of CATEGORIES.value

  // ── Badges for tabs (computed client-side)
  // TODO(API): If you paginate or fetch by status, you can return counts from the API.
  const uncompletedCount = useMemo(
    () => activities.filter((a) => !a.completed).length,
    [activities]
  );
  const completedCount = useMemo(
    () => activities.filter((a) => a.completed).length,
    [activities]
  );

  const tabs = useMemo(
    () => [
      { key: "uncompleted", label: "Uncompleted", badge: uncompletedCount },
      { key: "completed", label: "Completed", badge: completedCount },
    ],
    [uncompletedCount, completedCount]
  );

   // FILTER PIPELINE (order matters): tab -> category -> search
  // TODO(API): For large data sets, push these filters server-side via query params.
  // Example: GET /activities?completed=false&category=Walking&search=vet
  // 1) by tab (completed/uncompleted)
  const byTab = useMemo(() => {
    return tab === "completed"
      ? activities.filter((a) => a.completed)
      : activities.filter((a) => !a.completed);
  }, [activities, tab]);

  // 2) by category
  const byCategory = useMemo(() => {
    if (categoryFilter === "ALL") return byTab;
    return byTab.filter((a) => a.category === categoryFilter);
  }, [byTab, categoryFilter]);

  // 3) by search (live; matches title/pet/category/type/notes)
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return byCategory;
    return byCategory.filter((a) =>
      [a.title, a.pet, a.category, a.type, a.notes].some((v) =>
        String(v || "").toLowerCase().includes(q)
      )
    );
  }, [search, byCategory]);

  // FETCH ACTIVITIES FROM BACKEND
  useEffect(() => {
    if (!token) return;

    const fetchActivities = async () => {
      try {
        const data = await api.getActivities(token);
        setActivities(data);
      } catch (err) {
        console.error("Failed to fetch activities:", err);
        Alert.alert("Error", err.message || "Could not load activities");
      }
    };

    fetchActivities();
  }, [token]);


  // CARD ACTION HANDLERS
  // TODO(API): Replace these with HTTP calls, then update local cache/state.

  // Toggle completed
  // API example:
  //  await PATCH /activities/:id { completed: !activity.completed }
  //  then refetch or update local state
  const handleToggle = async (item) => {
    if (!token) {
      Alert.alert("Error", "Token not loaded. Try again.");
      return;
    }
    try {
      const updated = await api.updateActivity(item._id, { completed: !item.completed }, token);
      setActivities((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );
    } catch (err) {
      Alert.alert("Error", err.message || "Could not update activity");
    }
  };

  // Delete activity
  // API example:
  //  await DELETE /activities/:id
  //  then refetch or remove from local list
  const handleDelete = (item) => {
    if (!token) {
      Alert.alert("Error", "Token not loaded. Try again.");
      return;
    }

    Alert.alert(
      "Delete activity",
      `Are you sure you want to delete "${item.title || item.type || "this activity"}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.deleteActivity(item._id, token);
              setActivities((prev) => prev.filter((a) => a._id !== item._id));
            } catch (err) {
              Alert.alert("Error", err.message || "Could not delete activity");
            }
          },
        },
      ]
    );
  };

  // Edit → open Add/Edit screen with id
  // The /activity/new screen detects ?id=... and pre-fills (edit mode).
  // TODO(API): Ensure the edit screen also pulls fresh data when needed.
  const handleEdit = (item) => {
    router.push(`/activity/new?id=${item._id}`);
  };

  // --- simple inline category menu  ---
  const handlePickCategory = (val) => {
    setCategoryFilter(val);
    setFilterOpen(false);
  };

 // Tabs are visible only when there is at least one item
  const showTabs = activities.length > 0;

  // Highlight filter icon if category filter active
  const isFilterActive = categoryFilter !== "ALL";

  // RENDER
  return (
    <SafeAreaView
      style={[styles.container]}
      edges={["top", "left", "right"]}
    >
      {/* Header title + back-to-dashboard */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.replace("/(tabs)/dashboard")}>
          <Ionicons name="arrow-back-outline" size={22} color="#344054" />
        </TouchableOpacity>
        <Text style={styles.title}>My Activities</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* Top bar: Search + Filter + Add */}
      <View style={styles.topBar}>
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color="#98A2B3" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search activities…"
            placeholderTextColor="#98A2B3"
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>

        <TouchableOpacity
          onPress={() => setFilterOpen((s) => !s)}
          style={[
            styles.iconBtn,
            isFilterActive && { borderColor: "#F4C430", backgroundColor: "#FFF7D6" },
          ]}
        >
          <Ionicons
            name="filter-outline"
            size={22}
            color={isFilterActive ? "#F4C430" : "#344054"}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/activity/new")}
          style={[styles.iconBtn, styles.plusBtn]}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Inline Category Filter menu */}
      {filterOpen && (
        <View style={styles.filterPanel}>
          <Text style={styles.filterTitle}>Filter by Category</Text>
          <View style={styles.chipsRow}>
            <TouchableOpacity
              onPress={() => handlePickCategory("ALL")}
              style={[styles.chip, categoryFilter === "ALL" && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, categoryFilter === "ALL" && styles.chipTextActive]}
              >
                All
              </Text>
            </TouchableOpacity>

            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c.value}
                onPress={() => handlePickCategory(c.value)}
                style={[styles.chip, categoryFilter === c.value && styles.chipActive]}
              >
                <Text
                  style={[
                    styles.chipText,
                    categoryFilter === c.value && styles.chipTextActive,
                  ]}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Tabs */}
      {showTabs && (
        <SwitchTabs tabs={tabs} value={tab} onChange={setTab} style={{ marginBottom: 12 }} />
      )}

      {/* List or Empty */}
      {filtered.length === 0 ? (
        <EmptyState message="YOUR ACTIVITY LIST IS EMPTY" />
      ) : (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.list, { paddingBottom: 16 + insets.bottom }]}
        >
          {filtered.map((act) => (
            <ActivityCard
              key={act._id}
              activity={act}
              onToggle={handleToggle}
              onDelete={handleDelete}
              onEdit={handleEdit}
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
// STYLES (UI-only)
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5", padding: 16 },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },

  title: { fontSize: 20, fontWeight: "700", color: "#1D2939" },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },

  searchWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    borderRadius: 24,
    paddingHorizontal: 12,
    height: 40,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  searchInput: { flex: 1, fontSize: 14, color: "#111" },

  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  plusBtn: { backgroundColor: "#F4C430", borderColor: "#F4C430" },

  // filter panel styles
  filterPanel: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 12,
    marginBottom: 10,
  },
  filterTitle: {
    fontSize: 12,
    color: "#667085",
    marginBottom: 8,
    fontWeight: "600",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "#FAFAFA",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  chipActive: {
    backgroundColor: "#FFF7D6",
    borderColor: "#F4C430",
  },
  chipText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#111827",
  },

  list: { gap: 12, paddingBottom: 16 },
});
