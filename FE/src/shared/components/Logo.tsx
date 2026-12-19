import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { icons } from "@/shared/assets/icons";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { privateRoutesName } from "@/shared/constants/routerName";
import { PROJECT_NAME } from "@/shared/constants/enum";

const logoStyle: React.CSSProperties = {
  position: "sticky",
  top: 0,
  zIndex: 10,
};

const Logo: React.FC = () => {
  const navigate = useNavigate();
  const { horizontal, collapsed, handleSetCollapsed } = useGlobalData();
  const [showLogoText, setShowLogoText] = useState(!collapsed || horizontal);
  useEffect(() => {
    if (collapsed && !horizontal) {
      // Thu gọn → ẩn ngay
      setShowLogoText(false);
    } else {
      // Mở ra → đợi animation xong mới hiện
      const timer = setTimeout(() => {
        setShowLogoText(true);
      }, 300); // khớp với duration transition sidebar

      return () => clearTimeout(timer);
    }
  }, [collapsed, horizontal]);

  return (
    <div className={`h-14 ${horizontal ? "pr-8" : ""}`} style={logoStyle}>
      <div
        className={`flex ${
          horizontal ? "" : "pr-[28px]"
        } pl-4 gap-2 items-center relative h-full w-full select-none `}
      >
        <div
          className={`
          flex h-full cursor-pointer w-full gap-2 items-center select-none transition-all ease-in-out flex-shrink-0
          `}
          onClick={() => navigate(privateRoutesName.dashboard)}
        >
          <img src={icons.logo} alt="Logo" className="w-7" />
          {showLogoText && (
            <span className="font-mono font-bold text-base whitespace-nowrap slide-left">{PROJECT_NAME}</span>
          )}
        </div>
        <div
          className={`absolute flex right-[14px] top-[90vh] w-7 h-7 cursor-pointer justify-center items-center rounded-[8px] border border-black/5 dark:border-gray-700/50 ${
            collapsed ? "-rotate-90" : "rotate-90"
          } transition-all ease-in-out duration-400`}
          onClick={() => handleSetCollapsed(!collapsed)}
        >
          <ChevronDownIcon className="h-4 w-4 text-primary" />
        </div>
      </div>
    </div>
  );
};

export default Logo;
