// contexts/LikedPlacesContext.js
import React, { createContext, useContext, useState } from "react";

const LikedPlacesContext = createContext();

export const LikedPlacesProvider = ({ children }) => {
  const [likedPlaces, setLikedPlaces] = useState([]);

  // add or update place
  const addPlace = (place) => {
    if (!place?.place_id) return;

    setLikedPlaces((prev) => {
      const exists = prev.find((p) => p.place_id === place.place_id);
      if (exists) {
        // already liked, keep as is
        return prev;
      }
      return [...prev, place];
    });
  };

  const removePlace = (placeId) => {
    setLikedPlaces((prev) => prev.filter((p) => p.place_id !== placeId));
  };

  return (
    <LikedPlacesContext.Provider
      value={{ likedPlaces, addPlace, removePlace }}
    >
      {children}
    </LikedPlacesContext.Provider>
  );
};

export const useLikedPlaces = () => useContext(LikedPlacesContext);
