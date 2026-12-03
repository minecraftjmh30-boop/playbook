/**
 * Choose a username from a Firebase Auth user's display name or email.
 * Uses the first candidate with at least three characters, truncates it to
 * 24 characters, and falls back to `User` when neither candidate is suitable.
 *
 * @param {import('firebase/auth').User} firebaseUser
 * @returns {string} A usable display username.
 */
export function googleUsername(firebaseUser) {
    const candidates = [firebaseUser.displayName, firebaseUser.email?.split('@')[0]];
    for (const candidate of candidates) {
        if (!candidate?.trim()) {
            continue;
        }
        const username = Array.from(candidate.trim()).slice(0, 24).join('').trim();
        if (Array.from(username).length >= 3) {
            return username;
        }
    }
    return 'User';
}