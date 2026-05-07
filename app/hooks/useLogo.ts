import { create } from "zustand";
import { persist } from "zustand/middleware";

interface LogoStore {
  logoId: string;
  setLogo: (id: string) => void;
}

export const useLogoStore = create<LogoStore>()(
  persist(
    (set) => ({
      logoId: "bolt",
      setLogo: (id) => set({ logoId: id }),
    }),
    { name: "aivault-logo" }
  )
);
