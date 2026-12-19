import { Button, Checkbox, ConfigProvider, Form, FormProps, Input, theme } from "antd";
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { privateRoutesName, publicRoutesName } from "../../../constants/routerName";
import "./index.css";
import { Icon } from "@iconify/react";
import { LoginRequest } from "@/shared/interfaces/auth";
import { useAuth } from "@/shared/hooks/useAuth";
import { setFormErrors } from "@/shared/utils/form.util";
import { icons } from "@/shared/assets/icons";
import { PROJECT_NAME } from "@/shared/constants/enum";
import FloatLabel from "@/shared/components/display/FloatLabel";

const THEME_STORAGE_KEY = "themeMode";

type ThemeMode = "light" | "dark";

const getInitialTheme = (): ThemeMode => {
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const LoginPage: React.FC = () => {
  const [form] = Form.useForm<LoginRequest>();
  const rememberMe = Form.useWatch("rememberMe", form);
  const [searchParams] = useSearchParams();
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialTheme);

  // lấy auth và email từ requests do BE trả về nếu đăng nhập bằng OAuth
  const auth = searchParams.get("auth");
  const email = searchParams.get("email");
  const accessToken = searchParams.get("accessToken");
  const refreshToken = searchParams.get("refreshToken");

  const location = useLocation();
  const prefillIdentifier = (location.state as { identifier?: string } | null)?.identifier;

  const navigate = useNavigate();
  const { errors, loginLoading, login, getInfo } = useAuth();

  const isDark = themeMode === "dark";

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      localStorage.setItem(THEME_STORAGE_KEY, next);
      document.documentElement.classList.toggle("dark", next === "dark");
      document.documentElement.setAttribute("data-theme", next);
      return next;
    });
  };

  useEffect(() => {
    if (!prefillIdentifier) return;
    const current = form.getFieldValue("identifier");
    if (!current) {
      form.setFieldsValue({ identifier: prefillIdentifier });
    }
  }, [prefillIdentifier, form]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.setAttribute("data-theme", themeMode);
  }, [isDark, themeMode]);

  const onFinish: FormProps["onFinish"] = (values: LoginRequest) => {
    login(values, {
      rememberMe,
      onSuccess: () => {
        setTimeout(() => {
          const redirectPath = sessionStorage.getItem("redirectPath");
          if (redirectPath) {
            navigate(redirectPath);
            sessionStorage.removeItem("redirectPath");
          } else {
            navigate(privateRoutesName.dashboard);
          }
        }, 1000);
      },
    });
  };

  useEffect(() => {
    if (!errors || errors.length === 0) return;

    setFormErrors(form, errors);
  }, [errors, form]);

  useEffect(() => {
    if (auth === "success" && email && accessToken && refreshToken) {
      const oauthLoginData = {
        refreshToken,
        accessToken,
        email,
      };

      localStorage.setItem("loginData", JSON.stringify(oauthLoginData));

      setTimeout(() => {
        const redirectPath = sessionStorage.getItem("redirectPath");
        if (redirectPath) {
          navigate(redirectPath);
          sessionStorage.removeItem("redirectPath");
        } else {
          navigate(privateRoutesName.dashboard);
        }
      }, 1000);

      getInfo();
    }
  }, [auth, email, accessToken, refreshToken, getInfo, navigate]);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      <div
        className={`relative min-h-screen w-full flex justify-center items-center transition-colors duration-200 ${
          isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
        }`}
      >
        {/* Nút chuyển giao diện Sáng / Tối */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Chuyển đổi giao diện sáng tối"
          className={`fixed top-5 right-5 z-20 flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${
            isDark
              ? "border-slate-700 bg-slate-900/90 text-slate-100 hover:bg-slate-800"
              : "border-slate-200 bg-white/90 text-slate-700 hover:bg-slate-100 shadow-sm"
          }`}
        >
          <Icon
            icon={isDark ? "solar:sun-2-linear" : "solar:moon-stars-linear"}
            width="18"
            height="18"
          />
          <span>{isDark ? "Sáng" : "Tối"}</span>
        </button>

        <div className="min-h-screen lg:h-screen w-full max-w-[1440px] flex justify-center items-center p-4 sm:p-8 lg:p-12 gap-8 lg:gap-16">
          <div
            className={`hidden lg:flex h-full flex-1 rounded-[32px] items-center justify-center border transition-colors ${
              isDark ? "bg-slate-900/70 border-slate-800" : "bg-primary/5 border-primary/10"
            }`}
          >
            <img src={icons.adminAmico} className="max-h-[462px] object-contain" alt="" />
          </div>

          <div
            className={`w-full max-w-[446px] flex-shrink-0 rounded-3xl p-6 sm:p-8 lg:p-0 transition-colors ${
              isDark
                ? "bg-slate-900/60 lg:bg-transparent border border-slate-800 lg:border-0"
                : "bg-white lg:bg-transparent border border-slate-200/70 lg:border-0 shadow-sm lg:shadow-none"
            }`}
          >
            <div className="flex justify-center items-center gap-2">
              <img src={icons.logo} alt="" className="h-10" />
              <span className="text-3xl sm:text-4xl font-bold font-mono">{PROJECT_NAME}</span>
            </div>

            <div className="flex items-center gap-2 mt-12 lg:mt-24">
              <span className="font-semibold text-3xl">Xin chào</span>
              <Icon icon="noto:waving-hand" width="32" height="32" />
            </div>
            <span className={isDark ? "text-base text-slate-400" : "text-base text-gray-500"}>
              Vui lòng đăng nhập để sử dụng
            </span>

            <Form
              form={form}
              name="basic"
              initialValues={{ rememberMe: false }}
              onFinish={onFinish}
              autoComplete="off"
              layout="vertical"
              size="large"
              className="w-full login-form mt-6 flex flex-col gap-1"
            >
              <Form.Item
                name="identifier"
                rules={[
                  {
                    required: true,
                    message: "Vui lòng nhập Email",
                  },
                ]}
                className="w-full"
              >
                <FloatLabel label="Email Address" type="primary">
                  <Input
                    className={`w-full h-16 px-4 ${
                      isDark
                        ? "bg-slate-900 border-slate-700 text-slate-100"
                        : "bg-white border-primary"
                    }`}
                  />
                </FloatLabel>
              </Form.Item>

              <Form.Item
                name="password"
                rules={[
                  {
                    required: true,
                    message: "Vui lòng nhập mật khẩu",
                  },
                  {
                    min: 6,
                    message: "Mật khẩu cần tối thiểu 6 ký tự",
                  },
                  {
                    pattern: /^\S*$/,
                    message: "Mật khẩu không được chứa khoảng trắng",
                  },
                ]}
                className="w-full"
              >
                <FloatLabel label="Mật khẩu" type="primary">
                  <Input.Password
                    className={`w-full h-16 px-4 ${
                      isDark
                        ? "bg-slate-900 border-slate-700 text-slate-100"
                        : "bg-white border-primary"
                    }`}
                    iconRender={(visible) =>
                      visible ? (
                        <Icon icon="solar:eye-linear" width="24" height="24" />
                      ) : (
                        <Icon icon="solar:eye-closed-linear" width="24" height="24" />
                      )
                    }
                  />
                </FloatLabel>
              </Form.Item>

              <div className="flex justify-between items-center gap-2">
                <Form.Item
                  name="rememberMe"
                  className="flex items-center"
                  valuePropName="checked"
                  noStyle
                >
                  <Checkbox className={isDark ? "text-slate-300" : "text-secondary"}>
                    Giữ tôi luôn đăng nhập
                  </Checkbox>
                </Form.Item>

                <button
                  type="button"
                  className="text-primary hover:underline font-medium"
                  onClick={() => {
                    navigate(publicRoutesName.forgotPassword);
                  }}
                >
                  Quên mật khẩu?
                </button>
              </div>

              <Button
                type="primary"
                htmlType="submit"
                loading={loginLoading}
                className="w-full h-16 mt-8 rounded-xl"
              >
                Đăng nhập
              </Button>

              <div className="mt-4 text-center text-sm">
                <span className={isDark ? "text-slate-400" : "text-gray-500"}>
                  Chưa có tài khoản?{" "}
                </span>
                <button
                  type="button"
                  className="text-primary hover:underline font-medium"
                  onClick={() => navigate(publicRoutesName.register)}
                >
                  Đăng ký
                </button>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
};

export default LoginPage;
