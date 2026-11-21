import { MenuBrowser } from "@/components/MenuBrowser";
import { cafe } from "@/lib/content";
import { menuPhoto } from "@/lib/menu-photos";

export const metadata = { title: "Menu" };

export default function MenuPage() {
  return (
    <section className="shell block">
      <div className="section-head">
        <p className="eyebrow">Menu</p>
        <h1>What we’re baking and pouring.</h1>
        <p className="lede">Ask about an allergen and the chat will name what to skip.</p>
      </div>
      <MenuBrowser menu={cafe.menu} />
      <section className="photo-credits" aria-labelledby="photo-credits-heading">
        <h2 id="photo-credits-heading">Photo credits</h2>
        <p>
          The photos are representative stock images from Wikimedia Commons, not the café&apos;s own dishes. Each image was
          centre-cropped and converted to 800×600 WebP from the original.
        </p>
        <ul className="plain-list">
          {cafe.menu.map((item) => {
            const photo = menuPhoto(item.id);
            if (!photo) return null;
            return (
              <li key={item.id}>
                {item.name}. {photo.title}, {photo.photographer}. <a href={photo.page_url}>Wikimedia Commons</a>.{" "}
                <a href={photo.licence_url}>{photo.licence}</a>. {photo.note}
              </li>
            );
          })}
        </ul>
      </section>
    </section>
  );
}
