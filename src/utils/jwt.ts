import jwt from "jsonwebtoken";

export const signToken = (userId: string, sessionId?: string) =>
  jwt.sign({ id: userId, sid: sessionId }, process.env.JWT_SECRET as string, {
    expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as any,
  });
