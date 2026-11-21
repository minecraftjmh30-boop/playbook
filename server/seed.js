/**
 * Seed script that creates sample data for development.
 *
 * Safe by default: if any seeded user already exists, the script does nothing.
 * Run with --reset to delete all five collections first.
 *
 * Requires MONGODB_URI and SEED_PASSWORD in the environment.
 * Usage: node server/seed.js [--reset]
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const { connect, disconnect } = require('./db');
const User = require('./models/User');
const Huddle = require('./models/Huddle');
const Message = require('./models/Message');
const Invitation = require('./models/Invitation');
const Schedule = require('./models/Schedule');

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const SEED_PASSWORD = process.env.SEED_PASSWORD;
if (!SEED_PASSWORD || SEED_PASSWORD.length < 8) {
    console.error('Error: SEED_PASSWORD environment variable is required (minimum 8 characters).');
    process.exit(1);
}

const shouldReset = process.argv.includes('--reset');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate date keys for the next 14 days from today, using the app's
 * unpadded format "YYYY-M-D".
 * @param {number} offset - Days from today to start generating.
 * @param {number} count - How many date keys to generate.
 * @returns {string[]} Array of date key strings.
 */
function getDateKeys(offset, count) {
    const keys = [];
    for (let i = offset; i < offset + count; i++) {
        const d = new Date();
        d.setDate(d.getDate() + i);
        const year = d.getFullYear();
        const month = d.getMonth() + 1;
        const day = d.getDate();
        keys.push(`${year}-${month}-${day}`);
    }
    return keys;
}

/**
 * Build a schedule entries array for a user with a handful of free/busy slots.
 * @param {string[]} dateKeys - Array of date key strings.
 * @returns {Array<{date: string, start: string, end: string, label: string}>}
 */
function buildEntries(dateKeys) {
    const entries = [];
    dateKeys.forEach((date, idx) => {
        if (idx % 3 === 0) {
            // Busy block every third day
            entries.push({ date, start: '09:00', end: '12:00', label: 'busy' });
        } else if (idx % 2 === 0) {
            // Free block on even-indexed days
            entries.push({ date, start: '14:00', end: '18:00', label: 'free' });
        }
        // Odd-indexed, non-busy days get no entry (defaults to free in the app)
    });
    return entries;
}

// ---------------------------------------------------------------------------
// Seed data definitions
// ---------------------------------------------------------------------------

/**
 * User definitions matching public/debug/debugLogins/ data.
 * User1 is the admin; all four are mutual friends.
 */
const usersDef = [
    { username: 'User1', email: 'user1@example.com', role: 'admin', friendCode: 'U1ABC' },
    { username: 'User2', email: 'user2@example.com', role: 'user', friendCode: 'U2DEF' },
    { username: 'User3', email: 'user3@example.com', role: 'user', friendCode: 'U3GHI' },
    { username: 'User4', email: 'user4@example.com', role: 'user', friendCode: 'U4JKL' }
];

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
    console.log('Connecting to MongoDB...');
    const conn = await connect();
    console.log(`Database: ${conn.name}`);

    // ---- Reset mode: wipe all five collections ----------------------------
    if (shouldReset) {
        const collections = [User, Huddle, Message, Invitation, Schedule];
        let totalDeleted = 0;
        for (const Model of collections) {
            const count = await Model.countDocuments();
            if (count > 0) {
                await Model.deleteMany({});
                console.log(`  Deleted ${count} document(s) from ${Model.modelName}`);
                totalDeleted += count;
            }
        }
        console.log(`Reset complete: ${totalDeleted} document(s) deleted.\n`);
    }

    // ---- Idempotency check ------------------------------------------------
    const existing = await User.findOne({ email: 'user1@example.com' });
    if (existing) {
        console.log('user1@example.com already exists. Seed data is present — nothing to do.');
        await disconnect();
        process.exit(0);
    }

    // ---- Hash password ----------------------------------------------------
    const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);

    // ---- Create users -----------------------------------------------------
    console.log('Creating users...');
    const createdUsers = [];
    for (const def of usersDef) {
        const user = await User.create({
            username: def.username,
            email: def.email,
            passwordHash,
            role: def.role,
            friendCode: def.friendCode,
            friends: [] // will be populated below
        });
        createdUsers.push(user);
        console.log(`  Created ${def.username} (${def.email}) [${def.role}]`);
    }

    // ---- Friendships: all four users are mutual friends --------------------
    const friendIds = createdUsers.map(u => u._id);
    for (const user of createdUsers) {
        await User.findByIdAndUpdate(user._id, {
            $set: { friends: friendIds }
        });
    }
    console.log('  Friendships: all users are mutual friends');

    // ---- Create huddles ---------------------------------------------------
    console.log('Creating huddles...');

    // Huddle 1: "Game Night" — matches the existing seed in store.js
    const gameNightCode = await Huddle.generateCode();
    const gameNight = await Huddle.create({
        name: 'Game Night',
        description: 'Board games and snacks!',
        location: 'My place',
        status: 'Planning',
        code: gameNightCode,
        owner: createdUsers[0]._id, // User1
        participants: [createdUsers[0]._id, createdUsers[1]._id], // User1, User2
        selectedDates: getDateKeys(0, 7)
    });
    console.log(`  Created "${gameNight.name}" (code: ${gameNight.code})`);

    // Huddle 2: "Weekend Hike"
    const hikeCode = await Huddle.generateCode();
    const hike = await Huddle.create({
        name: 'Weekend Hike',
        description: 'Morning trail hike, meet at the parking lot.',
        location: 'City Park Trailhead',
        status: 'Planning',
        code: hikeCode,
        owner: createdUsers[1]._id, // User2
        participants: [createdUsers[1]._id, createdUsers[2]._id], // User2, User3
        selectedDates: getDateKeys(5, 3)
    });
    console.log(`  Created "${hike.name}" (code: ${hike.code})`);

    // Huddle 3: "Study Group"
    const studyCode = await Huddle.generateCode();
    const study = await Huddle.create({
        name: 'Study Group',
        description: 'Prep for the midterms.',
        location: 'Virtual',
        status: 'Planning',
        code: studyCode,
        owner: createdUsers[2]._id, // User3
        participants: [createdUsers[2]._id, createdUsers[3]._id], // User3, User4
        selectedDates: getDateKeys(2, 5)
    });
    console.log(`  Created "${study.name}" (code: ${study.code})`);

    // ---- Create messages --------------------------------------------------
    console.log('Creating messages...');

    const messages = [
        // Game Night messages
        {
            huddle: gameNight._id,
            type: 'system',
            sender: null,
            text: 'User1 created this huddle.'
        },
        {
            huddle: gameNight._id,
            type: 'system',
            sender: null,
            text: 'User2 joined the huddle.'
        },
        {
            huddle: gameNight._id,
            type: 'chat',
            sender: createdUsers[0]._id,
            text: 'Hey! Who wants to bring snacks?'
        },
        {
            huddle: gameNight._id,
            type: 'chat',
            sender: createdUsers[1]._id,
            text: 'I\'ll bring chips and dip!'
        },
        // Weekend Hike messages
        {
            huddle: hike._id,
            type: 'system',
            sender: null,
            text: 'User2 created this huddle.'
        },
        {
            huddle: hike._id,
            type: 'system',
            sender: null,
            text: 'User3 joined the huddle.'
        },
        {
            huddle: hike._id,
            type: 'chat',
            sender: createdUsers[1]._id,
            text: 'What time should we meet?'
        },
        // Study Group messages
        {
            huddle: study._id,
            type: 'system',
            sender: null,
            text: 'User3 created this huddle.'
        },
        {
            huddle: study._id,
            type: 'system',
            sender: null,
            text: 'User4 joined the huddle.'
        }
    ];

    await Message.insertMany(messages);
    console.log(`  Created ${messages.length} message(s)`);

    // ---- Create invitation ------------------------------------------------
    console.log('Creating invitation...');

    const invitation = await Invitation.create({
        huddle: gameNight._id,
        from: createdUsers[0]._id, // User1 invites
        to: createdUsers[2]._id,   // User3
        status: 'pending'
    });
    console.log(`  User1 invited User3 to "${gameNight.name}"`);

    // ---- Create schedules -------------------------------------------------
    console.log('Creating schedules...');

    const dateKeys = getDateKeys(0, 14);
    for (const user of createdUsers) {
        const entries = buildEntries(dateKeys);
        await Schedule.create({
            user: user._id,
            entries
        });
        console.log(`  ${user.username}: ${entries.length} schedule entr${entries.length === 1 ? 'y' : 'ies'}`);
    }

    // ---- Summary ----------------------------------------------------------
    console.log('\nSeed complete!');
    console.log('Seeded accounts:');
    for (const def of usersDef) {
        console.log(`  ${def.email}`);
    }
    console.log(`  (Password: the value of SEED_PASSWORD)`);

    await disconnect();
}

main().catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
});
