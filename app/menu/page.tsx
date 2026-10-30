import { MenuBrowser } from "@/components/MenuBrowser";
import { cafe } from "@/lib/content";

export const metadata = { title: "Menu" };

export default function MenuPage() {
  return (
    <section className="shell block">
      <div className="section-head">
        <p className="eyebrow">The counter</p>
        <h1>What we’re baking and pouring.</h1>
        <p className="lede">
          Coffee and laminated bakes, plus a few Punjabi plates for the GT Road crowd. Tell the counter about an allergen
          and it will name the plates to skip.
        </p>
      </div>
      <MenuBrowser menu={cafe.menu} />
    </section>
  );
}
