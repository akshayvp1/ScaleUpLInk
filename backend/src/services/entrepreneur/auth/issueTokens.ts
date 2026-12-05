import { IUser } from "../../../interfaces/IUser";
import { generateToken, ITokenPayload } from "../../../utils/jwt";

/** Builds the JWT payload for a user and signs an access/refresh token pair. */
export const issueTokens = (
  user: IUser
): { accessToken: string; refreshToken: string } => {
  const payload: ITokenPayload = {
    id: user._id!.toString(),
    email: user.email,
    role: user.role,
  };
  return generateToken(payload);
};
