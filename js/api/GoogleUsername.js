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