export function reservationTtlSeconds() {
  const value = Number(process.env.RESERVATION_TTL_SECONDS ?? "900");
  if (!Number.isFinite(value) || value <= 0) {
    return 900;
  }

  return Math.floor(value);
}

export function reservationExpiryFrom(now = new Date()) {
  return new Date(now.getTime() + reservationTtlSeconds() * 1000);
}

