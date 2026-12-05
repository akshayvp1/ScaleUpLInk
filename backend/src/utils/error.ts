export enum AuthErrorCode {
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
    INVALID_OTP = "INVALID_OTP",
    OTP_EXPIRED = "OTP_EXPIRED",
    SESSION_EXPIRED = "SESSION_EXPIRED",
    TOKEN_EXPIRED = "TOKEN_EXPIRED",
    INVALID_TOKEN = "INVALID_TOKEN",
    USER_BLOCKED = "USER_BLOCKED",
    USER_NOT_FOUND = "USER_NOT_FOUND",
    UNAUTHENTICATED = "UNAUTHENTICATED",
    UNAUTHORIZED = "UNAUTHORIZED",
  }
  
  export class AppError extends Error {
    public statusCode: number;
    public status: string;
  
    constructor(message: string, statusCode: number = 500, status: string = "error") {
      super(message);
      this.statusCode = statusCode;
      this.status = status;
      Error.captureStackTrace(this, this.constructor);
    }
  }
  
  export class BadRequestError extends AppError {
    constructor(message: string) {
      super(message, 400, "fail");
    }
  }
  
  export class ConflictError extends AppError {
    constructor(message: string) {
      super(message, 409, "fail");
    }
  }
  
  export class AuthError extends AppError {
    public code: AuthErrorCode;
  
    constructor(code: AuthErrorCode, message?: string, statusCode: number = 401) {
      const defaultMessages = {
        [AuthErrorCode.INVALID_CREDENTIALS]: "Invalid email or password",
        [AuthErrorCode.INVALID_OTP]: "Invalid OTP provided",
        [AuthErrorCode.OTP_EXPIRED]: "OTP has expired. Please request a new one",
        [AuthErrorCode.SESSION_EXPIRED]: "Session has expired. Please login again",
        [AuthErrorCode.TOKEN_EXPIRED]: "Token has expired",
        [AuthErrorCode.INVALID_TOKEN]: "Invalid or malformed token",
        [AuthErrorCode.USER_BLOCKED]: "User account has been blocked",
        [AuthErrorCode.USER_NOT_FOUND]: "User not found",
        [AuthErrorCode.UNAUTHENTICATED]: "User is not Authenticated",
        [AuthErrorCode.UNAUTHORIZED]: "Not Authorized",
      };
  
      super(message || defaultMessages[code], statusCode, "fail");
      this.code = code;
    }
  }
  
export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404, "fail");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(message, 403, "fail");
  }
}

/**
 * Raised when a feature requires an active paid subscription.
 * `code` lets the client show an upgrade prompt instead of a generic error.
 */
export class PaymentRequiredError extends AppError {
  public code: string;

  constructor(message: string, code = "SUBSCRIPTION_REQUIRED") {
    super(message, 402, "fail");
    this.code = code;
  }
}
