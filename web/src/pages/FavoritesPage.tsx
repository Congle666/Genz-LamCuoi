import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { favoritesApi } from "@/api/endpoints";
import { ServiceCard } from "@/components/feature/ServiceCard";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { useFavoriteToggle } from "@/hooks/useFavoriteToggle";

export default function FavoritesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["favorites"],
    queryFn: favoritesApi.list,
  });
  const { toggle } = useFavoriteToggle();

  return (
    <div className="container-max py-8">
      <h1 className="text-3xl font-bold mb-2">Dịch vụ yêu thích</h1>
      <p className="text-ink-600 mb-6">Những dịch vụ bạn đã lưu để xem lại sau</p>

      {isLoading ? (
        <Spinner className="h-8 w-8 mx-auto mt-12" />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-8 w-8" />}
          title="Chưa có dịch vụ yêu thích"
          description="Khám phá các dịch vụ và nhấn icon trái tim để lưu vào đây."
          action={
            <Link to="/services">
              <Button>Khám phá dịch vụ</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.map((f) =>
            f.service ? (
              <ServiceCard
                key={f.id}
                service={f.service}
                isFavorite
                onToggleFavorite={(id) => void toggle(id, true)}
              />
            ) : null
          )}
        </div>
      )}
    </div>
  );
}
