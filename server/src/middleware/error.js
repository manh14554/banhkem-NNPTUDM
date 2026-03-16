function notFoundHandler(req, res, next) {
  res.status(404).json({ error: "NOT_FOUND" });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err && err.code === 11000) {
    return res.status(409).json({ error: "DUPLICATE_KEY" });
  }

  const status = Number(err.status || 500);
  const code = err.code || "INTERNAL_ERROR";
  const message =
    err.expose && typeof err.message === "string" ? err.message : "Server error";

  if (process.env.NODE_ENV !== "test") {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  res.status(status).json({ error: code, message });
}

module.exports = { notFoundHandler, errorHandler };
