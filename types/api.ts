export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "NOT_FOUND"
  | "INSUFFICIENT_STOCK"
  | "RESERVATION_EXPIRED"
  | "INVALID_RESERVATION_STATE"
  | "UNAUTHORIZED"
  | "INTERNAL_ERROR";

export type ApiErrorResponse = {
  error: {
    code: ApiErrorCode;
    message: string;
  };
};

export type ApiSuccess<T> = T;

