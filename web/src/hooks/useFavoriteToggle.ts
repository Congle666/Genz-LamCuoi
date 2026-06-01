import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { favoritesApi } from "@/api/endpoints";
import { useAuth } from "@/context/AuthContext";

export function useFavoriteToggle() {
  const qc = useQueryClient();
  const { isAuthenticated } = useAuth();

  const toggle = async (serviceId: number, currentlyFavorite: boolean) => {
    if (!isAuthenticated) {
      toast.error("Vui lòng đăng nhập để thêm yêu thích");
      return;
    }
    try {
      if (currentlyFavorite) {
        await favoritesApi.remove(serviceId);
        toast.success("Đã bỏ khỏi yêu thích");
      } else {
        await favoritesApi.add(serviceId);
        toast.success("Đã thêm vào yêu thích");
      }
      await qc.invalidateQueries({ queryKey: ["favorites"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return { toggle };
}
