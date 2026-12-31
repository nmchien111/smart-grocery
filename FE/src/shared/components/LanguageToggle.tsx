import React from "react";
import { Button } from "antd";
import { useLanguage } from "@/shared/contexts/LanguageContext";

export const LanguageToggle: React.FC = () => {
  const { language, toggleLanguage } = useLanguage();

  return (
    <Button
      size="small"
      onClick={toggleLanguage}
      title={language === "vi" ? "Switch to English" : "Chuyển sang Tiếng Việt"}
    >
      {language === "vi" ? "🇻🇳 VI" : "🇬🇧 EN"}
    </Button>
  );
};
