export interface ApiErrorInput {
  status?: number;

  code?: string;

  message?: string;

  requestId?: string;

  correlationId?: string;

  retryAfter?: number | null;

  validationMessages?: string[];

  title?: string;

  instance?: string;
}
