import { sortByOrder, toPublicWriting, type PublicWriting } from "./public";
import { readJsonFile } from "./storage";
import { WRITINGS_PATH, type Writing } from "./types";

/** Reads the latest writings from GitHub (or disk locally) for the signed-in author. */
export async function getLiveWritings(): Promise<PublicWriting[]> {
  const data = await readJsonFile<Writing[]>(WRITINGS_PATH);
  return sortByOrder(data).map(toPublicWriting);
}
