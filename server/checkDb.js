/**
 * Database compatibility check script.
 *
 * Connects to MongoDB using the same URI as the server, then runs a series of
 * capability checks in throwaway collections (_compat_*) to verify that the
 * queries this project plan uses are supported. Cleans up after itself.
 *
 * Run: npm run check:db
 */

const { connect, disconnect } = require('./db');
const mongoose = require('mongoose');

const results = [];

/**
 * Record a check result and print it.
 * @param {string} name - Check name.
 * @param {boolean} pass - Whether the check passed.
 */
function record(name, pass) {
    const status = pass ? 'PASS' : 'FAIL';
    results.push({ name, pass });
    console.log(`  ${status}: ${name}`);
}

/**
 * Run all compatibility checks.
 * @returns {Promise<boolean>} True if all checks passed.
 */
async function run() {
    console.log('Checking database compatibility...\n');

    await connect();
    const db = mongoose.connection.db;
    const dbName = db.databaseName;
    console.log(`Connected to database: ${dbName}\n`);

    // -----------------------------------------------------------------------
    // Throwaway models for testing
    // -----------------------------------------------------------------------

    const TestItem = mongoose.model(
        '_CompatItem',
        new mongoose.Schema(
            {
                name: { type: String, unique: true },
                tag: String,
                value: Number
            },
            { timestamps: false }
        )
    );

    const TestParent = mongoose.model(
        '_CompatParent',
        new mongoose.Schema(
            {
                title: String,
                child: { type: mongoose.Schema.Types.ObjectId, ref: '_CompatItem' }
            },
            { timestamps: false }
        )
    );

    // Clean up any leftover compat collections from a previous run
    await TestItem.deleteMany({});
    await TestParent.deleteMany({});

    // -----------------------------------------------------------------------
    // 1. Unique index creation and duplicate rejection
    // -----------------------------------------------------------------------

    try {
        await TestItem.create({ name: 'unique-test', tag: 'a', value: 1 });
        let rejected = false;
        try {
            await TestItem.create({ name: 'unique-test', tag: 'b', value: 2 });
        } catch (err) {
            rejected = err.code === 11000;
        }
        record('Unique index — duplicate rejection', rejected);
    } catch (err) {
        record('Unique index — duplicate rejection', false);
    }

    // -----------------------------------------------------------------------
    // 2. $in operator
    // -----------------------------------------------------------------------

    try {
        await TestItem.create([
            { name: 'in-a', tag: 'x', value: 10 },
            { name: 'in-b', tag: 'x', value: 20 },
            { name: 'in-c', tag: 'y', value: 30 }
        ]);
        const found = await TestItem.find({ name: { $in: ['in-a', 'in-b'] } });
        record('$in operator', found.length === 2);
    } catch (err) {
        record('$in operator', false);
    }

    // -----------------------------------------------------------------------
    // 3. $addToSet / $pull
    // -----------------------------------------------------------------------

    try {
        const TagSet = mongoose.model(
            '_CompatTagSet',
            new mongoose.Schema({ tags: [String] }, { timestamps: false })
        );
        await TagSet.deleteMany({});
        const doc = await TagSet.create({ tags: ['a'] });

        await TagSet.updateOne({ _id: doc._id }, { $addToSet: { tags: 'b' } });
        await TagSet.updateOne({ _id: doc._id }, { $addToSet: { tags: 'b' } });
        const afterAdd = await TagSet.findById(doc._id);
        const addOk = afterAdd && afterAdd.tags.length === 2;

        await TagSet.updateOne({ _id: doc._id }, { $pull: { tags: 'a' } });
        const afterPull = await TagSet.findById(doc._id);
        const pullOk = afterPull && afterPull.tags.length === 1 && afterPull.tags[0] === 'b';

        record('$addToSet / $pull', addOk && pullOk);

        // Clean up
        await TagSet.deleteMany({});
        try { mongoose.model('_CompatTagSet'); mongoose.deleteModel('_CompatTagSet'); } catch (_) {}
    } catch (err) {
        record('$addToSet / $pull', false);
    }

    // -----------------------------------------------------------------------
    // 4. $regex with case-insensitive flag
    // -----------------------------------------------------------------------

    try {
        const found = await TestItem.find({ name: { $regex: 'IN-', $options: 'i' } });
        record('$regex with case-insensitive flag', found.length === 3);
    } catch (err) {
        record('$regex with case-insensitive flag', false);
    }

    // -----------------------------------------------------------------------
    // 5. sort + skip + limit
    // -----------------------------------------------------------------------

    try {
        const all = await TestItem.find().sort({ value: 1 }).skip(1).limit(2);
        const values = all.map(d => d.value);
        record('sort + skip + limit', values.length === 2 && values[0] === 10);
    } catch (err) {
        record('sort + skip + limit', false);
    }

    // -----------------------------------------------------------------------
    // 6. countDocuments
    // -----------------------------------------------------------------------

    try {
        const count = await TestItem.countDocuments();
        record('countDocuments', count >= 3);
    } catch (err) {
        record('countDocuments', false);
    }

    // -----------------------------------------------------------------------
    // 7. populate
    // -----------------------------------------------------------------------

    try {
        const child = await TestItem.findOne({ name: 'unique-test' });
        if (child) {
            await TestParent.create({ title: 'parent', child: child._id });
            const parent = await TestParent.findOne().populate('child');
            record('populate', parent && parent.child && parent.child.name === 'unique-test');
        } else {
            record('populate', false);
        }
    } catch (err) {
        record('populate', false);
    }

    // -----------------------------------------------------------------------
    // Cleanup
    // -----------------------------------------------------------------------

    await TestItem.deleteMany({});
    await TestParent.deleteMany({});

    // Drop the collections so they don't linger
    try { await db.collection('_compatitems').drop(); } catch (_) {}
    try { await db.collection('_compatparents').drop(); } catch (_) {}

    await disconnect();

    // -----------------------------------------------------------------------
    // Summary
    // -----------------------------------------------------------------------

    console.log('');
    const passed = results.filter(r => r.pass).length;
    const total = results.length;
    if (passed === total) {
        console.log(`All ${total} checks passed.`);
    } else {
        console.log(`${passed}/${total} checks passed. Review FAIL results above.`);
        const fallbacks = {
            'Unique index — duplicate rejection': 'Keep the check-then-insert pattern; accept the small race.',
            '$regex with case-insensitive flag': 'Fetch the candidate set and filter in JavaScript.',
            'populate': 'Two queries: collect IDs, then find({ _id: { $in } }).',
            '$addToSet / $pull': 'Load, modify, save.'
        };
        for (const r of results) {
            if (!r.pass && fallbacks[r.name]) {
                console.log(`  Fallback for "${r.name}": ${fallbacks[r.name]}`);
            }
        }
    }

    return passed === total;
}

run()
    .then(ok => {
        process.exit(ok ? 0 : 1);
    })
    .catch(err => {
        console.error('checkDb failed:', err.message);
        process.exit(1);
    });
