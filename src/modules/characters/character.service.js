import {
  createCharacter as createCharacterRepository,
} from "./character.repository.js";

export async function createCharacter(characterData, db) {
  return createCharacterRepository(characterData, db);
}
