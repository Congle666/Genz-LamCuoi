import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Mail, Lock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/Input";
import { AuthShell, AuthSubmit, AuthDivider } from "@/components/auth/AuthShell";
import { GoogleSignInButton, hasGoogleAuth } from "@/components/auth/GoogleSignInButton";

const schema = z.object({
  email: z.string().min(1, "Vui lòng nhập email").email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

type FormData = z.infer<typeof schema>;

function defaultPathForRole(role: string): string {
  if (role === "admin") return "/admin";
  if (role === "staff" || role === "leader") return "/staff/timesheet";
  return "/";
}

// Chỉ cho phép redirect nội bộ (path tương đối) — chống open redirect ra domain lạ.
function safeRedirect(raw: string | null): string | undefined {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return undefined;
}

export default function LoginPage() {
  const { login, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [remember, setRemember] = useState(true);
  const redirect = safeRedirect(params.get("redirect"));
  const expired = params.get("expired") === "1";
  const inviteToken = params.get("invite")?.trim() || undefined;

  useEffect(() => {
    if (isAuthenticated && !inviteToken) navigate(redirect || "/", { replace: true });
  }, [inviteToken, isAuthenticated, navigate, redirect]);

  useEffect(() => {
    if (expired) toast("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", { icon: "⏰" });
  }, [expired]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (data) => {
    try {
      const user = await login(data.email, data.password, inviteToken, remember);
      toast.success("Đăng nhập thành công!");
      navigate(redirect || defaultPathForRole(user.role), { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    }
  });

  const handleGoogle = async (credential: string) => {
    try {
      const user = await loginWithGoogle(credential, inviteToken);
      toast.success("Đăng nhập Google thành công!");
      navigate(redirect || defaultPathForRole(user.role), { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <AuthShell>
      <div className="rounded-3xl border border-pink-100 bg-white p-7 shadow-soft-lg dark:border-plum-700 dark:bg-plum-800">
        <div className="mb-5 text-center">
          <h1 className="font-display text-2xl font-bold text-ink-900 dark:text-cream-100">
            Đăng nhập <span className="text-pink-500">🤍</span>
          </h1>
          <p className="mt-1 text-sm text-ink-500 dark:text-cream-200/60">Chào mừng bạn quay trở lại! 👋</p>
        </div>

        {inviteToken && (
          <p className="mb-4 rounded-lg bg-sage-50 px-3 py-2 text-sm text-sage-700 dark:bg-sage-900/30 dark:text-sage-300">
            Link mời đang được áp dụng. Sau khi đăng nhập, tài khoản sẽ tự nhận quyền nhân viên và hồ sơ lương.
          </p>
        )}

        {hasGoogleAuth && (
          <>
            <GoogleSignInButton onCredential={handleGoogle} text="signin_with" />
            <AuthDivider label="hoặc đăng nhập với email" />
          </>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <Input
            type="email"
            autoComplete="email"
            leftIcon={<Mail className="h-4 w-4" />}
            placeholder="Email của bạn"
            error={errors.email?.message}
            {...register("email")}
          />
          <Input
            type="password"
            autoComplete="current-password"
            leftIcon={<Lock className="h-4 w-4" />}
            placeholder="Mật khẩu"
            error={errors.password?.message}
            {...register("password")}
          />
          <div className="flex items-center justify-between text-sm">
            <label className="inline-flex items-center gap-2 text-ink-600 dark:text-cream-200/70">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-pink-500" />
              Ghi nhớ đăng nhập
            </label>
            <button
              type="button"
              onClick={() => toast("Tính năng đang phát triển", { icon: "🔧" })}
              className="font-medium text-pink-500 hover:underline"
            >
              Quên mật khẩu?
            </button>
          </div>
          <AuthSubmit type="submit" loading={isSubmitting}>
            Đăng nhập
          </AuthSubmit>
        </form>

        <p className="mt-5 text-center text-sm text-ink-600 dark:text-cream-200/70">
          Chưa có tài khoản?{" "}
          <Link
            to={`/register${inviteToken ? `?invite=${encodeURIComponent(inviteToken)}` : ""}`}
            className="font-semibold text-pink-500 hover:underline"
          >
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
