// app/addPet.jsx
// AddPetScreen: a controlled form to add a pet profile.
import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";

// import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";

import api from "../services/api";

const TOKEN_KEY = "@pawcket_auth_token";

const Pill = ({ label, selected, onPress, style }) => (
  <TouchableOpacity
    onPress={onPress}
    style={[
      styles.pill,
      selected ? styles.pillSelected : styles.pillUnselected,
      style,
    ]}
  >
    <View style={[styles.radio, selected && styles.radioSelected]} />
    <Text style={[styles.pillText, selected && styles.pillTextSelected]}>
      {label}
    </Text>
  </TouchableOpacity>
);

export default function AddPetScreen() {
  const router = useRouter();
  // const tabBarHeight = useBottomTabBarHeight();
  const scrollRef = useRef(null);

  const [photoUri, setPhotoUri] = useState(null);
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [petType, setPetType] = useState("DOG"); // "DOG" | "CAT"
  const [gender, setGender] = useState("MALE");  // "MALE" | "FEMALE" | "UNSURE"
  const [birthdayDate, setBirthdayDate] = useState(null); // Date object
  const [birthdayLabel, setBirthdayLabel] = useState(""); // "YYYY-MM-DD"
  const [showPicker, setShowPicker] = useState(false);
  // reset all fields
  const resetForm = () => {
    setPhotoUri(null);
    setName("");
    setBreed("");
    setPetType("DOG");
    setGender("MALE");
    setBirthdayDate(null);
    setBirthdayLabel("");
    // optionally scroll to top
    try {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    } catch {}
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission required",
        "We need access to your photo library to select a profile picture."
      );
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 1,
    });

    if (!res.canceled && res.assets?.length) {
      setPhotoUri(res.assets[0].uri);
    }
  };

  // helpers
  const norm = (s) => (s || "").trim().toLowerCase();
  const typeLabel = petType === "CAT" ? "cat" : "dog";

  //VALIDATION BIRTHDAY
  const openPicker = () => setShowPicker(true);
  const onChangeDate = (_e, selected) => {
    setShowPicker(false);
    if (selected) {
      setBirthdayDate(selected);
      const y = selected.getFullYear();
      const m = String(selected.getMonth() + 1).padStart(2, "0");
      const d = String(selected.getDate()).padStart(2, "0");
      setBirthdayLabel(`${y}-${m}-${d}`);
    }
  };

  const onConfirm = async () => {
    // validations
    if (!name?.trim()) return Alert.alert("Validation", "Name is required.");
    if (petType !== "DOG" && petType !== "CAT")
      return Alert.alert("Validation", "Please select DOG or CAT.");

    console.log("AddPet::raw form values =>", {
      name,
      breed,
      gender,
      petType,
      photoUri,
      birthday: birthdayLabel,
    });

    // map to backend schema
    const payload = {
      name: name.trim(),
      birthday: birthdayDate.toISOString(),
      type: petType === "CAT" ? "Cat" : "Dog",
      gender:
        gender === "FEMALE" ? "female" : gender === "MALE" ? "male" : "unknown",
      breed: breed?.trim() || "",
      profilePicture: photoUri || "",
    };
    console.log("AddPet::payload to API =>", payload);

    // token
    let token = null;
    try {
      token = await AsyncStorage.getItem(TOKEN_KEY);
      if (!token) return Alert.alert("Auth", "You need to be logged in.");
    } catch {
      return Alert.alert("Storage", "Could not access auth token.");
    }

    // duplicate check (name + type)
    try {
      const me = await api.getCurrentUser(token);
      const exists = (me?.pets || []).some(
        (p) => norm(p.name) === norm(name) && norm(p.type) === typeLabel
      );
      if (exists) {
        Alert.alert("Duplicate", "A pet with the same name and type already exists.");
        return;
      }
    } catch (e) {
      console.log("AddPet::duplicate-check /me ERROR =>", e?.message || e);
    }

    // create
    let createdPet = null;
    try {
      createdPet = await api.createPet(payload, token);
      console.log("AddPet::createPet OK =>", createdPet);
    } catch (e) {
      console.log("AddPet::createPet ERROR =>", e?.response?.data || e?.message || e);
      Alert.alert(
        "Error",
        typeof e?.response?.data?.error === "string"
          ? e.response.data.error
          : "Failed to create pet."
      );
      return;
    }

    resetForm();

    if (createdPet?._id) {
      Alert.alert(
        "Saved",
        "Your pet has been saved successfully.",
        [
          { text: "OK" },
          {
            text: "View Profile",
            onPress: () => router.push(`/pet/${createdPet._id}`),
          },
        ],
        { cancelable: true }
      );
      return;
    }

    // fallback
    Alert.alert("Successful!", "Your pet has been saved.");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: "padding", android: undefined })}
        keyboardVerticalOffset={Platform.select({ ios: 64, android: 0 })}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.container, { paddingBottom: 100 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.backArrow}>←</Text>
            </TouchableOpacity>
            <View style={{ marginLeft: 8 }}>
              <Text style={styles.title}>Add Your Pet</Text>
              <Text style={styles.subtitle}>Add Pet Details to Create Profile</Text>
            </View>
          </View>

          <View style={styles.topDivider} />

          {/* Photo + Upload */}
          <View style={styles.photoWrap}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.photo} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Text style={{ color: "#b0b0b0", fontSize: 48 }}>🐶🐱</Text>
              </View>
            )}
            <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
              <Text style={styles.uploadText}>Upload Profile Picture</Text>
            </TouchableOpacity>
          </View>

          {/* Name */}
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Your Pet’s Name"
            placeholderTextColor="#b9c0c7"
            value={name}
            onChangeText={setName}
          />

          {/* Pet Type */}
          <Text style={styles.label}>Pet Type</Text>
          <View style={styles.row}>
            <Pill
              label="DOG"
              selected={petType === "DOG"}
              onPress={() => setPetType("DOG")}
              style={{ marginRight: 10 }}
            />
            <Pill
              label="CAT"
              selected={petType === "CAT"}
              onPress={() => setPetType("CAT")}
            />
          </View>

          {/* Gender */}
          <Text style={styles.label}>Gender</Text>
          <View style={styles.row}>
            <Pill
              label="MALE"
              selected={gender === "MALE"}
              onPress={() => setGender("MALE")}
              style={{ marginRight: 10 }}
            />
            <Pill
              label="FEMALE"
              selected={gender === "FEMALE"}
              onPress={() => setGender("FEMALE")}
              style={{ marginRight: 10 }}
            />
            <Pill
              label="UNSURE"
              selected={gender === "UNSURE"}
              onPress={() => setGender("UNSURE")}
            />
          </View>

          {/* Breed */}
          <Text style={styles.label}>Breed</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Your Pet’s Breed"
            placeholderTextColor="#b9c0c7"
            value={breed}
            onChangeText={setBreed}
          />

        {/* Birthday with DatePicker */}
          <Text style={styles.label}>Birthday</Text>
          <TouchableOpacity style={styles.input} onPress={openPicker} activeOpacity={0.8}>
            <Text style={{ color: birthdayLabel ? "#222" : "#b9c0c7" }}>
              {birthdayLabel || "Pick a date"}
            </Text>
          </TouchableOpacity>
          {showPicker && (
            <DateTimePicker
              value={birthdayDate || new Date(2020, 0, 1)}
              mode="date"
              display={Platform.OS === "ios" ? "inline" : "calendar"}
              maximumDate={new Date()}
              onChange={onChangeDate}
            />
          )}

          {/* Confirm Button */}
          <TouchableOpacity style={styles.cta} onPress={onConfirm}>
            <Text style={styles.ctaText}>Confirm Details</Text>
          </TouchableOpacity>

          <View style={{ height: 16 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  topDivider: {
    height: 1,
    backgroundColor: "#e6e6e6",
    marginBottom: 12,
    marginTop: 4,
  },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  backArrow: { fontSize: 22, color: "#333" },
  title: { fontSize: 22, fontWeight: "700", color: "#2c2c2c" },
  subtitle: { marginTop: 2, color: "#8c8c8c" },

  photoWrap: { alignItems: "center", marginVertical: 12 },
  photoPlaceholder: {
    width: 160,
    height: 160,
    borderRadius: 16,
    backgroundColor: "#f2f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  photo: { width: 160, height: 160, borderRadius: 16, resizeMode: "cover" },
  uploadBtn: {
    marginTop: 8,
    borderRadius: 10,
    backgroundColor: "#f2f2f2",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  uploadText: { color: "#4a4a4a", fontSize: 12, fontWeight: "600" },

  label: { marginTop: 10, marginBottom: 6, color: "#3a3a3a", fontWeight: "600" },
  input: {
    height: 48,
    borderRadius: 24,
    backgroundColor: "#f6f8fb",
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "#eef1f4",
    color: "#222",
  },

  row: { flexDirection: "row", alignItems: "center" },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
  pillUnselected: {
    backgroundColor: "#fff",
    borderColor: "#e5e7eb",
  },
  pillSelected: {
    backgroundColor: "#f7f7f7",
    borderColor: "#d6d6d6",
  },
  pillText: { marginLeft: 8, fontWeight: "700", color: "#6b7280" },
  pillTextSelected: { color: "#111827" },

  radio: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#9ca3af",
  },
  radioSelected: {
    borderColor: "#111827",
    backgroundColor: "#111827",
  },

  cta: {
    marginTop: 18,
    backgroundColor: "#f7c85c",
    borderRadius: 14,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
});
