import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { BookPage } from "./pages/BookPage";
import { HomePage } from "./pages/HomePage";
import { MenuPage } from "./pages/MenuPage";
import { VisitPage } from "./pages/VisitPage";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route path="book" element={<BookPage />} />
        <Route path="visit" element={<VisitPage />} />
        <Route path="*" element={<HomePage />} />
      </Route>
    </Routes>
  );
}
