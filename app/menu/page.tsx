import { MenuBrowser } from "@/components/MenuBrowser";
import { cafe } from "@/lib/content";

export const metadata = { title: "Menu" };

export default function MenuPage() {
  return (
    <section className="shell block">
      <div className="section-head">
        <p className="eyebrow">Menu</p>
        <h1>What we’re baking and pouring.</h1>
        <p className="lede">
          Coffee and fresh bakes, plus a few Punjabi dishes for the Amritsar crowd. Ask about an allergen and the chat will name what to skip.
        </p>
      </div>
      <MenuBrowser menu={cafe.menu} />
    </section>
  );
}
