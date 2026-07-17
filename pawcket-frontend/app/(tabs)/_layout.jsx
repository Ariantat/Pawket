// app/(tabs)/_layout.jsx
import React from "react";
import { View, Image, StyleSheet, Text } from "react-native";
import { Tabs, Redirect } from "expo-router";
import { useAuth } from "../../contexts/AuthContext";

function TabIcon({ focused, icon }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Image
        source={icon}
        resizeMode="contain"
        style={{
          width: 26,
          height: 26,
          tintColor: focused ? "#ffb004ff" : "#748c94",
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: "#eef05dff",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
    elevation: 5,
  },
});

export default function TabsLayout() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href="/" />;

  return (
    <Tabs
      initialRouteName="dashboard"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: { fontSize: 10 },
        tabBarItemStyle: { minWidth: 72 },
        tabBarActiveTintColor: "#000000",     
        tabBarInactiveTintColor: "#748c94",
        tabBarStyle: {
          position: "absolute",
          bottom: 25,
          left: 20,
          right: 20,
          elevation: 0,
          backgroundColor: "#fff",
          borderRadius: 25,
          height: 90,
          ...styles.shadow,
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          tabBarLabel: ({ focused, color }) =>
            focused ? <Text style={{ fontSize: 10, color }}>Home</Text> : null,
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              icon={require("../../assets/icons/dashboard.png")}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="mapScreen"
        options={{
          tabBarLabel: ({ focused, color }) =>
            focused ? <Text style={{ fontSize: 10, color }}>Map</Text> : null,
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              icon={require("../../assets/icons/map.png")}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="servicesScreen"
        options={{
          tabBarLabel: ({ focused, color }) =>
            focused ? <Text style={{ fontSize: 10, color }}>Services</Text> : null,
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              icon={require("../../assets/icons/quote-request.png")}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profileScreen"
        options={{
          tabBarLabel: ({ focused, color }) =>
            focused ? <Text style={{ fontSize: 10, color }}>Profile</Text> : null,
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              icon={require("../../assets/icons/account.png")}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="messagesScreen"
        options={{
          tabBarLabel: ({ focused, color }) =>
            focused ? <Text style={{ fontSize: 10, color }}>Msg</Text> : null,
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              icon={require("../../assets/icons/chat.png")}
            />
          ),
        }}
      />
    </Tabs>
  );
}
