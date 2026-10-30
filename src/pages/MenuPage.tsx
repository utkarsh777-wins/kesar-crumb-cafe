import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, MENU, dietLabel, rupees, type MenuCategory } from "../data/menu";

export function MenuPage() {
  const [category, setCategory] = useState<MenuCategory | "All">("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.title = "Menu — Kesar & Crumb";
  }, []);

  const dishes = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return MENU.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!needle) return true;
      const hay = `${item.name} ${item.description} ${item.tags.join(" ")} ${item.allergens.join(" ")}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [category, query]);

  return (
    <section className="shell block">
      <div className="section-head">
        <p className="eyebrow">The counter</p>
        <h1>What we’re baking and pouring.</h1>
        <p className="lede">Prices are for dine-in. Tell the counter about an allergen and it will name the plates to skip.</p>
      </div>
      <div className="menu-tools">
        <div className="filters" role="tablist" aria-label="Menu categories">
          <button type="button" aria-pressed={category === "All"} onClick={() => setCategory("All")}>
            All
          </button>
          {CATEGORIES.map((item) => (
            <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>
              {item}
            </button>
          ))}
        </div>
        <label className="search">
          <span className="sr-only">Search the menu</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search saffron, nuts, chai"
          />
        </label>
      </div>
      <p className="result-count">
        {dishes.length} {dishes.length === 1 ? "plate" : "plates"}
      </p>
      {dishes.length === 0 ? (
        <p className="empty">Nothing matches that. Try “saffron” or clear the search.</p>
      ) : (
        <div className="menu-list">
          {dishes.map((item) => (
            <article key={item.id} className="dish">
              <header>
                <h2>{item.name}</h2>
                <span className="leader" aria-hidden="true" />
                <p className="price">{rupees(item.price)}</p>
              </header>
              <p>{item.description}</p>
              <ul className="tags">
                <li>{item.category}</li>
                <li>{dietLabel(item.diet)}</li>
                {item.allergens.map((allergen) => (
                  <li key={allergen}>{allergen}</li>
                ))}
              </ul>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent("kesar-ask", { detail: `Tell me about the ${item.name}` }))
                }
              >
                Ask the counter
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
