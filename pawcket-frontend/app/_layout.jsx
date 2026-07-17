// app/_layout.jsx
import 'react-native-get-random-values';
import React from "react";
import { Stack } from "expo-router";
import { AuthProvider } from "../contexts/AuthContext";
import { ActivityProvider } from "../contexts/ActivityContext";
import { PetsProvider } from "../contexts/PetsContext";
import { LikedPlacesProvider } from "../contexts/LikedPlacesContext";
import { SocketProvider } from '../contexts/SocketContext';
import { MessagingProvider } from '../contexts/MessagingContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <PetsProvider>
        <ActivityProvider>
          <LikedPlacesProvider>
            <SocketProvider>
              <MessagingProvider>
                <Stack screenOptions={{ headerShown: false }}>
                  {/* Auth / entry */}
                  <Stack.Screen name="index" options={{ title: "Login" }} />
                  <Stack.Screen name="register" options={{ title: "Register" }} />
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

                  {/* Standalone screens */}
                  <Stack.Screen name="healthRecord" options={{ title: "Health Record" }} />
                  <Stack.Screen name="medicalDocViewer" options={{ title: "Medical Document Viewer" }} />
                  <Stack.Screen name="addPet" options={{ title: "Add Pet" }} />

                </Stack>
              </MessagingProvider>
            </SocketProvider>
          </LikedPlacesProvider>
        </ActivityProvider>
      </PetsProvider>
    </AuthProvider>
  );
}
