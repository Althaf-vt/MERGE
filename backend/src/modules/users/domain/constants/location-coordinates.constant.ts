// Static [longitude, latitude] lookup for pre-Geoapify user location resolution.
// GeoJSON order: [longitude, latitude].
export const CITY_COORDINATES_MAP: ReadonlyMap<string, readonly [number, number]> = new Map([
  ['mumbai', [72.8777, 19.076]],
  ['pune', [73.8567, 18.5204]],
  ['nagpur', [79.0882, 21.1458]],
  ['kozhikode', [75.7804, 11.2588]],
  ['bengaluru', [77.5946, 12.9716]],
  ['mysuru', [76.6394, 12.2958]],
  ['kochi', [76.2673, 9.9312]],
  ['thrissur', [76.2144, 10.5276]],
  ['malappuram', [76.074, 11.051]],
  ['kannur', [75.3704, 11.8745]],
  ['thiruvananthapuram', [76.9366, 8.5241]],
  ['hyderabad', [78.4867, 17.385]],
  ['ahmedabad', [72.5714, 23.0225]],
  ['surat', [72.8311, 21.1702]],
  ['panaji', [73.8278, 15.4909]],
  ['chennai', [80.2707, 13.0827]],
  ['coimbatore', [76.9558, 11.0168]],
  ['kolkata', [88.3639, 22.5726]],
  ['new delhi', [77.209, 28.6139]],
  ['delhi', [77.209, 28.6139]],
  ['jaipur', [75.7873, 26.9124]],
  ['lucknow', [80.9462, 26.8467]],
  ['noida', [77.391, 28.5355]],
  ['chandigarh', [76.7794, 30.7333]],
  ['bhopal', [77.4126, 23.2599]],
  ['indore', [75.8577, 22.7196]],
  ['patna', [85.1376, 25.5941]],
  ['bhubaneswar', [85.8245, 20.2961]],
  ['guwahati', [91.7362, 26.1445]],
  ['visakhapatnam', [83.2185, 17.6868]],
  ['gurugram', [77.0266, 28.4595]],
]);

export const STATE_COORDINATES_MAP: ReadonlyMap<string, readonly [number, number]> = new Map([
  ['andhra pradesh', [80.648, 16.5062]],
  ['arunachal pradesh', [93.6053, 27.0844]],
  ['assam', [91.7362, 26.1445]],
  ['bihar', [85.1376, 25.5941]],
  ['chhattisgarh', [81.6296, 21.2514]],
  ['goa', [73.8278, 15.4909]],
  ['gujarat', [72.5714, 23.0225]],
  ['haryana', [76.7794, 30.7333]],
  ['himachal pradesh', [77.1734, 31.1048]],
  ['jharkhand', [85.3096, 23.3441]],
  ['karnataka', [77.5946, 12.9716]],
  ['kerala', [76.2673, 9.9312]],
  ['madhya pradesh', [77.4126, 23.2599]],
  ['maharashtra', [72.8777, 19.076]],
  ['manipur', [93.9368, 24.817]],
  ['meghalaya', [91.8933, 25.5788]],
  ['mizoram', [92.7176, 23.7271]],
  ['nagaland', [94.1086, 25.6751]],
  ['odisha', [85.8245, 20.2961]],
  ['punjab', [76.7794, 30.7333]],
  ['rajasthan', [75.7873, 26.9124]],
  ['sikkim', [88.6138, 27.3389]],
  ['tamil nadu', [80.2707, 13.0827]],
  ['telangana', [78.4867, 17.385]],
  ['tripura', [91.2868, 23.8315]],
  ['uttar pradesh', [80.9462, 26.8467]],
  ['uttarakhand', [78.0322, 30.3165]],
  ['west bengal', [88.3639, 22.5726]],
  ['andaman and nicobar islands', [92.7265, 11.6234]],
  ['chandigarh', [76.7794, 30.7333]],
  ['dadra and nagar haveli and daman and diu', [72.8328, 20.3974]],
  ['delhi', [77.209, 28.6139]],
  ['jammu and kashmir', [74.7973, 34.0837]],
  ['ladakh', [77.5771, 34.1526]],
  ['lakshadweep', [72.6417, 10.5667]],
  ['puducherry', [79.8083, 11.9416]],
]);

// Resolves [longitude, latitude] from city first, falling back to state centroid.
export function resolveStaticCoordinates(state: string, city: string): readonly [number, number] | undefined {
  const normalizedCity = city.trim().toLowerCase();
  if (normalizedCity) {
    const cityMatch = CITY_COORDINATES_MAP.get(normalizedCity);
    if (cityMatch) {
      return cityMatch;
    }
  }

  const normalizedState = state.trim().toLowerCase();
  if (normalizedState) {
    return STATE_COORDINATES_MAP.get(normalizedState);
  }

  return undefined;
}
