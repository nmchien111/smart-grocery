import React, { createContext, useContext, useState } from "react";

export type Language = "vi" | "en";

const STORAGE_KEY = "smart_grocery_lang";

const translations: Record<Language, Record<string, string>> = {
  vi: {
    "nav.dashboard": "Tổng quan",
    "nav.fridge": "Tủ lạnh",
    "nav.fridgeStock": "Tồn kho",
    "nav.shopping": "Mua sắm",
    "nav.family": "Gia đình",
    "nav.settings": "Cài đặt",
    "nav.account": "Tài khoản",
    "nav.editProfile": "Chỉnh sửa hồ sơ",
    "nav.categories": "Danh mục",
    "nav.users": "Người dùng",
    "nav.overview": "Tổng quan",
    "nav.management": "Quản lý",
    "nav.adminRecipes": "Công thức",
    "nav.permissions": "Phân quyền hệ thống",
    "nav.ingredients": "Nguyên liệu",
    "nav.shoppingLists": "Danh sách mua sắm",
    "nav.fridgeItems": "Tủ lạnh",
    "nav.recipes": "Công thức nấu ăn",
    "nav.mealPlans": "Thực đơn",
    "nav.personal": "Cá nhân",
    "nav.profile": "Hồ sơ",
    "nav.dietaryProfile": "Hồ sơ ăn uống",
    "nav.report": "Báo cáo",
    "nav.logout": "Đăng xuất",
    "nav.logoutConfirm": "Xác nhận đăng xuất?",
    "common.add": "Thêm mới",
    "common.save": "Lưu",
    "common.cancel": "Hủy",
    "common.confirm": "Xác nhận",
    "common.delete": "Xóa",
    "common.search": "Tìm kiếm",
    "common.language": "Ngôn ngữ",
    "common.retry": "Thử lại",
    "settings.appearance": "Giao diện",
    "settings.appearanceDescription": "Chọn giao diện phù hợp với bạn trên thiết bị này.",
    "settings.light": "Sáng",
    "settings.lightDescription": "Luôn sử dụng giao diện sáng",
    "settings.dark": "Tối",
    "settings.darkDescription": "Luôn sử dụng giao diện tối",
    "settings.languageDescription": "Chọn ngôn ngữ hiển thị trên thiết bị này.",
    "settings.languageNote": "Một số nội dung chưa hỗ trợ chuyển ngữ.",
    "profile.account": "Thông tin cá nhân",
    "profile.name": "Họ và tên",
    "profile.nameRequired": "Vui lòng nhập họ và tên",
    "profile.emailRequired": "Vui lòng nhập email",
    "profile.emailInvalid": "Email không hợp lệ",
    "profile.phone": "Số điện thoại",
    "profile.saved": "Đã cập nhật hồ sơ",
    "dietary.type": "Chế độ ăn",
    "dietary.allergies": "Thực phẩm gây dị ứng",
    "dietary.confirmAllergies": "Tôi đã khai báo thông tin dị ứng, kể cả khi không có dị ứng",
    "dietary.dislikes": "Nguyên liệu không thích",
    "dietary.calories": "Mục tiêu năng lượng (kcal/ngày)",
    "dietary.tagsHelp": "Nhập từng mục rồi nhấn Enter hoặc dấu phẩy.",
    "dietary.listInvalid": "Tối đa 50 mục, mỗi mục từ 1 đến 150 ký tự.",
    "dietary.saved": "Đã cập nhật hồ sơ ăn uống",
    "dietary.height": "Chiều cao (cm)",
    "dietary.weight": "Cân nặng (kg)",
    "dietary.heightInvalid": "Chiều cao từ 30 đến 272 cm.",
    "dietary.weightInvalid": "Cân nặng từ 1 đến 500 kg.",
    "dietary.householdVisible": "Các thành viên trong cùng gia đình có thể xem hồ sơ ăn uống này.",
    "dietary.loadError": "Không thể tải hồ sơ ăn uống",
    "dietary.activity": "Mức độ vận động",
    "activity.SEDENTARY": "Ít vận động",
    "activity.LIGHT": "Nhẹ (1–3 buổi/tuần)",
    "activity.MODERATE": "Vừa (3–5 buổi/tuần)",
    "activity.ACTIVE": "Nhiều (6–7 buổi/tuần)",
    "activity.VERY_ACTIVE": "Rất nhiều",
    "gender.MALE": "Nam",
    "gender.FEMALE": "Nữ",
    "gender.OTHER": "Khác",
    "onboarding.title": "Hoàn tất thông tin của bạn",
    "onboarding.dob": "Ngày sinh",
    "onboarding.gender": "Giới tính",
    "onboarding.required": "Vui lòng nhập thông tin này",
    "onboarding.noAllergy": "Tôi không bị dị ứng thực phẩm",
    "onboarding.allergyRequired": "Nhập dị ứng hoặc chọn không bị dị ứng",
    "onboarding.submit": "Hoàn tất",
    "onboarding.logout": "Đăng xuất",
    "metrics.underweight": "Thiếu cân",
    "metrics.normal": "Bình thường",
    "metrics.overweight": "Thừa cân",
    "metrics.obese": "Béo phì",
    "metrics.calories": "Năng lượng cần mỗi ngày (ước tính)",
    "metrics.caloriesUnavailable": "Chưa tính được calo: cần đủ số đo, mức vận động, giới tính nam/nữ và từ 18 tuổi.",
    "metrics.disclaimer": "Chỉ mang tính tham khảo cho người trưởng thành, không áp dụng khi mang thai hoặc cho con bú.",
    "metrics.apply": "Dùng làm mục tiêu năng lượng",
  },
  en: {
    "nav.dashboard": "Dashboard",
    "nav.fridge": "Fridge",
    "nav.fridgeStock": "Fridge Items",
    "nav.shopping": "Shopping",
    "nav.family": "Family",
    "nav.settings": "Settings",
    "nav.account": "Account",
    "nav.editProfile": "Edit profile",
    "nav.categories": "Categories",
    "nav.users": "Users",
    "nav.overview": "Overview",
    "nav.management": "Management",
    "nav.adminRecipes": "Recipes",
    "nav.permissions": "Roles & Permissions",
    "nav.ingredients": "Ingredients",
    "nav.shoppingLists": "Shopping Lists",
    "nav.fridgeItems": "Fridge Items",
    "nav.recipes": "Recipes",
    "nav.mealPlans": "Meal Plans",
    "nav.personal": "Personal",
    "nav.profile": "Profile",
    "nav.dietaryProfile": "Dietary profile",
    "nav.report": "Reports",
    "nav.logout": "Log out",
    "nav.logoutConfirm": "Are you sure you want to log out?",
    "common.add": "Add New",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.confirm": "Confirm",
    "common.delete": "Delete",
    "common.search": "Search",
    "common.language": "Language",
    "common.retry": "Retry",
    "settings.appearance": "Appearance",
    "settings.appearanceDescription": "Choose the appearance for this device.",
    "settings.light": "Light",
    "settings.lightDescription": "Always use light appearance",
    "settings.dark": "Dark",
    "settings.darkDescription": "Always use dark appearance",
    "settings.languageDescription": "Choose the display language for this device.",
    "settings.languageNote": "Some content is not yet available in both languages.",
    "profile.account": "Personal information",
    "profile.name": "Full name",
    "profile.nameRequired": "Enter your name",
    "profile.emailRequired": "Enter your email",
    "profile.emailInvalid": "Invalid email",
    "profile.phone": "Phone number",
    "profile.saved": "Profile updated",
    "dietary.type": "Diet",
    "dietary.allergies": "Food allergies",
    "dietary.confirmAllergies": "I have declared my allergies, including if I have none",
    "dietary.dislikes": "Disliked ingredients",
    "dietary.calories": "Energy target (kcal/day)",
    "dietary.tagsHelp": "Enter each item and press Enter or comma.",
    "dietary.listInvalid": "Up to 50 items, each between 1 and 150 characters.",
    "dietary.saved": "Dietary profile updated",
    "dietary.height": "Height (cm)",
    "dietary.weight": "Weight (kg)",
    "dietary.heightInvalid": "Height must be between 30 and 272 cm.",
    "dietary.weightInvalid": "Weight must be between 1 and 500 kg.",
    "dietary.householdVisible": "Members of your household can view this dietary profile.",
    "dietary.loadError": "Could not load dietary profile",
    "dietary.activity": "Activity level",
    "activity.SEDENTARY": "Sedentary",
    "activity.LIGHT": "Light (1–3 sessions/week)",
    "activity.MODERATE": "Moderate (3–5 sessions/week)",
    "activity.ACTIVE": "Active (6–7 sessions/week)",
    "activity.VERY_ACTIVE": "Very active",
    "gender.MALE": "Male",
    "gender.FEMALE": "Female",
    "gender.OTHER": "Other",
    "onboarding.title": "Complete your information",
    "onboarding.dob": "Date of birth",
    "onboarding.gender": "Gender",
    "onboarding.required": "This field is required",
    "onboarding.noAllergy": "I have no food allergies",
    "onboarding.allergyRequired": "Enter allergies or select that you have none",
    "onboarding.submit": "Finish",
    "onboarding.logout": "Sign out",
    "metrics.underweight": "Underweight",
    "metrics.normal": "Normal",
    "metrics.overweight": "Overweight",
    "metrics.obese": "Obese",
    "metrics.calories": "Estimated daily energy need",
    "metrics.caloriesUnavailable": "Calories unavailable: needs all measurements, activity level, male/female gender and age 18+.",
    "metrics.disclaimer": "Estimate for adults only; not applicable during pregnancy or breastfeeding.",
    "metrics.apply": "Use as energy target",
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
