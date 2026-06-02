import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Mail, Lock, User as UserIcon, Phone } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/Input";
import { AuthShell, AuthSubmit, AuthDivider } from "@/components/auth/AuthShell";
import { GoogleSignInButton, hasGoogleAuth } from "@/components/auth/GoogleSignInButton";

const schema = z
  .object({
    name: z.string().min(2, "Tên phải có ít nhất 2 ký tự").max(100),
    email: z.string().email("Email không hợp lệ"),
    phone: z
      .string()
      .max(20)
      .refine((v) => v === "" || /^[0-9+\-\s()]{8,20}$/.test(v), "Số điện thoại không hợp lệ"),
    password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(72),
    confirm: z.string(),
    agree: z.boolean().refine((v) => v, "Vui lòng đồng ý điều khoản"),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirm"],
  });

type FormData = z.infer<typeof schema>;

function defaultPathForRole(role: string): string {
  if (role === "admin") return "/admin";
  if (role === "staff" || role === "leader") return "/staff/timesheet";
  return "/";
}

export default function RegisterPage() {
  const { register: registerUser, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const inviteToken = params.get("invite")?.trim() || undefined;

  useEffect(() => {
    if (isAuthenticated && !inviteToken) navigate("/", { replace: true });
  }, [inviteToken, isAuthenticated, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { phone: "", agree: false } });

  const onSubmit = handleSubmit(async (data) => {
    try {
      const user = await registerUser({
        email: data.email,
        password: data.password,
        name: data.name,
        phone: data.phone || undefined,
        invite_token: inviteToken,
      });
      toast.success("Đăng ký thành công!");
      navigate(defaultPathForRole(user.role), { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    }
  });

  const handleGoogle = async (credential: string) => {
    try {
      const user = await loginWithGoogle(credential, inviteToken);
      toast.success("Đăng nhập Google thành công!");
      navigate(defaultPathForRole(user.role), { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <AuthShell>
      <div className="rounded-3xl border border-pink-100 bg-white p-7 shadow-soft-lg dark:border-plum-700 dark:bg-plum-800">
        <div className="mb-5 text-center">
          <h1 className="font-display text-2xl font-bold text-ink-900 dark:text-cream-100">
            Đăng ký <span className="text-pink-500">🤍</span>
          </h1>
          <p className="mt-1 text-sm text-ink-500 dark:text-cream-200/60">Tạo tài khoản để bắt đầu nhé! ✨</p>
        </div>

        {inviteToken && (
          <p className="mb-4 rounded-lg bg-sage-50 px-3 py-2 text-sm text-sage-700 dark:bg-sage-900/30 dark:text-sage-300">
            Link mời đang được áp dụng. Tài khoản mới sẽ tự nhận quyền nhân viên và hồ sơ lương.
          </p>
        )}

        {hasGoogleAuth && (
          <>
            <GoogleSignInButton onCredential={handleGoogle} text="signup_with" />
            <AuthDivider label="hoặc đăng ký với email" />
          </>
        )}

        <form onSubmit={onSubmit} className="space-y-3.5">
          <Input
            leftIcon={<UserIcon className="h-4 w-4" />}
            placeholder="Họ và tên"
            error={errors.name?.message}
            {...register("name")}
          />
          <Input
            type="email"
            autoComplete="email"
            leftIcon={<Mail className="h-4 w-4" />}
            placeholder="Email của bạn"
            error={errors.email?.message}
            {...register("email")}
          />
          <Input
            type="tel"
            autoComplete="tel"
            leftIcon={<Phone className="h-4 w-4" />}
            placeholder="Số điện thoại (tuỳ chọn)"
            error={errors.phone?.message}
            {...register("phone")}
          />
          <Input
            type="password"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            placeholder="Mật khẩu"
            error={errors.password?.message}
            {...register("password")}
          />
          <Input
            type="password"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            placeholder="Xác nhận mật khẩu"
            error={errors.confirm?.message}
            {...register("confirm")}
          />
          <label className="flex items-start gap-2 text-sm text-ink-600 dark:text-cream-200/70">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-pink-500" {...register("agree")} />
            <span>
              Tôi đồng ý với{" "}
              <button type="button" onClick={() => toast("Trang điều khoản đang phát triển", { icon: "📄" })} className="text-pink-500 hover:underline">
                Điều khoản sử dụng
              </button>{" "}
              và{" "}
              <button type="button" onClick={() => toast("Trang chính sách đang phát triển", { icon: "🔒" })} className="text-pink-500 hover:underline">
                Chính sách bảo mật
              </button>
            </span>
          </label>
          {errors.agree && <p className="-mt-1 text-xs text-red-600">{errors.agree.message}</p>}
          <AuthSubmit type="submit" loading={isSubmitting}>
            Đăng ký
          </AuthSubmit>
        </form>

        <p className="mt-5 text-center text-sm text-ink-600 dark:text-cream-200/70">
          Đã có tài khoản?{" "}
          <Link
            to={`/login${inviteToken ? `?invite=${encodeURIComponent(inviteToken)}&redirect=${encodeURIComponent("/staff/timesheet")}` : ""}`}
            className="font-semibold text-pink-500 hover:underline"
          >
            Đăng nhập ngay
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
