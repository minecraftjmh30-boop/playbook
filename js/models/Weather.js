import { weatherCategory } from '../core/gradient.js';

export function isFahrenheitLocale(locale = globalThis.navigator?.language) {
    return Boolean(locale) && new Intl.Locale(locale).region === 'US';
}

const WEATHER_DETAILS = {
    clear: { label: 'Clear', icon: 'bi bi-sun' },
    cloudy: { label: 'Cloudy', icon: 'bi bi-cloud' },
    rain: { label: 'Rain', icon: 'bi bi-cloud-rain' },
    snow: { label: 'Snow', icon: 'bi bi-snow' },
    storm: { label: 'Storm', icon: 'bi bi-cloud-lightning' }
};

/**
 * Current weather conditions used by the Home Hero.
 */
export class Weather {
    /**
     * @param {object} [data]
     * @param {number} [data.temperature] - Current temperature in Celsius.
     * @param {number} [data.code] - WMO weather code.
     * @param {boolean} [data.isDay] - Whether it is daytime at the location.
     * @param {string|null} [data.sunrise]
     * @param {string|null} [data.sunset]
     * @param {string} [data.fetchedAt]
     */
    constructor({ temperature = 0, code = 0, isDay = true, sunrise = null, sunset = null, fetchedAt = new Date().toISOString() } = {}) {
        this.temperature = Number(temperature);
        this.code = Number(code);
        this.category = weatherCategory(this.code);
        this.isDay = Boolean(isDay);
        this.sunrise = sunrise;
        this.sunset = sunset;
        this.fetchedAt = fetchedAt;
    }

    /** @returns {string} */
    get label() {
        return WEATHER_DETAILS[this.category].label;
    }

    /** @returns {string} Bootstrap Icons class. */
    get icon() {
        if (this.category === 'clear' && !this.isDay) return 'bi bi-moon-stars';
        return WEATHER_DETAILS[this.category].icon;
    }

    /** @returns {string} Rounded Celsius temperature. */
    get temperatureLabel() {
        return `${Math.round(this.temperature)}°C`;
    }

    /** @returns {string} Rounded Fahrenheit temperature. */
    get fahrenheitTemperatureLabel() {
        return `${Math.round((this.temperature * 9) / 5 + 32)}°F`;
    }

    /**
     * Build a Weather instance from API data.
     * @param {object} data
     * @returns {Weather}
     */
    static fromApi(data) {
        return new Weather(data);
    }
}