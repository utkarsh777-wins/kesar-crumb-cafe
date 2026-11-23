import { describe, expect, it } from "vitest";
import { cafe, categories } from "./content";
import { menuPhotos } from "./menu-photos";

describe("menu categories", () => {
  it("places sweet lassi in Shakes at 60 rupees", () => {
    const lassi = cafe.menu.find((item) => item.id === "sweet-lassi");
    expect(lassi).toBeDefined();
    expect(lassi?.category).toBe("Shakes");
    expect(lassi?.price).toBe(60);
    expect(lassi?.name).toBe("Sweet Lassi");
    expect(lassi?.nameHi).toBe("मीठी लस्सी");
    expect(lassi?.namePa).toBe("ਮਿੱਠੀ ਲੱਸੀ");
  });

  it("keeps category chips in menu order", () => {
    expect(categories()).toEqual(["Bakes", "Coffee", "Chai", "Shakes", "Savoury", "Sweets"]);
    expect(cafe.menu.filter((item) => item.category === "Chai").map((item) => item.id)).toEqual(["cutting-chai", "kahwa"]);
    expect(cafe.menu.filter((item) => item.category === "Shakes").map((item) => item.id)).toEqual(["mango-shake", "sweet-lassi"]);
  });

  it("has one photo credit for every menu id", () => {
    expect(menuPhotos.map((photo) => photo.id).sort()).toEqual(cafe.menu.map((item) => item.id).sort());
  });
});
