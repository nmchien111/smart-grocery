import { Button, ConfigProvider, Form, FormProps, Input, message, theme } from "antd";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { publicRoutesName } from "../../../constants/routerName";
import "./index.css";
import { Icon } from "@iconify/react";
import { RegisterRequest } from "@/shared/interfaces/auth";
import { useAuth } from "@/shared/hooks/useAuth";
import { setFormErrors } from "@/shared/utils/form.util";
import { icons } from "@/shared/assets/icons";
import { PROJECT_NAME } from "@/shared/constants/enum";
import FloatLabel from "@/shared/components/display/FloatLabel";

const THEME_STORAGE_KEY = "themeMode";

type ThemeMode = "light" | "dark";

interface RegisterFormValues extends RegisterRequest {
  confirmPassword: string;
}

const getInitialTheme = (): ThemeMode => {
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const getUtf8ByteLength = (value: string): number => new TextEncoder().encode(value).length;

const RegisterPage: React.FC = () => {
  const [form] = Form.useForm<RegisterFormValues>();
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialTheme);
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { errors, register } = useAuth();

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
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.setAttribute("data-theme", themeMode);
  }, [isDark, themeMode]);

  useEffect(() => {
    if (!errors || errors.length === 0) return;
    setFormErrors(form as any, errors);
  }, [errors, form]);

  const onFinish: FormProps<RegisterFormValues>["onFinish"] = async (values) => {
    const payload: RegisterRequest = {
      name: values.name.trim(),
      username: values.username.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
    };

    try {
      setSubmitting(true);
      await register(payload);
      message.success("Đăng ký thành công. Vui lòng đăng nhập.");
      navigate(publicRoutesName.login, {
        state: { identifier: payload.email },
      });
    } catch {
      // Lỗi đã được hook/setFormErrors xử lý hoặc hiển thị ở interceptor
    } finally {
      setSubmitting(false);
    }
  };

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

            <div className="flex items-center gap-2 mt-10 lg:mt-16">
              <span className="font-semibold text-3xl">Tạo tài khoản</span>
              <Icon icon="noto:sparkles" width="30" height="30" />
            </div>
            <span className={isDark ? "text-base text-slate-400" : "text-base text-gray-500"}>
              Đăng ký để bắt đầu sử dụng hệ thống
            </span>

            <Form
              form={form}
              name="register"
              onFinish={onFinish}
              autoComplete="off"
              layout="vertical"
              size="large"
              className="w-full register-form mt-6 flex flex-col gap-1"
            >
              <Form.Item
                name="name"
                rules={[
                  { required: true, message: "Vui lòng nhập họ và tên" },
                  { max: 255, message: "Họ và tên tối đa 255 ký tự" },
                ]}
                className="w-full"
              >
                <FloatLabel label="Họ và tên" type="primary">
                  <Input
                    className={`w-full h-14 px-4 ${
                      isDark
                        ? "bg-slate-900 border-slate-700 text-slate-100"
                        : "bg-white border-primary"
                    }`}
                  />
                </FloatLabel>
              </Form.Item>

              <Form.Item
                name="username"
                rules={[
                  { required: true, message: "Vui lòng nhập tên đăng nhập" },
                  { max: 100, message: "Tên đăng nhập tối đa 100 ký tự" },
                  {
                    pattern: /^[^\s@]+$/,
                    message: "Tên đăng nhập không chứa khoảng trắng hoặc @",
                  },
                  {
                    validator: async (_, value) => {
                      if (!value) return;
                      if (String(value).toLowerCase().includes("admin")) {
                        throw new Error("Tên đăng nhập không được chứa 'admin'");
                      }
                    },
                  },
                ]}
                className="w-full"
              >
                <FloatLabel label="Tên đăng nhập" type="primary">
                  <Input
                    className={`w-full h-14 px-4 ${
                      isDark
                        ? "bg-slate-900 border-slate-700 text-slate-100"
                        : "bg-white border-primary"
                    }`}
                  />
                </FloatLabel>
              </Form.Item>

              <Form.Item
                name="email"
                rules={[
                  { required: true, message: "Vui lòng nhập email" },
                  { max: 255, message: "Email tối đa 255 ký tự" },
                  { type: "email", message: "Email không hợp lệ" },
                ]}
                className="w-full"
              >
                <FloatLabel label="Email" type="primary">
                  <Input
                    className={`w-full h-14 px-4 ${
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
                  { required: true, message: "Vui lòng nhập mật khẩu" },
                  { min: 6, message: "Mật khẩu cần tối thiểu 6 ký tự" },
                  { max: 128, message: "Mật khẩu tối đa 128 ký tự" },
                  { pattern: /^\S*$/, message: "Mật khẩu không được chứa khoảng trắng" },
                  {
                    validator: async (_, value) => {
                      if (!value) return;
                      if (getUtf8ByteLength(String(value)) > 72) {
                        throw new Error("Mật khẩu vượt quá giới hạn 72 byte của bcrypt");
                      }
                    },
                  },
                ]}
                className="w-full"
              >
                <FloatLabel label="Mật khẩu" type="primary">
                  <Input.Password
                    className={`w-full h-14 px-4 ${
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

              <Form.Item
                name="confirmPassword"
                dependencies={["password"]}
                rules={[
                  { required: true, message: "Vui lòng xác nhận mật khẩu" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("password") === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error("Mật khẩu xác nhận không khớp"));
                    },
                  }),
                ]}
                className="w-full"
              >
                <FloatLabel label="Xác nhận mật khẩu" type="primary">
                  <Input.Password
                    className={`w-full h-14 px-4 ${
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

              <Button
                type="primary"
                htmlType="submit"
                loading={submitting}
                className="w-full h-14 mt-4 rounded-xl"
              >
                Đăng ký
              </Button>

              <div className="mt-4 text-center text-sm">
                <span className={isDark ? "text-slate-400" : "text-gray-500"}>
                  Đã có tài khoản?{" "}
                </span>
                <button
                  type="button"
                  className="text-primary hover:underline font-medium"
                  onClick={() => navigate(publicRoutesName.login)}
                >
                  Đăng nhập
                </button>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
};

export default RegisterPage;
