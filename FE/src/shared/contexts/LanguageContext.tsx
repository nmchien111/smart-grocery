import React, { createContext, useContext, useState } from "react";

export type Language = "vi" | "en";

const STORAGE_KEY = "smart_grocery_lang";

const translations: Record<Language, Record<string, string>> = {
  vi: {
    "nav.dashboard": "Tổng quan",
    "nav.ingredients": "Nguyên liệu",
    "nav.shoppingLists": "Danh sách mua sắm",
    "nav.fridgeItems": "Tủ lạnh",
    "nav.recipes": "Công thức nấu ăn",
    "nav.mealPlans": "Kế hoạch bữa ăn",
    "nav.report": "Báo cáo",
    "common.add": "Thêm mới",
    "common.save": "Lưu",
    "common.cancel": "Hủy",
    "common.delete": "Xóa",
    "common.search": "Tìm kiếm",
    "common.language": "Ngôn ngữ",
  },
  en: {
    "nav.dashboard": "Dashboard",
    "nav.ingredients": "Ingredients",
    "nav.shoppingLists": "Shopping Lists",
    "nav.fridgeItems": "Fridge Items",
    "nav.recipes": "Recipes",
    "nav.mealPlans": "Meal Plans",
    "nav.report": "Reports",
    "common.add": "Add New",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.delete": "Delete",
    "common.search": "Search",
    "common.language": "Language",
  },
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "en" || saved === "vi" ? saved : "vi";
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(STORAGE_KEY, lang);
  };

  const toggleLanguage = () => {
    setLanguage(language === "vi" ? "en" : "vi");
  };

  const t = (key: string, fallback?: string) =>
    translations[language][key] ?? fallback ?? key;

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, toggleLanguage, t }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextValue => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
};
