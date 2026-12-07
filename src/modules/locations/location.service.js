import {
  createLocation as createLocationRepository,
  findLocationsByCaseId as findLocationsByCaseIdRepository,
} from "./location.repository.js";

export async function createLocation(locationData, db) {
  return createLocationRepository(locationData, db);
}

export async function findLocationsByCaseId(caseId, db) {
  return findLocationsByCaseIdRepository(caseId, db);
}
