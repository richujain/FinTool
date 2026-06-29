export const STORAGE_KEYS = {
  TRANSACTIONS: "my-app-transactions",
  CATEGORIES: "my-app-categories",
  PREFERENCES: "my-app-preferences"
};

export const loadData = (key, fallback) => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch (error) {
    console.error(`Error loading data for key ${key}:`, error);
    return fallback;
  }
};

export const saveData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error(`Error saving data for key ${key}:`, error);
  }
};
