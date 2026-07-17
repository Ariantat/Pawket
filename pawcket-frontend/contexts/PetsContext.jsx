// src/contexts/PetsContext.js
import React, { createContext, useState, useContext, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import api from '../services/api';
import { useAuth } from './AuthContext';

const PetsContext = createContext();

export const PetsProvider = ({ children }) => {
  const { token } = useAuth();

  const [pets, setPets] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPetIndex, setCurrentPetIndex] = useState(0);

  // Transform pet data from API to UI format
  const transformPetData = (pet) => ({
    id: pet._id,
    name: pet.name,
    type: pet.type,
    birthday: pet.birthday
      ? new Date(pet.birthday).toISOString().split('T')[0]:null,
    image: pet.profilePicture
      ? { uri: pet.profilePicture }
      : pet.type === "Dog"
        ? require("../assets/images/dog-rocco.png")
        : require("../assets/images/cat-mittens.png"),
    breed: pet.breed || "Mixed",
    age: pet.age,
    gender: pet.gender,
    // Include raw data for forms/updates
    rawData: pet
  });

  // Fetch all pets
  const fetchPets = useCallback(async (silent = false) => {
    if (!token) {
      setPets([]);
      return;
    }

    try {
      if (!silent) setIsLoading(true);
      setError(null);

      const response = await api.getPets(token);
      const formattedPets = response.map(transformPetData);

      setPets(formattedPets);

      // Reset index if it's out of bounds
      if (currentPetIndex >= formattedPets.length) {
        setCurrentPetIndex(Math.max(0, formattedPets.length - 1));
      }

      return formattedPets;
    } catch (err) {
      console.error("Error fetching pets:", err);
      setError(err.message || "Failed to load pets");

      if (!silent) {
        Alert.alert(
          "Error",
          "Failed to load your pets. Please try again.",
          [
            {
              text: "Retry",
              onPress: () => fetchPets(false)
            },
            {
              text: "OK",
              style: "cancel"
            }
          ]
        );
      }

      return [];
    } finally {
      setIsLoading(false);
    }
  }, [token, currentPetIndex]);

  // Create a new pet
  const createPet = useCallback(async (petData) => {
    try {
      setIsLoading(true);
      const newPet = await api.createPet(petData, token);

      // Refresh pets list
      await fetchPets(true);

      // Set current index to the newly created pet
      setCurrentPetIndex(pets.length);

      return { success: true, pet: newPet };
    } catch (err) {
      console.error("Error creating pet:", err);
      return {
        success: false,
        error: err.message || "Failed to create pet"
      };
    } finally {
      setIsLoading(false);
    }
  }, [token, pets.length, fetchPets]);

  // Update an existing pet
  const updatePet = useCallback(async (petId, petData) => {
    try {
      setIsLoading(true);
      const updatedPet = await api.updatePet(petId, petData, token);

      // Update local state
      setPets(prevPets =>
        prevPets.map(pet =>
          pet.id === petId ? transformPetData(updatedPet) : pet
        )
      );

      return { success: true, pet: updatedPet };
    } catch (err) {
      console.error("Error updating pet:", err);
      return {
        success: false,
        error: err.message || "Failed to update pet"
      };
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // Delete a pet
  const deletePet = useCallback(async (petId) => {
    try {
      setIsLoading(true);
      await api.deletePet(petId, token);

      // Remove from local state
      setPets(prevPets => prevPets.filter(pet => pet.id !== petId));

      // Adjust current index if needed
      if (currentPetIndex >= pets.length - 1) {
        setCurrentPetIndex(Math.max(0, pets.length - 2));
      }

      return { success: true };
    } catch (err) {
      console.error("Error deleting pet:", err);
      return {
        success: false,
        error: err.message || "Failed to delete pet"
      };
    } finally {
      setIsLoading(false);
    }
  }, [token, currentPetIndex, pets.length]);

  // Get pet by ID
  const getPetById = useCallback((petId) => {
    return pets.find(pet => pet.id === petId);
  }, [pets]);

  // Get current pet
  const getCurrentPet = useCallback(() => {
    return pets[currentPetIndex] || null;
  }, [pets, currentPetIndex]);

  // Navigate between pets
  const nextPet = useCallback(() => {
    setCurrentPetIndex(prev =>
      prev === pets.length - 1 ? 0 : prev + 1
    );
  }, [pets.length]);

  const previousPet = useCallback(() => {
    setCurrentPetIndex(prev =>
      prev === 0 ? pets.length - 1 : prev - 1
    );
  }, [pets.length]);

  const selectPet = useCallback((index) => {
    if (index >= 0 && index < pets.length) {
      setCurrentPetIndex(index);
    }
  }, [pets.length]);

  // Initial fetch when token is available
  useEffect(() => {
    if (token) {
      fetchPets();
    } else {
      setPets([]);
      setCurrentPetIndex(0);
    }
  }, [token]); // Only run when token changes

  const value = {
    // State
    pets,
    isLoading,
    error,
    currentPetIndex,
    currentPet: getCurrentPet(),
    hasPets: pets.length > 0,

    // Actions
    fetchPets,
    createPet,
    updatePet,
    deletePet,
    getPetById,

    // Navigation
    nextPet,
    previousPet,
    selectPet,
    setCurrentPetIndex,
  };

  return (
    <PetsContext.Provider value={value}>
      {children}
    </PetsContext.Provider>
  );
};

// Custom hook to use the pets context
export const usePets = () => {
  const context = useContext(PetsContext);
  if (!context) {
    throw new Error('usePets must be used within a PetsProvider');
  }
  return context;
};

export default PetsContext;