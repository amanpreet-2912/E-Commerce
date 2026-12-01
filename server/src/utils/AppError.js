export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (msg) => new AppError(400, msg);
export const unauthorized = (msg = "Please log in") => new AppError(401, msg);
export const forbidden = (msg = "You are not allowed to do this") =>
  new AppError(403, msg);
export const notFound = (msg = "Not found") => new AppError(404, msg);
export const conflict = (msg) => new AppError(409, msg);
