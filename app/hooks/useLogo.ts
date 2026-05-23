import { create } from "zustand";
import { persist } from "zustand/middleware";

interface LogoStore {
  logoId: string;
  imageUrl: string;
  setLogo: (id: string) => void;
  setImageUrl: (url: string) => void;
  clearImage: () => void;
}

export const useLogoStore = create<LogoStore>()(
  persist(
    (set) => ({
      logoId: "bolt",
      imageUrl: "",
      setLogo: (id) => set({ logoId: id, imageUrl: "" }),
      setImageUrl: (url) => set({ imageUrl: url }),
      clearImage: () => set({ imageUrl: "" }),
    }),
    { name: "lazywizard-logo" }
  )
);
