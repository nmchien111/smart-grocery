import React, { useEffect } from "react";
import { Typography } from "antd";
import { matchPath } from "react-router-dom";
import { routeTitleMap } from "@/shared/constants/routerName";
import { PROJECT_NAME } from "@/shared/constants/enum";
import { useLanguage } from "@/shared/contexts/LanguageContext";

const { Title, Text } = Typography;

const CustomTitle: React.FC = () => {
  const { language } = useLanguage();
  const currentUrl = location.pathname;
  const matchedRoute = Object.values(routeTitleMap).find(
    (route) => typeof route.path === "string" && matchPath(route.path, currentUrl),
  );
  const routeTitle = language === "en"
    ? matchedRoute?.titleEn || matchedRoute?.title
    : matchedRoute?.title;

  useEffect(() => {
    const pageTitle = routeTitle ? `${PROJECT_NAME} | ${routeTitle}` : PROJECT_NAME;
    document.title = pageTitle;
  }, [routeTitle]);

  return (
    <div
      style={{
        margin: 0,
        height: "100%",
        maxHeight: "44px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <div className="flex gap-1 items-center">
        <Title
          level={5}
          style={{
            fontSize: "1.3rem",
            marginBottom: 0,
            lineHeight: "1.3rem",
            fontWeight: 500,
          }}
        >
          {routeTitle || ""}
        </Title>
      </div>
    </div>
  );
};

export default CustomTitle;
