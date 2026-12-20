import type { CalculationMethodKey, LocationCoords, MadhabKey } from "@/types";

export type WorldRegion =
  | "Middle East & Gulf"
  | "Africa"
  | "South & Central Asia"
  | "Southeast & East Asia"
  | "Europe"
  | "Americas & Oceania";

export interface CountryCityEntry {
  city: string;
  latitude: number;
  longitude: number;
}

export interface CountryDirectoryItem {
  country: string;
  iso2: string;
  region: WorldRegion;
  recommendedMethod: CalculationMethodKey;
  recommendedMadhab?: MadhabKey;
  cities: CountryCityEntry[];
}

export const WORLD_REGIONS: WorldRegion[] = [
  "Middle East & Gulf",
  "Africa",
  "South & Central Asia",
  "Southeast & East Asia",
  "Europe",
  "Americas & Oceania",
];

export const COUNTRY_DIRECTORY: CountryDirectoryItem[] = [
  // ================= MIDDLE EAST & GULF =================
  {
    country: "Saudi Arabia",
    iso2: "SA",
    region: "Middle East & Gulf",
    recommendedMethod: "UmmAlQura",
    cities: [
      { city: "Makkah", latitude: 21.4225, longitude: 39.8262 },
      { city: "Madinah", latitude: 24.4672, longitude: 39.6111 },
      { city: "Riyadh", latitude: 24.7136, longitude: 46.6753 },
      { city: "Jeddah", latitude: 21.4858, longitude: 39.1925 },
      { city: "Dammam", latitude: 26.4207, longitude: 50.0888 },
      { city: "Khobar", latitude: 26.2172, longitude: 50.1971 },
      { city: "Taif", latitude: 21.2703, longitude: 40.4158 },
      { city: "Abha", latitude: 18.2164, longitude: 42.5053 },
      { city: "Tabuk", latitude: 28.3838, longitude: 36.555 },
      { city: "Buraydah", latitude: 26.326, longitude: 43.975 },
    ],
  },
  {
    country: "United Arab Emirates",
    iso2: "AE",
    region: "Middle East & Gulf",
    recommendedMethod: "Dubai",
    cities: [
      { city: "Dubai", latitude: 25.2048, longitude: 55.2708 },
      { city: "Abu Dhabi", latitude: 24.4539, longitude: 54.3773 },
      { city: "Sharjah", latitude: 25.3463, longitude: 55.4209 },
      { city: "Ajman", latitude: 25.4052, longitude: 55.5136 },
      { city: "Al Ain", latitude: 24.2075, longitude: 55.7447 },
      { city: "Ras Al Khaimah", latitude: 25.7895, longitude: 55.9432 },
      { city: "Fujairah", latitude: 25.1288, longitude: 56.3265 },
    ],
  },
  {
    country: "Qatar",
    iso2: "QA",
    region: "Middle East & Gulf",
    recommendedMethod: "Qatar",
    cities: [
      { city: "Doha", latitude: 25.2854, longitude: 51.531 },
      { city: "Lusail", latitude: 25.4211, longitude: 51.5075 },
      { city: "Al Wakrah", latitude: 25.1715, longitude: 51.6034 },
      { city: "Al Khor", latitude: 25.6804, longitude: 51.4969 },
      { city: "Al Rayyan", latitude: 25.2919, longitude: 51.4244 },
    ],
  },
  {
    country: "Kuwait",
    iso2: "KW",
    region: "Middle East & Gulf",
    recommendedMethod: "Kuwait",
    cities: [
      { city: "Kuwait City", latitude: 29.3759, longitude: 47.9774 },
      { city: "Hawalli", latitude: 29.3328, longitude: 48.0286 },
      { city: "Salmiya", latitude: 29.3339, longitude: 48.0761 },
      { city: "Al Ahmadi", latitude: 29.0769, longitude: 48.0839 },
      { city: "Al Jahra", latitude: 29.3375, longitude: 47.6581 },
    ],
  },
  {
    country: "Oman",
    iso2: "OM",
    region: "Middle East & Gulf",
    recommendedMethod: "UmmAlQura",
    cities: [
      { city: "Muscat", latitude: 23.588, longitude: 58.3829 },
      { city: "Salalah", latitude: 17.0151, longitude: 54.0924 },
      { city: "Sohar", latitude: 24.3461, longitude: 56.7075 },
      { city: "Nizwa", latitude: 22.9333, longitude: 57.5333 },
    ],
  },
  {
    country: "Bahrain",
    iso2: "BH",
    region: "Middle East & Gulf",
    recommendedMethod: "UmmAlQura",
    cities: [
      { city: "Manama", latitude: 26.2285, longitude: 50.586 },
      { city: "Muharraq", latitude: 26.2572, longitude: 50.6119 },
      { city: "Riffa", latitude: 26.13, longitude: 50.555 },
    ],
  },
  {
    country: "Palestine",
    iso2: "PS",
    region: "Middle East & Gulf",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Jerusalem (Al-Quds)", latitude: 31.7683, longitude: 35.2137 },
      { city: "Gaza", latitude: 31.5017, longitude: 34.4668 },
      { city: "Hebron (Al-Khalil)", latitude: 31.5326, longitude: 35.0998 },
      { city: "Nablus", latitude: 32.2211, longitude: 35.2544 },
      { city: "Ramallah", latitude: 31.9038, longitude: 35.2034 },
    ],
  },
  {
    country: "Jordan",
    iso2: "JO",
    region: "Middle East & Gulf",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Amman", latitude: 31.9454, longitude: 35.9284 },
      { city: "Irbid", latitude: 32.5568, longitude: 35.8469 },
      { city: "Zarqa", latitude: 32.0728, longitude: 36.088 },
      { city: "Aqaba", latitude: 29.5321, longitude: 35.0063 },
    ],
  },
  {
    country: "Lebanon",
    iso2: "LB",
    region: "Middle East & Gulf",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Beirut", latitude: 33.8938, longitude: 35.5018 },
      { city: "Tripoli", latitude: 34.4367, longitude: 35.8497 },
      { city: "Sidon", latitude: 33.563, longitude: 35.3688 },
    ],
  },
  {
    country: "Iraq",
    iso2: "IQ",
    region: "Middle East & Gulf",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Baghdad", latitude: 33.3152, longitude: 44.3661 },
      { city: "Basra", latitude: 30.5085, longitude: 47.7804 },
      { city: "Erbil", latitude: 36.1901, longitude: 44.0091 },
      { city: "Mosul", latitude: 36.335, longitude: 43.1189 },
      { city: "Najaf", latitude: 31.9996, longitude: 44.3144 },
      { city: "Karbala", latitude: 32.616, longitude: 44.0249 },
    ],
  },
  {
    country: "Syria",
    iso2: "SY",
    region: "Middle East & Gulf",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Damascus", latitude: 33.5138, longitude: 36.2765 },
      { city: "Aleppo", latitude: 36.2021, longitude: 37.1343 },
      { city: "Homs", latitude: 34.7324, longitude: 36.7137 },
    ],
  },
  {
    country: "Yemen",
    iso2: "YE",
    region: "Middle East & Gulf",
    recommendedMethod: "UmmAlQura",
    cities: [
      { city: "Sanaa", latitude: 15.3694, longitude: 44.191 },
      { city: "Aden", latitude: 12.7855, longitude: 45.0187 },
      { city: "Taiz", latitude: 13.5795, longitude: 44.0209 },
      { city: "Mukalla", latitude: 14.5425, longitude: 49.1242 },
    ],
  },
  {
    country: "Turkey",
    iso2: "TR",
    region: "Middle East & Gulf",
    recommendedMethod: "MuslimWorldLeague",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Istanbul", latitude: 41.0082, longitude: 28.9784 },
      { city: "Ankara", latitude: 39.9334, longitude: 32.8597 },
      { city: "Izmir", latitude: 38.4237, longitude: 27.1428 },
      { city: "Bursa", latitude: 40.1885, longitude: 29.061 },
      { city: "Konya", latitude: 37.8746, longitude: 32.4932 },
      { city: "Gaziantep", latitude: 37.0662, longitude: 37.3833 },
      { city: "Antalya", latitude: 36.8969, longitude: 30.7133 },
    ],
  },

  // ================= AFRICA (WEST, NORTH, EAST & SOUTH) =================
  {
    country: "Nigeria",
    iso2: "NG",
    region: "Africa",
    recommendedMethod: "Egyptian",
    cities: [
      { city: "Lagos", latitude: 6.5244, longitude: 3.3792 },
      { city: "Abuja", latitude: 9.0765, longitude: 7.3986 },
      { city: "Kano", latitude: 12.0022, longitude: 8.592 },
      { city: "Ibadan", latitude: 7.3775, longitude: 3.947 },
      { city: "Kaduna", latitude: 10.5105, longitude: 7.4165 },
      { city: "Ilorin", latitude: 8.4966, longitude: 4.5421 },
      { city: "Maiduguri", latitude: 11.8311, longitude: 13.151 },
      { city: "Sokoto", latitude: 13.0059, longitude: 5.2476 },
      { city: "Zaria", latitude: 11.0855, longitude: 7.7199 },
      { city: "Katsina", latitude: 12.9908, longitude: 7.6018 },
      { city: "Bauchi", latitude: 10.3158, longitude: 9.8442 },
      { city: "Minna", latitude: 9.6139, longitude: 6.5569 },
      { city: "Jos", latitude: 9.8965, longitude: 8.8583 },
      { city: "Gombe", latitude: 10.2897, longitude: 11.1673 },
      { city: "Yola", latitude: 9.2035, longitude: 12.4954 },
      { city: "Abeokuta", latitude: 7.1475, longitude: 3.3619 },
      { city: "Osogbo", latitude: 7.7827, longitude: 4.5418 },
      { city: "Port Harcourt", latitude: 4.8156, longitude: 7.0498 },
      { city: "Benin City", latitude: 6.335, longitude: 5.6037 },
    ],
  },
  {
    country: "Egypt",
    iso2: "EG",
    region: "Africa",
    recommendedMethod: "Egyptian",
    cities: [
      { city: "Cairo", latitude: 30.0444, longitude: 31.2357 },
      { city: "Alexandria", latitude: 31.2001, longitude: 29.9187 },
      { city: "Giza", latitude: 30.0131, longitude: 31.2089 },
      { city: "Mansoura", latitude: 31.0409, longitude: 31.3785 },
      { city: "Tanta", latitude: 30.7865, longitude: 31.0004 },
      { city: "Port Said", latitude: 31.2653, longitude: 32.3019 },
      { city: "Luxor", latitude: 25.6872, longitude: 32.6396 },
      { city: "Aswan", latitude: 24.0889, longitude: 32.8998 },
    ],
  },
  {
    country: "Morocco",
    iso2: "MA",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Casablanca", latitude: 33.5731, longitude: -7.5898 },
      { city: "Rabat", latitude: 34.0209, longitude: -6.8416 },
      { city: "Marrakesh", latitude: 31.6295, longitude: -7.9811 },
      { city: "Fez", latitude: 34.0181, longitude: -5.0078 },
      { city: "Tangier", latitude: 35.7595, longitude: -5.834 },
      { city: "Agadir", latitude: 30.4278, longitude: -9.5981 },
    ],
  },
  {
    country: "Algeria",
    iso2: "DZ",
    region: "Africa",
    recommendedMethod: "Egyptian",
    cities: [
      { city: "Algiers", latitude: 36.7538, longitude: 3.0588 },
      { city: "Oran", latitude: 35.6977, longitude: -0.6308 },
      { city: "Constantine", latitude: 36.365, longitude: 6.6147 },
      { city: "Annaba", latitude: 36.9, longitude: 7.7667 },
      { city: "Tlemcen", latitude: 34.8828, longitude: -1.3167 },
    ],
  },
  {
    country: "Tunisia",
    iso2: "TN",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Tunis", latitude: 36.8065, longitude: 10.1815 },
      { city: "Sfax", latitude: 34.7406, longitude: 10.7603 },
      { city: "Sousse", latitude: 35.8256, longitude: 10.6084 },
      { city: "Kairouan", latitude: 35.6781, longitude: 10.0963 },
    ],
  },
  {
    country: "Libya",
    iso2: "LY",
    region: "Africa",
    recommendedMethod: "Egyptian",
    cities: [
      { city: "Tripoli", latitude: 32.8872, longitude: 13.1913 },
      { city: "Benghazi", latitude: 32.1194, longitude: 20.0868 },
      { city: "Misrata", latitude: 32.3754, longitude: 15.0925 },
    ],
  },
  {
    country: "Sudan",
    iso2: "SD",
    region: "Africa",
    recommendedMethod: "Egyptian",
    cities: [
      { city: "Khartoum", latitude: 15.5007, longitude: 32.5599 },
      { city: "Omdurman", latitude: 15.6445, longitude: 32.4777 },
      { city: "Port Sudan", latitude: 19.6158, longitude: 37.2164 },
    ],
  },
  {
    country: "Ghana",
    iso2: "GH",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Accra", latitude: 5.6037, longitude: -0.187 },
      { city: "Kumasi", latitude: 6.6885, longitude: -1.6244 },
      { city: "Tamale", latitude: 9.4034, longitude: -0.8424 },
      { city: "Takoradi", latitude: 4.8975, longitude: -1.7554 },
    ],
  },
  {
    country: "Senegal",
    iso2: "SN",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Dakar", latitude: 14.7167, longitude: -17.4677 },
      { city: "Touba", latitude: 14.8656, longitude: -15.8758 },
      { city: "Thiès", latitude: 14.7886, longitude: -16.926 },
      { city: "Saint-Louis", latitude: 16.0179, longitude: -16.4896 },
    ],
  },
  {
    country: "Niger",
    iso2: "NE",
    region: "Africa",
    recommendedMethod: "Egyptian",
    cities: [
      { city: "Niamey", latitude: 13.5116, longitude: 2.1254 },
      { city: "Zinder", latitude: 13.8053, longitude: 8.9881 },
      { city: "Maradi", latitude: 13.5, longitude: 7.1017 },
    ],
  },
  {
    country: "Mali",
    iso2: "ML",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Bamako", latitude: 12.6392, longitude: -8.0029 },
      { city: "Timbuktu", latitude: 16.7666, longitude: -3.0026 },
      { city: "Sikasso", latitude: 11.3176, longitude: -5.6665 },
    ],
  },
  {
    country: "Côte d'Ivoire",
    iso2: "CI",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Abidjan", latitude: 5.36, longitude: -4.0083 },
      { city: "Bouaké", latitude: 7.6906, longitude: -5.0303 },
      { city: "Korhogo", latitude: 9.458, longitude: -5.6296 },
    ],
  },
  {
    country: "Cameroon",
    iso2: "CM",
    region: "Africa",
    recommendedMethod: "Egyptian",
    cities: [
      { city: "Yaoundé", latitude: 3.848, longitude: 11.5021 },
      { city: "Douala", latitude: 4.0511, longitude: 9.7679 },
      { city: "Garoua", latitude: 9.3, longitude: 13.4 },
      { city: "Maroua", latitude: 10.591, longitude: 14.3159 },
    ],
  },
  {
    country: "Gambia",
    iso2: "GM",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Banjul", latitude: 13.4549, longitude: -16.579 },
      { city: "Serekunda", latitude: 13.4382, longitude: -16.678 },
    ],
  },
  {
    country: "Sierra Leone",
    iso2: "SL",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Freetown", latitude: 8.4657, longitude: -13.2317 },
      { city: "Bo", latitude: 7.9647, longitude: -11.7383 },
    ],
  },
  {
    country: "Kenya",
    iso2: "KE",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Nairobi", latitude: -1.2921, longitude: 36.8219 },
      { city: "Mombasa", latitude: -4.0435, longitude: 39.6682 },
      { city: "Garissa", latitude: -0.4532, longitude: 39.6461 },
      { city: "Malindi", latitude: -3.2192, longitude: 40.1169 },
    ],
  },
  {
    country: "Tanzania",
    iso2: "TZ",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Dar es Salaam", latitude: -6.7924, longitude: 39.2083 },
      { city: "Zanzibar City", latitude: -6.1659, longitude: 39.2026 },
      { city: "Arusha", latitude: -3.3869, longitude: 36.683 },
    ],
  },
  {
    country: "Ethiopia",
    iso2: "ET",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Addis Ababa", latitude: 9.032, longitude: 38.7469 },
      { city: "Dire Dawa", latitude: 9.5931, longitude: 41.8661 },
      { city: "Harar", latitude: 9.3139, longitude: 42.1181 },
    ],
  },
  {
    country: "Somalia",
    iso2: "SO",
    region: "Africa",
    recommendedMethod: "UmmAlQura",
    cities: [
      { city: "Mogadishu", latitude: 2.0469, longitude: 45.3182 },
      { city: "Hargeisa", latitude: 9.56, longitude: 44.065 },
      { city: "Bosaso", latitude: 11.2842, longitude: 49.1816 },
    ],
  },
  {
    country: "Uganda",
    iso2: "UG",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Kampala", latitude: 0.3476, longitude: 32.5825 },
      { city: "Jinja", latitude: 0.439, longitude: 33.2032 },
    ],
  },
  {
    country: "South Africa",
    iso2: "ZA",
    region: "Africa",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Johannesburg", latitude: -26.2041, longitude: 28.0473 },
      { city: "Cape Town", latitude: -33.9249, longitude: 18.4241 },
      { city: "Durban", latitude: -29.8587, longitude: 31.0218 },
      { city: "Pretoria", latitude: -25.7479, longitude: 28.2293 },
    ],
  },

  // ================= SOUTH & CENTRAL ASIA =================
  {
    country: "Pakistan",
    iso2: "PK",
    region: "South & Central Asia",
    recommendedMethod: "Karachi",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Karachi", latitude: 24.8607, longitude: 67.0011 },
      { city: "Lahore", latitude: 31.5204, longitude: 74.3587 },
      { city: "Islamabad", latitude: 33.6844, longitude: 73.0479 },
      { city: "Rawalpindi", latitude: 33.5651, longitude: 73.0169 },
      { city: "Faisalabad", latitude: 31.4504, longitude: 73.135 },
      { city: "Peshawar", latitude: 34.0151, longitude: 71.5249 },
      { city: "Multan", latitude: 30.1575, longitude: 71.5249 },
      { city: "Quetta", latitude: 30.1798, longitude: 66.975 },
    ],
  },
  {
    country: "India",
    iso2: "IN",
    region: "South & Central Asia",
    recommendedMethod: "Karachi",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "New Delhi", latitude: 28.6139, longitude: 77.209 },
      { city: "Mumbai", latitude: 19.076, longitude: 72.8777 },
      { city: "Hyderabad", latitude: 17.385, longitude: 78.4867 },
      { city: "Bengaluru", latitude: 12.9716, longitude: 77.5946 },
      { city: "Lucknow", latitude: 26.8467, longitude: 80.9462 },
      { city: "Kolkata", latitude: 22.5726, longitude: 88.3639 },
      { city: "Chennai", latitude: 13.0827, longitude: 80.2707 },
      { city: "Srinagar", latitude: 34.0837, longitude: 74.7973 },
      { city: "Kozhikode", latitude: 11.2588, longitude: 75.7804 },
      { city: "Ahmedabad", latitude: 23.0225, longitude: 72.5714 },
    ],
  },
  {
    country: "Bangladesh",
    iso2: "BD",
    region: "South & Central Asia",
    recommendedMethod: "Karachi",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Dhaka", latitude: 23.8103, longitude: 90.4125 },
      { city: "Chittagong", latitude: 22.3569, longitude: 91.7832 },
      { city: "Sylhet", latitude: 24.8949, longitude: 91.8687 },
      { city: "Khulna", latitude: 22.8456, longitude: 89.5403 },
      { city: "Rajshahi", latitude: 24.3745, longitude: 88.6042 },
    ],
  },
  {
    country: "Afghanistan",
    iso2: "AF",
    region: "South & Central Asia",
    recommendedMethod: "Karachi",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Kabul", latitude: 34.5553, longitude: 69.2075 },
      { city: "Herat", latitude: 34.3529, longitude: 62.204 },
      { city: "Kandahar", latitude: 31.6289, longitude: 65.7372 },
      { city: "Mazar-i-Sharif", latitude: 36.709, longitude: 67.1109 },
    ],
  },
  {
    country: "Sri Lanka",
    iso2: "LK",
    region: "South & Central Asia",
    recommendedMethod: "Karachi",
    cities: [
      { city: "Colombo", latitude: 6.9271, longitude: 79.8612 },
      { city: "Kandy", latitude: 7.2906, longitude: 80.6337 },
      { city: "Galle", latitude: 6.0535, longitude: 80.221 },
    ],
  },
  {
    country: "Maldives",
    iso2: "MV",
    region: "South & Central Asia",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Malé", latitude: 4.1755, longitude: 73.5093 },
      { city: "Addu City", latitude: -0.6301, longitude: 73.1586 },
    ],
  },
  {
    country: "Uzbekistan",
    iso2: "UZ",
    region: "South & Central Asia",
    recommendedMethod: "MuslimWorldLeague",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Tashkent", latitude: 41.2995, longitude: 69.2401 },
      { city: "Samarkand", latitude: 39.6542, longitude: 66.9597 },
      { city: "Bukhara", latitude: 39.7747, longitude: 64.4286 },
    ],
  },
  {
    country: "Kazakhstan",
    iso2: "KZ",
    region: "South & Central Asia",
    recommendedMethod: "MuslimWorldLeague",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Almaty", latitude: 43.222, longitude: 76.8512 },
      { city: "Astana", latitude: 51.1694, longitude: 71.4491 },
      { city: "Shymkent", latitude: 42.3417, longitude: 69.5901 },
    ],
  },
  {
    country: "Azerbaijan",
    iso2: "AZ",
    region: "South & Central Asia",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Baku", latitude: 40.4093, longitude: 49.8671 },
      { city: "Ganja", latitude: 40.6828, longitude: 46.3606 },
    ],
  },

  // ================= SOUTHEAST & EAST ASIA =================
  {
    country: "Indonesia",
    iso2: "ID",
    region: "Southeast & East Asia",
    recommendedMethod: "Singapore",
    cities: [
      { city: "Jakarta", latitude: -6.2088, longitude: 106.8456 },
      { city: "Surabaya", latitude: -7.2575, longitude: 112.7521 },
      { city: "Bandung", latitude: -6.9175, longitude: 107.6191 },
      { city: "Medan", latitude: 3.5952, longitude: 98.6722 },
      { city: "Yogyakarta", latitude: -7.7956, longitude: 110.3695 },
      { city: "Makassar", latitude: -5.1477, longitude: 119.4327 },
      { city: "Banda Aceh", latitude: 5.5483, longitude: 95.3238 },
      { city: "Semarang", latitude: -6.9667, longitude: 110.4167 },
    ],
  },
  {
    country: "Malaysia",
    iso2: "MY",
    region: "Southeast & East Asia",
    recommendedMethod: "Singapore",
    cities: [
      { city: "Kuala Lumpur", latitude: 3.139, longitude: 101.6869 },
      { city: "Putrajaya", latitude: 2.9264, longitude: 101.6964 },
      { city: "Shah Alam", latitude: 3.0738, longitude: 101.5183 },
      { city: "George Town (Penang)", latitude: 5.4141, longitude: 100.3288 },
      { city: "Johor Bahru", latitude: 1.4927, longitude: 103.7414 },
      { city: "Kota Kinabalu", latitude: 5.9804, longitude: 116.0735 },
      { city: "Kuching", latitude: 1.5533, longitude: 110.3592 },
    ],
  },
  {
    country: "Singapore",
    iso2: "SG",
    region: "Southeast & East Asia",
    recommendedMethod: "Singapore",
    cities: [{ city: "Singapore", latitude: 1.3521, longitude: 103.8198 }],
  },
  {
    country: "Brunei",
    iso2: "BN",
    region: "Southeast & East Asia",
    recommendedMethod: "Singapore",
    cities: [
      { city: "Bandar Seri Begawan", latitude: 4.9031, longitude: 114.9398 },
      { city: "Kuala Belait", latitude: 4.5836, longitude: 114.2312 },
    ],
  },
  {
    country: "Thailand",
    iso2: "TH",
    region: "Southeast & East Asia",
    recommendedMethod: "Singapore",
    cities: [
      { city: "Bangkok", latitude: 13.7563, longitude: 100.5018 },
      { city: "Pattani", latitude: 6.8696, longitude: 101.2505 },
      { city: "Phuket", latitude: 7.8804, longitude: 98.3923 },
    ],
  },
  {
    country: "Philippines",
    iso2: "PH",
    region: "Southeast & East Asia",
    recommendedMethod: "Singapore",
    cities: [
      { city: "Manila", latitude: 14.5995, longitude: 120.9842 },
      { city: "Cotabato City", latitude: 7.2047, longitude: 124.231 },
      { city: "Davao City", latitude: 7.1907, longitude: 125.4553 },
    ],
  },
  {
    country: "China",
    iso2: "CN",
    region: "Southeast & East Asia",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Beijing", latitude: 39.9042, longitude: 116.4074 },
      { city: "Xi'an", latitude: 34.3416, longitude: 108.9398 },
      { city: "Guangzhou", latitude: 23.1291, longitude: 113.2644 },
      { city: "Shanghai", latitude: 31.2304, longitude: 121.4737 },
    ],
  },
  {
    country: "Japan",
    iso2: "JP",
    region: "Southeast & East Asia",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Tokyo", latitude: 35.6762, longitude: 139.6503 },
      { city: "Osaka", latitude: 34.6937, longitude: 135.5023 },
      { city: "Kyoto", latitude: 35.0116, longitude: 135.7681 },
    ],
  },
  {
    country: "South Korea",
    iso2: "KR",
    region: "Southeast & East Asia",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Seoul", latitude: 37.5665, longitude: 126.978 },
      { city: "Busan", latitude: 35.1796, longitude: 129.0756 },
    ],
  },

  // ================= EUROPE =================
  {
    country: "United Kingdom",
    iso2: "GB",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "London", latitude: 51.5074, longitude: -0.1278 },
      { city: "Birmingham", latitude: 52.4862, longitude: -1.8904 },
      { city: "Manchester", latitude: 53.4808, longitude: -2.2426 },
      { city: "Bradford", latitude: 53.796, longitude: -1.7594 },
      { city: "Leicester", latitude: 52.6369, longitude: -1.1398 },
      { city: "Leeds", latitude: 53.8008, longitude: -1.5491 },
      { city: "Glasgow", latitude: 55.8642, longitude: -4.2518 },
      { city: "Edinburgh", latitude: 55.9533, longitude: -3.1883 },
      { city: "Cardiff", latitude: 51.4816, longitude: -3.1791 },
    ],
  },
  {
    country: "France",
    iso2: "FR",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Paris", latitude: 48.8566, longitude: 2.3522 },
      { city: "Marseille", latitude: 43.2965, longitude: 5.3698 },
      { city: "Lyon", latitude: 45.764, longitude: 4.8357 },
      { city: "Toulouse", latitude: 43.6047, longitude: 1.4442 },
      { city: "Lille", latitude: 50.6292, longitude: 3.0573 },
      { city: "Strasbourg", latitude: 48.5734, longitude: 7.7521 },
    ],
  },
  {
    country: "Germany",
    iso2: "DE",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Berlin", latitude: 52.52, longitude: 13.405 },
      { city: "Frankfurt", latitude: 50.1109, longitude: 8.6821 },
      { city: "Munich", latitude: 48.1351, longitude: 11.582 },
      { city: "Hamburg", latitude: 53.5511, longitude: 9.9937 },
      { city: "Cologne", latitude: 50.9375, longitude: 6.9603 },
      { city: "Düsseldorf", latitude: 51.2277, longitude: 6.7735 },
    ],
  },
  {
    country: "Netherlands",
    iso2: "NL",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Amsterdam", latitude: 52.3676, longitude: 4.9041 },
      { city: "Rotterdam", latitude: 51.9244, longitude: 4.4777 },
      { city: "The Hague", latitude: 52.0705, longitude: 4.3007 },
      { city: "Utrecht", latitude: 52.0907, longitude: 5.1214 },
    ],
  },
  {
    country: "Belgium",
    iso2: "BE",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Brussels", latitude: 50.8503, longitude: 4.3517 },
      { city: "Antwerp", latitude: 51.2194, longitude: 4.4025 },
      { city: "Ghent", latitude: 51.0543, longitude: 3.7174 },
    ],
  },
  {
    country: "Spain",
    iso2: "ES",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Madrid", latitude: 40.4168, longitude: -3.7038 },
      { city: "Barcelona", latitude: 41.3874, longitude: 2.1686 },
      { city: "Cordoba", latitude: 37.8882, longitude: -4.7794 },
      { city: "Granada", latitude: 37.1773, longitude: -3.5986 },
      { city: "Valencia", latitude: 39.4699, longitude: -0.3763 },
    ],
  },
  {
    country: "Italy",
    iso2: "IT",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Rome", latitude: 41.9028, longitude: 12.4964 },
      { city: "Milan", latitude: 45.4642, longitude: 9.19 },
      { city: "Turin", latitude: 45.0703, longitude: 7.6869 },
    ],
  },
  {
    country: "Sweden",
    iso2: "SE",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Stockholm", latitude: 59.3293, longitude: 18.0686 },
      { city: "Malmö", latitude: 55.605, longitude: 13.0038 },
      { city: "Gothenburg", latitude: 57.7089, longitude: 11.9746 },
    ],
  },
  {
    country: "Norway",
    iso2: "NO",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Oslo", latitude: 59.9139, longitude: 10.7522 },
      { city: "Bergen", latitude: 60.3913, longitude: 5.3221 },
    ],
  },
  {
    country: "Denmark",
    iso2: "DK",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Copenhagen", latitude: 55.6761, longitude: 12.5683 },
      { city: "Aarhus", latitude: 56.1629, longitude: 10.2039 },
    ],
  },
  {
    country: "Switzerland",
    iso2: "CH",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Zurich", latitude: 47.3769, longitude: 8.5417 },
      { city: "Geneva", latitude: 46.2044, longitude: 6.1432 },
    ],
  },
  {
    country: "Ireland",
    iso2: "IE",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Dublin", latitude: 53.3498, longitude: -6.2603 },
      { city: "Cork", latitude: 51.8985, longitude: -8.4756 },
    ],
  },
  {
    country: "Bosnia and Herzegovina",
    iso2: "BA",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Sarajevo", latitude: 43.8563, longitude: 18.4131 },
      { city: "Mostar", latitude: 43.3438, longitude: 17.8078 },
      { city: "Tuzla", latitude: 44.5375, longitude: 18.6735 },
    ],
  },
  {
    country: "Albania",
    iso2: "AL",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Tirana", latitude: 41.3275, longitude: 19.8187 },
      { city: "Durrës", latitude: 41.3246, longitude: 19.4565 },
    ],
  },
  {
    country: "Russia",
    iso2: "RU",
    region: "Europe",
    recommendedMethod: "MuslimWorldLeague",
    recommendedMadhab: "hanafi",
    cities: [
      { city: "Moscow", latitude: 55.7558, longitude: 37.6173 },
      { city: "Kazan", latitude: 55.7961, longitude: 49.1064 },
      { city: "Grozny", latitude: 43.3185, longitude: 45.6986 },
      { city: "Saint Petersburg", latitude: 59.9311, longitude: 30.3609 },
    ],
  },

  // ================= AMERICAS & OCEANIA =================
  {
    country: "United States",
    iso2: "US",
    region: "Americas & Oceania",
    recommendedMethod: "ISNA",
    cities: [
      { city: "New York", latitude: 40.7128, longitude: -74.006 },
      { city: "Dearborn (Detroit)", latitude: 42.3223, longitude: -83.1763 },
      { city: "Chicago", latitude: 41.8781, longitude: -87.6298 },
      { city: "Houston", latitude: 29.7604, longitude: -95.3698 },
      { city: "Dallas", latitude: 32.7767, longitude: -96.797 },
      { city: "Los Angeles", latitude: 34.0522, longitude: -118.2437 },
      { city: "Washington, D.C.", latitude: 38.9072, longitude: -77.0369 },
      { city: "Philadelphia", latitude: 39.9526, longitude: -75.1652 },
      { city: "Atlanta", latitude: 33.749, longitude: -84.388 },
      { city: "Minneapolis", latitude: 44.9778, longitude: -93.265 },
      { city: "San Francisco", latitude: 37.7749, longitude: -122.4194 },
      { city: "Seattle", latitude: 47.6062, longitude: -122.3321 },
      { city: "Miami", latitude: 25.7617, longitude: -80.1918 },
    ],
  },
  {
    country: "Canada",
    iso2: "CA",
    region: "Americas & Oceania",
    recommendedMethod: "ISNA",
    cities: [
      { city: "Toronto", latitude: 43.6532, longitude: -79.3832 },
      { city: "Mississauga", latitude: 43.589, longitude: -79.6441 },
      { city: "Montreal", latitude: 45.5017, longitude: -73.5673 },
      { city: "Vancouver", latitude: 49.2827, longitude: -123.1207 },
      { city: "Calgary", latitude: 51.0447, longitude: -114.0719 },
      { city: "Ottawa", latitude: 45.4215, longitude: -75.6972 },
      { city: "Edmonton", latitude: 53.5461, longitude: -113.4938 },
    ],
  },
  {
    country: "Brazil",
    iso2: "BR",
    region: "Americas & Oceania",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "São Paulo", latitude: -23.5505, longitude: -46.6333 },
      { city: "Rio de Janeiro", latitude: -22.9068, longitude: -43.1729 },
      { city: "Brasília", latitude: -15.7975, longitude: -47.8919 },
    ],
  },
  {
    country: "Australia",
    iso2: "AU",
    region: "Americas & Oceania",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Sydney", latitude: -33.8688, longitude: 151.2093 },
      { city: "Melbourne", latitude: -37.8136, longitude: 144.9631 },
      { city: "Brisbane", latitude: -27.4705, longitude: 153.026 },
      { city: "Perth", latitude: -31.9505, longitude: 115.8605 },
      { city: "Adelaide", latitude: -34.9285, longitude: 138.6007 },
    ],
  },
  {
    country: "New Zealand",
    iso2: "NZ",
    region: "Americas & Oceania",
    recommendedMethod: "MuslimWorldLeague",
    cities: [
      { city: "Auckland", latitude: -36.8485, longitude: 174.7633 },
      { city: "Wellington", latitude: -41.2866, longitude: 174.7756 },
      { city: "Christchurch", latitude: -43.5321, longitude: 172.6362 },
    ],
  },
];

// Flat compatibility array of all 260+ offline cities (Makkah first as default)
export const WORLD_CITIES: LocationCoords[] = COUNTRY_DIRECTORY.flatMap((entry) =>
  entry.cities.map((c) => ({
    city: c.city,
    country: entry.country,
    latitude: c.latitude,
    longitude: c.longitude,
  }))
);

export const DEFAULT_CITIES: LocationCoords[] = WORLD_CITIES;

export function getCountryMeta(countryName: string): CountryDirectoryItem | undefined {
  return COUNTRY_DIRECTORY.find(
    (c) => c.country.toLowerCase() === countryName.toLowerCase()
  );
}

/**
 * Find the nearest offline city in `WORLD_CITIES` within `maxDistanceKm` (useful for instant offline GPS naming)
 */
export function findNearestOfflineCity(
  lat: number,
  lon: number,
  maxDistanceKm = 55
): LocationCoords | null {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  let best: LocationCoords | null = null;
  let bestDist = Infinity;

  for (const item of WORLD_CITIES) {
    const dLat = toRad(item.latitude - lat);
    const dLon = toRad(item.longitude - lon);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat)) * Math.cos(toRad(item.latitude)) * Math.sin(dLon / 2) ** 2;
    const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (dist < bestDist) {
      bestDist = dist;
      best = item;
    }
  }

  if (best && bestDist <= maxDistanceKm) {
    return {
      city: best.city,
      country: best.country,
      latitude: lat,
      longitude: lon,
    };
  }
  return null;
}

export const SAVED_LOCATIONS_KEY = "noor_saved_locations_v1";
const MAX_SAVED_LOCATIONS = 10;

function isValidLatLon(lat: number, lon: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

function dmsToDecimal(deg: string, min: string, sec: string, hemi: string): number {
  const value = Math.abs(parseFloat(deg)) + parseFloat(min) / 60 + parseFloat(sec) / 3600;
  const upper = hemi.toUpperCase();
  return upper === "S" || upper === "W" ? -value : value;
}

/**
 * Parses a specific coordinate string or map URL into `{ latitude, longitude }`.
 * Supports decimal pairs (`6.5244, 3.3792`), hemisphere suffixes (`6.52° N, 3.38° E`),
 * DMS (`6°31'27.8"N 3°22'45.1"E`), Google Maps URLs, OpenStreetMap URLs, and `geo:` URIs.
 */
export function parseCoordinateInput(
  input: string
): { latitude: number; longitude: number } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // 1. Google Maps `@lat,lon` URLs
  const atMatch = trimmed.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = parseFloat(atMatch[1]);
    const lon = parseFloat(atMatch[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }

  // 2. Google Maps query params (`?q=lat,lon`, `&ll=lat,lon`, `/search/lat,lon`) or `geo:lat,lon`
  const paramMatch = trimmed.match(
    /(?:[?&](?:q|query|ll|destination|center)=|\/maps\/search\/|geo:)(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/i
  );
  if (paramMatch) {
    const lat = parseFloat(paramMatch[1]);
    const lon = parseFloat(paramMatch[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }

  // 3. OpenStreetMap `#map=zoom/lat/lon`
  const osmMatch = trimmed.match(/#map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/i);
  if (osmMatch) {
    const lat = parseFloat(osmMatch[1]);
    const lon = parseFloat(osmMatch[2]);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }

  // 4. DMS pair: e.g. 21°25'21"N 39°49'34"E
  const dmsRegex =
    /(\d{1,3})\s*[°d]\s*(\d{1,2})\s*['′m]\s*(\d{1,2}(?:\.\d+)?)\s*["″s]?\s*([NSEW])/gi;
  const dmsMatches = [...trimmed.matchAll(dmsRegex)];
  if (dmsMatches.length === 2) {
    const first = dmsMatches[0];
    const second = dmsMatches[1];
    const v1 = dmsToDecimal(first[1], first[2], first[3], first[4]);
    const v2 = dmsToDecimal(second[1], second[2], second[3], second[4]);
    const h1 = first[4].toUpperCase();
    const h2 = second[4].toUpperCase();
    if ((h1 === "N" || h1 === "S") && (h2 === "E" || h2 === "W") && isValidLatLon(v1, v2)) {
      return { latitude: v1, longitude: v2 };
    }
    if ((h1 === "E" || h1 === "W") && (h2 === "N" || h2 === "S") && isValidLatLon(v2, v1)) {
      return { latitude: v2, longitude: v1 };
    }
  }

  // 5. Decimal pair with optional ° and N/S/E/W: e.g. "6.5244, 3.3792" or "6.5244° N 3.3792° E"
  const decMatch = trimmed.match(
    /^(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EW])?$/i
  );
  if (decMatch) {
    let lat = parseFloat(decMatch[1]);
    let lon = parseFloat(decMatch[3]);
    if (decMatch[2]?.toUpperCase() === "S") lat = -Math.abs(lat);
    if (decMatch[2]?.toUpperCase() === "N") lat = Math.abs(lat);
    if (decMatch[4]?.toUpperCase() === "W") lon = -Math.abs(lon);
    if (decMatch[4]?.toUpperCase() === "E") lon = Math.abs(lon);
    if (isValidLatLon(lat, lon)) return { latitude: lat, longitude: lon };
  }

  return null;
}

export function loadSavedLocations(): LocationCoords[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_LOCATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocationCoords =>
        item &&
        typeof item.city === "string" &&
        typeof item.country === "string" &&
        isValidLatLon(Number(item.latitude), Number(item.longitude))
    );
  } catch {
    return [];
  }
}

export function upsertSavedLocation(
  existing: LocationCoords[],
  next: LocationCoords
): LocationCoords[] {
  const normalized: LocationCoords = {
    latitude: Number(next.latitude),
    longitude: Number(next.longitude),
    city: next.city.trim() || "Custom Location",
    country: next.country.trim() || "Custom",
    label: next.label?.trim() || undefined,
    accuracyMeters: next.accuracyMeters,
    source: next.source,
  };
  const filtered = existing.filter((item) => {
    const sameSpot =
      Math.abs(item.latitude - normalized.latitude) < 0.001 &&
      Math.abs(item.longitude - normalized.longitude) < 0.001;
    const sameLabel =
      Boolean(normalized.label) &&
      item.label?.toLowerCase() === normalized.label?.toLowerCase();
    return !sameSpot && !sameLabel;
  });
  return [normalized, ...filtered].slice(0, MAX_SAVED_LOCATIONS);
}

export function removeSavedLocation(
  existing: LocationCoords[],
  target: Pick<LocationCoords, "latitude" | "longitude" | "label">
): LocationCoords[] {
  return existing.filter(
    (item) =>
      !(
        Math.abs(item.latitude - target.latitude) < 0.0001 &&
        Math.abs(item.longitude - target.longitude) < 0.0001 &&
        (item.label || "") === (target.label || "")
      )
  );
}

/**
 * Optional Zero-Key Online Address / Neighborhood / Town Lookup via OpenStreetMap Nominatim
 * Preserves specific street/suburb/district names and deduplicates by coordinates (to ~11m)
 * so multiple neighborhoods inside the same city stay distinct.
 */
export async function searchWorldwideCityOnline(query: string): Promise<LocationCoords[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=8&accept-language=en&q=${encodeURIComponent(
        trimmed
      )}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const results: LocationCoords[] = [];
    const seen = new Set<string>();

    for (const item of data || []) {
      const addr = item.address || {};
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.county ||
        addr.state ||
        (typeof item.name === "string" ? item.name : "");
      const specificArea =
        addr.neighbourhood ||
        addr.suburb ||
        addr.quarter ||
        addr.city_district ||
        addr.hamlet ||
        addr.road ||
        "";
      const country = addr.country || "Worldwide";
      const lat = parseFloat(item.lat);
      const lon = parseFloat(item.lon);
      if (!city || !isValidLatLon(lat, lon)) continue;
      const key = `${lat.toFixed(4)}|${lon.toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const label =
        specificArea && specificArea.toLowerCase() !== city.toLowerCase()
          ? `${specificArea}, ${city}`
          : undefined;
      results.push({
        city,
        country,
        label,
        latitude: lat,
        longitude: lon,
        source: "search",
      });
    }
    return results;
  } catch {
    return [];
  }
}

/**
 * Resolves a human-readable neighborhood/district/city/country label for exact coordinates
 * using OpenStreetMap Nominatim reverse geocoding (zoom 16 = street/neighborhood detail).
 */
export async function reverseGeocodeSpecificPlace(
  lat: number,
  lon: number
): Promise<{ city: string; country: string; label?: string } | null> {
  if (!isValidLatLon(lat, lon)) return null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&addressdetails=1&accept-language=en&lat=${lat}&lon=${lon}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address || {};
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.municipality ||
      addr.county ||
      addr.state ||
      "";
    const specificArea =
      addr.neighbourhood ||
      addr.suburb ||
      addr.quarter ||
      addr.city_district ||
      addr.hamlet ||
      addr.road ||
      "";
    const country = addr.country || "";
    if (!city && !specificArea) return null;
    const resolvedCity = city || specificArea;
    const label =
      specificArea && resolvedCity && specificArea.toLowerCase() !== resolvedCity.toLowerCase()
        ? `${specificArea}, ${resolvedCity}`
        : undefined;
    return {
      city: resolvedCity,
      country: country || `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`,
      label,
    };
  } catch {
    return null;
  }
}
