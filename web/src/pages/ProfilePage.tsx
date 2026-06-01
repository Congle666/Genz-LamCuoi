import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Lock, LogOut, User as UserIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { usersApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

const profileSchema = z.object({
  name: z.string().min(2, "Tên ít nhất 2 ký tự").max(100),
  phone: z.string().max(20).optional().or(z.literal("")),
  address: z.string().max(255).optional().or(z.literal("")),
});

const passwordSchema = z
  .object({
    old_password: z.string().min(1, "Vui lòng nhập mật khẩu cũ"),
    new_password: z.string().min(6, "Mật khẩu mới ít nhất 6 ký tự").max(72),
    confirm: z.string(),
  })
  .refine((d) => d.new_password === d.confirm, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirm"],
  })
  .refine((d) => d.new_password !== d.old_password, {
    message: "Mật khẩu mới phải khác mật khẩu cũ",
    path: ["new_password"],
  });

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { user, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"profile" | "security">("profile");

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? "", phone: user?.phone ?? "", address: user?.address ?? "" },
  });

  useEffect(() => {
    if (user) profileForm.reset({ name: user.name, phone: user.phone, address: user.address });
  }, [user, profileForm]);

  const profileMutation = useMutation({
    mutationFn: (data: ProfileForm) =>
      usersApi.updateProfile({ name: data.name, phone: data.phone || "", address: data.address || "" }),
    onSuccess: async () => {
      toast.success("Cập nhật hồ sơ thành công");
      await refresh();
      await qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const passwordForm = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });
  const passwordMutation = useMutation({
    mutationFn: (data: PasswordForm) =>
      usersApi.changePassword({ old_password: data.old_password, new_password: data.new_password }),
    onSuccess: () => {
      toast.success("Đổi mật khẩu thành công");
      passwordForm.reset();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="container-max py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">Hồ sơ của tôi</h1>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <Card>
            <CardBody className="text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-accent-500 to-accent-500 text-white flex items-center justify-center text-3xl font-bold mx-auto">
                {user?.name.charAt(0).toUpperCase()}
              </div>
              <h2 className="mt-3 font-semibold text-lg">{user?.name}</h2>
              <p className="text-sm text-ink-500 dark:text-cream-200/60 truncate">{user?.email}</p>
              <Badge tone={user?.role === "admin" ? "secondary" : "primary"} className="mt-2">
                {user?.role === "admin" ? "Quản trị viên" : "Thành viên"}
              </Badge>
            </CardBody>
            <CardBody className="border-t border-cream-200 dark:border-plum-700 pt-3 space-y-1">
              <button
                onClick={() => setTab("profile")}
                className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 ${tab === "profile" ? "bg-accent-50 text-accent-700 font-medium" : "text-ink-700 hover:bg-ink-50"}`}
              >
                <UserIcon className="h-4 w-4" />
                Thông tin cá nhân
              </button>
              <button
                onClick={() => setTab("security")}
                className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 ${tab === "security" ? "bg-accent-50 text-accent-700 font-medium" : "text-ink-700 hover:bg-ink-50"}`}
              >
                <Lock className="h-4 w-4" />
                Bảo mật
              </button>
              <button
                onClick={async () => {
                  await logout();
                  navigate("/");
                }}
                className="w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            </CardBody>
          </Card>
        </div>

        <div className="md:col-span-2">
          {tab === "profile" && (
            <Card>
              <CardHeader>
                <h2 className="font-semibold text-lg">Thông tin cá nhân</h2>
                <p className="text-sm text-ink-500 dark:text-cream-200/60 mt-0.5">Cập nhật tên, số điện thoại, địa chỉ của bạn.</p>
              </CardHeader>
              <CardBody>
                <form onSubmit={profileForm.handleSubmit((d) => profileMutation.mutate(d))} className="space-y-4">
                  <Input label="Email" value={user?.email ?? ""} disabled hint="Email không thể thay đổi" />
                  <Input
                    label="Họ và tên"
                    required
                    error={profileForm.formState.errors.name?.message}
                    {...profileForm.register("name")}
                  />
                  <Input
                    label="Số điện thoại"
                    type="tel"
                    error={profileForm.formState.errors.phone?.message}
                    {...profileForm.register("phone")}
                  />
                  <Input
                    label="Địa chỉ"
                    error={profileForm.formState.errors.address?.message}
                    {...profileForm.register("address")}
                  />
                  <div className="flex justify-end">
                    <Button type="submit" loading={profileMutation.isPending}>
                      Lưu thay đổi
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          )}

          {tab === "security" && (
            <Card>
              <CardHeader>
                <h2 className="font-semibold text-lg">Đổi mật khẩu</h2>
                <p className="text-sm text-ink-500 dark:text-cream-200/60 mt-0.5">Đổi mật khẩu định kỳ để giữ tài khoản an toàn.</p>
              </CardHeader>
              <CardBody>
                <form onSubmit={passwordForm.handleSubmit((d) => passwordMutation.mutate(d))} className="space-y-4 max-w-md">
                  <Input
                    label="Mật khẩu hiện tại"
                    type="password"
                    required
                    autoComplete="current-password"
                    error={passwordForm.formState.errors.old_password?.message}
                    {...passwordForm.register("old_password")}
                  />
                  <Input
                    label="Mật khẩu mới"
                    type="password"
                    required
                    autoComplete="new-password"
                    error={passwordForm.formState.errors.new_password?.message}
                    {...passwordForm.register("new_password")}
                  />
                  <Input
                    label="Xác nhận mật khẩu mới"
                    type="password"
                    required
                    autoComplete="new-password"
                    error={passwordForm.formState.errors.confirm?.message}
                    {...passwordForm.register("confirm")}
                  />
                  <div className="flex justify-end">
                    <Button type="submit" loading={passwordMutation.isPending}>
                      Đổi mật khẩu
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
