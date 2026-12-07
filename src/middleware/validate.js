import { AppError } from "./error-handler.js";

// Reusable validation middleware.
//
// Usage in a route:
//   router.post("/:id/search", validate({ params: idParams, body: searchBody }), controller)
//
// Each part (params, body) is checked against its zod schema. If anything is
// wrong, the request stops here with a 400 and a readable message.
// The cleaned data is stored on req.validated, so controllers never touch
// raw, unchecked input.
export function validate(schemas) {
  return (req, _res, next) => {
    req.validated = {};

    for (const part of ["params", "body"]) {
      if (!schemas[part]) {
        continue;
      }

      const result = schemas[part].safeParse(req[part] ?? {});

      if (!result.success) {
        const message = result.error.issues
          .map((issue) => `${issue.path.join(".") || part}: ${issue.message}`)
          .join("; ");

        return next(new AppError(400, message));
      }

      req.validated[part] = result.data;
    }

    next();
  };
}
