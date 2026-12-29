import React, { useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { privateRoutesName, publicRoutesName } from "../constants/routerName";
import { useGlobalData } from "../hooks/useGlobalData";

type AuthMiddlewareProps = {
  children: React.ReactNode;
};

const AuthMiddleware: React.FC<AuthMiddlewareProps> = ({ children }) => {
  const navigate = useNavigate();
  const { pathname } = window.location;
  const { info } = useGlobalData();

  useEffect(() => {
    const loginDataOld = localStorage.getItem("loginData") || sessionStorage.getItem("loginData");
    const checkAccess = () => {
      if (!loginDataOld) {
        navigate(publicRoutesName.login);
        return;
      }
    };

    checkAccess();
  }, [pathname, navigate]);

  if (info?.onboardingRequired && pathname !== privateRoutesName.onboarding) {
    return <Navigate to={privateRoutesName.onboarding} replace />;
  }

  return <>{children}</>;
};

export default AuthMiddleware;
