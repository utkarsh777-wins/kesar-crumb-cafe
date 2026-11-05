import { cafe } from "@/lib/content";
import { VisitDetails } from "@/components/VisitDetails";

export const metadata = { title: "Visit" };

export default function VisitPage() {
  return (
    <section className="shell block">
      <VisitDetails cafe={cafe} />
    </section>
  );
}
