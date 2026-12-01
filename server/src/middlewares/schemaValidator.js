// Validates req[source] against a zod schema and replaces it with parsed data.
export function validate(schema, source = "body") {
  return function (req, res, next) {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      const first = Object.entries(fieldErrors)[0];
      return res.status(400).json({
        message: first ? `${first[0]}: ${first[1][0]}` : "Invalid input",
        errors: fieldErrors,
      });
    }
    if (source === "query") {
      // req.query is a getter in Express 5, so stash parsed values separately
      req.validatedQuery = result.data;
    } else {
      req[source] = result.data;
    }
    next();
  };
}
