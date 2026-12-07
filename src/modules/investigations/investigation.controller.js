import {
  startInvestigation,
  getInvestigation,
  searchRoom,
  interrogate,
  accuse,
} from "./investigation.service.js";

// Controllers only deal with HTTP: read the validated input, call the
// service, send JSON.
//
// No try/catch needed: Express 5 automatically passes errors thrown in
// async handlers to our error handler (Express 4 did not).

export async function startInvestigationController(_req, res) {
  const state = await startInvestigation();
  res.status(201).json({ success: true, data: state });
}

export async function getInvestigationController(req, res) {
  const state = await getInvestigation(req.validated.params.id);
  res.json({ success: true, data: state });
}

export async function searchRoomController(req, res) {
  const result = await searchRoom(
    req.validated.params.id,
    req.validated.body.locationId
  );
  res.json({ success: true, data: result });
}

export async function interrogateController(req, res) {
  const result = await interrogate(req.validated.params.id, req.validated.body);
  res.json({ success: true, data: result });
}

export async function accuseController(req, res) {
  const state = await accuse(req.validated.params.id, req.validated.body);
  res.json({ success: true, data: state });
}
