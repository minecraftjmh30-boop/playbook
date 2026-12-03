/**
 * API client for current weather from the keyless Open-Meteo endpoint.
 */

import { BaseApi } from './BaseApi.js';
import { ModelFactory } from '../models/ModelFactory.js';

const CACHE_DURATION = 15 * 60 * 1000;
let cache = null;

export class WeatherApi extends BaseApi {
    /**
     * Get current weather for rounded coordinates, using an in-memory cache.
     * @param {{latitude: number, longitude: number}} coordinates
     * @returns {Promise<import('../models/Weather.js').Weather|null>}
     */
    async current(coordinates = {}) {
        const latitude = coordinates?.latitude;
        const longitude = coordinates?.longitude;
        if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
            || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
            return null;
        }

        const roundedLatitude = Number(latitude.toFixed(2));
        const roundedLongitude = Number(longitude.toFixed(2));
        const key = `${roundedLatitude},${roundedLongitude}`;
        if (cache?.key === key && Date.now() - cache.fetchedAt < CACHE_DURATION) return cache.weather;

        try {
            const params = new URLSearchParams({
                latitude: String(roundedLatitude),
                longitude: String(roundedLongitude),
                current: 'temperature_2m,weather_code,is_day',
                daily: 'sunrise,sunset',
                timezone: 'auto',
                forecast_days: '1'
            });
            const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { credentials: 'omit' });
            if (!response.ok) return null;

            const data = await response.json();
            const current = data.current;
            const temperature = current?.temperature_2m;
            const code = current?.weather_code;
            if (!Number.isFinite(temperature) || !Number.isInteger(code) || ![0, 1, true, false].includes(current?.is_day)) {
                return null;
            }

            const weather = ModelFactory.weather({
                temperature,
                code,
                isDay: current.is_day === 1 || current.is_day === true,
                sunrise: data.daily?.sunrise?.[0] || null,
                sunset: data.daily?.sunset?.[0] || null,
                fetchedAt: new Date().toISOString()
            });
            cache = { key, weather, fetchedAt: Date.now() };
            return weather;
        } catch {
            return null;
        }
    }
}