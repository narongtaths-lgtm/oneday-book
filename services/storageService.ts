import { GeneratedScript, LibraryItem } from "../types";

const LIBRARY_KEY = 'story_synthesizer_library';

export const saveToLibrary = (script: GeneratedScript): LibraryItem => {
  const library = getLibrary();
  
  // Create new item
  const newItem: LibraryItem = {
    ...script,
    id: Date.now().toString(),
    createdAt: Date.now(),
  };

  // Check if book already exists (update it) or add new
  const existingIndex = library.findIndex(item => item.bookTitle === script.bookTitle);
  let newLibrary;
  
  if (existingIndex >= 0) {
    // Move to top and update
    newLibrary = [newItem, ...library.filter((_, i) => i !== existingIndex)];
  } else {
    // Add to top
    newLibrary = [newItem, ...library];
  }

  localStorage.setItem(LIBRARY_KEY, JSON.stringify(newLibrary));
  return newItem;
};

export const getLibrary = (): LibraryItem[] => {
  try {
    const stored = localStorage.getItem(LIBRARY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error("Failed to load library", error);
    return [];
  }
};

export const deleteFromLibrary = (id: string): LibraryItem[] => {
  const library = getLibrary();
  const newLibrary = library.filter(item => item.id !== id);
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(newLibrary));
  return newLibrary;
};
