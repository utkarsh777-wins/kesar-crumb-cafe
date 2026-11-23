"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { categories, dishName, rupees, type MenuItem } from "@/lib/content";
import { dishPhotoAlt } from "@/lib/menu-photos";
import { askAboutDish } from "./ChatWidget";

const DIET: Record<MenuItem["diet"], string> = {
  vegetarian: "Vegetarian",
  eggetarian: "Contains egg",
  meat: "Contains mutton",
};

export function MenuBrowser({ menu }: { menu: MenuItem[] }) {
  const groups = categories(menu);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const dishes = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return menu.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!needle) return true;
      const hay = `${item.name} ${item.nameHi} ${item.namePa} ${item.description} ${item.tags.join(" ")}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [category, menu, query]);

  return (
    <>
      <div className="menu-tools">
        <div className="filters" role="tablist" aria-label="Menu categories">
          <button type="button" aria-pressed={category === "All"} onClick={() => setCategory("All")}>
            All
          </button>
          {groups.map((item) => (
            <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>
              {item}
            </button>
          ))}
        </div>
        <label className="search">
          <span className="sr-only">Search the menu</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search saffron, pinni, chai" />
        </label>
      </div>
      <p className="result-count">
        {dishes.length} {dishes.length === 1 ? "item" : "items"}
      </p>
      {dishes.length === 0 ? (
        <p className="empty">Nothing matches that. Try “saffron” or clear the search.</p>
      ) : (
        <div className="menu-list">
          {dishes.map((item) => (
            <article key={item.id} className="dish">
              <div className="dish-photo">
                <Image src={`/menu/${item.id}.webp`} alt={dishPhotoAlt(item.name, item.id)} width={800} height={600} loading="lazy" />
              </div>
              <header>
                <h2>{item.name}</h2>
                <span className="leader" aria-hidden="true" />
                <p className="price">{rupees(item.price)}</p>
              </header>
              <p>{item.description}</p>
              <ul className="tags">
                <li>{item.category}</li>
                <li>{DIET[item.diet]}</li>
                {item.allergens.map((allergen) => (
                  <li key={allergen}>{allergen}</li>
                ))}
              </ul>
              <button
                type="button"
                className="text-button"
                onClick={() => askAboutDish({ en: `Tell me about the ${item.name}`, hi: `${dishName(item, "hi")} के बारे में बताओ`, pa: `${dishName(item, "pa")} ਬਾਰੇ ਦੱਸੋ` })}
              >
                Ask about this
              </button>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
