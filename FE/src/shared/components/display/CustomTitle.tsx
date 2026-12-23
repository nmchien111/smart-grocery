import React, { useEffect, useRef } from "react";
import { Typography } from "antd";
import { matchPath } from "react-router-dom";
import { routeTitleMap } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { PROJECT_NAME } from "@/shared/constants/enum";
import { useLanguage } from "@/shared/contexts/LanguageContext";

const { Title, Text } = Typography;

export const CustomTitle: React.FC = () => {
  const { totalUnreadNotifications, customTitle } = useGlobalData();
  const { language } = useLanguage();
  const currentUrl = location.pathname;
  const matchedRoute = Object.values(routeTitleMap)
    .sort((a, b) => {
      const aScore = a.path?.includes(":") ? 1 : 0;
      const bScore = b.path?.includes(":") ? 1 : 0;
      return aScore - bScore;
    })
    .find((route) =>
      typeof route.path === "string"
        ? matchPath({ path: route.path, end: true }, currentUrl)
        : false,
    );
  const routeTitle =
    language === "en" ? matchedRoute?.titleEn || matchedRoute?.title : matchedRoute?.title;
  const routeSubtitle =
    language === "en"
      ? matchedRoute?.subtitleEn || matchedRoute?.subtitle
      : matchedRoute?.subtitle;

  const blinkRef = useRef<number | null>(null);
  const showingUnread = useRef(false);

  const pageTitle =
    routeTitle || customTitle
      ? `${PROJECT_NAME} | ${customTitle || routeTitle}`
      : PROJECT_NAME;

  useEffect(() => {
    document.title = pageTitle;

    if (totalUnreadNotifications > 0) {
      // Bật blinking title
      blinkRef.current = window.setInterval(() => {
        document.title = showingUnread.current
          ? `(${totalUnreadNotifications}) ${language === "en" ? "Unread notifications" : "Thông báo chưa đọc"}`
          : pageTitle;
        showingUnread.current = !showingUnread.current;
      }, 1000);
    }

    return () => {
      if (blinkRef.current) {
        window.clearInterval(blinkRef.current);
      }
      document.title = customTitle || pageTitle; // reset title khi unmount
    };
  }, [matchedRoute, customTitle, totalUnreadNotifications, language, pageTitle]);

  return (
    <div
      className="h-full max-h-11 flex items-center fade-in"
      title={customTitle || routeTitle || ""}
    >
      <div className="flex flex-col">
        <Title
          level={5}
          style={{
            fontSize: "1rem",
            marginBottom: 0,
            lineHeight: "1.4rem",
            fontWeight: 500,
          }}
        >
          {customTitle || routeTitle || ""}
        </Title>

        {routeSubtitle ? (
          <Text
            type="secondary"
            style={{
              fontSize: "0.7rem",
              lineHeight: "0.8rem",
            }}
          >
            {routeSubtitle}
          </Text>
        ) : (
          ""
        )}
      </div>
    </div>
  );
};
