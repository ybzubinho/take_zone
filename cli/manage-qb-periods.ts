import connectDb from "../configs/db.ts";
import TimePeriod from "../models/TimePeriod.ts";

export async function generateWeeklyPeriods() {
  await connectDb();

  const lastTimePeriod = await TimePeriod.aggregate([
    {
      $sort: {
        end_date: -1,
      },
    },
    {
      $limit: 1,
    },
  ]);

  if (lastTimePeriod.length == 0) {
    console.error("No last time period found");
    process.exit(0);
  }

  const weekStart = new Date(lastTimePeriod[0].end_date);
  weekStart.setUTCMinutes(weekStart.getUTCMinutes() + 1);

  const weekEnd = new Date(lastTimePeriod[0].end_date);
  weekEnd.setUTCMonth(weekEnd.getUTCMonth() + 1);
  weekEnd.setUTCHours(5, 59, 0, 0); // Tuesday 5:59 AM next week

  const nextLabel = getNextLabel(lastTimePeriod[0].label);

  const nextSlot = {
    type: "month",
    key: nextLabel,
    label: nextLabel,
    start_date: weekStart,
    end_date: weekEnd,
    year: weekEnd.getFullYear(),
    month: weekEnd.getMonth(),
    rank_category_id: "6901cf3244dca7fe6271c6dc",
  };

  await TimePeriod.insertOne(nextSlot);

  console.log("✅ Inserted next time periods:");
}

function getNextLabel(currentLabel: string): string {
  const number = parseInt(currentLabel.replace("W", ""));

  if (isNaN(number)) {
    throw new Error("Incorrect label");
  }

  return `${number + 1}`;
}

generateWeeklyPeriods().catch((err) => {
  console.error("Error managing QB periods:", err);
  process.exit(1);
});
