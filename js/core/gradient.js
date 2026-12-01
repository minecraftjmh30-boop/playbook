// Palette follows the time/weather colour table in FinalProjectProposal §2.5 F5.
export const GRADIENT_PALETTE = {
    time: {
        day: '#2F6FED',
        twilight: '#F4A261',
        night: '#343A40'
    },
    weather: {
        clear: '#FFD166',
        cloudy: '#ADB5BD',
        storm: '#495057',
        rain: '#3B82F6',
        snow: '#F8F9FA'
    }
};

/**
 * Map a WMO weather code to a gradient category.
 * @param {number} wmoCode
 * @returns {'clear'|'cloudy'|'rain'|'snow'|'storm'}
 */
export function weatherCategory(wmoCode) {
    const code = Number(wmoCode);
    if ([0, 1].includes(code)) return 'clear';
    if ([2, 3, 45, 48].includes(code)) return 'cloudy';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95 && code <= 99) return 'storm';
    return 'cloudy';
}

function minutesOfDay(value) {
    if (value === null || value === undefined || value === '') return null;

    if (typeof value === 'string') {
        const time = value.match(/(?:T|^)(\d{1,2}):(\d{2})/);
        if (time) {
            const hours = Number(time[1]);
            const minutes = Number(time[2]);
            if (hours < 24 && minutes < 60) return hours * 60 + minutes;
            return null;
        }
    }

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.getHours() * 60 + date.getMinutes();
}

function nearTime(first, second) {
    const distance = Math.abs(first - second);
    return Math.min(distance, 1440 - distance) <= 45;
}

/**
 * Determine the local time-of-day category, using sunrise/sunset when available.
 * @param {Date|string|number} [now]
 * @param {Date|string|null} [sunrise]
 * @param {Date|string|null} [sunset]
 * @returns {'twilight'|'day'|'night'}
 */
export function timeOfDay(now = new Date(), sunrise = null, sunset = null) {
    const current = minutesOfDay(now);
    if (current === null) return 'night';

    const sunriseMinutes = minutesOfDay(sunrise);
    const sunsetMinutes = minutesOfDay(sunset);
    if (sunriseMinutes !== null && sunsetMinutes !== null) {
        if (nearTime(current, sunriseMinutes) || nearTime(current, sunsetMinutes)) return 'twilight';
        const isDay = sunriseMinutes <= sunsetMinutes
            ? current >= sunriseMinutes && current <= sunsetMinutes
            : current >= sunriseMinutes || current <= sunsetMinutes;
        return isDay ? 'day' : 'night';
    }

    if ((current >= 360 && current < 480) || (current >= 1020 && current < 1140)) return 'twilight';
    return current >= 480 && current < 1020 ? 'day' : 'night';
}

function relativeLuminance(color) {
    const channels = color.slice(1).match(/.{2}/g).map(channel => parseInt(channel, 16) / 255);
    const [red, green, blue] = channels.map(value => value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function textTone(color) {
    const luminance = relativeLuminance(color);
    const lightContrast = 1.05 / (luminance + 0.05);
    const darkContrast = (luminance + 0.05) / 0.05;
    return lightContrast >= darkContrast ? 'light' : 'dark';
}

function lighten(color) {
    return `#${color.slice(1).match(/.{2}/g).map(channel => {
        const value = parseInt(channel, 16);
        return Math.round(value + (255 - value) * 0.2).toString(16).padStart(2, '0');
    }).join('').toUpperCase()}`;
}

/**
 * Build Hero gradient colours and the best contrasting text tone for each end.
 * @param {{time?: string, weather?: {category?: string, code?: number}|null}} [options]
 * @returns {{start: string, end: string, startTone: 'light'|'dark', endTone: 'light'|'dark'}}
 */
export function buildGradient({ time, weather = null } = {}) {
    const timeKey = Object.hasOwn(GRADIENT_PALETTE.time, time) ? time : timeOfDay();
    const start = GRADIENT_PALETTE.time[timeKey];
    const category = weather ? (weather.category || weatherCategory(weather.code)) : null;
    const end = category && Object.hasOwn(GRADIENT_PALETTE.weather, category)
        ? GRADIENT_PALETTE.weather[category]
        : weather ? GRADIENT_PALETTE.weather.cloudy : lighten(start);

    return { start, end, startTone: textTone(start), endTone: textTone(end) };
}