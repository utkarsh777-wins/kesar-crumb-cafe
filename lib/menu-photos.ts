import photos from "../content/menu-photos.json";

export type MenuPhoto = {
  id: string;
  title: string;
  direct_url: string;
  page_url: string;
  photographer: string;
  licence: string;
  licence_url: string;
  note: string;
};

export const menuPhotos = photos as MenuPhoto[];

const byId = new Map(menuPhotos.map((photo) => [photo.id, photo]));

export function menuPhoto(id: string): MenuPhoto | undefined {
  return byId.get(id);
}

export function dishPhotoAlt(name: string, id: string): string {
  const photo = byId.get(id);
  return photo ? `${name}. ${photo.note}` : name;
}
