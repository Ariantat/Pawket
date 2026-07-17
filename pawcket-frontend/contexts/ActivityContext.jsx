// contexts/ActivityContext.jsx
// Global in-memory store for activities.
// ❗ NOTE: Currently only local state (no persistence).
// TODO(backend): Replace setState with API calls to a backend service (REST/GraphQL/Firebase).
//                After API is ready, fetch initial list in useEffect and sync add/update/remove.
import React, { createContext, useContext, useMemo, useState, useCallback, useEffect } from "react";
import ApiService from "../services/api.js";
import StorageService from "../utils/storage.js";

const ActivityContext = createContext(null);


//Replaced Hardcoded data
export function ActivityProvider({ children }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

    // Load token from AsyncStorage on mount
    useEffect(() => {
      const loadToken = async () => {
        const savedToken = await StorageService.getToken();
        setToken(savedToken);
      };
      loadToken();
    }, []);

  // Fetch activities from backend on mount or when token changes
  useEffect(() => {
    if (!token) return;

    const fetchActivities = async () => {
      setLoading(true);
      try {
        const data = await ApiService.getActivities(token);
        setActivities(data);
      } catch (err) {
        console.error("Failed to fetch activities:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchActivities();
  }, [token]);

  // Temporary ID generator
  // TODO(backend): IDs should come from database (UUID, auto-increment, etc.)
  //const genId = () =>
   // (typeof crypto !== "undefined" && crypto.randomUUID)
   //   ? crypto.randomUUID()
   //   : String(Date.now() + Math.random());

  // --- CRUD methods (currently local only) ---
  // TODO(backend): Call API inside each method, then update local state with server response.
  const addActivity = useCallback(async (item) => {
    if (!token) return;
    try {
      const savedActivity = await ApiService.createActivity(item, token);
      setActivities((prev) => [savedActivity, ...prev]);
    } catch (err) {
      console.error("Failed to add activity:", err);
    }
  }, [token]);


  const updateActivity = useCallback(async (id, patch) => {
    if (!token) return;
    try {
      const updatedActivity = await ApiService.updateActivity(id, patch, token);
      setActivities((prev) =>
        prev.map((act) => (act._id === id ? updatedActivity : act))
      );
    } catch (err) {
      console.error("Failed to update activity:", err);
    }
  }, [token]);

  const removeActivity = useCallback(async (id) => {
    if (!token) return;
    try {
      await ApiService.deleteActivity(id, token);
      setActivities((prev) => prev.filter((act) => act._id !== id));
    } catch (err) {
      console.error("Failed to delete activity:", err);
    }
  }, [token]);

  const toggleCompleted = useCallback(async (id) => {
    if (!token) return;
    const activity = activities.find((act) => act._id === id);
    if (!activity) return;
        try {
          const updatedActivity = await ApiService.updateActivity(
            id,
            { completed: !activity.completed },
            token
          );
          setActivities((prev) =>
            prev.map((act) => (act._id === id ? updatedActivity : act))
          );
        } catch (err) {
          console.error("Failed to toggle completed:", err);
        }
      }, [activities, token]);

  const value = useMemo(
    () => ({ activities, loading, addActivity, updateActivity, removeActivity, toggleCompleted }),
    [activities, loading, addActivity, updateActivity, removeActivity, toggleCompleted]
  );

  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
}

export function useActivities() {
  const ctx = useContext(ActivityContext);
  if (!ctx) throw new Error("useActivities must be used within ActivityProvider");
  return ctx;
}
