export async function reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: String(latitude),
      lon: String(longitude),
      zoom: '18',
      addressdetails: '1',
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
      { headers: { Accept: 'application/json', 'Accept-Language': 'en' } }
    );

    if (!response.ok) return null;

    const data = await response.json();
    const address = data.address || {};

    const parts = [
      address.house_number,
      address.road || address.pedestrian || address.residential,
      address.neighbourhood || address.suburb || address.village,
      address.city || address.town || address.county,
      address.state,
      address.postcode,
    ].filter(Boolean);

    return parts.length ? [...new Set(parts)].join(', ') : data.display_name || null;
  } catch {
    return null;
  }
}
