import { createContext, useContext } from "react";
import { DEFAULT_RECITER, knownReciter } from "../Guru/quranApi";

// The reciter of the item being edited, so a question's play button in the editor
// sounds as the learner will hear it (owner, 30 Dec 2026).
export const ReciterContext = createContext("");
export const useItemReciter = () => knownReciter(useContext(ReciterContext)) || DEFAULT_RECITER;
