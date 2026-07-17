// app/pet/[id].jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../../services/api";

const TOKEN_KEY = "@pawcket_auth_token";
const DOG_PLACEHOLDER = require("../../assets/images/dog-rocco.png");
const CAT_PLACEHOLDER = require("../../assets/images/cat-mittens.png");

function Chip({ children }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipText}>{children || "-"}</Text>
    </View>
  );
}

function FieldRow({ label, children }) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.fieldValue}>{children}</View>
    </View>
  );
}

function fmtDateYYYYMMDD(d) {
  try {
    const dt = new Date(d);
    if (isNaN(dt)) return "-";
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return "-";
  }
}

export default function PetProfile() {
  const router = useRouter();
  const { id } = useLocalSearchParams(); // /pet/[id]

  const [loading, setLoading] = useState(true);
  const [pet, setPet] = useState(null);
  const [ownerName, setOwnerName] = useState("");

  const [editLoves, setEditLoves] = useState(false);
  const [lovesLocal, setLovesLocal] = useState([]); 
  const [loveDraft, setLoveDraft] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem(TOKEN_KEY);
        if (!token) {
          Alert.alert("Auth", "You need to be logged in.");
          router.replace("/");
          return;
        }

        const data = await api.getPetById(String(id), token);
        setPet(data);
        setLovesLocal(Array.isArray(data?.loves) ? data.loves : []);

        
        const me = await api.getCurrentUser(token);
        setOwnerName(me?.profile?.fullName || "");
      } catch (_err) {
        Alert.alert("Error", "Could not load pet profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  const imgSource = useMemo(() => {
    if (!pet) return DOG_PLACEHOLDER;
    return pet.profilePicture
      ? { uri: pet.profilePicture }
      : pet.type === "Cat"
      ? CAT_PLACEHOLDER
      : DOG_PLACEHOLDER;
  }, [pet]);

  const onAddLove = () => {
    const v = loveDraft.trim();
    if (!v) return;
    if (lovesLocal.includes(v)) {
      Alert.alert("Duplicate", "This item is already in loves.");
      return;
    }
    setLovesLocal((prev) => [...prev, v]);
    setLoveDraft("");
  };

  const onRemoveLove = (idx) => {
    setLovesLocal((prev) => prev.filter((_, i) => i !== idx));
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top", "bottom"]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" />
          <Text style={{ marginTop: 8 }}>Loading pet profile…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!pet) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top", "bottom"]}>
        <View style={styles.center}>
          <Text>Pet not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ marginLeft: 8 }}>
          <Text style={styles.title}>{pet.name}</Text>
          <Text style={styles.subtitle}>
            {ownerName ? `Owner - ${ownerName}` : "Owner"}
          </Text>
        </View>
      </View>

      <View style={styles.topDivider} />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.photoWrap}>
          <Image source={imgSource} style={styles.photo} />
        </View>
        <View style={styles.formCard}>
          <FieldRow label="Name">
            <Chip>{pet.name}</Chip>
          </FieldRow>

          <FieldRow label="Pet Type">
            <Chip>{pet.type?.toUpperCase?.() || pet.type}</Chip>
          </FieldRow>

          <FieldRow label="Breed">
            <Chip>{pet.breed}</Chip>
          </FieldRow>

          <FieldRow label="Birthday">
            <Chip>{fmtDateYYYYMMDD(pet.birthday)}</Chip>
          </FieldRow>

          <FieldRow label="Gender">
            <Chip>
              {pet.gender
                ? pet.gender.charAt(0).toUpperCase() + pet.gender.slice(1)
                : "-"}
            </Chip>
          </FieldRow>

          {/* LOVES */}
          <View style={styles.lovesBlock}>
            <Text style={styles.fieldLabel}>Loves</Text>

            <View style={{ flex: 1 }}>
              <View style={styles.lovesChipsWrap}>
                {lovesLocal.length ? (
                  lovesLocal.map((tag, idx) => (
                    <View key={`${tag}-${idx}`} style={styles.loveChipRow}>
                      <View style={styles.loveChip}>
                        <Text style={styles.loveChipText}>{tag}</Text>
                      </View>
                      {editLoves && (
                        <TouchableOpacity
                          onPress={() => onRemoveLove(idx)}
                          style={styles.removeBtn}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <Text style={styles.removeBtnText}>✕</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))
                ) : (
                  <Text style={{ color: "#9aa3b4" }}>—</Text>
                )}
              </View>
              {editLoves && (
                <View style={styles.addRow}>
                  <TextInput
                    style={styles.addInput}
                    placeholder="Add something your pet loves"
                    placeholderTextColor="#9aa3b4"
                    value={loveDraft}
                    onChangeText={setLoveDraft}
                    returnKeyType="done"
                    onSubmitEditing={onAddLove}
                  />
                  <TouchableOpacity style={styles.addBtn} onPress={onAddLove}>
                    <Text style={styles.addBtnText}>Add</Text>
                  </TouchableOpacity>
                </View>
              )}

              {editLoves && (
                <Text style={styles.noteText}>
                  Note: Loves are not saved to the server yet.
                </Text>
              )}
              <TouchableOpacity
                style={[styles.secondary, { alignSelf: "flex-start", marginTop: 10 }]}
                onPress={() => setEditLoves((s) => !s)}
              >
                <Text style={styles.secondaryText}>
                  {editLoves ? "Done" : "Edit Loves"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={{ height: 96 }} />
      </ScrollView>
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.ctaBottom}
          onPress={() => Alert.alert("Coming soon", `Connect with ${pet.name} will be added.`)}
        >
          <Text style={styles.ctaBottomText}>Connect with {pet.name}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 4 },
  backArrow: { fontSize: 22, color: "#333" },
  title: { fontSize: 22, fontWeight: "700", color: "#2c2c2c" },
  subtitle: { marginTop: 2, color: "#8c8c8c" },
  topDivider: { height: 1, backgroundColor: "#e6e6e6", marginHorizontal: 20, marginTop: 8 },

  container: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 },

  photoWrap: { alignItems: "center", marginVertical: 12 },
  photo: { width: 220, height: 220, resizeMode: "contain" },

  formCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8,
  },
  fieldLabel: {
    width: 92,
    color: "#2f3747",
    fontSize: 14,
    marginRight: 8,
  },
  fieldValue: {
    flex: 1,
    flexWrap: "wrap",
    flexDirection: "row",
  },

  chip: {
    backgroundColor: "#f2f4f7",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#e7ebf0",
  },
  chipText: {
    color: "#2f3747",
    fontSize: 13,
    fontWeight: "600",
  },

  lovesBlock: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  lovesChipsWrap: {
    flex: 1,
    flexDirection: "column",
    gap: 8,
  },
  loveChipRow: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
    marginBottom: 8,
  },
  loveChip: {
    backgroundColor: "#f8fafc",
    borderColor: "#e8ecf2",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  loveChipText: {
    color: "#3a4252",
    fontSize: 13,
    fontWeight: "600",
  },
  removeBtn: {
    marginLeft: 6,
    backgroundColor: "#ffe5e5",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#ffd0d0",
  },
  removeBtnText: {
    color: "#c0392b",
    fontWeight: "700",
    fontSize: 12,
  },

  addRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  addInput: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e7ebf0",
    backgroundColor: "#f6f8fb",
    paddingHorizontal: 12,
    color: "#222",
  },
  addBtn: {
    marginLeft: 8,
    height: 40,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#F7C85C",
  },
  addBtnText: { color: "#fff", fontWeight: "800" },

  noteText: { marginTop: 6, fontSize: 12, color: "#7b8794" },

  secondary: {
    backgroundColor: "#f2f2f2",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  secondaryText: { color: "#333", fontWeight: "700" },

  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 24 : 16,
    backgroundColor: "#fff",
    borderTopColor: "#eee",
    borderTopWidth: 1,
  },
  ctaBottom: {
    backgroundColor: "#F7C85C",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    height: 52,
  },
  ctaBottomText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },

  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
