import { School } from "lucide-react";
import { ComingSoon } from "@/components/shared/ComingSoon";
import { useTranslation } from "@/lib/i18n";

export function AvtomaktablarPage() {
  const t = useTranslation();
  return (
    <ComingSoon
      icon={<School size={44} strokeWidth={1.6} />}
      title={t.autoschools}
      description={t.autoschoolsSoonDesc}
    />
  );
}
