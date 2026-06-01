import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Mail, Lock, User as UserIcon, Phone } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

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
  const { register: registerUser, isAuthenticated } = useAuth();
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
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { phone: "" } });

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

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-cream-100 dark:bg-plum-900 p-4 py-10 transition-colors">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <Logo variant="stacked" showTagline className="mb-6" />
          <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">Tạo tài khoản</h1>
          <p className="script text-blush-500 dark:text-blush-300 text-xl mt-1">
            {inviteToken ? "~ tạo tài khoản nhân viên ~" : "~ bắt đầu cho ngày trọng đại ~"}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-ink-100 p-7">
          {inviteToken && (
            <p className="mb-4 rounded-lg bg-sage-50 px-3 py-2 text-sm text-sage-700">
              Link mời đang được áp dụng. Tài khoản mới sẽ tự nhận quyền nhân viên và hồ sơ lương.
            </p>
          )}
          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label="Họ và tên"
              required
              leftIcon={<UserIcon className="h-4 w-4" />}
              placeholder="Nguyễn Văn A"
              error={errors.name?.message}
              {...register("name")}
            />
            <Input
              label="Email"
              type="email"
              required
              autoComplete="email"
              leftIcon={<Mail className="h-4 w-4" />}
              placeholder="ban@email.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Số điện thoại"
              type="tel"
              autoComplete="tel"
              leftIcon={<Phone className="h-4 w-4" />}
              placeholder="(tuỳ chọn) 0901234567"
              error={errors.phone?.message}
              {...register("phone")}
            />
            <Input
              label="Mật khẩu"
              type="password"
              required
              autoComplete="new-password"
              leftIcon={<Lock className="h-4 w-4" />}
              placeholder="Tối thiểu 6 ký tự"
              error={errors.password?.message}
              {...register("password")}
            />
            <Input
              label="Xác nhận mật khẩu"
              type="password"
              required
              autoComplete="new-password"
              leftIcon={<Lock className="h-4 w-4" />}
              placeholder="Nhập lại mật khẩu"
              error={errors.confirm?.message}
              {...register("confirm")}
            />
            <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
              Tạo tài khoản
            </Button>
          </form>
          <p className="text-center text-sm text-ink-600 mt-6">
            Đã có tài khoản?{" "}
            <Link
              to={`/login${inviteToken ? `?invite=${encodeURIComponent(inviteToken)}&redirect=${encodeURIComponent("/staff/timesheet")}` : ""}`}
              className="text-accent-600 font-medium hover:underline"
            >
              Đăng nhập
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
