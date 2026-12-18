// Kaaba coordinates in Makkah, Saudi Arabia
export const KAABA_COORDS = {
  latitude: 21.422487,
  longitude: 39.826206,
};

export interface SolarPosition {
  azimuthDeg: number; // 0° = True North, 90° = East, 180° = South, 270° = West
  altitudeDeg: number; // Elevation above horizon in degrees
  isDaylight: boolean;
}

export interface SolarQiblaGuidance {
  sunAzimuthDeg: number;
  sunAltitudeDeg: number;
  isDaylight: boolean;
  sunDirectionName: string;
  qiblaAngle: number;
  turnFromSunDeg: number; // 0..180 absolute degrees to turn from facing the sun
  turnDirection: "left" | "right" | "aligned";
  guidanceText: string;
}

/**
 * Calculates the forward azimuth bearing from any geographic coordinates to the Holy Kaaba.
 * Uses the spherical great-circle formula.
 * @returns Heading angle in degrees (0° - 360°, where 0° is True North)
 */
export function calculateQiblaDirection(userLat: number, userLng: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const phi1 = toRad(userLat);
  const phi2 = toRad(KAABA_COORDS.latitude);
  const deltaLambda = toRad(KAABA_COORDS.longitude - userLng);

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  let bearing = toDeg(Math.atan2(y, x));
  bearing = (bearing + 360) % 360;

  return Math.round(bearing * 10) / 10;
}

export const calculateQiblaBearing = calculateQiblaDirection;

/**
 * Calculates distance to Makkah in kilometers using the Haversine formula.
 */
export function calculateDistanceToKaaba(userLat: number, userLng: number): number {
  const R = 6371; // Earth radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(KAABA_COORDS.latitude - userLat);
  const dLng = toRad(KAABA_COORDS.longitude - userLng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(userLat)) *
      Math.cos(toRad(KAABA_COORDS.latitude)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Returns cardinal or ordinal direction text for a given bearing angle
 */
export function getDirectionName(bearing: number): string {
  const directions = [
    "North",
    "NNE",
    "NE",
    "ENE",
    "East",
    "ESE",
    "SE",
    "SSE",
    "South",
    "SSW",
    "SW",
    "WSW",
    "West",
    "WNW",
    "NW",
    "NNW",
  ];
  const normalized = ((bearing % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;
  return directions[index];
}

/**
 * Offline NOAA/Astronomical Almanac low-precision solar position algorithm.
 * Accurate to within ~0.5° across all latitudes without any network call.
 */
export function calculateSolarPosition(
  userLat: number,
  userLng: number,
  date: Date = new Date()
): SolarPosition {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

  // Julian Date & days since J2000.0
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;

  // Mean solar longitude and mean anomaly
  const L = norm360(280.46 + 0.9856474 * n);
  const g = norm360(357.528 + 0.9856003 * n);
  const gRad = toRad(g);

  // Ecliptic longitude and obliquity
  const lambda = norm360(L + 1.915 * Math.sin(gRad) + 0.02 * Math.sin(2 * gRad));
  const lambdaRad = toRad(lambda);
  const epsilonRad = toRad(23.439 - 0.0000004 * n);

  // Right ascension and declination
  const alphaDeg = norm360(
    toDeg(Math.atan2(Math.cos(epsilonRad) * Math.sin(lambdaRad), Math.cos(lambdaRad)))
  );
  const deltaRad = Math.asin(Math.sin(epsilonRad) * Math.sin(lambdaRad));

  // Local Sidereal Time and Hour Angle (negative in morning East, positive in afternoon West)
  const gmst = norm360(280.46061837 + 360.98564736629 * n);
  const lst = norm360(gmst + userLng);
  const hourAngleDeg = ((lst - alphaDeg + 540) % 360) - 180;
  const hRad = toRad(hourAngleDeg);
  const latRad = toRad(userLat);

  // Altitude above horizon
  const sinAlt =
    Math.sin(latRad) * Math.sin(deltaRad) +
    Math.cos(latRad) * Math.cos(deltaRad) * Math.cos(hRad);
  const clampedSinAlt = Math.max(-1, Math.min(1, sinAlt));
  const altitudeDeg = Math.round(toDeg(Math.asin(clampedSinAlt)) * 10) / 10;

  // Azimuth clockwise from True North (0°=N, 90°=E, 180°=S, 270°=W)
  const y = -Math.cos(deltaRad) * Math.sin(hRad);
  const x =
    Math.sin(deltaRad) * Math.cos(latRad) -
    Math.cos(deltaRad) * Math.sin(latRad) * Math.cos(hRad);
  const azimuthDeg = Math.round(norm360(toDeg(Math.atan2(y, x))) * 10) / 10;

  return {
    azimuthDeg,
    altitudeDeg,
    isDaylight: altitudeDeg > 0,
  };
}

/**
 * Generates compass-free Qibla verification instructions relative to the live sun bearing.
 */
export function getSolarQiblaGuidance(
  userLat: number,
  userLng: number,
  date: Date = new Date()
): SolarQiblaGuidance {
  const qiblaAngle = calculateQiblaDirection(userLat, userLng);
  const sun = calculateSolarPosition(userLat, userLng, date);
  const sunDirectionName = getDirectionName(sun.azimuthDeg);

  const signedDiff = ((qiblaAngle - sun.azimuthDeg + 540) % 360) - 180;
  const turnFromSunDeg = Math.round(Math.abs(signedDiff));
  const turnDirection: "left" | "right" | "aligned" =
    turnFromSunDeg <= 5 ? "aligned" : signedDiff > 0 ? "right" : "left";

  let guidanceText: string;
  if (!sun.isDaylight) {
    guidanceText =
      "The sun is below the horizon right now. Use the map sightline link below or recheck after sunrise to verify without a magnetometer.";
  } else if (turnDirection === "aligned") {
    guidanceText = `Face the sun directly (${Math.round(sun.azimuthDeg)}° ${sunDirectionName}) — the Qibla is aligned with the sun right now.`;
  } else {
    guidanceText = `Face the sun (${Math.round(sun.azimuthDeg)}° ${sunDirectionName}), then turn ${turnFromSunDeg}° to your ${turnDirection} to face the Qibla.`;
  }

  return {
    sunAzimuthDeg: sun.azimuthDeg,
    sunAltitudeDeg: sun.altitudeDeg,
    isDaylight: sun.isDaylight,
    sunDirectionName,
    qiblaAngle,
    turnFromSunDeg,
    turnDirection,
    guidanceText,
  };
}
