import 'dotenv/config';
import connectDb from "../configs/db.ts";
import TierModel from "../models/Tier.ts";

try {
    await connectDb();

    const tiers = [
        {
            name: "Tier 1",
            comment: "Elite",
            is_active: true
        },
        {
            name: "Tier 2",
            comment: "Very Good",
            is_active: true
        },
        {
            name: "Tier 3",
            comment: "Average",
            is_active: true
        },
        {
            name: "Tier 4",
            comment: "Below Average",
            is_active: true
        },
        {
            name: "Tier 5",
            comment: "Bad",
            is_active: true
        }
    ];

    for (const tier of tiers) {
        await TierModel.create(tier);
    }

    console.log("Tiers seeded successfully!");
} catch (e) {
    console.error("Error seeding tiers:", e);
}