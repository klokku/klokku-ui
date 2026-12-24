/** Statuses that mean the service is down for now, so they say nothing about the user's session. */
export const isServiceUnavailable = (status: number) => [502, 503, 504].includes(status);
