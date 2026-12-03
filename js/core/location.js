/**
 * Get the user's location for weather requests without retaining precise coordinates.
 * @param {{timeout?: number}} [options]
 * @returns {Promise<{latitude: number, longitude: number}|null>}
 */
export function getCoordinates({ timeout = 8000 } = {}) {
    return new Promise(resolve => {
        try {
            if (globalThis.isSecureContext === false || !globalThis.navigator?.geolocation) {
                resolve(null);
                return;
            }

            globalThis.navigator.geolocation.getCurrentPosition(position => {
                try {
                    const latitude = Number(position?.coords?.latitude);
                    const longitude = Number(position?.coords?.longitude);
                    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
                        || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
                        resolve(null);
                        return;
                    }

                    resolve({ latitude: Number(latitude.toFixed(2)), longitude: Number(longitude.toFixed(2)) });
                } catch {
                    resolve(null);
                }
            }, () => resolve(null), { timeout });
        } catch {
            resolve(null);
        }
    });
}