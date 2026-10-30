import { Suspense } from "react";
import { BookForm } from "@/components/BookForm";
import { cafe } from "@/lib/content";
import { publicWhatsAppNumber } from "@/lib/whatsapp";

export const metadata = { title: "Book a table" };

export default function BookPage() {
  return (
    <section className="shell block">
      <div className="section-head">
        <p className="eyebrow">Book a table</p>
        <h1>Book a table.</h1>
        <p className="lede">
          {cafe.service.seats} seats on {cafe.location.road} in {cafe.location.city}. You keep the table for{" "}
          {cafe.service.seatingMinutes} minutes, and we hold it for {cafe.service.holdMinutes} after the time you pick.{" "}
          {"We're closed on "}
          {cafe.service.closedDay}s.
        </p>
      </div>
      <Suspense fallback={<p>Opening the times…</p>}>
        <BookForm whatsappNumber={publicWhatsAppNumber()} />
      </Suspense>
    </section>
  );
}
