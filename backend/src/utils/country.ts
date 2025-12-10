// List of all African countries (ISO 3166-1 alpha-2 codes)
export const AFRICAN_COUNTRIES = [
  'DZ', // Algeria
  'AO', // Angola
  'BJ', // Benin
  'BW', // Botswana
  'BF', // Burkina Faso
  'BI', // Burundi
  'CV', // Cape Verde
  'CM', // Cameroon
  'CF', // Central African Republic
  'TD', // Chad
  'KM', // Comoros
  'CG', // Congo
  'CD', // Democratic Republic of Congo
  'CI', // Côte d'Ivoire
  'DJ', // Djibouti
  'EG', // Egypt
  'GQ', // Equatorial Guinea
  'ER', // Eritrea
  'SZ', // Eswatini
  'ET', // Ethiopia
  'GA', // Gabon
  'GM', // Gambia
  'GH', // Ghana
  'GN', // Guinea
  'GW', // Guinea-Bissau
  'KE', // Kenya
  'LS', // Lesotho
  'LR', // Liberia
  'LY', // Libya
  'MG', // Madagascar
  'MW', // Malawi
  'ML', // Mali
  'MR', // Mauritania
  'MU', // Mauritius
  'MA', // Morocco
  'MZ', // Mozambique
  'NA', // Namibia
  'NE', // Niger
  'NG', // Nigeria
  'RW', // Rwanda
  'ST', // São Tomé and Príncipe
  'SN', // Senegal
  'SC', // Seychelles
  'SL', // Sierra Leone
  'SO', // Somalia
  'ZA', // South Africa
  'SS', // South Sudan
  'SD', // Sudan
  'TZ', // Tanzania
  'TG', // Togo
  'TN', // Tunisia
  'UG', // Uganda
  'ZM', // Zambia
  'ZW', // Zimbabwe
];

// African country names mapping
export const AFRICAN_COUNTRY_NAMES: { [key: string]: string } = {
  'DZ': 'Algeria',
  'AO': 'Angola',
  'BJ': 'Benin',
  'BW': 'Botswana',
  'BF': 'Burkina Faso',
  'BI': 'Burundi',
  'CV': 'Cape Verde',
  'CM': 'Cameroon',
  'CF': 'Central African Republic',
  'TD': 'Chad',
  'KM': 'Comoros',
  'CG': 'Congo',
  'CD': 'Democratic Republic of Congo',
  'CI': 'Côte d\'Ivoire',
  'DJ': 'Djibouti',
  'EG': 'Egypt',
  'GQ': 'Equatorial Guinea',
  'ER': 'Eritrea',
  'SZ': 'Eswatini',
  'ET': 'Ethiopia',
  'GA': 'Gabon',
  'GM': 'Gambia',
  'GH': 'Ghana',
  'GN': 'Guinea',
  'GW': 'Guinea-Bissau',
  'KE': 'Kenya',
  'LS': 'Lesotho',
  'LR': 'Liberia',
  'LY': 'Libya',
  'MG': 'Madagascar',
  'MW': 'Malawi',
  'ML': 'Mali',
  'MR': 'Mauritania',
  'MU': 'Mauritius',
  'MA': 'Morocco',
  'MZ': 'Mozambique',
  'NA': 'Namibia',
  'NE': 'Niger',
  'NG': 'Nigeria',
  'RW': 'Rwanda',
  'ST': 'São Tomé and Príncipe',
  'SN': 'Senegal',
  'SC': 'Seychelles',
  'SL': 'Sierra Leone',
  'SO': 'Somalia',
  'ZA': 'South Africa',
  'SS': 'South Sudan',
  'SD': 'Sudan',
  'TZ': 'Tanzania',
  'TG': 'Togo',
  'TN': 'Tunisia',
  'UG': 'Uganda',
  'ZM': 'Zambia',
  'ZW': 'Zimbabwe',
};

/**
 * Validate if a country code is allowed (NON-African countries only)
 * @param countryCode - ISO 3166-1 alpha-2 country code
 * @returns boolean - true if country is NOT in Africa (access allowed)
 */
export const validateCountryAccess = (countryCode: string): boolean => {
  if (!countryCode) return false;
  
  const normalizedCode = countryCode.toUpperCase();
  // Return true if NOT an African country (access allowed)
  return !AFRICAN_COUNTRIES.includes(normalizedCode);
};

/**
 * Get all African countries list
 * @returns Array of country codes
 */
export const getAfricanCountries = (): string[] => {
  return [...AFRICAN_COUNTRIES];
};

/**
 * Get African countries with names
 * @returns Array of objects with code and name
 */
export const getAfricanCountriesWithNames = (): Array<{ code: string; name: string }> => {
  return AFRICAN_COUNTRIES.map(code => ({
    code,
    name: AFRICAN_COUNTRY_NAMES[code]
  }));
};

/**
 * Get country name from country code
 * @param countryCode - ISO 3166-1 alpha-2 country code
 * @returns string - Country name or null if not found
 */
export const getCountryName = (countryCode: string): string | null => {
  const normalizedCode = countryCode.toUpperCase();
  return AFRICAN_COUNTRY_NAMES[normalizedCode] || null;
};

/**
 * Check if user location is allowed (for admins, allow any location)
 * @param countryCode - User's country code
 * @param userRole - User's role
 * @returns boolean - true if access is allowed
 */
export const checkLocationAccess = (countryCode: string, userRole: string = 'user'): boolean => {
  // Admins can access from anywhere
  if (userRole === 'admin' || userRole === 'super_admin') {
    return true;
  }
  
  // Regular users must NOT be in Africa
  return validateCountryAccess(countryCode);
};

/**
 * Get region-specific shipping costs
 * @param countryCode - Destination country code
 * @returns object - Shipping cost information
 */
export const getShippingCosts = (countryCode: string) => {
  // Only provide shipping for allowed (non-African) countries
  if (!validateCountryAccess(countryCode)) {
    return null;
  }

  // Major African economies with better infrastructure
  const tierOne = ['ZA', 'NG', 'EG', 'KE', 'GH', 'MA', 'TN'];
  // Medium-sized economies
  const tierTwo = ['ET', 'TZ', 'UG', 'DZ', 'AO', 'MZ', 'MG', 'CM', 'CI'];
  // Other African countries
  
  const normalizedCode = countryCode.toUpperCase();
  
  if (tierOne.includes(normalizedCode)) {
    return {
      standard: 15,
      express: 25,
      expedited: 40,
      estimatedDays: { standard: '5-7', express: '3-5', expedited: '1-2' }
    };
  } else if (tierTwo.includes(normalizedCode)) {
    return {
      standard: 25,
      express: 40,
      expedited: 60,
      estimatedDays: { standard: '7-10', express: '5-7', expedited: '2-3' }
    };
  } else {
    return {
      standard: 35,
      express: 55,
      expedited: 80,
      estimatedDays: { standard: '10-14', express: '7-10', expedited: '3-5' }
    };
  }
};