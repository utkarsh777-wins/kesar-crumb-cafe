export const CAFE = {
  name: "Kesar & Crumb",
  neighbourhood: "Church Street",
  city: "Bengaluru",
  established: 2019,
  addressLines: ["18 Church Street", "Bengaluru 560001"],
  phoneDisplay: "080 4123 7788",
  phoneTel: "+918041237788",
  email: "hello@kesarandcrumb.cafe",
  mapEmbed:
    "https://www.openstreetmap.org/export/embed.html?bbox=77.5985%2C12.9722%2C77.6105%2C12.9792&layer=mapnik&marker=12.9756%2C77.6046",
  mapLink: "https://www.openstreetmap.org/?mlat=12.9756&mlon=77.6046#map=17/12.9756/77.6046",
  seats: 30,
  seatingMinutes: 90,
  holdMinutes: 15,
  hoursLabel: "Tuesday to Sunday, 8:00 am to 10:00 pm",
  lastSeatingLabel: "Last seating is 9:00 pm",
} as const;

export const WEEK_HOURS: { day: string; closed?: boolean; open?: string; close?: string }[] = [
  { day: "Monday", closed: true },
  { day: "Tuesday", open: "8:00 am", close: "10:00 pm" },
  { day: "Wednesday", open: "8:00 am", close: "10:00 pm" },
  { day: "Thursday", open: "8:00 am", close: "10:00 pm" },
  { day: "Friday", open: "8:00 am", close: "10:00 pm" },
  { day: "Saturday", open: "8:00 am", close: "10:00 pm" },
  { day: "Sunday", open: "8:00 am", close: "10:00 pm" },
];
