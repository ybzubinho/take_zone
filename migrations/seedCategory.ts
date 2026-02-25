import 'dotenv/config';
import connectDb from "../configs/db.ts";
import CategoryModel from "../models/Category.ts";

try {
    await connectDb();

    const categories = [
        {
            name: "NBA",
            description: "National Basketball Association",
            is_active: true
        },
        {
            name: "NFL",
            description: "National Football League",
            is_active: false
        },
        {
            name: "MLB",
            description: "Major League Baseball",
            is_active: false
        },
        {
            name: "NHL",
            description: "National Hockey League",
            is_active: false
        },
        {
            name: "Soccer",
            description: "Fédération Internationale de Football Association (FIFA)",
            is_active: false
        },
        {
            name: "Tennis",
            description: "Association of Tennis Professionals (ATP) & Women's Tennis Association (WTA)",
            is_active: false
        }
    ];

    for (const category of categories) {
        await CategoryModel.create(category);
    }

    console.log("Categories seeded successfully!");
} catch (e) {
    console.error("Error seeding categories:", e);
}