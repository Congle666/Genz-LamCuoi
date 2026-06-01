import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Mail, Lock } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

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

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");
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
      const user = await login(data.email, data.password, inviteToken);
      toast.success("Đăng nhập thành công!");
      navigate(redirect || defaultPathForRole(user.role), { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    }
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-cream-100 dark:bg-plum-900 p-4 transition-colors">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Logo variant="stacked" showTagline className="mb-6" />
          <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">Chào mừng trở lại</h1>
          <p className="script text-blush-500 dark:text-blush-300 text-xl mt-1">
            {inviteToken ? "~ đăng nhập để nhận quyền nhân viên ~" : "~ tiếp tục lên kế hoạch ngày cưới ~"}
          </p>
        </div>

        <div className="bg-white dark:bg-plum-800 rounded-3xl shadow-soft border border-cream-200 dark:border-plum-700 p-7">
          {inviteToken && (
            <p className="mb-4 rounded-lg bg-sage-50 px-3 py-2 text-sm text-sage-700 dark:bg-sage-900/30 dark:text-sage-300">
              Link mời đang được áp dụng. Sau khi đăng nhập, tài khoản sẽ tự nhận quyền và hồ sơ lương tương ứng.
            </p>
          )}
          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              leftIcon={<Mail className="h-4 w-4" />}
              placeholder="ban@email.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Mật khẩu"
              type="password"
              autoComplete="current-password"
              leftIcon={<Lock className="h-4 w-4" />}
              placeholder="••••••••"
              error={errors.password?.message}
              {...register("password")}
            />
            <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
              Đăng nhập
            </Button>
          </form>

          <p className="text-center text-sm text-ink-600 mt-6">
            Chưa có tài khoản?{" "}
            <Link
              to={`/register${inviteToken ? `?invite=${encodeURIComponent(inviteToken)}` : ""}`}
              className="text-accent-600 font-medium hover:underline"
            >
              Đăng ký ngay
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-ink-400 mt-6">
          ← <Link to="/" className="hover:text-accent-600">Quay về trang chủ</Link>
        </p>
      </div>
    </div>
  );
}
