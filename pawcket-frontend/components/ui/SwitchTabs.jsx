// components/ui/SwitchTabs.jsx
// Segmented control (controlled component):
// - Parent owns state: pass `value` (active key) and `onChange(key)`
// - Renders equally spaced tabs with optional numeric badges
// - Keep this presentational; no data-fetching here
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

export default function SwitchTabs({
  tabs = [],             
  value,                  
  onChange,               
  style,
}) {
  return (
    <View style={[styles.wrap, style]}>
      {tabs.map((t) => {
        const active = t.key === value;
        return (
          <TouchableOpacity
            key={t.key}
            onPress={() => onChange?.(t.key)}
            style={[styles.tabBtn, active && styles.tabBtnActive]}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, active && styles.tabTextActive]}>
              {t.label}
              {typeof t.badge === "number" ? ` (${t.badge})` : ""}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBtnActive: {
    backgroundColor: "#FFF7D6", 
    borderWidth: 1,
    borderColor: "#F4C430",
  },
  tabText: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "600",
  },
  tabTextActive: {
    color: "#111827",
  },
});
